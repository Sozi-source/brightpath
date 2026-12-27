"""Canvas IMSCC-to-BrightPath compiler for KNEC 29.2.0 Primary Health Care.

Maps all 8 Canvas Units (56 wiki pages, 20 tables, 4 bundled org/pyramid diagrams)
1:1 into KNEC 29.2.01–29.2.07 on the locked BrightPath Master A4 Template:
- Minimal centered cover page (Unit 29.2.0 · Module II)
- Clean Page 2 Course Overview (NO Table of Contents)
- Symmetric 20 mm margins -> 170.0 mm rail
- Graduated hierarchy (L1 Banner -> L2 FULL-CAPS Navy -> L3 Navy ▸ -> L4 Charcoal -> L5 Prose / Semantic Lists)
- Fills KNEC 29.2.07 (Emerging Issues & Trends in Primary Health Care)
- Preserves Canvas Abbreviations & References in End Matter
"""

from __future__ import annotations

import html
import json
import re
import sys
import zipfile
from html.parser import HTMLParser
from pathlib import Path
import xml.etree.ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook


def _ensure_cell_sentence_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
IMSCC = ROOT / "canvas" / "primary-health-care-export.imscc"
ASSETS_PHC = ROOT / "POLISHED NOTES" / "_assets" / "phc"


# ---------------------------------------------------------------------------
# Reusable Canvas HTML block extractor (handles h2, h3, p, ul, ol, table, img)
# ---------------------------------------------------------------------------
class CanvasPageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.blocks: list[tuple[str, object]] = []
        self._in_body = False
        self._skip_div_depth = 0
        self._div_stack: list[bool] = []  # True if skipped div
        self._cur_tag: str | None = None
        self._buf: list[str] = []
        self._list_stack: list[tuple[str, list[str]]] = []
        self._in_table = False
        self._table_rows: list[list[str]] = []
        self._cur_row: list[str] | None = None
        self._cur_cell: list[str] | None = None
        self._table_hdr_flags: list[bool] = []
        self._row_is_hdr = False
        self._first_h1_seen = False
        self._cur_div_peek = ""

    def _flush_para(self, tag: str) -> None:
        txt = re.sub(r"\s+", " ", "".join(self._buf)).strip()
        self._buf = []
        if not txt:
            return
        # Skip boilerplate Canvas chrome inside pages
        tl = txt.lower()
        if tl in {"outline of this page", "unit objectives", "by the end of this unit, you should be able to:"}:
            return
        if "study notes" in tl and ("•" in txt or "principles of primary health care" in tl):
            return
        if self._skip_div_depth > 0:
            return
        self.blocks.append((tag, txt))

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        ad = dict(attrs)
        if t == "body":
            self._in_body = True
            return
        if not self._in_body:
            return
        if t == "div":
            style = (ad.get("style") or "").lower()
            # Skip per-page header banners (border-top:4px solid) and outline/objectives boxes (border:1px solid)
            is_skip = ("border-top:4px solid" in style) or ("border:1px solid #999999" in style)
            if is_skip:
                self._skip_div_depth += 1
            self._div_stack.append(is_skip)
            return
        if self._skip_div_depth > 0:
            return
        if t == "img":
            src = (ad.get("src") or "").replace("$IMS-CC-FILEBASE$/", "").strip()
            alt = (ad.get("alt") or "").strip()
            if src:
                self.blocks.append(("img", (src, alt)))
            return
        if t == "table":
            self._in_table = True
            self._table_rows = []
            self._table_hdr_flags = []
            return
        if self._in_table:
            if t == "tr":
                self._cur_row = []
                self._row_is_hdr = False
            elif t in ("th", "td"):
                self._cur_cell = []
                if t == "th":
                    self._row_is_hdr = True
            return
        if t in ("ul", "ol"):
            self._list_stack.append((t, []))
            return
        if t == "li" and self._list_stack:
            self._buf = []
            self._cur_tag = "li"
            return
        if t in ("h1", "h2", "h3", "h4", "p"):
            self._cur_tag = t
            self._buf = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t == "body":
            self._in_body = False
            return
        if not self._in_body:
            return
        if t == "div" and self._div_stack:
            was_skip = self._div_stack.pop()
            if was_skip:
                self._skip_div_depth = max(0, self._skip_div_depth - 1)
            return
        if self._skip_div_depth > 0:
            return
        if self._in_table:
            if t in ("th", "td") and self._cur_cell is not None and self._cur_row is not None:
                cell_txt = re.sub(r"\s+", " ", "".join(self._cur_cell)).strip()
                self._cur_row.append(cell_txt)
                self._cur_cell = None
            elif t == "tr" and self._cur_row is not None:
                if any(c for c in self._cur_row):
                    self._table_rows.append(self._cur_row)
                    self._table_hdr_flags.append(self._row_is_hdr)
                self._cur_row = None
            elif t == "table":
                self._in_table = False
                if self._table_rows:
                    self.blocks.append(("table", self._table_rows))
                self._table_rows = []
            return
        if t == "li" and self._list_stack:
            txt = re.sub(r"\s+", " ", "".join(self._buf)).strip()
            self._buf = []
            if txt:
                self._list_stack[-1][1].append(txt)
            self._cur_tag = None
            return
        if t in ("ul", "ol") and self._list_stack:
            ltype, items = self._list_stack.pop()
            if items:
                self.blocks.append((ltype, items))
            return
        if t in ("h1", "h2", "h3", "h4", "p") and self._cur_tag == t:
            self._flush_para(t)
            self._cur_tag = None

    def handle_data(self, data: str) -> None:
        if not self._in_body or self._skip_div_depth > 0:
            return
        if self._in_table and self._cur_cell is not None:
            self._cur_cell.append(data)
        elif self._cur_tag is not None:
            self._buf.append(data)


