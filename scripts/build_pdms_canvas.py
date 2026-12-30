"""Multi-source BrightPath compiler for KNEC 43.3.0 Product Development, Marketing and Sales.

Synthesizes BOTH:
1. All 10 instructional Canvas LMS weeks (`materials/canvas/product-development-export.imscc`)
   aligned 1:1 to KNEC 43.3.01–43.3.10.
2. The full 19,501-word native DOCX (`materials/LECTURE NOTES/Food Science & Technology/Product Development, Marketing and Sales.docx`)
   covering Marketing Scope, Marketing Research/MDSS, Marketing Environment, Product Levels/Branding/Packaging,
   Pricing Methods, Distribution Channels & Logistics, Integrated Marketing Communications, Personal Selling,
   Customer Care & Complaint Handling, Service Marketing, and Emerging Marketing Trends.
"""

from __future__ import annotations

import html
import json
import re
import sys
import zipfile
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
IMSCC = ROOT / "canvas" / "product-development-export.imscc"
SRC_DOCX = ROOT / "LECTURE NOTES" / "Food Science & Technology" / "Product Development, Marketing and Sales.docx"
ASSETS_PDMS = ROOT / "POLISHED NOTES" / "_assets" / "pdms"
ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"
OUT_DEFAULT = ROOT / "PENDING_REVIEW_TIER1" / "Product Development, Marketing and Sales.docx"

TYPO_FIXES: list[tuple[str, str]] = [
    ("Big Four Agenda", "Kenya Bottom-Up Economic Transformation and Vision 2030 priorities"),
    ("RICING", "PRICING"),
    ("WHOLE SAILING", "WHOLESALING"),
    ("WHOLE SALERS", "WHOLESALERS"),
    ("RESEAECH", "RESEARCH"),
    ("INMARKETING", "IN MARKETING"),
    ("NEWPRODUCT", "NEW PRODUCT"),
    ("MARKETRS", "MARKETERS"),
    ("MARKETINGINFORMATIONSYSTEMS", "MARKETING INFORMATION SYSTEMS"),
    ("CUSTOMER COMPLAINS", "CUSTOMER COMPLAINTS"),
    ("customer complains", "customer complaints"),
    ("hair dress", "hairdressing"),
    ("real estates", "real estate"),
    ("NB:", "Note:"),
    ("NB/", "Note:"),
    ("e.g ", "e.g. "),
    ("i.e ", "i.e. "),
]

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"complications|types|characteristics|principles|functions|uses|limitations|"
    r"sources|examples|benefits|risks|factors|effects|roles|forms|modes|routes|"
    r"methods|goals|aims|objectives|management|precautions|monitoring|prevention|"
    r"classification|procedure|criteria|assessment|evaluation|summary|"
    r"key takeaways|introduction|meaning of key terms|kenyan example|"
    r"benefits to buyers|benefits to sellers|ways to reduce|closing techniques)\b",
    re.I,
)


def clean_text(raw: str) -> str:
    s = html.unescape(raw or "").replace("\xa0", " ")
    s = re.sub(r"[\uf000-\uf8ff]", "", s)
    for bad, good in TYPO_FIXES:
        if bad in s:
            s = s.replace(bad, good)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    return polish_student_text(s)


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


def split_long(txt: str, max_words: int = 52) -> list[str]:
    if len(txt.split()) <= max_words:
        return [txt]
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", txt) if s.strip()]
    out, cur, cur_w = [], [], 0
    for s in sents:
        sw = len(s.split())
        if cur and cur_w + sw > max_words:
            out.append(" ".join(cur))
            cur, cur_w = [s], sw
        else:
            cur.append(s)
            cur_w += sw
    if cur:
        out.append(" ".join(cur))
    final = []
    for chunk in out:
        wds = chunk.split()
        if len(wds) <= max_words:
            final.append(chunk)
        else:
            for k in range(0, len(wds), max_words):
                final.append(" ".join(wds[k : k + max_words]))
    return final


def _infer_bullet_style(heading: str) -> str:
    ht = heading.lower()
    if re.search(r"\b(disadvantages?|limitations?|challenges?|failures?|barriers?|problems?|risks?|conflict|complaints?)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|goals?|aims?|principles?|strategies?|roles?|importance|solutions?|adapting|opportunities|qualities)\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|stages?|steps|components?|characteristics?|methods?|categories|factors?|sources?|levels?|channels?)\b", ht):
        return "diamond"
    return "dot"


