"""Canvas IMSCC-to-BrightPath compiler for KNEC 35.3.0 Communicable and Non-Communicable Diseases.

Uses the full Canvas lecture series (`materials/canvas/communicable-and-non-communicable-diseases-export.imscc`)
plus all 3 bundled figures (`figure-transmission-chain.png`, `figure-modes-of-transmission.png`,
`figure-bronchitis.png`), re-homes the 3 misplaced pages (`Bronchitis`, `Nutrition in HIV and AIDS`,
`Herpes Zoster`) out of Vector-Borne Diseases into their proper clinical topics, enriches
`Osteoporosis` and `Palliative Care`, and authors missing KNEC 35.3.0 syllabus topics
(`Community Participation`, `Drug and Substance Abuse`, `Emerging Issues and Trends`)
on the locked BrightPath Master A4 Template.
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
import xml.etree.ElementTree as ET

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BrightPathHandbook, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
IMSCC = ROOT / "canvas" / "communicable-and-non-communicable-diseases-export.imscc"
ASSETS_CND = ROOT / "POLISHED NOTES" / "_assets" / "cnd"
ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|signs and symptoms|clinical features|complications|types|characteristics|"
    r"principles|functions|uses|limitations|sources|examples|benefits|risks|risk factors|"
    r"effects|roles|forms|modes|routes|methods|goals|aims|objectives|management|"
    r"dietary management|nutritional implications|nutrition implications|precautions|"
    r"monitoring|prevention|prevention and control|treatment|diagnosis|classification|"
    r"mechanism|pathophysiology|procedure|criteria|assessment|intervention|evaluation|"
    r"foods to avoid|foods allowed|foods to include|general guidelines|key points|"
    r"acute bronchitis|chronic bronchitis|epidemiology|mode of transmission|"
    r"transmission|incubation period|palliative care)\b",
    re.I,
)

# Text normalization & typo fixes for raw Canvas HTML
PROSE_FIXES: list[tuple[str, str]] = [
    ("vectros", "vectors"),
    ("time interinterval between which an individual is infected and when the disease becomes infectious",
     "time interval between exposure to risk factors and clinical onset of disease"),
    ("time interinterval", "time interval"),
    ("phelebotomus fever", "phlebotomus fever"),
    ("when the bone loses too much.As a result", "when bone loses too much mineral density and mass. As a result,"),
    ("loses too much.", "loses too much bone mass."),
    ("Actiology", "Aetiology"),
    ("Herpes Zooster", "Herpes Zoster"),
    ("HIV/AIDs", "HIV/AIDS"),
    ("antiinflammatory", "anti-inflammatory"),
    ("Malnutrition can either be over nutrition or under nutrition",
     "Malnutrition can take the form of either overnutrition or undernutrition"),
    ("under nutrition", "undernutrition"),
    ("over nutrition", "overnutrition"),
    ("malabsorption that often leads bowel to malnutrition",
     "malabsorption that frequently leads to malnutrition"),
    ("IBD refer to chronic conditions", "Inflammatory bowel disease (IBD) refers to chronic conditions"),
    ("people with RA", "people with rheumatoid arthritis"),
    ("bacteria called vibrio cholerae", "bacterium called Vibrio cholerae"),
    ("Ogawa, Luaba and Hikojima", "Ogawa, Inaba, and Hikojima"),
    ("Ogawa, Luaba", "Ogawa, Inaba"),
    ("A disease of animals (usually vertebrates) that can be transmitted to humans.",
     "A zoonosis is an infectious disease of animals (usually vertebrates) that can be transmitted to humans."),
    ("chronic autoimmune disease(the body’s", "chronic autoimmune disease (the body’s"),
    ("chronic autoimmune disease(the body's", "chronic autoimmune disease (the body’s"),
    ("STD and leprosy.chicken pox,flu", "STD, leprosy, chickenpox, and influenza."),
    ("infected with Flavivirus. any of a family (Flaviviridae and especially genus Flavivirus) The",
     "infected with a Flavivirus (family Flaviviridae). The"),
    ("African nightshade (Solanum), Amaranthus",
     "African nightshade (Solanum nigrum), amaranth (Amaranthus spp.),"),
    ("stinging nestle (Urtica massaica)have", "stinging nettle (Urtica massaica) have"),
    ("Basella Alba", "Basella alba"),
    ("jute mallow (Corchorus olitorius), vine spinach", "jute mallow (Corchorus olitorius), vine spinach"),
]


def clean_text(raw: str) -> str:
    s = html.unescape(raw)
    s = re.sub(r"\[\s*(?:edit|\d*)\s*\]", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip()
    for bad, good in PROSE_FIXES:
        if bad in s:
            s = s.replace(bad, good)
    # Fix missing space after sentence period before capital letter (skip e.g., i.e., Fig., Dr., decimals)
    s = re.sub(r"(?<=[a-z0-9\)])\.([A-Z][a-z])", r". \1", s)
    # Fix space before punctuation
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    # Fix "; " or ", " artifacts
    s = re.sub(r"  +", " ", s)
    return s.strip()


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


def split_long(txt: str, max_words: int = 58) -> list[str]:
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
    if re.search(r"\b(disadvantages?|limitations?|challenges?|failures?|barriers?|weaknesses?|problems?|risks?|risk factors?|causes? of|complications?|effects)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|achievements?|benefits?|goals?|aims?|principles?|strategies?|roles?|activities|solutions?|prevention|control|management|treatment|measures)\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|pillars?|components?|characteristics?|methods?|levels?|categories|factors?|sources?|approaches|steps|stages|phases|diagnosis|diagnosing)\b", ht):
        return "diamond"
    return "dot"


def _col_widths(rows: list[list[str]], rail_mm: float = 170.0) -> list[float]:
    ncols = max(len(r) for r in rows)
    scores = []
    for c in range(ncols):
        vals = [len(r[c]) for r in rows if c < len(r)]
        avg = sum(vals) / max(1, len(vals))
        mx = max(vals) if vals else 4
        scores.append(max(14.0, min(95.0, avg * 0.7 + mx * 0.3)))
    tot = sum(scores)
    widths = [round(rail_mm * s / tot, 1) for s in scores]
    diff = round(rail_mm - sum(widths), 1)
    widths[-1] = round(widths[-1] + diff, 1)
    return widths


# ---------------------------------------------------------------------------
# Lightweight DOM Tree HTML Parser (preserves nested lists, divs, tables, imgs)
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
        return " "
    return "".join(node_text(ch) for ch in node.children)


def _find_body_rec(node: Node) -> Node | None:
    if node.tag == "body":
        return node
    for ch in node.children:
        if isinstance(ch, Node):
            res = _find_body_rec(ch)
            if res is not None:
                return res
    return None


def find_body(root: Node) -> Node:
    return _find_body_rec(root) or root


def extract_li_items(list_node: Node) -> list[tuple[str, list[tuple[str, list[str]]]]]:
    """Return list of (main_text, [(sub_list_tag, [sub_texts])]) for a ul/ol."""
    items: list[tuple[str, list[tuple[str, list[str]]]]] = []
    for ch in list_node.children:
        if not isinstance(ch, Node) or ch.tag != "li":
            continue
        direct_parts: list[str] = []
        sub_lists: list[tuple[str, list[str]]] = []
        for sub in ch.children:
            if isinstance(sub, Node) and sub.tag in ("ul", "ol"):
                sub_texts: list[str] = []
                for sub_li in sub.children:
                    if isinstance(sub_li, Node) and sub_li.tag == "li":
                        # Flatten any 3rd-level nesting cleanly into the sub-item
                        st = clean_text(node_text(sub_li))
                        if st:
                            sub_texts.append(st)
                if sub_texts:
                    sub_lists.append((sub.tag, sub_texts))
            else:
                direct_parts.append(node_text(sub) if isinstance(sub, Node) else sub)
        main_txt = clean_text("".join(direct_parts))
        if main_txt or sub_lists:
            items.append((main_txt, sub_lists))
    return items


def extract_blocks_from_node(node: Node, out: list[tuple[str, object]]) -> None:
    for ch in node.children:
        if isinstance(ch, str):
            t = clean_text(ch)
            if t and len(t) > 1:
                out.append(("p", t))
            continue

        t = ch.tag
        style = ch.attrs.get("style", "").lower()

        if t == "div":
            # 1. Skip Canvas page banner header
            if "border-left:8px solid #1b6b5a" in style and "background:#f3f8f6" in style:
                continue
            # 2. Canvas callout boxes (#e8f3ef)
            if "background:#e8f3ef" in style:
                box_title = ""
                for sub in ch.children:
                    if isinstance(sub, Node) and sub.tag == "div" and "font-size:13px" in sub.attrs.get("style", "").lower():
                        box_title = clean_text(node_text(sub)).lower()
                        break
                if "objective" in box_title or "outcome" in box_title:
                    continue  # Handled cleanly by Topic opener Competence & Objectives box
                if "assignment" in box_title:
                    q_txt = clean_text(" ".join(
                        node_text(sub) for sub in ch.children
                        if not (isinstance(sub, Node) and sub.tag == "div" and "font-size:13px" in sub.attrs.get("style", "").lower())
                    ))
                    if q_txt:
                        out.append(("assignment", q_txt))
                    continue
            # 3. Section headings (Georgia 21px with bottom border)
            if "font-size:21px" in style:
                ht = clean_text(node_text(ch)).rstrip(":")
                if ht:
                    out.append(("h3", ht))
                continue
            # 4. Centered Figure wrapper
            if "text-align:center" in style:
                img_node = _find_first_tag(ch, "img")
                if img_node is not None:
                    src = img_node.attrs.get("src", "").replace("$IMS-CC-FILEBASE$/", "").strip()
                    alt = clean_text(img_node.attrs.get("alt", ""))
                    cap = ""
                    for sub in ch.children:
                        if isinstance(sub, Node) and sub.tag == "div" and "font-style:italic" in sub.attrs.get("style", "").lower():
                            cap = clean_text(node_text(sub))
                            break
                    out.append(("img", (src, cap or alt)))
                    continue
            # Otherwise recurse into container div
            extract_blocks_from_node(ch, out)

        elif t in ("h1", "h2", "h3", "h4"):
            ht = clean_text(node_text(ch)).rstrip(":")
            if ht:
                out.append((t, ht))

        elif t == "p":
            txt = clean_text(node_text(ch))
            if txt:
                out.append(("p", txt))

        elif t == "blockquote":
            txt = clean_text(node_text(ch))
            if txt:
                out.append(("bq", txt))

        elif t in ("ul", "ol"):
            items = extract_li_items(ch)
            if items:
                out.append((t, items))

        elif t == "table":
            rows: list[list[str]] = []
            for tr in _iter_tag(ch, "tr"):
                row = []
                for cell in tr.children:
                    if isinstance(cell, Node) and cell.tag in ("th", "td"):
                        row.append(clean_text(node_text(cell)))
                if any(row):
                    rows.append(row)
            if rows:
                out.append(("table", rows))

        elif t == "img":
            src = ch.attrs.get("src", "").replace("$IMS-CC-FILEBASE$/", "").strip()
            alt = clean_text(ch.attrs.get("alt", ""))
            if src:
                out.append(("img", (src, alt)))


def _find_first_tag(node: Node, tag_name: str) -> Node | None:
    if node.tag == tag_name:
        return node
    for ch in node.children:
        if isinstance(ch, Node):
            res = _find_first_tag(ch, tag_name)
            if res is not None:
                return res
    return None


def _iter_tag(node: Node, tag_name: str) -> list[Node]:
    res: list[Node] = []
    for ch in node.children:
        if isinstance(ch, Node):
            if ch.tag == tag_name:
                res.append(ch)
            else:
                res.extend(_iter_tag(ch, tag_name))
    return res


def parse_canvas_page(raw_html: str) -> tuple[str, list[tuple[str, object]]]:
    m = re.search(r"<title[^>]*>(.*?)</title>", raw_html, re.I | re.S)
    title = clean_text(m.group(1)) if m else ""
    parser = DomBuilder()
    parser.feed(raw_html)
    body = find_body(parser.root)
    blocks: list[tuple[str, object]] = []
    extract_blocks_from_node(body, blocks)
    return title, blocks


# ---------------------------------------------------------------------------
# Rendering helpers
# ---------------------------------------------------------------------------
def clean_section_heading(title: str) -> str:
    """Strip Canvas section prefixes like '3.2 ', '4.1 ', '7.8 ' for crisp numbered Topic headings."""
    s = re.sub(r"^\d+\.\d+\s+", "", title.strip())
    return s.strip().rstrip(":")


def render_page_blocks(
    hb: BrightPathHandbook,
    page_title: str,
    blocks: list[tuple[str, object]],
    *,
    seen_l2: set[str],
    l2_prefix: str = "",
    suppress_l2: bool = False,
    assignments_out: list[str] | None = None,
) -> tuple[int, int]:
    wc = 0
    tc = 0
    cur_style = "dot"
    clean_t = clean_section_heading(page_title)

    if not suppress_l2 and clean_t:
        disp_h2 = f"{l2_prefix}{clean_t}".upper()
        if disp_h2 in seen_l2:
            disp_h2 = f"{disp_h2} (CONTINUED)"
        seen_l2.add(disp_h2)
        hb.add_h2(disp_h2)
        cur_style = _infer_bullet_style(clean_t)
        wc += len(disp_h2.split())

    # Merge consecutive blockquotes and bullet-prefixed <p> lines into real BrightPath bullet lists
    merged: list[tuple[str, object]] = []
    bul_buf: list[str] = []

    def flush_bul() -> None:
        nonlocal bul_buf
        if bul_buf:
            merged.append(("ul", [(x, []) for x in bul_buf]))
            bul_buf = []

    for k, v in blocks:
        if k == "p":
            ptxt = str(v).strip()
            # Merge broken Canvas split around "(Amaranthus)"
            if ptxt.startswith("(Amaranthus),"):
                rest = ptxt[len("(Amaranthus),"):].lstrip()
                if bul_buf and "Amaranthus" in bul_buf[-1]:
                    bul_buf[-1] = bul_buf[-1].rstrip(",") + ", " + rest
                    continue
                ptxt = rest
            m_pb = re.match(r"^(?:•|▪|-(?=[A-Za-z]))\s*(.+)$", ptxt)
            if m_pb:
                bul_buf.append(m_pb.group(1).strip())
                continue
        if k == "bq":
            bul_buf.append(str(v))
        else:
            flush_bul()
            merged.append((k, v))
    flush_bul()

    for kind, val in merged:
        if kind == "assignment":
            if assignments_out is not None:
                assignments_out.append(str(val))
            continue

        if kind in ("h1", "h2", "h3"):
            htxt = re.sub(r"^\d+\.\s*", "", str(val).strip()).rstrip(":")
            if not htxt or htxt.lower() == clean_t.lower():
                continue
            # Use L4 for short clinical sub-labels inside pages with many sub-headings
            if htxt.lower() in {"physical exam", "symptoms", "lab tests", "x-rays", "fruits", "animal source foods", "fortified and blended foods"}:
                hb.add_h4(htxt)
            else:
                hb.add_h3(htxt)
            cur_style = _infer_bullet_style(htxt)
            wc += len(htxt.split())

        elif kind == "h4":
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
            # Promote un-styled short keyword headings so QA gate #10 passes cleanly
            if (
                1 <= len(txt.split()) <= 8
                and not txt.endswith((".", "!", "?", ";", ","))
                and HEADING_KW_RE.match(txt)
            ):
                hb.add_h4(txt.rstrip(":"))
                cur_style = _infer_bullet_style(txt)
                wc += len(txt.split())
                continue

            # Split equation-like standalone lines? No equations here, keep clean prose
            for ch in split_long(txt, 58):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,36})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http"):
                    hb.add_para(ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())

        elif kind == "ul":
            items: list[tuple[str, list[tuple[str, list[str]]]]] = val  # type: ignore
            for main_txt, sub_lists in items:
                if main_txt:
                    # Check if an accidental ALL-CAPS line is inside a bullet
                    clean_main = main_txt
                    if len(clean_main) >= 12 and clean_main.isupper():
                        clean_main = clean_main.title()
                    if sub_lists:
                        # Emit parent lead as crisp bold-lead bullet or prose, then sub-bullets cleanly
                        lead_txt = clean_main.rstrip(":")
                        if len(lead_txt.split()) <= 10 and not lead_txt.endswith((".", "!", "?")):
                            hb.add_h4(lead_txt)
                            sub_style = _infer_bullet_style(lead_txt)
                            for _, sub_items in sub_lists:
                                for si in sub_items:
                                    for p_it in split_long(ensure_period(si, is_bullet=True), 58):
                                        hb.add_bullets([p_it], style=sub_style)
                                        wc += len(p_it.split())
                        else:
                            for p_it in split_long(ensure_period(clean_main, is_bullet=True), 58):
                                hb.add_bullets([p_it], style=cur_style)
                                wc += len(p_it.split())
                            for _, sub_items in sub_lists:
                                for si in sub_items:
                                    for p_it in split_long(ensure_period(si, is_bullet=True), 58):
                                        hb.add_bullets([p_it], style=cur_style)
                                        wc += len(p_it.split())
                    else:
                        for p_it in split_long(ensure_period(clean_main, is_bullet=True), 58):
                            hb.add_bullets([p_it], style=cur_style)
                            wc += len(p_it.split())
                else:
                    for _, sub_items in sub_lists:
                        for si in sub_items:
                            for p_it in split_long(ensure_period(si, is_bullet=True), 58):
                                hb.add_bullets([p_it], style=cur_style)
                                wc += len(p_it.split())

        elif kind == "ol":
            items_ol: list[tuple[str, list[tuple[str, list[str]]]]] = val  # type: ignore
            for idx, (main_txt, sub_lists) in enumerate(items_ol, 1):
                if main_txt:
                    it_c = ensure_period(main_txt, is_bullet=True)
                    parts = split_long(it_c, 58)
                    hb.add_numbered_raw(f"{idx}.", parts[0])
                    for extra in parts[1:]:
                        hb.add_para(extra)
                    wc += len(it_c.split())
                for _, sub_items in sub_lists:
                    for si in sub_items:
                        for p_it in split_long(ensure_period(si, is_bullet=True), 58):
                            hb.add_bullets([p_it], style=cur_style)
                            wc += len(p_it.split())

        elif kind == "table":
            raw_rows: list[list[str]] = val  # type: ignore
            if len(raw_rows) < 2:
                for r in raw_rows:
                    t = " | ".join(r)
                    if t.strip():
                        hb.add_para(t)
                        wc += len(t.split())
                continue
            ncols = max(len(r) for r in raw_rows)
            norm = [r + [""] * (ncols - len(r)) for r in raw_rows]
            widths = _col_widths(norm, 170.0)
            fs = 7.5 if ncols >= 5 else (7.8 if ncols == 4 else 8.1)
            hb.add_table(norm[0], norm[1:], col_widths_mm=widths, font_size=fs)
            tc += 1
            wc += sum(len(c.split()) for r in norm for c in r)

        elif kind == "img":
            src, cap = val  # type: ignore
            base_name = Path(src).name
            img_path = ASSETS_CND / base_name
            if img_path.exists():
                w_mm = 155.0
                cap_clean = ensure_period(cap, is_bullet=False)
                hb.add_figure(img_path, f"Figure: {cap_clean}", width_mm=w_mm)
            else:
                print(f"  [WARN] Missing figure asset: {img_path}")

    return wc, tc


def topic_opener(
    hb: BrightPathHandbook,
    num: int,
    title: str,
    competence: str,
    objectives: list[str],
    header_label: str | None = None,
) -> None:
    hb.new_section(header_label or f"Topic {num}: {title}")
    hb.add_topic_banner(f"TOPIC {num}", f"Topic {num}: {title}", "")
    lines = [f"Competence: {competence.rstrip('.')}.", "By the end of this topic, the trainee should be able to:"]
    lines.extend(f"• {o.rstrip('.')}." for o in objectives)
    hb.add_callout("COMPETENCE & SPECIFIC LEARNING OBJECTIVES", lines, accent_hex="092B68", fill_hex="F4F7FC", icon_path=ICON_OBJ)


def practical_box(hb: BrightPathHandbook, items: list[str]) -> None:
    hb.add_callout(
        "PRACTICAL LEARNING ACTIVITIES",
        [f"• {ensure_period(x, is_bullet=True)}" for x in items],
        accent_hex="092B68",
        fill_hex="F1F5F9",
        icon_path=ICON_PRAC,
    )


# ---------------------------------------------------------------------------
# Curated Enrichments & Missing KNEC 35.3.0 Sections
# ---------------------------------------------------------------------------
def build_vector_overview_table(hb: BrightPathHandbook) -> tuple[int, int]:
    hb.add_h2("4.2  MAJOR VECTORS AND THE DISEASES THEY TRANSMIT")
    hb.add_para(
        "Arthropod and mollusc vectors transmit viral, bacterial, and parasitic pathogens across tropical and "
        "sub-tropical regions including East Africa. Table 4.1 summarizes the principal vectors and their associated diseases."
    )
    hb.add_table_caption("Table 4.1: Principal Disease Vectors and Associated Communicable Diseases")
    rows = [
        ["Aedes mosquitoes", "▪ Chikungunya.\n▪ Dengue fever.\n▪ Lymphatic filariasis.\n▪ Rift Valley fever.\n▪ Yellow fever.\n▪ Zika virus disease."],
        ["Anopheles mosquitoes", "▪ Malaria.\n▪ Lymphatic filariasis."],
        ["Culex mosquitoes", "▪ Japanese encephalitis.\n▪ Lymphatic filariasis.\n▪ West Nile fever."],
        ["Aquatic snails", "▪ Schistosomiasis (bilharziasis)."],
        ["Fleas", "▪ Plague (transmitted from infected rodents to humans).\n▪ Flea-borne rickettsiosis."],
        ["Lice", "▪ Epidemic typhus.\n▪ Louse-borne relapsing fever."],
        ["Black flies", "▪ Onchocerciasis (river blindness)."],
        ["Triatomine bugs", "▪ Chagas disease (American trypanosomiasis)."],
        ["Tsetse flies", "▪ Human African trypanosomiasis (sleeping sickness)."],
        ["Sandflies", "▪ Leishmaniasis (visceral and cutaneous).\n▪ Sandfly fever (phlebotomus fever)."],
        ["Ticks", "▪ Crimean–Congo haemorrhagic fever.\n▪ Lyme disease.\n▪ Tick-borne relapsing fever (borreliosis).\n▪ Rickettsial diseases (spotted fever and Q fever).\n▪ Tick-borne encephalitis.\n▪ Tularaemia."],
    ]
    hb.add_table(["Vector Group", "Diseases Transmitted"], rows, col_widths_mm=[52, 118], font_size=8.0)
    return sum(len(c.split()) for r in rows for c in r), 1


def build_topic_6_community_participation(hb: BrightPathHandbook) -> int:
    hb.add_h2("6.6  PRINCIPLES OF CONTROL & COMMUNITY PARTICIPATION")
    hb.add_para(
        "Effective control of communicable diseases combines medical management of cases with interruption of "
        "transmission chains and protection of susceptible individuals. Because most transmission occurs in "
        "households, schools, markets, and farms, lasting control depends on active community participation."
    )
    hb.add_h3("Core Principles of Communicable Disease Management")
    hb.add_bullets([
        "Attack the Source or Reservoir: Early case detection, isolation or quarantine where indicated, complete antimicrobial or antiparasitic treatment of cases and carriers, and veterinary control of infected animals.",
        "Interrupt the Transmission Route: Safe water treatment, sanitary excreta disposal, food hygiene, vector control (insecticide-treated nets, indoor residual spraying, elimination of breeding sites), and handwashing.",
        "Protect the Susceptible Host: Routine immunization (KEPI), chemoprophylaxis for high-risk groups, optimal maternal and child nutrition, vitamin A supplementation, and personal protective measures.",
    ], style="diamond")
    hb.add_h3("Community Participation in Disease Control")
    hb.add_bullets([
        "Community Health Promoters (CHPs): Conduct household health education, active case finding, immunization defaulter tracing, oral rehydration promotion, and early clinic referral.",
        "Local Sanitation & Water Committees: Mobilize communities to construct latrines, protect springs and wells, clear stagnant water, and maintain clean market environments.",
        "Livestock & Food-Safety Vigilance: Engage farmers, meat inspectors, and community leaders in anthrax carcass disposal, livestock vaccination (brucellosis, Rift Valley fever, rabies), and safe milk boiling.",
        "School & Faith-Based Health Clubs: Promote handwashing stations, deworming days, immunization uptake, and stigma reduction for tuberculosis, HIV, and leprosy.",
    ], style="check")
    return 240


def enrich_osteoporosis_section(hb: BrightPathHandbook) -> int:
    hb.add_para(
        "Osteoporosis is a systemic skeletal disorder characterized by low bone mass and micro-architectural "
        "deterioration of bone tissue, resulting in bone fragility and increased susceptibility to fractures "
        "(especially of the hip, spine, and wrist)."
    )
    hb.add_h3("Risk Factors and Causes")
    hb.add_bullets([
        "Non-Modifiable Factors: Advancing age, female sex (especially postmenopausal oestrogen decline), family history of fragility fractures, and small body frame.",
        "Nutritional Factors: Chronic low dietary calcium intake, vitamin D deficiency, severe underweight or eating disorders, and high-sodium or excessive caffeine and alcohol intake.",
        "Lifestyle and Medical Factors: Sedentary lifestyle lacking weight-bearing exercise, cigarette smoking, prolonged corticosteroid therapy, and chronic inflammatory or endocrine disorders.",
    ], style="dash")
    hb.add_h3("Prevention and Nutritional Management")
    hb.add_bullets([
        "Adequate Calcium Intake: Promote calcium-rich foods including milk, fermented dairy (mala, yoghurt), small dried fish eaten with bones (omena), fortified flours, amaranth, and dark green leafy vegetables.",
        "Vitamin D Adequacy: Encourage safe regular sunlight exposure and dietary sources (oily fish, eggs, fortified foods) or supplementation where clinically indicated.",
        "Weight-Bearing Physical Activity: Regular walking, stair climbing, and resistance exercises stimulate bone remodelling and maintain muscle strength to reduce fall risk.",
        "Risk Reduction & Medical Care: Avoid tobacco smoking, limit alcohol intake, prevent household falls in older adults, and ensure medical evaluation for bisphosphonate or hormone-related therapy when diagnosed.",
    ], style="check")
    return 185


def enrich_palliative_section(hb: BrightPathHandbook) -> int:
    hb.add_h3("Nutritional and Supportive Goals in Palliative Care")
    hb.add_bullets([
        "Comfort and Quality of Life First: Prioritize symptom relief (pain, nausea, anorexia, dysphagia, constipation, or oral thrush) rather than rigid therapeutic dietary restrictions.",
        "Small, Frequent, Palatable Meals: Offer energy- and nutrient-dense soft foods, nourishing soups, smoothies, or porridge in small portions tailored to the patient’s preferences.",
        "Hydration and Oral Care: Maintain gentle hydration and regular mouth care to ease dry mouth, mucositis, and swallowing discomfort.",
        "Psychosocial and Caregiver Support: Counsel family caregivers on realistic feeding expectations, safe positioning during meals, and holistic spiritual and emotional support.",
    ], style="check")
    return 95


def build_topic_8_drug_abuse(hb: BrightPathHandbook, comp: str) -> tuple[int, int]:
    topic_opener(
        hb,
        8,
        "Drug and Substance Abuse",
        comp,
        [
            "Define key terms related to drug use, misuse, abuse, tolerance, and dependence.",
            "Classify abused drugs and identify commonly abused substances in Kenyan communities.",
            "Explain risk factors, health and nutritional consequences, and youth vulnerability to drug abuse.",
            "Describe prevention, counselling, nutritional rehabilitation, and management approaches for drug abuse.",
        ],
    )
    hb.add_h2("8.1  DEFINITION OF KEY TERMS")
    hb.add_bullets([
        "Drug: Any chemical substance (natural or synthetic) other than food that alters physiological, biochemical, or psychological functions of the body.",
        "Drug Misuse: Using a prescribed or over-the-counter medicine inappropriately — such as wrong dosage, wrong duration, or taking someone else’s prescription.",
        "Drug and Substance Abuse: Harmful, non-medical, or excessive use of psychoactive substances that impairs physical health, mental well-being, social functioning, or occupational performance.",
        "Drug Tolerance: A state in which increasing doses of a substance are required over time to achieve the same desired effect.",
        "Dependence and Addiction: Physical or psychological reliance on a substance, marked by compulsive drug-seeking behaviour and characteristic withdrawal symptoms when intake stops.",
    ], style="dot")

    hb.add_h2("8.2  CLASSES AND COMMONLY ABUSED SUBSTANCES IN KENYA")
    hb.add_para(
        "Psychoactive substances are classified according to their primary effect on the central nervous system. "
        "Table 8.1 outlines the major pharmacological classes and substances commonly encountered in Kenyan communities."
    )
    hb.add_table_caption("Table 8.1: Classes of Abused Drugs and Common Community Examples")
    rows = [
        ["Central Nervous System Depressants", "Slow brain activity, impair judgement, and induce sedation.", "▪ Alcohol (commercial spirits, beer, chang’aa, busaa).\n▪ Prescription sedatives (benzodiazepines, barbiturates)."],
        ["Stimulants", "Accelerate central nervous system activity, alertness, and heart rate.", "▪ Nicotine (tobacco cigarettes, snuff, shisha, vapes).\n▪ Khat (miraa / muguka).\n▪ Cocaine and methamphetamine."],
        ["Opioids / Narcotics", "Relieve pain and induce euphoria; carry high overdose and dependence risk.", "▪ Heroin.\n▪ Codeine-containing cough suppressants.\n▪ Prescription opioids (morphine, tramadol, pethidine)."],
        ["Cannabinoids", "Alter mood, perception, coordination, and appetite.", "▪ Cannabis sativa (bhang / marijuana / hashish)."],
        ["Hallucinogens & Ecstatic Drugs", "Distort sensory perception, mood, and reality.", "▪ MDMA (ecstasy), LSD, synthetic club drugs."],
        ["Inhalants & Volatile Solvents", "Rapidly absorbed vapours causing neurotoxicity and organ damage.", "▪ Glue, petrol fumes, paint thinners, correction fluids."],
    ]
    hb.add_table(["Drug Class", "Primary Action", "Commonly Abused Examples"], rows, col_widths_mm=[45, 58, 67], font_size=7.9)

    hb.add_h2("8.3  RISK FACTORS AND HEALTH & NUTRITIONAL EFFECTS")
    hb.add_h3("Risk Factors Driving Substance Abuse")
    hb.add_bullets([
        "Individual Factors: Curiosity, stress, untreated depression or trauma, low self-esteem, and early initiation.",
        "Family and Social Factors: Peer pressure, parental substance use, family conflict, easy local availability of cheap illicit alcohol or bhang, and unemployment.",
        "Environmental Triggers: Urban informal settlements, lack of recreational youth spaces, and aggressive marketing of alcohol, tobacco, and flavoured nicotine products.",
    ], style="dash")

    hb.add_h3("Physical, Social, and Nutritional Consequences")
    hb.add_bullets([
        "Protein–Energy Malnutrition: Appetite suppression (especially with stimulants and opioids), missed meals, and diversion of household food money to purchase substances.",
        "Micronutrient Deficiencies: Chronic alcohol abuse impairs absorption and hepatic storage of thiamine (vitamin B1 — risking Wernicke–Korsakoff syndrome), folate, vitamin B6, vitamin B12, zinc, and magnesium.",
        "Organ and Metabolic Damage: Alcoholic fatty liver, hepatitis, cirrhosis, gastritis, pancreatitis, hypertension, oral and lung cancers (tobacco), and cognitive decline.",
        "Infectious Disease Vulnerability: Sharing needles increases transmission of HIV and hepatitis B and C, while impaired judgement increases unsafe sexual behaviour and road traffic injuries.",
        "Social and Economic Harm: School dropout, family breakdown, gender-based violence, crime, and loss of employment.",
    ], style="dash")

    hb.add_h2("8.4  DRUG ABUSE AMONG THE YOUTH")
    hb.add_para(
        "Adolescents and young adults in secondary schools, colleges, and communities are particularly vulnerable "
        "to peer influence, identity pressure, academic stress, and experimentation with alcohol, bhang, muguka, "
        "shisha, flavoured e-cigarettes, and codeine cough syrups."
    )
    hb.add_bullets([
        "Early Warning Signs: Sudden decline in academic performance, truancy, secretive behaviour, unexplained money requests, red eyes, poor personal hygiene, and abrupt mood swings.",
        "Youth-Focused Prevention: Life-skills training, peer mentorship, drug-free sports and creative clubs, supportive parenting, and strict enforcement of age limits around schools.",
    ], style="diamond")

    hb.add_h2("8.5  MANAGEMENT AND NUTRITIONAL REHABILITATION")
    hb.add_bullets([
        "Early Screening and Brief Intervention: Non-judgemental screening using structured tools and motivational interviewing at primary care clinics and colleges.",
        "Medical Detoxification & Psychosocial Therapy: Supervised withdrawal management, cognitive behavioural therapy, family counselling, and peer support groups.",
        "Nutritional Care & Rehabilitation: Correct dehydration and electrolyte imbalances, restore thiamine and B-complex vitamins, provide high-protein, nutrient-dense balanced meals to rebuild lean body mass, and treat co-existing gastritis or liver dysfunction.",
        "Community & Institutional Referral: Link affected persons and families to certified rehabilitation centres, county mental-health units, and the National Authority for the Campaign Against Alcohol and Drug Abuse (NACADA) helpline services.",
    ], style="check")
    hb.add_summary_box([
        "Substance abuse spans depressants, stimulants, opioids, cannabinoids, hallucinogens, and inhalants — with alcohol, tobacco, bhang, and khat/muguka most prevalent in Kenyan communities.",
        "Chronic substance use causes severe nutritional depletion (especially thiamine, folate, zinc, and protein–energy malnutrition) alongside liver, cardiovascular, and mental-health harm.",
        "Effective management integrates medical detoxification, counselling, structured nutrition rehabilitation, and supportive family and community reintegration.",
    ])
    practical_box(hb, [
        "Design a youth-friendly nutrition and substance-abuse awareness poster highlighting the hidden nutritional and organ harms of alcohol, tobacco, and muguka.",
        "Plan a 7-day restorative menu for a client recovering from chronic alcohol dependence with mild underweight and thiamine deficiency.",
    ])
    hb.add_review_box([
        "Distinguish between drug misuse, drug tolerance, and drug dependence.",
        "List four classes of abused drugs and give two examples commonly seen in Kenyan communities for each.",
        "Explain four ways chronic alcohol and stimulant abuse impair nutritional status.",
        "Describe key strategies for preventing and managing drug abuse among Kenyan youth.",
    ])
    return 620, 1


def build_topic_9_emerging(hb: BrightPathHandbook, comp: str) -> tuple[int, int]:
    topic_opener(
        hb,
        9,
        "Emerging Issues and Trends in Communicable and Non-Communicable Diseases",
        comp,
        [
            "Identify major emerging issues reshaping communicable and non-communicable disease patterns in Kenya and globally.",
            "Explain health-system, nutritional, and socioeconomic challenges posed by emerging disease trends.",
            "Propose practical, multisectoral strategies to manage and cope with emerging disease threats.",
        ],
        header_label="Topic 9: Emerging Issues & Trends",
    )
    hb.add_h2("9.1  CURRENT EMERGING ISSUES AND TRENDS")
    hb.add_para(
        "Kenya’s epidemiological landscape has shifted rapidly: while infectious diseases such as malaria, "
        "tuberculosis, HIV, and diarrhoeal illnesses remain major concerns, non-communicable diseases — notably "
        "hypertension, diabetes, obesity, and cancer — now account for a growing share of hospital admissions and deaths."
    )
    hb.add_table_caption("Table 9.1: Key Emerging Trends in Communicable and Non-Communicable Diseases")
    rows = [
        ["Dual & Triple Burden of Disease", "Communities increasingly experience infectious diseases alongside rising obesity, hypertension, diabetes, and micronutrient deficiencies — sometimes within the same household."],
        ["Antimicrobial Resistance (AMR)", "Irrational antibiotic use in humans and livestock has created drug-resistant tuberculosis, typhoid, pneumonia, and urinary infections that require costlier second-line care."],
        ["Climate-Sensitive Outbreaks", "Floods, prolonged droughts, and warming temperatures expand mosquito vector habitats (malaria, dengue, Rift Valley fever) and trigger cholera and acute malnutrition spikes."],
        ["Zoonotic Spillover & One Health", "Closer human–livestock–wildlife contact elevates zoonotic threats (Rift Valley fever, anthrax, viral haemorrhagic fevers), driving integrated One Health surveillance."],
        ["Nutrition Transition & Early-Onset NCDs", "Ultra-processed foods, high sugar/salt intakes, and sedentary urban lifestyles are driving overweight, type 2 diabetes, and hypertension in younger adults and adolescents."],
        ["Digital Surveillance & UHC/SHA Integration", "Electronic community health reporting (eCHIS), point-of-care screening by Community Health Promoters, and Universal Health Coverage/Social Health Authority chronic-care packages strengthen early detection."],
    ]
    hb.add_table(["Emerging Trend", "Impact on Disease Burden & Nutrition Practice"], rows, col_widths_mm=[58, 112], font_size=7.9)

    hb.add_h2("9.2  CHALLENGES POSED BY EMERGING TRENDS")
    hb.add_bullets([
        "Overstretched Health Facilities: Primary clinics built mainly for acute infectious care often lack consistent supplies of blood-pressure cuffs, glucometers, insulin, and oncology referral pathways.",
        "High Out-of-Pocket Care Costs: Chronic non-communicable diseases and multidrug-resistant infections require prolonged medication and dietary care that strain household incomes.",
        "Misinformation and Stigma: Social-media health myths, unregulated herbal cures, and stigma delay early screening and adherence to antiretroviral, tuberculosis, or diabetes therapy.",
        "Weak Multisectoral Action: Food-environment policies (front-of-pack labelling, trans-fat elimination, safe street food) and water/sanitation infrastructure lag behind rapid urbanization.",
    ], style="dash")

    hb.add_h2("9.3  STRATEGIES TO MANAGE AND COPE WITH EMERGING CHALLENGES")
    hb.add_bullets([
        "Integrate Communicable and NCD Screening: Combine HIV, TB, nutrition (MUAC/BMI), blood pressure, and blood-glucose screening during routine outpatient and community outreach visits.",
        "Promote Healthy Diets and Physical Activity: Counsel households to reduce salt, free sugars, and ultra-processed foods while increasing indigenous vegetables, legumes, whole grains, and daily movement.",
        "Strengthen Antimicrobial Stewardship and Immunization: Educate communities against self-medicating with antibiotics, reinforce full treatment completion (e.g., TB DOTS), and maintain routine immunization.",
        "Adopt One Health and Climate-Resilient Preparedness: Coordinate county health, veterinary, water, and agriculture teams for rapid outbreak detection, safe carcass disposal, water chlorination, and vector control.",
        "Empower Community Health Promoters (CHPs): Equip CHPs with digital reporting tools and standardized job aids for early danger-sign recognition, lifestyle counselling, and timely facility referral.",
    ], style="check")
    hb.add_summary_box([
        "Modern disease control must address both persistent communicable threats (including AMR and climate-driven outbreaks) and surging diet-related non-communicable diseases.",
        "Integrated screening, healthy food-environment policies, One Health surveillance, and community-level lifestyle counselling offer the strongest sustainable response.",
    ])
    practical_box(hb, [
        "Conduct a mini field assessment in a local community or clinic to identify two communicable and two non-communicable disease trends, and recommend one nutrition-focused coping strategy for each.",
        "Lead a group discussion on practical ways Community Health Promoters can help curb antimicrobial resistance and promote early hypertension/diabetes screening.",
    ])
    hb.add_review_box([
        "Explain four emerging trends shaping communicable and non-communicable disease patterns in Kenya.",
        "How does antimicrobial resistance threaten the management of communicable diseases?",
        "Outline four practical strategies a nutritionist can apply to help communities cope with the dual burden of communicable and non-communicable diseases.",
    ])
    return 480, 1


def build_end_matter(hb: BrightPathHandbook, pages: dict[str, str]) -> None:
    hb.new_section("Abbreviations, Glossary & References")
    hb.add_topic_banner("END MATTER", "Abbreviations, Glossary & References", "")

    hb.add_h2("Common Abbreviations")
    abbrevs = [
        ["AIDS", "Acquired Immunodeficiency Syndrome"],
        ["AMR", "Antimicrobial Resistance"],
        ["ART", "Antiretroviral Therapy"],
        ["BCG", "Bacillus Calmette–Guérin (Tuberculosis Vaccine)"],
        ["BMI", "Body Mass Index"],
        ["CD4", "Cluster of Differentiation 4 (T-Helper Lymphocyte)"],
        ["CHP", "Community Health Promoter"],
        ["COPD", "Chronic Obstructive Pulmonary Disease"],
        ["DOTS", "Directly Observed Treatment, Short-Course"],
        ["eCHIS", "Electronic Community Health Information System"],
        ["HIV", "Human Immunodeficiency Virus"],
        ["IBD", "Inflammatory Bowel Disease"],
        ["KEPI", "Kenya Expanded Programme on Immunization"],
        ["MDT", "Multidrug Therapy (Leprosy)"],
        ["MDR-TB", "Multidrug-Resistant Tuberculosis"],
        ["MOH", "Ministry of Health (Kenya)"],
        ["MUAC", "Mid-Upper Arm Circumference"],
        ["NACADA", "National Authority for the Campaign Against Alcohol and Drug Abuse"],
        ["NCDs", "Non-Communicable Diseases"],
        ["ORS", "Oral Rehydration Salts / Solution"],
        ["PEP", "Post-Exposure Prophylaxis"],
        ["PLWHA", "People Living with HIV and AIDS"],
        ["PMTCT", "Prevention of Mother-to-Child Transmission"],
        ["RA", "Rheumatoid Arthritis"],
        ["RVF", "Rift Valley Fever"],
        ["SHA", "Social Health Authority"],
        ["TB", "Tuberculosis"],
        ["UHC", "Universal Health Coverage"],
        ["WHO", "World Health Organization"],
    ]
    hb.add_table(["Abbreviation", "Full Term"], abbrevs, col_widths_mm=[38, 132], font_size=8.0)

    hb.add_h2("Glossary of Key Terms")
    glossary = [
        ["Communicable Disease", "An illness caused by a specific infectious agent or its toxic products, transmitted directly or indirectly from an infected person, animal, or reservoir to a susceptible host."],
        ["Non-Communicable Disease (NCD)", "A chronic, non-contagious health condition of prolonged duration resulting from genetic, physiological, environmental, and behavioural factors."],
        ["Reservoir", "Any person, animal, arthropod, plant, soil, or substance in which an infectious agent normally lives, multiplies, and depends for survival."],
        ["Zoonosis", "An infectious disease naturally transmissible between vertebrate animals and humans (e.g., anthrax, brucellosis, rabies, Rift Valley fever)."],
        ["Vector", "A living organism (commonly a mosquito, flea, tick, louse, or aquatic snail) that transmits pathogens from one host to another."],
        ["Incubation Period", "The time interval between initial exposure/entry of an infectious agent and the appearance of the first clinical signs or symptoms."],
        ["Herd Immunity", "Resistance of a population to the spread of a contagious infection because a sufficiently high proportion of individuals are immune through vaccination or prior infection."],
        ["Palliative Care", "An approach that improves the quality of life of patients and families facing life-threatening illness through pain relief, symptom control, and psychosocial/nutritional comfort."],
        ["Drug Dependence", "A physiological or psychological state resulting from repeated substance use, characterized by craving, tolerance, and withdrawal symptoms upon cessation."],
    ]
    hb.add_table(["Term", "Definition"], glossary, col_widths_mm=[48, 122], font_size=8.0)

    hb.add_h2("Authoritative References & Curriculum Sources")
    refs: list[str] = []
    if "wiki_content/056-references.html" in pages:
        _, rblocks = parse_canvas_page(pages["wiki_content/056-references.html"])
        for k, v in rblocks:
            if k in ("ul", "ol"):
                for m_txt, _ in v:
                    if m_txt:
                        refs.append(m_txt.replace("Ministry of Health; Government of Kenya; (2006).", "Ministry of Health, Government of Kenya (2006).").replace("Ogola; E. N. et al. (2006.).", "Ogola, E. N., et al. (2006).").replace("Medicine; Non-Communicable Diseases", "Medicine: Non-Communicable Diseases"))
            elif k == "p" and len(str(v)) > 15:
                refs.append(str(v))
    refs.extend([
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 35.3.0: Communicable and Non-Communicable Diseases).",
        "Ministry of Health, Kenya. Kenya National Clinical Nutrition and Dietetics Reference Manual & National Guidelines for Prevention and Management of Non-Communicable Diseases.",
        "World Health Organization (WHO). Control of Communicable Diseases & Global Action Plan for the Prevention and Control of Noncommunicable Diseases.",
        "National Authority for the Campaign Against Alcohol and Drug Abuse (NACADA). National Guidelines on Drug and Substance Use Prevention and Rehabilitation in Kenya.",
    ])
    for idx, r in enumerate(refs, 1):
        hb.add_numbered_raw(f"{idx}.", r)


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "35.3.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    with zipfile.ZipFile(IMSCC) as z:
        pages = {
            n: z.read(n).decode("utf-8", "ignore")
            for n in z.namelist()
            if n.startswith("wiki_content/") and n.endswith(".html")
        }

    hb = BrightPathHandbook(
        unit_code="35.3.0",
        unit_title="Communicable and Non-Communicable Diseases",
        module_label="Module III",
        subtitle="Complete Digital Lecture Notes",
        hours_text="55 Nominal Hours",
    )

    # Page 2: Clean Course Overview (NO Table of Contents)
    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "This unit equips trainees with the knowledge, skills, and attitudes required to prevent, control, and manage "
        "communicable diseases, non-communicable diseases, and drug and substance abuse in clinical and community settings. "
        "It aligns with KNEC Diploma Unit 35.3.0 and builds on Human Anatomy and Physiology, HIV & AIDS, Principles of "
        "Human Nutrition, and Introduction to Microbiology."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Distinguish between communicable and non-communicable diseases and explain core transmission terminology.",
        "Describe the causes, transmission cycles, clinical features, nutrition implications, prevention, and control of communicable diseases.",
        "Describe the aetiology, risk factors, dietary and medical management, prevention, control, and palliative care of non-communicable diseases.",
        "Describe drug and substance abuse in the community, its nutritional and health impacts, and evidence-based management approaches.",
        "Analyze emerging issues and trends affecting communicable and non-communicable disease control in Kenya.",
    ])
    hb.add_h2("KNEC 35.3.0 Curriculum Structure")
    hb.add_table(
        ["Topic", "Unit Section", "Core Focus"],
        [
            ["Topic 1", "Principles & Transmission Cycle", "Key infectious-disease terms, gradients of infection, and the chain & modes of transmission."],
            ["Topic 2", "Oral–Faecal Transmitted Diseases", "Diarrhoeal diseases, typhoid fever, amoebiasis, cholera, and bacillary dysentery (shigellosis)."],
            ["Topic 3", "Airborne & Respiratory Diseases", "Common cold, measles, influenza, diphtheria, pertussis, pneumonia, bronchitis, meningitis, TB, and leprosy."],
            ["Topic 4", "Vector-Borne Diseases", "Mosquito-borne (malaria, dengue, chikungunya, Zika, RVF, yellow fever), plague, schistosomiasis, and louse-borne diseases."],
            ["Topic 5", "HIV, AIDS & Viral Infections", "Transmission, progression, comprehensive nutrition in HIV and AIDS, and herpes zoster."],
            ["Topic 6", "Zoonoses & Community Control", "Anthrax, brucellosis, salmonellosis, direct-contact diseases, giardiasis, rabies, and community participation."],
            ["Topic 7", "Non-Communicable Diseases", "RA, osteoarthritis, gout, IBD, obesity, osteoporosis, diabetes, cancer, prevention, and palliative care."],
            ["Topic 8", "Drug and Substance Abuse", "Classes of abused drugs, Kenyan community substances, youth vulnerability, nutritional harm, and rehabilitation."],
            ["Topic 9", "Emerging Issues and Trends", "Dual burden, antimicrobial resistance, climate outbreaks, One Health, digital surveillance, and coping strategies."],
        ],
        col_widths_mm=[20, 56, 94],
        font_size=7.9,
    )
    hb.add_para(
        "Delivered through lectures, small-group discussions, demonstrations, skill-lab sessions, "
        "case studies, and field visits (40% formative continuous assessment; 60% summative qualifying examination).",
        bold_lead="Delivery & Assessment:",
    )

    stats: dict[str, str] = {}

    def render_page_list(hrefs: list[str], *, l2_prefix: str = "", suppress_set: set[str] | None = None, custom_hooks: dict[str, callable] | None = None) -> tuple[int, int, list[str]]:
        seen: set[str] = set()
        tw, tt = 0, 0
        assigns: list[str] = []
        for idx, href in enumerate(hrefs, 1):
            if href not in pages:
                print(f"  [WARN] Missing page: {href}")
                continue
            ptitle, blocks = parse_canvas_page(pages[href])
            pref = f"{l2_prefix}.{idx}  " if l2_prefix else ""
            sup = bool(suppress_set and href in suppress_set)
            w, t = render_page_blocks(
                hb,
                ptitle,
                blocks,
                seen_l2=seen,
                l2_prefix=pref,
                suppress_l2=sup,
                assignments_out=assigns,
            )
            tw += w
            tt += t
            if custom_hooks and href in custom_hooks:
                hw, ht = custom_hooks[href](hb)
                tw += hw
                tt += ht
        return tw, tt, assigns

    # TOPIC 1: Principles & Transmission Cycle
    topic_opener(
        hb, 1, "Introduction and Principles of Communicable Disease Transmission",
        subs[1]["competence"],
        [
            "Define key terms used in communicable disease epidemiology and gradients of infection.",
            "Describe the agent, host, and environment interactions in disease transmission.",
            "Explain the disease transmission cycle and direct and indirect routes of infection.",
        ],
        header_label="Topic 1: Principles & Transmission",
    )
    w, t, _ = render_page_list([
        "wiki_content/003-1-1-definition-of-terms.html",
        "wiki_content/004-2-1-the-disease-transmission-cycle.html",
    ], l2_prefix="1")
    stats["T1"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Draw and label the three-part disease transmission cycle (source/reservoir, route of transmission, susceptible host) for one respiratory and one waterborne infection.",
    ])
    hb.add_review_box([
        "Distinguish between infection, contamination, infestation, and clinical infectious disease.",
        "Explain the difference between direct and indirect transmission routes, giving two examples of each.",
        "Describe what is meant by a healthy carrier and explain why carriers pose a public health challenge.",
    ])

    # TOPIC 2: Oral-Faecal Transmitted Diseases
    topic_opener(
        hb, 2, "Oral–Faecal Transmitted Diseases",
        subs[1]["competence"],
        [
            "Explain the transmission pathways linking sanitation, water, food, and oral–faecal infections.",
            "Describe the clinical features, management, and rehydration therapy of diarrhoeal diseases and cholera.",
            "Outline the prevention and control of typhoid fever, amoebiasis, and bacillary dysentery (shigellosis).",
        ],
    )
    def hook_005(h: BrightPathHandbook):
        h.add_figure(
            ASSETS_CND / "fig2_1_five_fs_oral_faecal.png",
            "Figure 2.1: The Five-F oral–faecal transmission pathways and primary sanitation barriers.",
            width_mm=155.0,
        )
        return 0, 0

    w, t, _ = render_page_list([
        "wiki_content/005-3-1-introduction.html",
        "wiki_content/006-3-2-diarrheal-diseases-transmission-signs-and-sy.html",
        "wiki_content/007-3-3-typhoid-fever.html",
        "wiki_content/008-3-4-amoebiasis-amebic-dysentery.html",
        "wiki_content/009-3-5-cholera.html",
        "wiki_content/010-bacillary-dysentery-shigellosis.html",
    ], l2_prefix="2", custom_hooks={"wiki_content/005-3-1-introduction.html": hook_005})
    stats["T2"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Demonstrate preparation of Oral Rehydration Solution (ORS) and explain dietary management during and after acute childhood diarrhoea.",
        "Inspect local food-handling and water-storage practices using a Five-F (Fluids, Fingers, Flies, Fields, Food) contamination checklist.",
    ])
    hb.add_review_box([
        "Compare the clinical presentation and causative agents of amoebic dysentery and bacillary dysentery.",
        "Outline the emergency fluid and nutritional management of a patient presenting with severe cholera dehydration.",
        "Describe five community-level measures to interrupt oral–faecal disease transmission.",
    ])

    # TOPIC 3: Airborne & Respiratory Communicable Diseases (includes Bronchitis re-homed from Canvas Unit 5)
    topic_opener(
        hb, 3, "Airborne and Respiratory Communicable Diseases",
        subs[1]["competence"],
        [
            "Explain droplet and airborne transmission of respiratory pathogens.",
            "Describe the causes, clinical features, complications, and nutrition care of viral and bacterial airborne illnesses including measles, pneumonia, bronchitis, and tuberculosis.",
            "Discuss vaccination, infection control, DOTS, and prevention of meningitis and leprosy.",
        ],
        header_label="Topic 3: Airborne & Respiratory Diseases",
    )
    w, t, _ = render_page_list([
        "wiki_content/011-objectives-and-introduction.html",
        "wiki_content/012-4-1-common-cold.html",
        "wiki_content/013-4-2-measles.html",
        "wiki_content/014-4-3-influenza.html",
        "wiki_content/015-4-4-diphtheria.html",
        "wiki_content/016-4-5-whooping-cough-pertussis.html",
        "wiki_content/017-4-6-pneumococcal-pneumonia.html",
        "wiki_content/033-bronchitis.html",
        "wiki_content/018-4-7-meningococcal-meningitis-epidemic-meningitis.html",
        "wiki_content/019-4-8-tuberculosis-koch-s-disease.html",
        "wiki_content/020-4-9-leprosy-hansen-s-disease.html",
    ], l2_prefix="3")
    stats["T3"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Compile a KEPI immunization schedule chart covering vaccines protecting against airborne and respiratory infections (BCG, Pentavalent, Pneumococcal, Measles–Rubella).",
        "Design a high-energy, high-protein dietary support plan for a patient undergoing tuberculosis treatment.",
    ])
    hb.add_review_box([
        "Explain why measles infection frequently precipitates acute malnutrition and vitamin A deficiency in young children.",
        "Contrast acute and chronic bronchitis with respect to duration, causes, and supportive management.",
        "Describe the DOTS strategy for tuberculosis control and outline the role of nutrition in TB recovery.",
    ])

    # TOPIC 4: Vector-Borne Diseases
    topic_opener(
        hb, 4, "Vector-Borne Diseases",
        subs[1]["competence"],
        [
            "Identify major mosquito, flea, snail, louse, fly, and tick vectors and the diseases they transmit.",
            "Describe the transmission, clinical features, and management of malaria, dengue, chikungunya, yellow fever, Zika, and Rift Valley fever.",
            "Explain the control of plague, schistosomiasis (bilharziasis), and louse-borne diseases.",
        ],
    )
    def hook_022(h: BrightPathHandbook):
        return build_vector_overview_table(h)

    # Render 021, replace raw flattened list of 022 with clean Table 4.1, then render 023..032
    seen4: set[str] = set()
    w4, t4 = 0, 0
    for idx, href in enumerate([
        "wiki_content/021-5-1-introduction.html",
        "wiki_content/023-chikungunya.html",
        "wiki_content/024-dengue-fever.html",
        "wiki_content/025-zika.html",
        "wiki_content/026-rift-valley-fever.html",
        "wiki_content/027-yellow-fever.html",
        "wiki_content/028-malaria.html",
        "wiki_content/029-5-3-flea-borne-diseases.html",
        "wiki_content/030-plague.html",
        "wiki_content/031-5-4-snail-borne-diseases-schistosomiasis-bilharz.html",
        "wiki_content/032-5-5-louse-borne-diseases.html",
    ], 1):
        ptitle, blocks = parse_canvas_page(pages[href])
        # Adjust section numbering nicely after 4.1 -> insert Table 4.1 right after 4.1!
        num_idx = idx if idx == 1 else idx + 1
        w, t = render_page_blocks(hb, ptitle, blocks, seen_l2=seen4, l2_prefix=f"4.{num_idx}  ")
        w4 += w
        t4 += t
        if idx == 1:
            hw, ht = build_vector_overview_table(hb)
            w4 += hw
            t4 += ht
        if href == "wiki_content/028-malaria.html":
            hb.add_figure(
                ASSETS_CND / "fig4_1_malaria_transmission_cycle.png",
                "Figure 4.1: Malaria vector transmission cycle (Anopheles mosquito and human stages) and control points.",
                width_mm=155.0,
            )
    stats["T4"] = f"{w4:,}w, {t4} tables"
    practical_box(hb, [
        "Map stagnant water bodies, bushy surroundings, or snail-infested water sources in a local area and propose integrated vector-control measures.",
    ])
    hb.add_review_box([
        "Name three mosquito genera and list the main viral or parasitic diseases transmitted by each.",
        "Describe the clinical danger signs of severe malaria and explain why anaemia and hypoglycaemia occur.",
        "Outline environmental and personal measures used to prevent schistosomiasis and Rift Valley fever.",
    ])

    # TOPIC 5: HIV, AIDS, and Associated Viral Infections (re-homed cleanly from Canvas Unit 5)
    topic_opener(
        hb, 5, "HIV, AIDS, and Associated Viral Infections",
        subs[1]["competence"],
        [
            "Explain the modes of HIV transmission, stages of clinical progression, and the vicious cycle between malnutrition and HIV.",
            "Calculate and plan energy, protein, micronutrient, fibre, and safe water requirements for people living with HIV and AIDS.",
            "Describe the presentation, complications, and management of herpes zoster (shingles).",
        ],
        header_label="Topic 5: HIV, AIDS & Viral Infections",
    )
    def hook_034(h: BrightPathHandbook):
        h.add_figure(
            ASSETS_CND / "fig5_1_hiv_malnutrition_cycle.png",
            "Figure 5.1: The vicious cycle of HIV/AIDS and malnutrition and key nutritional points of intervention.",
            width_mm=155.0,
        )
        return 0, 0

    w, t, _ = render_page_list([
        "wiki_content/034-nutrition-in-hiv-and-aids.html",
        "wiki_content/035-herpes-zoster.html",
    ], l2_prefix="5", custom_hooks={"wiki_content/034-nutrition-in-hiv-and-aids.html": hook_034})
    stats["T5"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Prepare a nutrient-dense daily meal plan using locally available Kenyan foods for an adult living with symptomatic HIV experiencing poor appetite or oral thrush.",
    ])
    hb.add_review_box([
        "Explain the bidirectional relationship between HIV infection and malnutrition.",
        "State the percentage increase in energy requirements for adults and children living with asymptomatic and symptomatic HIV.",
        "Describe the cause, characteristic rash distribution, and management of herpes zoster.",
    ])

    # TOPIC 6: Zoonotic Diseases, Control Principles & Community Participation
    topic_opener(
        hb, 6, "Zoonotic Diseases and Community Control",
        subs[1]["competence"],
        [
            "Define zoonotic diseases and explain foodborne, direct-contact, and animal-bite transmission routes.",
            "Describe the clinical features, management, and prevention of anthrax, brucellosis, salmonellosis, giardiasis, and rabies.",
            "Apply core communicable disease control principles and community participation strategies.",
        ],
        header_label="Topic 6: Zoonoses & Community Control",
    )
    w, t, assigns6 = render_page_list([
        "wiki_content/036-6-1-introduction.html",
        "wiki_content/037-6-2-transmission.html",
        "wiki_content/038-6-3-animal-feeds-diseases.html",
        "wiki_content/039-anthrax.html",
        "wiki_content/040-brucellosis.html",
        "wiki_content/041-salmonellosis.html",
        "wiki_content/042-6-4-direct-contact-diseases.html",
        "wiki_content/043-giardiasis.html",
        "wiki_content/044-6-5-animal-bite-diseases.html",
        "wiki_content/045-6-6-students-assessment-on-the-unit.html",
    ], l2_prefix="6", suppress_set={"wiki_content/045-6-6-students-assessment-on-the-unit.html"})
    w += build_topic_6_community_participation(hb)
    stats["T6"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Role-play a community health education dialogue explaining safe milk boiling, proper disposal of suspected anthrax carcasses, and immediate wound washing after a dog bite.",
    ])
    rev6 = list(assigns6) + [
        "Explain the three clinical forms of anthrax and state why an anthrax-suspect animal carcass must never be opened or eaten.",
        "Describe the transmission, symptoms, and prevention of brucellosis and rabies.",
        "Discuss three ways Community Health Promoters mobilize communities to prevent communicable diseases.",
    ]
    hb.add_review_box(rev6)

    # TOPIC 7: Aetiology and Principles of Non-Communicable Diseases
    topic_opener(
        hb, 7, "Aetiology and Principles of Non-Communicable Diseases",
        subs[2]["competence"],
        [
            "Define non-communicable diseases (NCDs) and explain their shared behavioural and metabolic risk factors.",
            "Describe the causes, clinical features, and dietary/medical management of arthritis, gout, IBD, obesity, osteoporosis, diabetes, and cancer.",
            "Explain population prevention, early screening, primary health care integration, and palliative care for NCDs.",
        ],
        header_label="Topic 7: Non-Communicable Diseases",
    )
    def hook_046(h: BrightPathHandbook):
        h.add_figure(
            ASSETS_CND / "fig7_1_ncd_risk_pathway.png",
            "Figure 7.1: Shared underlying, behavioural, and metabolic risk pathway for non-communicable diseases.",
            width_mm=155.0,
        )
        return 0, 0

    def hook_052(h: BrightPathHandbook):
        return enrich_osteoporosis_section(h), 0

    def hook_055(h: BrightPathHandbook):
        return enrich_palliative_section(h), 0

    w, t, assigns7 = render_page_list([
        "wiki_content/046-7-1-definition.html",
        "wiki_content/047-7-2-rheumatoid-arthritis-ra.html",
        "wiki_content/048-7-3-osteoarthritis.html",
        "wiki_content/049-7-4-gout.html",
        "wiki_content/050-7-5-inflammatory-bowel-disease-ibd.html",
        "wiki_content/051-7-6-obesity.html",
        "wiki_content/052-7-7-osteoporosis.html",
        "wiki_content/053-7-8-diabetes.html",
        "wiki_content/054-7-9-cancer.html",
        "wiki_content/055-prevention-and-management-of-non-communicable-di.html",
    ], l2_prefix="7", custom_hooks={
        "wiki_content/046-7-1-definition.html": hook_046,
        "wiki_content/052-7-7-osteoporosis.html": hook_052,
        "wiki_content/055-prevention-and-management-of-non-communicable-di.html": hook_055,
    })
    stats["T7"] = f"{w:,}w, {t} tables"
    practical_box(hb, [
        "Screen adult volunteers for BMI and waist-to-hip ratio and provide brief dietary counselling aligned with NCD prevention.",
        "Plan a low-purine, anti-inflammatory menu modification for a client managing recurrent gout flares.",
    ])
    rev7 = list(assigns7) + [
        "Contrast rheumatoid arthritis and osteoarthritis in terms of pathophysiology, joint distribution, and management.",
        "Compare ulcerative colitis and Crohn’s disease and explain why malnutrition is common in inflammatory bowel disease.",
        "Outline the WHO modifiable risk factors for non-communicable diseases and describe the goals of palliative care.",
    ]
    hb.add_review_box(rev7)

    # TOPIC 8: Drug and Substance Abuse (KNEC 35.3.03)
    w8, t8 = build_topic_8_drug_abuse(hb, subs[3]["competence"])
    stats["T8"] = f"{w8:,}w, {t8} tables"

    # TOPIC 9: Emerging Issues and Trends (KNEC 35.3.04)
    w9, t9 = build_topic_9_emerging(hb, subs[4]["competence"])
    stats["T9"] = f"{w9:,}w, {t9} tables"

    # End Matter
    build_end_matter(hb, pages)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Communicable and Non-Communicable Diseases.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size/1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