def parse_canvas_page(raw_html: str) -> tuple[str, list[tuple[str, object]]]:
    m = re.search(r"<title[^>]*>(.*?)</title>", raw_html, re.I | re.S)
    title = html.unescape(m.group(1)).strip() if m else ""
    p = CanvasPageParser()
    p.feed(raw_html)
    # Also salvage "Unit objectives" or skip? We set clean KNEC syllabus objectives in topic_opener!
    return title, p.blocks


def split_long(txt: str, max_words: int = 62) -> list[str]:
    if len(txt.split()) <= max_words:
        return [txt]
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z])", txt) if s.strip()]
    if len(sents) <= 1:
        return [txt]
    chunks, cur, cur_w = [], [], 0
    for s in sents:
        sw = len(s.split())
        if cur and cur_w + sw > max_words:
            chunks.append(" ".join(cur))
            cur, cur_w = [s], sw
        else:
            cur.append(s)
            cur_w += sw
    if cur:
        chunks.append(" ".join(cur))
    return chunks


def _infer_bullet_style(heading: str) -> str:
    ht = heading.lower()
    if re.search(r"\b(disadvantages?|limitations?|challenges?|failures?|barriers?|weaknesses?|problems?|risks?|causes? of)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|achievements?|benefits?|goals?|aims?|principles?|strategies?|roles?|activities|solutions?|prevention|control|how to|measures)\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|pillars?|components?|characteristics?|methods?|levels?|categories|factors?|sources?|approaches|steps|stages|phases)\b", ht):
        return "diamond"
    return "dot"


def _col_widths(rows: list[list[str]], rail_mm: float = 170.0) -> list[float]:
    ncols = max(len(r) for r in rows)
    scores = []
    for c in range(ncols):
        vals = [len(r[c]) for r in rows if c < len(r)]
        avg = sum(vals) / max(1, len(vals))
        mx = max(vals) if vals else 4
        scores.append(max(12.0, min(90.0, avg * 0.7 + mx * 0.3)))
    tot = sum(scores)
    widths = [round(rail_mm * s / tot, 1) for s in scores]
    # Keep total exactly rail_mm
    diff = round(rail_mm - sum(widths), 1)
    widths[-1] = round(widths[-1] + diff, 1)
    return widths