# ---------------------------------------------------------------------------
# Canvas HTML parser
# ---------------------------------------------------------------------------
@dataclass
class Node:
    tag: str
    attrs: dict[str, str] = field(default_factory=dict)
    children: list["Node | str"] = field(default_factory=list)


VOID_TAGS = {"br", "hr", "img", "input", "meta", "link"}


class DomBuilder(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.root = Node("root")
        self.stack: list[Node] = [self.root]

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        node = Node(t, {k.lower(): (v or "") for k, v in attrs})
        self.stack[-1].children.append(node)
        if t not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag: str, attrs) -> None:
        t = tag.lower()
        node = Node(t, {k.lower(): (v or "") for k, v in attrs})
        self.stack[-1].children.append(node)

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        for idx in range(len(self.stack) - 1, 0, -1):
            if self.stack[idx].tag == t:
                del self.stack[idx:]
                break

    def handle_data(self, data: str) -> None:
        self.stack[-1].children.append(data)


def node_text(node: Node | str) -> str:
    if isinstance(node, str):
        return node
    if node.tag == "br":
        return "\n"
    return "".join(node_text(ch) for ch in node.children)


def _find_body(node: Node) -> Node | None:
    if node.tag == "body":
        return node
    for ch in node.children:
        if isinstance(ch, Node):
            r = _find_body(ch)
            if r is not None:
                return r
    return None


def _is_pure_bold_node(node: Node) -> bool:
    non_ws = [ch for ch in node.children if not (isinstance(ch, str) and not ch.strip())]
    if not non_ws:
        return False
    if any(isinstance(ch, Node) and ch.tag == "br" for ch in non_ws):
        return False
    if all(isinstance(ch, Node) and ch.tag in ("strong", "b") for ch in non_ws):
        txt = clean_text(node_text(node))
        return 2 <= len(txt) <= 95
    return False


def parse_pdms_week(raw_html: str) -> tuple[list[str], list[tuple[str, object]]]:
    p = DomBuilder()
    p.feed(raw_html)
    body = _find_body(p.root) or p.root

    objectives: list[str] = []
    blocks: list[tuple[str, object]] = []
    skip_next_obj_ul = False

    for ch in body.children:
        if isinstance(ch, str):
            continue
        t = ch.tag
        if t == "p":
            raw_nt = node_text(ch)
            txt = clean_text(raw_nt)
            if not txt:
                continue
            tl = txt.lower()
            if tl in {"lesson objectives", "learning objectives", "unit objectives"}:
                skip_next_obj_ul = True
                continue
            if skip_next_obj_ul and tl.startswith("by the end of"):
                continue
            if "\n" in raw_nt:
                parts = [clean_text(x) for x in raw_nt.split("\n") if clean_text(x)]
                if len(parts) >= 2 and len(parts[0].split()) <= 6:
                    blocks.append(("def", (parts[0].rstrip(":"), " ".join(parts[1:]))))
                    continue
            if _is_pure_bold_node(ch) and not txt.endswith((".", "!", "?")):
                blocks.append(("h2_cand", txt.rstrip(":")))
            else:
                blocks.append(("p", txt))
        elif t == "ul":
            items = [clean_text(node_text(li)) for li in ch.children if isinstance(li, Node) and li.tag == "li" and clean_text(node_text(li))]
            if skip_next_obj_ul:
                objectives.extend(items)
                skip_next_obj_ul = False
            elif items:
                blocks.append(("ul", items))
        elif t == "ol":
            lis = [li for li in ch.children if isinstance(li, Node) and li.tag == "li"]
            if lis and all(_is_pure_bold_node(li) for li in lis):
                for li in lis:
                    ht = clean_text(node_text(li)).rstrip(":")
                    if re.match(r"^[a-z]\)\s+", ht, re.I):
                        blocks.append(("h3_cand", ht))
                    else:
                        blocks.append(("h2_cand", ht))
            else:
                items = [clean_text(node_text(li)) for li in lis if clean_text(node_text(li))]
                if items:
                    blocks.append(("ol", items))

    return objectives, blocks


