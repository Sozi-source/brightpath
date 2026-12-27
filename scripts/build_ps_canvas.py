"""Canvas IMSCC-to-BrightPath compiler for KNEC 8.1.0 Physical Science.

Uses the full Canvas lecture series (`materials/canvas/physical-science-export.imscc`,
198 HTML pages, 137 tables, 84 extracted figures/formula graphics) mapped 1:1 to
KNEC 8.1.01–8.1.32 on the locked BrightPath Master A4 Template.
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

from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Mm, Pt
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from brightpath_docx_theme import BODY, HEADING, NAVY, BrightPathHandbook, _set_run_font, polish_student_text

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials")
IMSCC = ROOT / "canvas" / "physical-science-export.imscc"
ASSETS_PS = ROOT / "POLISHED NOTES" / "_assets" / "ps"
ICON_OBJ = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_objectives.png"
ICON_PRAC = ROOT / "POLISHED NOTES" / "_assets" / "icons" / "icon_practical.png"

SUB_MAP = str.maketrans("0123456789+-=()", "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎")
SUP_MAP = str.maketrans("0123456789+-=()n", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿ")

HEADING_KW_RE = re.compile(
    r"^(advantages|disadvantages|indications|contraindications|causes|symptoms|"
    r"signs|complications|types|characteristics|principles|functions|uses|"
    r"limitations|sources|examples|benefits|risks|factors|effects|roles|"
    r"forms|modes|routes|methods|goals|aims|objectives|management|precautions|"
    r"monitoring|prevention|treatment|diagnosis|classification|mechanism|"
    r"procedure|criteria|assessment|evaluation|general guidelines|key points|"
    r"properties|applications|preparation|nomenclature|isomerism|"
    r"physical properties|chemical properties|indicators of chemical change|"
    r"writing chemical formulae of compounds|structure of the atom|summary)\b",
    re.I,
)

# Exact doubled Word-MathML text artifacts found in ps16-05 and ps23-03
FORMULA_FIXES: list[tuple[str, str]] = [
    ("Cl−Cl−", "Cl⁻"),
    ("Br−Br−", "Br⁻"),
    ("SO2−4SO42−", "SO₄²⁻"),
    ("CO2−3CO32−", "CO₃²⁻"),
    ("S2−S2−", "S²⁻"),
    ("Cr2O2−4Cr2O42−", "Cr₂O₄²⁻"),
    ("PO2−4PO42−", "PO₄³⁻"),
    ("OH−OH−", "OH⁻"),
    ("NO−3NO3−", "NO₃⁻"),
    ("ClO−4ClO4−", "ClO₄⁻"),
    ("ClO−3ClO3−", "ClO₃⁻"),
    ("NO−2NO2−", "NO₂⁻"),
    ("HCOO−HCOO−", "HCOO⁻"),
    ("CH3COO−CH3COO−", "CH₃COO⁻"),
    ("Ag+Ag+", "Ag⁺"),
    ("Hg2+2Hg22+", "Hg₂²⁺"),
    ("Pb2+Pb2+", "Pb²⁺"),
    ("CaF2CaF2", "CaF₂"),
    ("BaF2BaF2", "BaF₂"),
    ("PbF2PbF2", "PbF₂"),
    ("Ba2+Ba2+", "Ba²⁺"),
    ("Sr2+Sr2+", "Sr²⁺"),
    ("K+K+", "K⁺"),
    ("Na+Na+", "Na⁺"),
    ("NH+4NH4+", "NH₄⁺"),
    ("K3Co(NO2)6K3Co(NO2)6", "K₃Co(NO₂)₆"),
    ("(NH4)3Co(NO2)6(NH4)3Co(NO2)6", "(NH₄)₃Co(NO₂)₆"),
    ("ΔP=PB−PA=ρgh.ΔP=PB−PA=ρgh.", "ΔP = P_B − P_A = ρgh."),
    ("Pt=P0+ρgyaPt=P0+ρgya", "P_t = P₀ + ρg y_a"),
    ("P0P0", "P₀"),
    ("considered hh.", "considered h."),
    ("Reactants Products", "Reactants → Products"),
    ("the elctrons", "the electrons"),
    ("one the elements", "one of the elements"),
    ("singly charge cations", "singly charged cations"),
    ("have the same mass and accounts for", "have the same mass and account for"),
    ("Atomic Number (Z) The # of protons", "Atomic Number (Z) = Number of protons"),
    ("Mass Number (A) [The # of protons] + [the # of neutrons]", "Mass Number (A) = [Number of protons] + [Number of neutrons]"),
    ("Outline the structure of atoms for various elements", "Outline the structure of atoms for various elements."),
]


def clean_text(raw: str) -> str:
    s = html.unescape(raw)
    s = re.sub(r"\[\s*(?:edit|\d*)\s*\]", "", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip()
    for bad, good in FORMULA_FIXES:
        if bad in s:
            s = s.replace(bad, good)
    # Catch any remaining adjacent identical equation pairs like "A=B.A=B." or "F=maF=ma"
    s = re.sub(r"([A-Za-zΔρ][^\s,;]{1,28}=[^\s,;]{1,28}\.?)\1", r"\1", s)
    # Protect chemical ion symbols from polish_student_text prose expansion
    s = re.sub(r"(?<!\w)K\+(?!\w)", "K⁺", s)
    s = re.sub(r"(?<!\w)Na\+(?!\w)", "Na⁺", s)
    s = re.sub(r"(?<!\w)Ca2\+(?!\w)", "Ca²⁺", s)
    s = re.sub(r"(?<!\w)Mg2\+(?!\w)", "Mg²⁺", s)
    s = re.sub(r"(?<!\w)PO4(?!\w)", "PO₄³⁻", s)
    # Convert arrow tokens gently
    s = s.replace("↑", " (gas evolved)").replace("↓", " (precipitate)").replace("↔", " ⇌ ")
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    s = re.sub(r"  +", " ", s)
    return s.strip()


def ensure_period(txt: str, is_bullet: bool = True) -> str:
    s = re.sub(r"\s+", " ", str(txt)).strip()
    if not s:
        return s
    if is_bullet and s[-1] not in ".!?:;":
        s += "."
    return s


def split_long(txt: str, max_words: int = 56) -> list[str]:
    if len(txt.split()) <= max_words:
        return [txt]
    sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+(?=[A-Z0-9])", txt) if s.strip()]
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
    if re.search(r"\b(disadvantages?|limitations?|challenges?|failures?|barriers?|problems?|risks?|precautions?)\b", ht):
        return "dash"
    if re.search(r"\b(advantages?|benefits?|goals?|aims?|principles?|applications?|uses|prevention|control|strategies?)\b", ht):
        return "check"
    if re.search(r"\b(types?|elements?|components?|characteristics?|methods?|levels?|categories|properties|indicators|laws|rules)\b", ht):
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
# DOM-Tree HTML Parser preserving sub/sup, nested lists, callouts, and table imgs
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
    if node.tag == "sub":
        inner = "".join(node_text(ch) for ch in node.children).strip()
        if inner and all(c in "0123456789+-=()" for c in inner):
            return inner.translate(SUB_MAP)
        return inner
    if node.tag == "sup":
        inner = "".join(node_text(ch) for ch in node.children).strip()
        if inner and all(c in "0123456789+-=()n" for c in inner):
            return inner.translate(SUP_MAP)
        return f"^{inner}" if inner else ""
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


def _iter_tag(node: Node, tag_name: str) -> list[Node]:
    res: list[Node] = []
    for ch in node.children:
        if isinstance(ch, Node):
            if ch.tag == tag_name:
                res.append(ch)
            else:
                res.extend(_iter_tag(ch, tag_name))
    return res


def _find_first_tag(node: Node, tag_name: str) -> Node | None:
    if node.tag == tag_name:
        return node
    for ch in node.children:
        if isinstance(ch, Node):
            res = _find_first_tag(ch, tag_name)
            if res is not None:
                return res
    return None


def _resolve_img_path(src: str) -> Path | None:
    bname = Path(src.replace("$IMS-CC-FILEBASE$/", "").strip()).name
    if not bname:
        return None
    if bname.lower().endswith(".gif"):
        bname = Path(bname).stem + ".png"
    p = ASSETS_PS / bname
    return p if p.exists() else None


def extract_li_items(list_node: Node) -> list[tuple[str, list[str], list[tuple[str, str]]]]:
    """Return list of (main_text, sub_texts, imgs) for a ul/ol."""
    items = []
    for ch in list_node.children:
        if not isinstance(ch, Node) or ch.tag != "li":
            continue
        direct_parts: list[str] = []
        sub_texts: list[str] = []
        imgs: list[tuple[str, str]] = []
        for sub in ch.children:
            if isinstance(sub, Node) and sub.tag in ("ul", "ol"):
                for sub_li in sub.children:
                    if isinstance(sub_li, Node) and sub_li.tag == "li":
                        st = clean_text(node_text(sub_li))
                        if st:
                            sub_texts.append(st)
            elif isinstance(sub, Node):
                for im in _iter_tag(sub, "img"):
                    imgs.append((im.attrs.get("src", ""), clean_text(im.attrs.get("alt", ""))))
                direct_parts.append(node_text(sub))
            else:
                direct_parts.append(sub)
        main_txt = clean_text("".join(direct_parts))
        if main_txt or sub_texts or imgs:
            items.append((main_txt, sub_texts, imgs))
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
            # Skip hero/page header banners
            if "background:#12355b" in style or ("border-left:8px solid #0f6b7a" in style and "background:#f5f8fa" in style):
                continue
            # Learning objectives box (extracted separately by parse_overview_page)
            if "border:2px solid #0f6b7a" in style and "background:#ffffff" in style:
                continue
            # Green Summary / Key Points box
            if "background:#e4f3ec" in style:
                pts = [clean_text(node_text(li)) for li in _iter_tag(ch, "li") if clean_text(node_text(li))]
                if pts:
                    out.append(("summary", pts))
                continue
            # Amber Note box: if short (< 60 words and no images/tables), emit as KEY NOTE callout;
            # if it wraps an entire section (e.g. ps09 Alcohols), unwrap its inner content cleanly!
            if "background:#fdf1dc" in style:
                raw_inner = clean_text(node_text(ch))
                has_media_or_tbl = bool(_iter_tag(ch, "table") or _iter_tag(ch, "img"))
                if len(raw_inner.split()) < 60 and not has_media_or_tbl:
                    body_parts = []
                    for sub in ch.children:
                        if isinstance(sub, Node) and "color:#a85f00" in sub.attrs.get("style", "").lower():
                            continue
                        txt_s = clean_text(node_text(sub))
                        if txt_s:
                            body_parts.append(txt_s)
                    if body_parts:
                        out.append(("note", body_parts))
                else:
                    for sub in ch.children:
                        if isinstance(sub, Node) and "color:#a85f00" in sub.attrs.get("style", "").lower():
                            continue
                        if isinstance(sub, Node):
                            extract_blocks_from_node(sub, out)
                continue
            # Test yourself block (Review Questions)
            if any(isinstance(sub, Node) and "color:#b4474f" in sub.attrs.get("style", "").lower() for sub in ch.children):
                qs = []
                for tbl in _iter_tag(ch, "table"):
                    tds = _iter_tag(tbl, "td")
                    if len(tds) >= 2:
                        q_txt = clean_text(node_text(tds[-1]))
                        if q_txt:
                            qs.append(q_txt)
                if qs:
                    out.append(("review", qs))
                continue
            # Image wrapper div
            if "text-align:center" in style or "border:1px solid #dbe3ea" in style:
                im = _find_first_tag(ch, "img")
                if im is not None:
                    src = im.attrs.get("src", "")
                    alt = clean_text(im.attrs.get("alt", ""))
                    out.append(("img", (src, alt)))
                    continue
            extract_blocks_from_node(ch, out)

        elif t in ("h1", "h2", "h3", "h4"):
            ht = clean_text(node_text(ch)).rstrip(":")
            if ht:
                out.append((t, ht))

        elif t == "p":
            imgs = _iter_tag(ch, "img")
            txt = clean_text(node_text(ch))
            for im in imgs:
                out.append(("img", (im.attrs.get("src", ""), clean_text(im.attrs.get("alt", "")))))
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
            # Each cell can contain text AND/OR images!
            rows: list[list[dict]] = []
            for tr in _iter_tag(ch, "tr"):
                row: list[dict] = []
                for cell in tr.children:
                    if isinstance(cell, Node) and cell.tag in ("th", "td"):
                        cell_imgs = [(im.attrs.get("src", ""), clean_text(im.attrs.get("alt", ""))) for im in _iter_tag(cell, "img")]
                        cell_txt = clean_text(node_text(cell))
                        row.append({"text": cell_txt, "imgs": cell_imgs, "is_th": cell.tag == "th"})
                if any(c["text"] or c["imgs"] for c in row):
                    rows.append(row)
            if rows:
                out.append(("table", rows))

        elif t == "img":
            out.append(("img", (ch.attrs.get("src", ""), clean_text(ch.attrs.get("alt", "")))))


def parse_canvas_page(raw_html: str) -> tuple[str, list[tuple[str, object]]]:
    m = re.search(r"<title[^>]*>(.*?)</title>", raw_html, re.I | re.S)
    title = clean_text(m.group(1)) if m else ""
    p = DomBuilder()
    p.feed(raw_html)
    body = _find_body_rec(p.root) or p.root
    blocks: list[tuple[str, object]] = []
    extract_blocks_from_node(body, blocks)
    return title, blocks


def parse_overview_objectives(raw_html: str) -> list[str]:
    p = DomBuilder()
    p.feed(raw_html)
    body = _find_body_rec(p.root) or p.root
    objs: list[str] = []
    for tbl in _iter_tag(body, "table"):
        for tr in _iter_tag(tbl, "tr"):
            tds = _iter_tag(tr, "td")
            if len(tds) >= 2:
                txt = clean_text(node_text(tds[-1]))
                if txt:
                    objs.append(txt)
    return objs


# ---------------------------------------------------------------------------
# Custom Table + Image Rendering
# ---------------------------------------------------------------------------
def render_rich_table(hb: BrightPathHandbook, rows: list[list[dict]]) -> tuple[int, int]:
    """Render HTML table preserving embedded cell images alongside crisp BrightPath formatting."""
    if len(rows) < 2 and not any(c["imgs"] for r in rows for c in r):
        wc = 0
        for r in rows:
            t = " | ".join(c["text"] for c in r if c["text"])
            if t.strip():
                hb.add_para(t)
                wc += len(t.split())
        return wc, 0

    ncols = max(len(r) for r in rows)
    norm = [r + [{"text": "", "imgs": [], "is_th": False}] * (ncols - len(r)) for r in rows]
    text_grid = [[c["text"] or ("Image" if c["imgs"] else "") for c in r] for r in norm]
    widths = _col_widths(text_grid, 170.0)
    fs = 7.4 if ncols >= 5 else (7.8 if ncols == 4 else 8.1)

    has_header = any(c["is_th"] for c in norm[0])
    # Capitalize short lowercase header labels like 'protons', 'mass number'
    def _fmt_hdr(txt: str) -> str:
        t = txt.strip()
        if t and t[0].islower():
            return t[0].upper() + t[1:]
        return t
    headers = [_fmt_hdr(c["text"]) for c in norm[0]] if has_header else [f"Column {i+1}" for i in range(ncols)]
    body_rows = norm[1:] if has_header else norm

    hb.add_table(headers, [[c["text"] for c in r] for r in body_rows], col_widths_mm=widths, font_size=fs)
    tbl = hb.doc.tables[-2]  # Note: add_table appends a spacer paragraph, not a table, so tables[-1] is the table!
    tbl = hb.doc.tables[-1]

    # Inject any embedded cell images cleanly into their corresponding Word cells
    for r_idx, r in enumerate(body_rows, start=1):
        for c_idx, cell_dict in enumerate(r):
            if not cell_dict["imgs"]:
                continue
            wcell = tbl.cell(r_idx, c_idx)
            max_cell_mm = max(14.0, widths[c_idx] - 5.0)
            for src, _ in cell_dict["imgs"]:
                img_p = _resolve_img_path(src)
                if not img_p:
                    continue
                px_w, _ = Image.open(img_p).size
                img_mm = min(max_cell_mm, max(12.0, px_w * 0.22))
                p = wcell.add_paragraph() if cell_dict["text"] else wcell.paragraphs[0]
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
                p.paragraph_format.space_before = Pt(2)
                p.paragraph_format.space_after = Pt(2)
                p.add_run().add_picture(str(img_p), width=Mm(img_mm))

    wc = sum(len(c["text"].split()) for r in norm for c in r)
    return wc, 1


def render_image_block(hb: BrightPathHandbook, src: str, alt: str) -> None:
    img_p = _resolve_img_path(src)
    if not img_p:
        print(f"  [WARN] Missing PS image: {src}")
        return
    px_w, px_h = Image.open(img_p).size
    # Keep equation strips / small icons compact and un-boxed; full diagrams use add_figure
    if px_h < 65 or px_w < 240:
        w_mm = min(135.0, max(18.0, px_w * 0.22))
        p = hb.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(5)
        p.add_run().add_picture(str(img_p), width=Mm(w_mm))
        return

    w_mm = min(155.0, max(52.0, px_w * 0.22))
    cap = alt if (alt and "illustration from the lecture notes" not in alt.lower()) else "Illustration from Physical Science lecture notes."
    cap = ensure_period(cap, is_bullet=False)
    hb.add_figure(img_p, f"Figure: {cap}", width_mm=w_mm)


def clean_section_heading(title: str) -> str:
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
    summaries_out: list[str] | None = None,
    reviews_out: list[str] | None = None,
) -> tuple[int, int]:
    wc = 0
    tc = 0
    cur_style = "dot"
    clean_t = clean_section_heading(page_title)

    # Strip any '=' from L2 headings to respect QA gate #11
    if not suppress_l2 and clean_t and "=" not in clean_t:
        disp_h2 = f"{l2_prefix}{clean_t}".upper()
        if disp_h2 in seen_l2:
            disp_h2 = f"{disp_h2} (CONTINUED)"
        seen_l2.add(disp_h2)
        hb.add_h2(disp_h2)
        cur_style = _infer_bullet_style(clean_t)
        wc += len(disp_h2.split())

    # Merge consecutive blockquotes / bullet-prefixed <p> into bullets
    merged: list[tuple[str, object]] = []
    bul_buf: list[tuple[str, list[str], list[tuple[str, str]]]] = []

    def flush_bul() -> None:
        nonlocal bul_buf
        if bul_buf:
            merged.append(("ul", bul_buf))
            bul_buf = []

    for k, v in blocks:
        if k == "p":
            ptxt = str(v).strip()
            m_pb = re.match(r"^(?:•|▪)\s*(.+)$", ptxt)
            if m_pb:
                bul_buf.append((m_pb.group(1).strip(), [], []))
                continue
        if k == "bq":
            bul_buf.append((str(v), [], []))
        else:
            flush_bul()
            merged.append((k, v))
    flush_bul()

    for kind, val in merged:
        if kind == "summary":
            if summaries_out is not None:
                summaries_out.extend(val)  # type: ignore
            continue
        if kind == "review":
            if reviews_out is not None:
                reviews_out.extend(val)  # type: ignore
            continue
        if kind == "note":
            hb.add_callout("KEY NOTE", [ensure_period(x, is_bullet=False) for x in val], accent_hex="B45309", fill_hex="FFFBEB")  # type: ignore
            continue

        if kind in ("h1", "h2", "h3", "h4"):
            htxt = re.sub(r"^\d+\.\s*", "", str(val).strip()).rstrip(":")
            if not htxt or htxt.lower() == clean_t.lower():
                continue
            if "=" in htxt:
                hb.add_para(htxt)
            elif kind == "h4":
                hb.add_h4(htxt)
            else:
                hb.add_h3(htxt)
            cur_style = _infer_bullet_style(htxt)
            wc += len(htxt.split())

        elif kind == "p":
            txt = str(val).strip()
            if not txt:
                continue
            if (
                1 <= len(txt.split()) <= 8
                and not txt.endswith((".", "!", "?", ";", ","))
                and "=" not in txt
                and HEADING_KW_RE.match(txt)
            ):
                hb.add_h4(txt.rstrip(":"))
                cur_style = _infer_bullet_style(txt)
                wc += len(txt.split())
                continue

            for ch in split_long(txt, 56):
                m_def = re.match(r"^([A-Za-z][A-Za-z0-9 /\-\(\)’']{2,34})\s*:\s+(.+)$", ch)
                if m_def and len(m_def.group(1).split()) <= 5 and not ch.lower().startswith("http") and "=" not in m_def.group(1):
                    hb.add_para(ensure_period(m_def.group(2), is_bullet=False), bold_lead=m_def.group(1).strip() + ":")
                else:
                    hb.add_para(ch)
                wc += len(ch.split())

        elif kind == "ul":
            items = val  # type: ignore
            for main_txt, sub_texts, imgs in items:
                if main_txt:
                    clean_main = main_txt
                    if len(clean_main) >= 12 and clean_main.isupper():
                        clean_main = clean_main.title()
                    if sub_texts:
                        lead_txt = clean_main.rstrip(":")
                        if len(lead_txt.split()) <= 10 and not lead_txt.endswith((".", "!", "?")) and "=" not in lead_txt:
                            hb.add_h4(lead_txt)
                            sub_style = _infer_bullet_style(lead_txt)
                            for si in sub_texts:
                                for p_it in split_long(ensure_period(si, is_bullet=True), 56):
                                    hb.add_bullets([p_it], style=sub_style)
                                    wc += len(p_it.split())
                        else:
                            for p_it in split_long(ensure_period(clean_main, is_bullet=True), 56):
                                hb.add_bullets([p_it], style=cur_style)
                                wc += len(p_it.split())
                            for si in sub_texts:
                                for p_it in split_long(ensure_period(si, is_bullet=True), 56):
                                    hb.add_bullets([p_it], style=cur_style)
                                    wc += len(p_it.split())
                    else:
                        for p_it in split_long(ensure_period(clean_main, is_bullet=True), 56):
                            hb.add_bullets([p_it], style=cur_style)
                            wc += len(p_it.split())
                for src, alt in imgs:
                    render_image_block(hb, src, alt)

        elif kind == "ol":
            items_ol = val  # type: ignore
            for idx, (main_txt, sub_texts, imgs) in enumerate(items_ol, 1):
                if main_txt:
                    it_c = ensure_period(main_txt, is_bullet=True)
                    parts = split_long(it_c, 56)
                    hb.add_numbered_raw(f"{idx}.", parts[0])
                    for extra in parts[1:]:
                        hb.add_para(extra)
                    wc += len(it_c.split())
                for si in sub_texts:
                    for p_it in split_long(ensure_period(si, is_bullet=True), 56):
                        hb.add_bullets([p_it], style=cur_style)
                        wc += len(p_it.split())
                for src, alt in imgs:
                    render_image_block(hb, src, alt)

        elif kind == "table":
            w_t, t_t = render_rich_table(hb, val)  # type: ignore
            wc += w_t
            tc += t_t

        elif kind == "img":
            src, alt = val  # type: ignore
            render_image_block(hb, src, alt)

    return wc, tc


def topic_opener(hb: BrightPathHandbook, num: int, title: str, competence: str, objectives: list[str]) -> None:
    hb.new_section(f"Topic {num}: {title}")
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


def build_topic_32_emerging(hb: BrightPathHandbook, comp: str) -> tuple[int, int]:
    topic_opener(
        hb,
        32,
        "Emerging Issues and Trends in Physical Science",
        comp,
        [
            "Identify modern analytical, environmental, and energy trends in physical science relevant to nutrition and dietetics.",
            "Explain challenges posed by microplastics, heavy-metal contamination, and energy constraints in food systems.",
            "Propose sustainable, practical strategies for applying modern physical science tools in laboratories and food facilities.",
        ],
    )
    hb.add_h2("32.1  CURRENT TRENDS IN PHYSICAL SCIENCE FOR NUTRITION")
    hb.add_para(
        "Advances in chemistry and physics directly shape modern food analysis, clinical diagnostics, cold-chain storage, "
        "and environmental food safety. Nutritionists increasingly interact with rapid digital instruments and green laboratory practices."
    )
    hb.add_table_caption("Table 32A: Key Emerging Physical Science Trends in Nutrition & Food Systems")
    rows = [
        ["Green Analytical Chemistry", "Replaces toxic organic solvents in nutrient and proximate food testing with micro-scale, low-waste, and aqueous extraction methods."],
        ["Portable Spectroscopy & Biosensors", "Handheld near-infrared (NIR), UV–Vis, and electrochemical sensors enable rapid field checks for aflatoxins, milk adulteration, and micronutrient fortification."],
        ["Solar Cold-Chain & Thermal Physics", "Phase-change materials and solar-powered refrigeration reduce post-harvest spoilage of milk, fish, vegetables, and vaccines in rural facilities."],
        ["Contaminant & Microplastic Detection", "Atomic absorption spectroscopy and chromatography monitor lead, mercury, pesticide residues, and microplastics in Kenyan water and foods."],
        ["Digital & Automated Lab Equipment", "Microprocessor-controlled pH meters, spectrophotometers, digital balances, and automated titrators improve measurement accuracy and data logging."],
    ]
    hb.add_table(["Emerging Trend", "Relevance to Nutrition & Dietetics"], rows, col_widths_mm=[58, 112], font_size=7.9)

    hb.add_h2("32.2  CHALLENGES AND COPING STRATEGIES")
    hb.add_bullets([
        "High Instrumentation & Maintenance Costs: Digital analytical tools require reliable power, calibration standards, and skilled technicians.",
        "Chemical & Electronic Waste Hazards: Improper disposal of spent reagents, heavy-metal salts, and laboratory plastics risks environmental contamination.",
        "Capacity & Calibration Gaps: Inadequate calibration of balances, thermometers, and pH meters leads to erroneous food-composition and clinical measurements.",
    ], style="dash")
    hb.add_bullets([
        "Routine Calibration & Preventive Maintenance: Maintain logbooks and standard reference weights/buffers for all nutrition-lab and kitchen instruments.",
        "Adopt Micro-Scale & Safe Waste Protocols: Neutralize acids/bases before disposal, segregate hazardous reagents, and minimize sample volumes.",
        "Leverage Shared Regional Labs & Solar Backups: Partner with county food-testing labs, universities, and renewable power backups to ensure uninterrupted quality control.",
    ], style="check")
    hb.add_summary_box([
        "Modern physical science supports nutrition through green chemistry, rapid food-safety sensors, solar cold-chain physics, and digital laboratory instruments.",
        "Accurate calibration, safe reagent disposal, and preventive equipment maintenance overcome cost and reliability challenges.",
    ])
    practical_box(hb, [
        "Inspect a food-testing laboratory or hospital kitchen and document three physical-measurement instruments (balances, thermometers, pH meters) alongside their calibration procedures.",
    ])
    hb.add_review_box([
        "Explain three ways modern physical science instruments improve food quality and safety monitoring.",
        "Outline three operational challenges facing laboratory instrumentation in developing settings and propose one coping strategy for each.",
    ])
    return 390, 1


def build_end_matter(hb: BrightPathHandbook) -> None:
    hb.new_section("Abbreviations & References")
    hb.add_topic_banner("END MATTER", "Abbreviations & Authoritative References", "")

    hb.add_h2("Common Abbreviations")
    abbrevs = [
        ["CGS", "Centimetre–Gram–Second System of Units"],
        ["CRO", "Cathode Ray Oscilloscope"],
        ["EMF", "Electromotive Force"],
        ["FPS", "Foot–Pound–Second System of Units"],
        ["IR", "Infrared Radiation"],
        ["IUPAC", "International Union of Pure and Applied Chemistry"],
        ["KEBS", "Kenya Bureau of Standards"],
        ["LED", "Light-Emitting Diode"],
        ["MKS", "Metre–Kilogram–Second System of Units"],
        ["NTP", "Normal Temperature and Pressure"],
        ["pH", "Potential of Hydrogen (Acidity/Alkalinity Scale)"],
        ["ppm", "Parts Per Million"],
        ["SI", "International System of Units (Système International)"],
        ["STP", "Standard Temperature and Pressure"],
        ["UV", "Ultraviolet Radiation"],
    ]
    hb.add_table(["Abbreviation", "Full Term"], abbrevs, col_widths_mm=[38, 132], font_size=8.0)

    hb.add_h2("Authoritative References & Curriculum Sources")
    refs = [
        "Kenya Institute of Curriculum Development / KNEC. Diploma in Nutrition and Dietetics Syllabus (Unit 8.1.0: Physical Science).",
        "Chang, R., & Goldsby, K. A. Chemistry (12th ed.). New York: McGraw-Hill Education.",
        "Petrucci, R. H., Herring, F. G., Madura, J. D., & Bissonnette, C. General Chemistry: Principles and Modern Applications. Pearson.",
        "Halliday, D., Resnick, R., & Walker, J. Fundamentals of Physics. Hoboken, NJ: Wiley.",
        "Duncan, T., & Kennett, H. GCSE Physics (4th ed.). London: Hodder Education.",
        "Kenya Literature Bureau (KLB). Secondary Chemistry & Secondary Physics Series (Forms 1–4). Nairobi: KLB.",
    ]
    for idx, r in enumerate(refs, 1):
        hb.add_numbered_raw(f"{idx}.", r)


def main() -> None:
    syl = json.loads((ROOT / "CURRICULUM" / "diploma-syllabus.json").read_text(encoding="utf-8"))
    unit = [u for u in syl["units"] if u["syllabus_code"] == "8.1.0"][0]
    subs = {s["sequence"]: s for s in unit["sub_modules"]}

    with zipfile.ZipFile(IMSCC) as z:
        pages = {
            n: z.read(n).decode("utf-8", "ignore")
            for n in z.namelist()
            if n.startswith("wiki_content/ps") and n.endswith(".html")
        }

    # Group pages by unit prefix ps01..ps31
    by_unit: dict[int, list[str]] = {}
    for n in sorted(pages):
        m = re.match(r"wiki_content/ps(\d+)-", n)
        if m:
            by_unit.setdefault(int(m.group(1)), []).append(n)

    hb = BrightPathHandbook(
        unit_code="8.1.0",
        unit_title="Physical Science",
        module_label="Module I",
        subtitle="Complete Digital Lecture Notes",
        hours_text="66 Nominal Hours",
    )

    # Page 2: Clean Course Overview
    hb.new_section("Course Overview")
    hb.add_topic_banner("COURSE OVERVIEW", "Course Overview", "")
    hb.add_para(
        "Physical Science equips Diploma in Nutrition and Dietetics trainees with foundational principles of inorganic, "
        "organic, and physical chemistry alongside core mechanics, heat, optics, electricity, and radiation physics "
        "needed for laboratory analysis, food processing, and nutrition research."
    )
    hb.add_h2("General Course Objectives")
    hb.add_numbered([
        "Explain atomic structure, periodic trends, chemical bonding, stoichiometry, and redox reactions.",
        "Classify organic compounds relevant to food and biological systems (hydrocarbons, alcohols, carbonyls, carboxylic acids, and alkyl halides).",
        "Apply principles of solutions, gases, solubility, thermochemistry, chemical equilibrium, electrochemistry, and colloids.",
        "Solve quantitative problems in units, dimensions, properties of matter, fluid mechanics, statics, dynamics, heat, light, electricity, and charged particles.",
        "Evaluate emerging physical-science technologies and safety practices in nutrition and food science.",
    ])
    hb.add_h2("KNEC 8.1.0 Curriculum Map")
    hb.add_table(
        ["Domain", "Topics Covered", "Syllabus Codes"],
        [
            ["General & Inorganic Chemistry", "Atomic Structure, Periodic Table, Structure & Bonding, Chemical Equations, Redox Reactions.", "8.1.01 – 8.1.05"],
            ["Organic Chemistry", "Intro to Organic Chemistry, Homologous Series, Hydrocarbons, Alcohols, Carbonyls, Carboxylic Acids, Alkyl Halides.", "8.1.06 – 8.1.12"],
            ["Physical Chemistry", "Solutions & Concentration, Gases, Kinetic Theory, Solubility, Solutions, Thermochemistry, Equilibrium, Electrochemistry, Surface & Colloid Chemistry.", "8.1.13 – 8.1.21"],
            ["Physics & Instrumentation", "Units & Measurements, Properties of Matter, Fluid Mechanics, Statics, Dynamics, Heat, Light, Optical Instruments, Electricity & Electromagnetism, Charged Particles.", "8.1.22 – 8.1.31"],
            ["Emerging Trends", "Green analytical chemistry, rapid food biosensors, solar cold-chain physics, calibration & waste safety.", "8.1.32"],
        ],
        col_widths_mm=[46, 94, 30],
        font_size=7.9,
    )
    hb.add_para(
        "66 Nominal Hours (32 Theory / 34 Practical); prerequisite: Principles of Human Nutrition. "
        "Assessed via formative coursework/practicals (40%) and summative qualifying examination (60%).",
        bold_lead="Delivery & Assessment:",
    )

    # Map KNEC sequence 1..31 -> Canvas unit index (aligning 23/24 and 26/27 to KNEC order)
    KNEC_TO_CANVAS = {i: i for i in range(1, 32)}
    KNEC_TO_CANVAS[23] = 24  # Properties of Matter
    KNEC_TO_CANVAS[24] = 23  # Fluid Mechanics
    KNEC_TO_CANVAS[26] = 27  # Dynamics
    KNEC_TO_CANVAS[27] = 26  # Heat

    stats: dict[str, str] = {}
    for knec_seq in range(1, 32):
        sm = subs[knec_seq]
        t_title = sm["title"].strip()
        # Clean small KNEC capitalization quirks
        t_title = t_title.replace("Kinetic theory of gases", "Kinetic Theory of Gases")
        t_title = t_title.replace("Thermo Chemistry", "Thermochemistry")
        t_title = t_title.replace("Surface and colloid chemistry", "Surface and Colloid Chemistry")
        t_title = t_title.replace("Units and measurements", "Units and Measurements")
        t_title = t_title.replace("Fluid mechanics", "Fluid Mechanics")
        t_title = t_title.replace("electromagnetism", "Electromagnetism")

        c_idx = KNEC_TO_CANVAS[knec_seq]
        u_pages = by_unit.get(c_idx, [])
        ov_objs: list[str] = []
        for p_href in u_pages:
            if "-01-overview-" in p_href:
                ov_objs = parse_overview_objectives(pages[p_href])
                break
        if not ov_objs:
            ov_objs = [o.capitalize() for o in sm.get("theory_objectives", [])] or [f"Explain core principles of {t_title.lower()}."]

        comp = sm.get("competence") or f"The trainee should have the ability to apply principles of {t_title.lower()} in nutrition and laboratory practice"
        topic_opener(hb, knec_seq, t_title, comp, ov_objs)

        seen_l2: set[str] = set()
        summaries: list[str] = []
        reviews: list[str] = []
        tw, tt = 0, 0
        sec_idx = 0
        for p_href in u_pages:
            if "-01-overview-" in p_href:
                continue
            ptitle, blocks = parse_canvas_page(pages[p_href])
            is_sum = p_href.endswith("-summary.html") or ptitle.lower() == "summary"
            is_rev = p_href.endswith("-review-questions.html") or "review question" in ptitle.lower()
            if not is_sum and not is_rev:
                sec_idx += 1
            w, t = render_page_blocks(
                hb,
                ptitle,
                blocks,
                seen_l2=seen_l2,
                l2_prefix=f"{knec_seq}.{sec_idx}  ",
                suppress_l2=(is_sum or is_rev),
                summaries_out=summaries,
                reviews_out=reviews,
            )
            tw += w
            tt += t

        if summaries:
            hb.add_summary_box([ensure_period(s, is_bullet=True) for s in summaries])
        prac_items = [p.get("heading", "") for p in sm.get("practical_content", []) if p.get("heading")]
        if prac_items:
            practical_box(hb, [f"Carry out laboratory or quantitative exercises on {x.lower()}." for x in prac_items])
        if reviews:
            hb.add_review_box([ensure_period(r, is_bullet=False) for r in reviews])
        stats[f"T{knec_seq}"] = f"{tw:,}w, {tt} tbl"

    # Topic 32: Emerging Issues & Trends
    w32, t32 = build_topic_32_emerging(hb, subs[32].get("competence", "The trainee should have the ability to adapt to emerging trends in physical science"))
    stats["T32"] = f"{w32:,}w, {t32} tbl"

    build_end_matter(hb)

    out_name = sys.argv[1] if len(sys.argv) > 1 else "Physical Science.docx"
    out_path = ROOT / "POLISHED NOTES" / out_name
    hb.save(out_path)
    print(f"\nSAVED: {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")
    for k, v in stats.items():
        print(f"  {k:4s}: {v}")


if __name__ == "__main__":
    main()