def load_imscc_modules(fp: Path) -> tuple[dict[str, tuple[str, str]], list[tuple[str, list[tuple[str, str]]]]]:
    """Return (zip_entries_by_ref, [(module_title, [(item_title, href)])])."""
    with zipfile.ZipFile(fp) as z:
        mraw = z.read("imsmanifest.xml").decode("utf-8", errors="ignore")
        mroot = ET.fromstring(mraw)
        mns = {"c": "http://www.imsglobal.org/xsd/imsccv1p1/imscp_v1p1"}
        href_by_id = {}
        for res in mroot.findall(".//c:resource", mns):
            rid = res.attrib.get("identifier", "")
            href = res.attrib.get("href", "")
            if rid and href:
                href_by_id[rid] = href

        raw_meta = z.read("course_settings/module_meta.xml").decode("utf-8", errors="ignore")
        root = ET.fromstring(raw_meta)
        ns = {"m": "http://canvas.instructure.com/xsd/cccv1p0"}
        mods = []
        for mod in root.findall("m:module", ns):
            mt = mod.findtext("m:title", "", ns).strip()
            items = []
            for it in mod.findall("m:items/m:item", ns):
                it_t = it.findtext("m:title", "", ns).strip()
                it_ref = it.findtext("m:identifierref", "", ns).strip()
                if it_ref in href_by_id and href_by_id[it_ref].endswith(".html"):
                    items.append((it_t, href_by_id[it_ref]))
            mods.append((mt, items))
        pages = {n: z.read(n).decode("utf-8", errors="ignore") for n in z.namelist() if n.endswith(".html")}
    return pages, mods


def render_page_blocks(
    hb: BrightPathHandbook,
    page_title: str,
    blocks: list[tuple[str, object]],
    *,
    is_review: bool = False,
    seen_l2: set[str] | None = None,
    section_prefix: str = "",
) -> tuple[int, int]:
    wc = 0
    tc = 0
    cur_style = "dot"

    # Strip leading numbering/labels neatly for L2 banner
    clean_t = page_title.strip()
    if is_review:
        qs: list[str] = []
        for kind, val in blocks:
            if kind in ("ol", "ul"):
                qs.extend(val)
            elif kind == "p" and len(str(val)) > 15 and not str(val).lower().startswith(("answer", "self-check", "test your")):
                qs.append(str(val))
        if qs:
            hb.add_review_box([_ensure_cell_sentence_period(q, is_bullet=False) for q in qs[:8]])
            return sum(len(q.split()) for q in qs[:8]), 0
        return 0, 0

    # Emit clean page section heading as L2 FULL-CAPS Navy
    disp_h2 = f"{section_prefix}{clean_t}".upper().rstrip(":")
    # Keep L2 concise & deduplicated
    if seen_l2 is not None:
        if disp_h2 in seen_l2:
            disp_h2 = f"{disp_h2} (CONTINUED)"
        seen_l2.add(disp_h2)
    hb.add_h2(disp_h2)
    cur_style = _infer_bullet_style(clean_t)
    wc += len(disp_h2.split())

    for kind, val in blocks:
        if kind in ("h1", "h2"):
            htxt = str(val).strip().rstrip(":")
            if not htxt:
                continue
            # Avoid duplicating the page heading right below it
            if htxt.lower() == clean_t.lower():
                continue
            # Avoid inline numbering collisions inside L3
            hb.add_h3(htxt)
            cur_style = _infer_bullet_style(htxt)
            wc += len(htxt.split())
        elif kind in ("h3", "h4"):
            htxt = str(val).strip().rstrip(":")
            if not htxt:
                continue
            hb.add_h4(htxt)
            cur_style = _infer_bullet_style(htxt)
            wc += len(htxt.split())
        elif kind == "p":
            txt = str(val).strip()
            if not txt:
                continue
            if txt.lower() == "criteria for prioritising issues include:":
                hb.add_h4("Criteria for Prioritising Issues")
                cur_style = "diamond"
                continue
            for ch in split_long(txt, 62):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http"):
                    hb.add_para(m_def.group(2), bold_lead=m_def.group(1) + ":")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())
        elif kind == "ul":
            items = [_ensure_cell_sentence_period(it, is_bullet=True) for it in val if it.strip()]
            for it in items:
                parts = split_long(it, 62)
                for p_it in parts:
                    hb.add_bullets([p_it], style=cur_style)
                    wc += len(p_it.split())
        elif kind == "ol":
            for idx, it in enumerate(val, 1):
                it_c = _ensure_cell_sentence_period(it.strip(), is_bullet=True)
                parts = split_long(it_c, 62)
                hb.add_numbered_raw(f"{idx}.", parts[0])
                for extra in parts[1:]:
                    hb.add_para(extra)
                wc += len(it_c.split())
        elif kind == "table":
            raw_rows: list[list[str]] = val
            if len(raw_rows) < 2:
                for r in raw_rows:
                    t = " | ".join(r)
                    if t.strip():
                        hb.add_para(t)
                        wc += len(t.split())
                continue
            ncols = max(len(r) for r in raw_rows)
            norm = [r + [""] * (ncols - len(r)) for r in raw_rows]
            headers = norm[0]
            body = norm[1:]
            widths = _col_widths(norm, 170.0)
            fs = 7.4 if ncols >= 5 else (7.8 if ncols == 4 else 8.0)
            hb.add_table(headers, body, col_widths_mm=widths, font_size=fs)
            tc += 1
            wc += sum(len(c.split()) for r in norm for c in r)
        elif kind == "img":
            src, alt = val
            base_name = Path(src).name.replace(" ", "_")
            if base_name.lower().endswith(".gif"):
                base_name = base_name[:-4] + ".png"
            img_path = ASSETS_PHC / base_name
            if img_path.exists():
                w_mm = 92 if "appropriate-technology" in base_name else 160
                cap = alt or base_name.replace("-", " ").replace(".png", "").title()
                hb.add_figure(img_path, f"Figure: {cap}.", width_mm=w_mm)
            else:
                print(f"  [WARN] Missing image asset: {img_path}")

    return wc, tc


ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"