def render_week_blocks(hb: BrightPathHandbook, topic_num: int, blocks: list[tuple[str, object]], seen_h2: set[str]) -> int:
    h2_idx = 0
    cur_style = "dot"
    for kind, val in blocks:
        if kind == "h2_cand":
            ht = re.sub(r"^\d+[\.\)]\s*", "", str(val).strip()).strip()
            if not ht:
                continue
            if re.match(r"^[a-z]\)\s+", ht, re.I):
                hb.add_h3(ht)
                cur_style = _infer_bullet_style(ht)
                continue
            h2_idx += 1
            lbl = f"{topic_num}.{h2_idx}  {ht}".upper()
            if lbl in seen_h2:
                lbl += " (CONTINUED)"
            seen_h2.add(lbl)
            hb.add_h2(lbl)
            cur_style = _infer_bullet_style(ht)
        elif kind == "h3_cand":
            ht = str(val).strip()
            hb.add_h3(ht)
            cur_style = _infer_bullet_style(ht)
        elif kind == "def":
            term, defn = val  # type: ignore
            for idx, ch in enumerate(split_long(ensure_period(defn, is_bullet=False), 52)):
                if idx == 0:
                    hb.add_para(ch, bold_lead=f"{term}:")
                else:
                    hb.add_para(ch)
        elif kind == "p":
            txt = str(val).strip()
            if 1 <= len(txt.split()) <= 8 and not txt.endswith((".", "!", "?", ";", ",")) and HEADING_KW_RE.match(txt):
                hb.add_h4(txt.rstrip(":"))
                cur_style = _infer_bullet_style(txt)
                continue
            for ch in split_long(txt, 52):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http"):
                    hb.add_para(ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
                else:
                    hb.add_para(ch)
        elif kind == "ul":
            bul_items = []
            for it in val:  # type: ignore
                bul_items.extend(split_long(ensure_period(it, is_bullet=True), 52))
            if bul_items:
                hb.add_bullets(bul_items, style=cur_style)
        elif kind == "ol":
            for idx, it in enumerate(val, 1):  # type: ignore
                parts = split_long(ensure_period(it, is_bullet=True), 52)
                hb.add_numbered_raw(f"{idx}.", parts[0])
                for extra in parts[1:]:
                    hb.add_para(extra)
    return h2_idx


# ---------------------------------------------------------------------------
# Native DOCX Extractor (`Product Development, Marketing and Sales.docx` 19.5k words)
# ---------------------------------------------------------------------------
def is_list_para(p_obj) -> bool:
    st = p_obj.style.name if p_obj.style else ""
    if "List" in st or "Bullet" in st:
        return True
    pPr = p_obj._p.pPr
    return pPr is not None and pPr.find(qn("w:numPr")) is not None


def heading_title(raw: str) -> str:
    t = clean_text(raw).strip(" :-.")
    t = re.sub(r"^\d+(?:\.\d+)*\.?\s*", "", t)
    t = re.sub(r"^(?:[a-zA-Z]|\([a-zA-Z0-9]+\)|[ivx]+)\)\s*", "", t, flags=re.I).strip()
    if t.isupper() or (len(t) > 4 and sum(1 for c in t if c.isupper()) > sum(1 for c in t if c.islower())):
        t = t.title()
        for acr in ["Mdss", "It", "Pr", "Swot", "Kebs", "Smep", "Sme", "B2b", "B2c", "Roi", "Plc", "4ps", "7ps"]:
            t = re.sub(rf"\b{acr}\b", acr.upper(), t)
    return t


def extract_docx_slice(doc: Document, p_start: int, p_end: int) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for pi in range(p_start, min(p_end, len(doc.paragraphs))):
        p_obj = doc.paragraphs[pi]
        raw = clean_text(p_obj.text)
        if not raw:
            continue
        if re.match(r"^TOPIC\s*(?:ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT|9|10|11)\.?$", raw, re.I):
            continue
        if raw in {"WHOLE SALERS RETAILERS.", "WHOLESALERS RETAILERS."}:
            continue
        is_lst = is_list_para(p_obj)
        is_num_sec = bool(re.match(r"^\d+\.\d+\s+[A-Z]", raw) and len(raw.split()) <= 13)
        is_upper_h = raw.isupper() and 2 <= len(raw.split()) <= 12 and len(raw) < 95 and not raw.endswith(".")
        is_short_sub = (
            not is_lst
            and len(raw.split()) <= 9
            and len(raw) < 75
            and not raw.endswith((".", "?", ";", ","))
            and "=" not in raw
            and " - " not in raw
            and " – " not in raw
            and (HEADING_KW_RE.match(raw) or raw.istitle() or re.match(r"^\d+\)\s*[A-Z]", raw))
        )
        if is_num_sec or is_upper_h:
            ht = heading_title(raw)
            if ht:
                out.append(("H2", ht))
        elif is_short_sub:
            ht = heading_title(raw)
            if ht:
                out.append(("H3", ht))
        elif is_lst or re.match(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-z]\))\s+", raw, re.I):
            btxt = re.sub(r"^(?:[-•▪*]|\([a-z0-9]+\)|[ivx]+\)|[a-z]\))\s+", "", raw, flags=re.I)
            out.append(("BULLET", btxt))
        else:
            out.append(("PARA", raw))
    return out


def emit_docx_slice(
    hb: BrightPathHandbook,
    topic_num: int,
    h2_start: int,
    stream: list[tuple[str, str]],
    seen_h2: set[str],
    promote_h2: bool = True,
) -> int:
    h2_idx = h2_start
    cur_style = "dot"
    bul_buf: list[str] = []

    def flush():
        nonlocal bul_buf
        if bul_buf:
            cleaned = []
            for x in bul_buf:
                cleaned.extend(split_long(ensure_period(x, is_bullet=True), 52))
            if cleaned:
                hb.add_bullets(cleaned, strip_citations=True, style=cur_style)
            bul_buf = []

    for kind, val in stream:
        if kind == "BULLET":
            bul_buf.append(val)
            continue
        flush()
        if kind == "H2" and promote_h2:
            h2_idx += 1
            lbl = f"{topic_num}.{h2_idx}  {val}".upper()
            if lbl in seen_h2:
                lbl += " (CONTINUED)"
            seen_h2.add(lbl)
            hb.add_h2(lbl)
            cur_style = _infer_bullet_style(val)
        elif kind in ("H2", "H3"):
            ct = val.rstrip(":")
            if HEADING_KW_RE.match(ct) and len(ct.split()) <= 5:
                hb.add_h4(ct)
            else:
                hb.add_h3(ct)
            cur_style = _infer_bullet_style(ct)
        elif kind == "PARA":
            m = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,36})\s*[–\-:]\s+(.{15,})$", val)
            if m and len(m.group(1).split()) <= 5 and "=" not in m.group(1) and not val.lower().startswith("http"):
                chunks = split_long(ensure_period(m.group(2).strip(), is_bullet=False), 52)
                hb.add_para(chunks[0], bold_lead=m.group(1).strip() + ":")
                for extra in chunks[1:]:
                    hb.add_para(extra)
            else:
                for ch in split_long(val, 52):
                    hb.add_para(ch)
    flush()
    return h2_idx