def topic_opener(hb: BrightPathHandbook, num: int, title: str, competence: str, objectives: list[str]) -> None:
    hb.new_section(f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {competence.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.rstrip('.')}" + "." for o in objectives)
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {_ensure_cell_sentence_period(x, is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


def build_topic_7_emerging(hb: BrightPathHandbook) -> None:
    topic_opener(
        hb,
        7,
        "Emerging Issues and Trends in Primary Health Care",
        "The trainee should have the ability to identify emerging issues and trends in primary health care and propose practical strategies to cope with them",
        [
            "Explain major emerging issues and trends reshaping primary health care in Kenya and globally.",
            "Identify operational, financial, and community challenges affecting primary health care delivery.",
            "Recommend practical strategies to strengthen equitable, resilient community health systems.",
        ],
    )
    hb.add_h2("7.1  CURRENT TRENDS SHAPING PRIMARY HEALTH CARE")
    hb.add_para(
        "Primary health care continues to evolve in response to demographic shifts, climate stress, new health financing "
        "reforms, digital technology, and the growing dual burden of infectious and non-communicable diseases. "
        "Modern nutritionists must align community interventions with these emerging realities."
    )
    hb.add_table_caption("Table 7.1: Key Emerging Issues and Trends in Primary Health Care")
    hb.add_table(
        ["Emerging Trend", "Significance for Primary Health Care & Nutrition"],
        [
            ["Universal Health Coverage (UHC) & Social Health Authority (SHA)", "Kenya is expanding primary care access under UHC through the Social Health Authority framework, emphasizing preventive, promotive, and primary-level nutrition and maternal care before costly hospital referral."],
            ["Community Health Promoters (CHPs)", "Strengthened recognition, stipends, and standardized household kits for Community Health Promoters expand active home-level MUAC screening, immunization tracking, maternal referrals, and sanitation counselling."],
            ["Digital Health & Mobile Tools (eCHIS / mHealth)", "Electronic community health information systems and mobile phones speed up household reporting, disease surveillance, stock alerts, tele-counselling, and referral tracking across rural wards."],
            ["Triple Burden of Malnutrition", "Communities now face undernutrition, micronutrient deficiencies, and rising overweight/obesity and non-communicable diseases simultaneously — requiring integrated prevention across every life stage."],
            ["Climate Change & Health System Resilience", "Droughts, floods, heat stress, and vector-range shifts worsen food insecurity, waterborne outbreaks, malaria spread, and acute child malnutrition — calling for shock-responsive community nutrition plans."],
            ["Pandemic Preparedness & One Health", "Linking human, animal, and environmental health strengthens early detection of zoonotic outbreaks, antimicrobial resistance, and safe water and sanitation practices at community level."],
        ],
        col_widths_mm=[58, 112],
        font_size=7.9,
    )
    hb.add_h2("7.2  CHALLENGES FACING PRIMARY HEALTH CARE")
    hb.add_bullets([
        "Sustainable Financing & Supply Gaps: Tight county budgets, delayed disbursements, and reduced external donor funding create stock-outs of essential medicines, vaccines, vitamin A, iron–folate, and therapeutic foods.",
        "Human Resource Pressure: Rural dispensaries and hard-to-reach wards experience high workloads, staff turnover, and gaps in mentorship or refresher training for frontline workers.",
        "Digital Divide & Data Quality: Poor mobile network coverage, limited power, and incomplete paper-to-digital transitions can undermine timely community surveillance.",
        "Persistent Social Inequalities: Poverty, low literacy, gender barriers, long distances, and cultural misconceptions continue to delay care-seeking for mothers, children, and older adults.",
        "Fragmented Multisectoral Coordination: Health facilities often act alone without strong links to agriculture, water, sanitation, education, and social-protection departments.",
    ], style="dash")

    hb.add_h2("7.3  STRATEGIES TO COPE WITH EMERGING CHALLENGES")
    hb.add_bullets([
        "Strengthen County Planning & Pooled Financing: Advocate for ring-fenced county budgets for preventive nutrition, community commodities, and primary care outreach.",
        "Integrate Community Screening into Routine Care: Combine growth monitoring, mid-upper arm circumference screening, immunization, family planning, and non-communicable disease checks during every outreach visit.",
        "Invest in Capacity Building & Task-Sharing: Provide continuous supervision, job aids, and supportive mentorship to Community Health Promoters, nurses, and local committees.",
        "Promote Climate-Smart & Local Solutions: Encourage kitchen gardens, drought-tolerant nutritious crops, safe water treatment, fuel-efficient cooking, and community emergency grain reserves.",
        "Engage Communities as Active Partners: Use respectful dialogue, local leaders, youth networks, and transparent accountability scorecards to build lasting trust in health services.",
    ], style="check")
    hb.add_summary_box([
        "Kenya’s primary health care is shifting toward Universal Health Coverage, salaried/supported Community Health Promoters, digital reporting, and integrated non-communicable disease prevention.",
        "Climate shocks, financing pressures, staffing gaps, and persistent inequality remain the primary barriers to equitable community health.",
        "Sustainable solutions combine preventive investment, task-sharing, climate-smart local food systems, and active community ownership.",
    ])
    practical_box(hb, [
        "Map three emerging health challenges affecting a selected ward or community unit in Kenya and propose one practical PHC response for each.",
        "Role-play a county multisectoral meeting (Health, Agriculture, Water, Education) designing a climate-resilient child nutrition outreach plan.",
    ])
    hb.add_review_box([
        "Explain four emerging trends reshaping primary health care in Kenya today.",
        "How do Community Health Promoters and electronic reporting tools strengthen community nutrition surveillance?",
        "Outline four practical challenges facing primary health care delivery and propose one coping strategy for each.",
    ])


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "29.2.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    pages, mods = load_imscc_modules(IMSCC)
    mod_map = {mt: items for mt, items in mods}

    hb = BrightPathHandbook(
        unit_code="29.2.0",
        unit_title="Primary Health Care",
        module_label="Module II",
        subtitle="Complete Digital Lecture Notes",
        hours_text="44 Nominal Hours",
    )

    # Page 2: Clean Course Overview (NO Table of Contents)
    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "This unit equips trainees with the knowledge, skills, and attitudes required to plan, support, and evaluate "
        "primary health care (PHC) and community-based health care (CBHC) services in Kenya. It covers the historical "
        "foundations of PHC, essential and added elements, equity principles, health-system governance, community "
        "participation, nutrition and population dynamics, and emerging trends."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Appreciate the historical background, goals, and administrative structures of primary health care.",
        "Apply the essential and Kenya-specific elements of primary health care to prevent local disease and promote health.",
        "Explain equity, intersectoral collaboration, community participation, and health-system delivery structures.",
        "Identify training needs, appropriate technology, and priority community health interventions.",
        "Describe community-based health care (CBHC), community diagnosis, and the role of a nutritionist.",
        "Analyze interactions between nutrition, population growth, and desirable family size, and respond to emerging PHC trends.",
    ])
    hb.add_h2("KNEC 29.2.0 Curriculum Structure")
    hb.add_table(
        ["Topic", "Syllabus Area", "Focus"],
        [
            ["Topic 1", "Background of Primary Health Care", "Definitions, Alma Ata, goals, Kenya PHC evolution, and levels of implementation."],
            ["Topic 2", "Elements of Primary Health Care", "Essential Alma Ata elements and elements added by the Government of Kenya."],
            ["Topic 3", "Fundamentals of Primary Health Care", "Equity, Five A’s, intersectoral collaboration, medical model, KEPH, and governance."],
            ["Topic 4", "PHC Roles and Training Needs", "Awareness, participation, local resources, appropriate technology, and referrals."],
            ["Topic 5", "Community Based Health Care (CBHC)", "CBHC approach, community diagnosis, needs assessment, CORPs, and nutritionist role."],
            ["Topic 6", "Nutrition and Population", "Interactions between nutrition and population, and factors influencing family size."],
            ["Topic 7", "Emerging Issues and Trends", "UHC/SHA, CHPs, digital health, climate resilience, triple burden, and coping strategies."],
        ],
        col_widths_mm=[20, 62, 88],
        font_size=7.9,
    )

    # Helper to render a list of Canvas modules into one BrightPath Topic
    def render_modules(mod_titles: list[str], seen_l2: set[str]) -> tuple[int, int]:
        tw, tt = 0, 0
        for mt in mod_titles:
            for item_t, href in mod_map.get(mt, []):
                if href not in pages:
                    continue
                ptitle, blocks = parse_canvas_page(pages[href])
                is_rev = "review" in item_t.lower() or "review" in ptitle.lower()
                w, t = render_page_blocks(hb, ptitle or item_t, blocks, is_review=is_rev, seen_l2=seen_l2)
                tw += w
                tt += t
        return tw, tt

    stats: dict[str, str] = {}

    # Topic 1: Background of PHC <- Canvas Unit 1
    topic_opener(
        hb, 1, "Background of Primary Health Care",
        subs[1].get("competence", "The trainee should have the ability to appreciate the goals of primary health care"),
        [
            "Explain the meaning of key terms used in primary health care.",
            "Describe the Alma Ata Declaration, historical background, and evolution of PHC in Kenya.",
            "Discuss the goals, pillars, and administrative levels of PHC implementation.",
        ],
    )
    w, t = render_modules(["Unit 1: Introduction to Principles of Primary Health Care"], set())
    stats["T1"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Draw an organizational chart showing the roles and linkages across family, community, county, and national PHC levels in Kenya.",
    ])

    # Topic 2: Elements of PHC <- Canvas Unit 2 + Unit 3
    topic_opener(
        hb, 2, "Elements of Primary Health Care",
        "The trainee should have the ability to apply the essential and Kenya-specific elements of primary health care",
        [
            "Describe the essential Alma Ata elements of PHC including local disease control, MCH/FP, sanitation, water, and health education.",
            "Explain elements added by the Government of Kenya: dental health, mental health, community-based rehabilitation, and STIs/HIV/AIDS.",
            "Apply practical prevention strategies at household and community levels.",
        ],
    )
    s2: set[str] = set()
    w, t = render_modules(
        ["Unit 2: Essential Elements of PHC", "Unit 3: Elements Added by the Government of Kenya"], s2
    )
    stats["T2"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Conduct a rapid environmental health and sanitation observation checklist for a local market, school, or residential area.",
    ])

    # Topic 3: Fundamentals of PHC <- Canvas Unit 4 + Unit 6
    topic_opener(
        hb, 3, "Fundamentals of Primary Health Care",
        "The trainee should have the ability to explain equity, community participation, and primary health care delivery structures",
        [
            "Describe socioeconomic development, equity (the Five A’s), intersectoral collaboration, and community initiatives.",
            "Contrast the medical model of health with the comprehensive PHC approach.",
            "Explain Kenya’s health system organization (KEPH), governance, management, coordination structures, and CHEW/CHV roles.",
        ],
    )
    s3: set[str] = set()
    w, t = render_modules(
        ["Unit 4: The Key Principles of Primary Health Care", "Unit 6: Characteristics of PHC"], s3
    )
    stats["T3"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Assess a local dispensary or health centre using the Five A’s of equity (Availability, Accessibility, Affordability, Acceptability, Appropriateness).",
    ])

    # Topic 4: PHC Roles and Training Needs <- Canvas Unit 5
    topic_opener(
        hb, 4, "Primary Health Care Roles and Training Needs",
        "The trainee should have the ability to carry out community-level health management and apply appropriate technology in PHC",
        [
            "Explain awareness creation, stakeholder roles, and training needs in PHC.",
            "Describe community participation and mobilization of locally available resources.",
            "Apply appropriate technology, needs prioritization, and referral systems across health levels.",
        ],
    )
    w, t = render_modules(["Unit 5: Strategies of PHC"], set())
    stats["T4"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Identify three examples of appropriate local technology used in Kenyan households to improve water safety, food storage, or hygiene.",
    ])

    # Topic 5: Community Based Health Care (CBHC) <- Canvas Unit 7
    topic_opener(
        hb, 5, "Community Based Health Care (CBHC)",
        subs[5].get("competence", "The trainee should have the ability to recognize the characteristics of community based health care"),
        [
            "Define key terms and describe the characteristics of community-based health care.",
            "Explain community diagnosis, analysis, and community needs assessment steps.",
            "Describe Community-Own Resource Persons (CORPs) and the role of a nutritionist in PHC/CBHC.",
        ],
    )
    w, t = render_modules(["Unit 7: Community Based Health Care (CBHC)"], set())
    stats["T5"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Prepare a simple community nutrition outreach plan outlining target group, key indicators, resource persons, and referral triggers.",
    ])

    # Topic 6: Nutrition and Population <- Canvas Unit 8
    topic_opener(
        hb, 6, "Nutrition and Population",
        "The trainee should have the ability to explain interactions between nutrition and population and advise on desirable family size",
        [
            "Define key demographic and population terms relevant to nutrition.",
            "Describe interactions between community nutrition, morbidity, and population dynamics.",
            "Explain economic, social, cultural, and health factors influencing family size.",
        ],
    )
    w, t = render_modules(["Unit 8: Nutrition and Population"], set())
    stats["T6"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Develop a concise household counselling guide linking family size, maternal recovery, child feeding quality, and food security.",
    ])

    # Topic 7: Emerging Issues and Trends (KNEC 29.2.07)
    build_topic_7_emerging(hb)
    stats["T7"] = "Core overview module"

    # End Matter: Abbreviations + References from Canvas
    hb.new_section("Abbreviations & References")
    hb.add_topic_banner("END MATTER", "Abbreviations & References", "")

    abbrev_href = "wiki_content/list-of-abbreviations.html"
    if abbrev_href in pages:
        _, ab_blocks = parse_canvas_page(pages[abbrev_href])
        hb.add_h2("Common Abbreviations")
        found_tbl = False
        for k, v in ab_blocks:
            if k == "table" and len(v) >= 2:
                rows = [r + [""] * (2 - len(r)) for r in v[1:]]
                # Append key emerging abbreviations
                rows.extend([
                    ["AMR", "Antimicrobial Resistance"],
                    ["CHP", "Community Health Promoter"],
                    ["eCHIS", "Electronic Community Health Information System"],
                    ["SHA", "Social Health Authority"],
                    ["UHC", "Universal Health Coverage"],
                ])
                hb.add_table(["Abbreviation", "Full Term"], rows, col_widths_mm=[38, 132], font_size=8.0)
                found_tbl = True
                break
        if not found_tbl:
            hb.add_para("Key abbreviations are expanded in full on first use throughout the handbook.")

    ref_href = "wiki_content/references-and-further-reading.html"
    if ref_href in pages:
        _, ref_blocks = parse_canvas_page(pages[ref_href])
        hb.add_h2("References and Further Reading")
        ref_items = []
        for k, v in ref_blocks:
            if k in ("ul", "ol"):
                ref_items.extend(v)
            elif k == "p":
                ref_items.append(str(v))
        for idx, r in enumerate(ref_items, 1):
            hb.add_numbered_raw(f"{idx}.", r)
        hb.add_numbered_raw(
            f"{len(ref_items)+1}.",
            "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 29.2.0: Introduction to Primary Health Care).",
        )
        hb.add_numbered_raw(
            f"{len(ref_items)+2}.",
            "Ministry of Health, Kenya. Primary Health Care Strategic Framework & Community Health Strategy Guidelines.",
        )

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Primary Health Care.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