def topic_opener(hb: BrightPathHandbook, num: int, title: str, comp: str, objs: list[str], header_label: str | None = None) -> None:
    hb.new_section(header_label or f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {comp.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.rstrip('.')}." for o in objs[:6])
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {ensure_period(x, is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "43.3.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    src_doc = Document(str(SRC_DOCX))
    with zipfile.ZipFile(IMSCC) as z:
        pages = {
            n: z.read(n).decode("utf-8", "ignore")
            for n in z.namelist()
            if n.startswith("wiki_content/") and n.endswith(".html")
        }

    hb = BrightPathHandbook(
        unit_code="43.3.0",
        unit_title="Product Development, Marketing and Sales",
        module_label="Module III",
        subtitle="Complete Digital Study Notes",
        hours_text="55 Nominal Hours (30 Theory / 25 Practical)",
    )

    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Product Development, Marketing and Sales equips diploma nutrition and food-science trainees with comprehensive "
        "theoretical and practical competencies to conceptualize nutritious products, conduct marketing research, formulate "
        "and test prototypes, manage pilot production runs, execute market sampling and product launches, commercialize "
        "through distribution channels, apply pricing and integrated marketing communications (7Ps), lead personal selling "
        "and customer care, and adapt to digital commerce trends aligned to KNEC Diploma Unit 43.3.0."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Explain the product development lifecycle, product levels, marketing philosophies, and market research processes.",
        "Generate and screen product concepts, develop food prototypes, run sensory/stability tests, and verify commercial viability.",
        "Execute initial pilot production runs, break-even costing, market sampling, product launches, and KEBS regulatory commercialization.",
        "Apply pricing strategies, distribution channel management, the 7Ps marketing mix, personal selling, and professional customer care.",
    ])
    hb.add_h2("KNEC 43.3.0 Curriculum Structure")
    hb.add_table_caption("Table 0.1: KNEC Syllabus Topic Allocation for Unit 43.3.0 (55 Nominal Hours)")
    hb.add_table(
        ["Code", "Syllabus Topic", "Hours"],
        [[s["code"], s["title"], f"{s['theory_hours']}T / {s['practical_hours']}P ({s['theory_hours'] + s['practical_hours']}h)"] for s in unit["sub_modules"]],
        col_widths_mm=[26, 108, 36],
        font_size=8.2,
    )

    # Mapping of KNEC 10 topics -> Canvas week + native DOCX slice(s) + bespoke tables/figures
    TOPICS = [
        (1, "Introduction to Product Development", "wiki_content/week-1-introduction-to-product-development.html",
         "Topic 1: Intro to Product Development",
         [(4, 229), (497, 583)],
         ["Draw and annotate the product life cycle curve for a fortified Kenyan porridge or snack product.",
          "Contrast marketing philosophies (production, product, selling, marketing, societal) using two Kenyan food brands."],
         [
             "Product development converts consumer nutritional needs into safe, commercially viable food goods across distinct lifecycle stages.",
             "Marketing builds long-term customer value and demand, whereas selling executes transactional conversion and after-sales retention.",
         ],
         ["Discuss the five product levels and four Product Life Cycle stages with Kenyan food-industry examples.",
          "Differentiate between the selling concept and the holistic/societal marketing concept in nutrition product enterprises."]),

        (2, "Idea Generation and Concept Development", "wiki_content/weeks-2-3-idea-processing-and-concept-development.html",
         "Topic 2: Idea Generation & Concept",
         [(229, 407), (433, 496), (583, 623)],
         ["Design a structured idea-screening weighted matrix for three value-added Kenyan nutrition product concepts.",
          "Draft a brief marketing research instrument (questionnaire and FGD guide) to test concept acceptance."],
         [
             "Viable ideas originate from customer complaints, nutrition gaps, competitors, R&D teams, and macro-environmental scanning.",
             "Systematic marketing research (exploratory, descriptive, causal) and idea screening prevent costly investment in weak concepts.",
         ],
         ["Outline the six steps of a formal marketing research process for a proposed fortified complementary food.",
          "Compare micro-environmental actors and macro-environmental PESTEL forces shaping Kenyan food startups."]),

        (3, "Prototype Production and Testing", "wiki_content/week-4-prototype-production-and-testing.html",
         "Topic 3: Prototyping & Testing",
         [(623, 629), (648, 714)],
         ["Design a 9-point hedonic sensory evaluation scorecard for testing a prototype fortified porridge or biscuit.",
          "Draft a KEBS KS EAS 38 compliant food label displaying ingredient order, allergen warning, and nutrition facts."],
         [
             "Prototyping translates concept specifications into tangible food samples evaluated through sensory panels, shelf-life stability, and laboratory safety assays.",
             "Effective branding, protective packaging, and honest statutory labelling build consumer trust and retail shelf differentiation.",
         ],
         ["Compare functional testing, sensory evaluation (hedonic vs. triangle tests), and microbial safety testing for food prototypes.",
          "Explain five essential functions of food packaging and labelling under Kenyan commercial standards."]),

        (4, "Initial Product Run", "wiki_content/week-5-initial-product-run.html",
         "Topic 4: Initial Product Run",
         [(629, 648), (714, 734)],
         ["Prepare a pilot batch production checklist covering raw-material weighing, GMP hygiene, yield variance, and packaging seal checks.",
          "Calculate unit production cost and break-even volume for a 500-pack pilot batch of enriched sorghum flour."],
         [
             "Initial product runs validate equipment calibration, standard operating procedures, batch yield, and Hazard Analysis Critical Control Points (HACCP) before commercial scale-up.",
             "New products fail primarily due to inadequate market research, poor pricing, weak distribution, or inconsistent batch quality.",
         ],
         ["List five common causes of new food product failure in Kenya and state preventive quality-control measures.",
          "Explain the five stages of the consumer adoption process (awareness through adoption) and adopter categories."]),

        (5, "Market Sampling", "wiki_content/week-6-market-sampling.html",
         "Topic 5: Market Sampling",
         [],
         ["Plan a targeted in-store and clinic-based market-sampling exercise including consent, hygiene, and feedback scorecards."],
         [
             "Market segmentation (geographic, demographic, psychographic, behavioural) focuses sampling budgets on high-propensity buyer groups.",
             "Structured product trials and feedback analytics guide final flavour, pack-size, and price adjustments before national launch.",
         ],
         ["Compare four market segmentation bases using concrete Kenyan food and nutrition examples.",
          "Explain how quantitative and qualitative sampling feedback informs final pre-launch product refinement."]),

        (6, "Product Launch", "wiki_content/week-7-product-launch.html",
         "Topic 6: Product Launch",
         [(734, 841)],
         ["Draft a 30-day launch calendar integrating supermarket placement, price-tier selection, and digital launch promotion.",
          "Calculate cost-plus and break-even selling prices for a new packaged nutrition supplement."],
         [
             "Launch timing, promotional readiness, and appropriate pricing strategy (skimming, penetration, cost-plus, or value-based) determine early market traction.",
             "Post-launch evaluation tracks trial rate, repeat-purchase rate, stock-out incidents, and gross margin attainment.",
         ],
         ["Contrast market-skimming pricing with market-penetration pricing and state when each suits a new food product.",
          "Outline the six steps in setting a commercial product price and four factors influencing pricing decisions."]),

        (7, "Product Commercialization", "wiki_content/weeks-9-and-10-product-commercialisation.html",
         "Topic 7: Product Commercialization",
         [(841, 1011)],
         ["Map the complete distribution channel and cold-chain/warehousing requirements to commercialize a packaged food across three counties.",
          "Compile a regulatory checklist covering KEBS Diamond/Standardization Marks, County Public Health permits, and KRA eTIMS."],
         [
             "Full commercialization integrates production operations, financial cash-flow projections, regulatory clearance (KEBS, Public Health), and multi-tier distribution.",
             "Selecting direct, wholesale–retail, or intensive/selective distribution depends on product perishability, unit margin, and market coverage goals.",
         ],
         ["Compare intensive, selective, and exclusive distribution intensities with food-product examples.",
          "Explain four functions performed by wholesalers and retailers and three causes of distribution channel conflict."]),

        (8, "Marketing Management", "wiki_content/week-11-marketing-management.html",
         "Topic 8: Marketing Management",
         [(407, 433), (1011, 1163), (1178, 1234), (1309, 1352)],
         ["Develop a complete 7Ps marketing-mix and Integrated Marketing Communications plan for a locally fortified complementary food."],
         [
             "Marketing management coordinates the extended 7Ps (Product, Price, Place, Promotion, People, Process, Physical Evidence) to deliver superior customer value.",
             "Integrated Marketing Communications blend advertising, sales promotion, public relations, direct marketing, and service support consistently.",
         ],
         ["Explain each element of the extended 7Ps marketing mix for a clinical nutrition service or fortified food brand.",
          "Compare advertising, sales promotion, public relations, and direct marketing as promotional tools."]),

        (9, "Product Sales", "wiki_content/week-12-product-sales.html",
         "Topic 9: Product Sales",
         [(1163, 1178), (1234, 1309)],
         ["Role-play a B2B sales pitch of a nutritious food product to a supermarket buyer or boarding-school caterer, demonstrating objection handling.",
          "Draft a standard operating procedure for receiving, logging, and resolving customer product complaints."],
         [
             "Professional personal selling progresses systematically from prospecting and approach through demonstration, objection handling, closing, and after-sales follow-up.",
             "Responsive customer care and structured complaint resolution convert dissatisfied buyers into loyal repeat advocates.",
         ],
         ["Outline the seven stages of the personal selling process and explain three effective closing techniques.",
          "Explain the five professional steps for handling customer complaints regarding product quality or delivery delays."]),

        (10, "Emerging Issues and Trends in Product Development, Marketing and Sales",
         "wiki_content/week-13-emerging-issues-and-trends-in-product-development-marketing-and-sales.html",
         "Topic 10: Emerging Issues & Trends",
         [(1352, len(src_doc.paragraphs))],
         ["Audit two Kenyan food brands on e-commerce/WhatsApp social commerce and evaluate their packaging, pricing, trust badges, and digital customer care."],
         [
             "E-commerce, social-media commerce, AI personalization, clean-label transparency, and eco-friendly packaging are transforming food marketing in Kenya.",
             "Agile SMEs counter counterfeits, digital fraud, and price volatility through KEBS verification, direct customer databases, and value innovation.",
         ],
         ["Identify four emerging digital or sustainability trends reshaping food product development and marketing in Kenya.",
          "Discuss three operational challenges posed by e-commerce competition and counterfeits, proposing practical coping strategies."]),
    ]

    for num, title, href, h_lbl, docx_ranges, prac, summaries, rev_qs in TOPICS:
        objs, blocks = parse_pdms_week(pages[href])
        comp = subs[num].get("competence") or f"The trainee should have the ability to execute {title.lower()}"
        syl_objs = [o.capitalize() for o in subs[num].get("theory_objectives", [])]
        topic_opener(hb, num, title, comp, objs or syl_objs, header_label=h_lbl)

        seen_h2: set[str] = set()
        h2_cnt = render_week_blocks(hb, num, blocks, seen_h2)

        # Embed rich native DOCX textbook depth into the matching KNEC topic
        for p_start, p_end in docx_ranges:
            stream = extract_docx_slice(src_doc, p_start, p_end)
            h2_cnt = emit_docx_slice(hb, num, h2_cnt, stream, seen_h2, promote_h2=True)

        # Topic-specific visual diagrams & high-yield operational tables
        if num == 1:
            hb.add_figure(ASSETS_PDMS / "fig1_1_stage_gate_pd.png", "Figure 1.1: Eight-stage new product development and commercialization pipeline.", width_mm=155.0)
            hb.add_figure(ASSETS_PDMS / "fig1_2_product_life_cycle.png", "Figure 1.2: Product Life Cycle (PLC) showing sales volume and net profit across four stages.", width_mm=155.0)
        elif num == 4:
            hb.add_table_caption("Table 4.1: Pilot Production Quality Control & Break-Even Reference Checklist")
            hb.add_table(
                ["Control Dimension", "Operational Standard & Formula"],
                [
                    ["Batch Yield Variance", "Yield (%) = (Actual Salable Output Weight / Theoretical Input Weight) × 100; investigate losses > 2–3%."],
                    ["GMP & HACCP Verification", "Verify raw-material COA, calibrated scales, moisture/water activity, allergen segregation, metal/sieve check, and batch coding."],
                    ["Break-Even Volume", "Break-Even Units = Fixed Batch Setup Costs / (Unit Selling Price − Unit Variable Cost)."],
                ],
                col_widths_mm=[48, 122],
                font_size=8.0,
            )
        elif num == 6:
            hb.add_table_caption("Table 6.1: Four Core Pricing Strategy Quadrants (Price vs. Perceived Quality)")
            hb.add_table(
                ["Strategy", "Price / Quality Positioning", "Best Kenyan Food Market Fit"],
                [
                    ["Premium Pricing", "High Price / High Perceived Quality", "Organic specialty honey, clinical protein powders, fortified infant cereals with strong brand trust."],
                    ["Penetration Pricing", "Low Price / High Perceived Quality", "Rapidly gaining household trial and supermarket shelf velocity for new fortified flours."],
                    ["Skimming Pricing", "High Initial Price / Novelty Advantage", "First-to-market functional snacks or imported specialized medical nutrition formulas."],
                    ["Economy Pricing", "Low Price / Basic Functional Quality", "High-volume staple commodities targeting price-sensitive mass retail segments."],
                ],
                col_widths_mm=[38, 48, 84],
                font_size=7.9,
            )
        elif num == 7:
            hb.add_table_caption("Table 7.1: Kenyan Food Commercialization Regulatory Compliance Matrix")
            hb.add_table(
                ["Regulatory Body / Approval", "Mandate & Requirement Before Commercial Sale"],
                [
                    ["KEBS (Standardization / Diamond Mark)", "Compulsory product lab testing, KS EAS 38 compliant nutrition & allergen labelling, and factory GMP inspection."],
                    ["County Public Health & Single Business Permit", "Sanitary premises certificate, 6-monthly food-handler medicals, and county trade licence."],
                    ["KRA & BRS Registration", "Business incorporation, KRA PIN, Turnover/VAT compliance, and eTIMS electronic tax invoicing."],
                ],
                col_widths_mm=[54, 116],
                font_size=8.0,
            )
        elif num == 8:
            hb.add_figure(ASSETS_PDMS / "fig8_1_marketing_mix_7ps.png", "Figure 8.1: The extended 7Ps marketing mix centred on the target customer.", width_mm=150.0)
        elif num == 9:
            hb.add_table_caption("Table 9.1: Professional Customer Complaint Handling Protocol")
            hb.add_table(
                ["Stage", "Action Standard for Sales & Customer Care Staff"],
                [
                    ["1. Acknowledge Promptly & Listen", "Respond rapidly, remain calm, let the customer explain fully without interrupting, and ask clarifying questions respectfully."],
                    ["2. Express Empathy & Take Ownership", "Apologize sincerely for the inconvenience without shifting blame to factory staff or couriers."],
                    ["3. Investigate & Decide Fast", "Verify batch code, receipt, or delivery log immediately; authorize replacement, refund, or credit note promptly."],
                    ["4. Follow Up & Prevent Recurrence", "Confirm customer satisfaction within 48 hours and log root cause with production/logistics QA."],
                ],
                col_widths_mm=[48, 122],
                font_size=8.0,
            )

        hb.add_summary_box(summaries)
        practical_box(hb, prac)
        hb.add_review_box(rev_qs)

    # End Matter
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & Authoritative References", "")
    hb.add_h2("Common Abbreviations")
    hb.add_table(
        ["Abbreviation", "Full Term"],
        [
            ["B2B / B2C", "Business-to-Business / Business-to-Consumer"],
            ["CRM", "Customer Relationship Management"],
            ["GMP / HACCP", "Good Manufacturing Practice / Hazard Analysis Critical Control Point"],
            ["IMC", "Integrated Marketing Communications"],
            ["KEBS", "Kenya Bureau of Standards"],
            ["MDSS", "Marketing Decision Support System"],
            ["MSME / SME", "Micro, Small, and Medium Enterprise"],
            ["MVP", "Minimum Viable Product"],
            ["NPD", "New Product Development"],
            ["PLC", "Product Life Cycle"],
            ["R&D", "Research and Development"],
            ["ROI", "Return on Investment"],
            ["SKU", "Stock Keeping Unit"],
            ["STP", "Segmentation, Targeting, and Positioning"],
            ["USP", "Unique Selling Proposition"],
        ],
        col_widths_mm=[38, 132],
        font_size=8.0,
    )
    hb.add_h2("Glossary of Key Terms")
    hb.add_table(
        ["Term", "Definition"],
        [
            ["Commercialization", "Full-scale production, regulatory clearance, distribution, and national marketing launch of a validated product."],
            ["Marketing Mix (7Ps)", "Product, Price, Place, Promotion, People, Process, and Physical Evidence coordinated to satisfy target buyers."],
            ["Market Segmentation", "Dividing a heterogeneous market into distinct buyer subgroups with shared needs or purchasing behaviours."],
            ["Prototype", "An early functional formulation or sample built to test sensory quality, stability, and manufacturing feasibility."],
            ["Salesmanship", "Personal persuasion and relationship-building skills used to help buyers recognize value and complete purchases."],
        ],
        col_widths_mm=[42, 128],
        font_size=8.0,
    )
    hb.add_h2("Authoritative References & Curriculum Sources")
    for idx, r in enumerate([
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 43.3.0: Product Development, Marketing and Sales).",
        "Kotler, P., & Armstrong, G. Principles of Marketing (18th ed.). Harlow: Pearson Education.",
        "Earle, M., Earle, R., & Anderson, A. Food Product Development: Maximizing Success. Cambridge: Woodhead Publishing.",
        "Kenya Bureau of Standards (KEBS). KS EAS 38: Labelling of Prepackaged Foods — General Requirements.",
        "BrightPath Food Science & Marketing Lecture Series. Product Development, Marketing and Sales Complete Module.",
    ], 1):
        hb.add_numbered_raw(f"{idx}.", r)

    out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT_DEFAULT
    hb.save(out_path)
    print(f"SAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
