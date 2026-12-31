"""Reusable BrightPath Institutional A4 DOCX Handbook Builder.

Matches the verified visual theme of `materials/POLISHED NOTES/`:
- Page size: A4 (210 x 297 mm)
- Primary Navy: #092B68 (60% accent stripe, headers, H1/table headers)
- Academic Gold: #F5A000 / #B45309 (40% accent stripe, callout borders, badges)
- Soft Tint: #F4F7FB / #E8EEF6 / #F3F4F6
- Typography: Aptos (body/UI), Georgia (subtle display accent on cover)
- Running per-topic headers & footers with page numbers
- Each KNEC topic begins on a new page (separate Word section)
"""

from __future__ import annotations

from pathlib import Path
import re
from typing import Iterable

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Inches, Mm, Pt, RGBColor

NAVY_HEX = "092B68"
GOLD_HEX = "F5A000"
GOLD_TEXT_HEX = "B45309"
TINT_HEX = "F4F7FB"
TINT_ALT_HEX = "E8EEF6"
STRIPE_HEX = "F3F4F6"
BORDER_HEX = "CBD5E1"
BORDER_LIGHT_HEX = "E2E8F0"
HEADING_HEX = "0F172A"
BODY_HEX = "334155"
MUTED_HEX = "64748B"

NAVY = RGBColor(0x09, 0x2B, 0x68)
GOLD_TEXT = RGBColor(0xB4, 0x53, 0x09)
HEADING = RGBColor(0x0F, 0x17, 0x2A)
BODY = RGBColor(0x33, 0x41, 0x55)
MUTED = RGBColor(0x64, 0x74, 0x8B)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)


def _set_cell_shading(cell, hex_color: str) -> None:
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    cell._tc.get_or_add_tcPr().append(shd)


def _set_cell_margins(cell, top=90, bottom=90, left=130, right=130) -> None:
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement("w:tcMar")
    for side, val in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        node = OxmlElement(f"w:{side}")
        node.set(qn("w:w"), str(val))
        node.set(qn("w:type"), "dxa")
        tcMar.append(node)
    tcPr.append(tcMar)


def _set_cell_borders(cell, top=None, bottom=None, left=None, right=None) -> None:
    """Each border arg is tuple (color_hex, sz_eighths_pt, val) or None."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = OxmlElement("w:tcBorders")
    for side, spec in (("top", top), ("bottom", bottom), ("left", left), ("right", right)):
        if spec is None:
            node = parse_xml(f'<w:{side} {nsdecls("w")} w:val="none"/>')
        else:
            color, sz, val = spec
            node = parse_xml(f'<w:{side} {nsdecls("w")} w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>')
        tcBorders.append(node)
    tcPr.append(tcBorders)


def _set_table_borders(table, color=BORDER_LIGHT_HEX, sz=4) -> None:
    tblPr = table._tbl.tblPr
    borders = parse_xml(
        f'<w:tblBorders {nsdecls("w")}>'
        f'<w:top w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:bottom w:val="single" w:sz="{sz + 2}" w:space="0" w:color="{NAVY_HEX}"/>'
        f'<w:left w:val="none"/>'
        f'<w:right w:val="none"/>'
        f'<w:insideH w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'<w:insideV w:val="single" w:sz="{sz}" w:space="0" w:color="{color}"/>'
        f'</w:tblBorders>'
    )
    tblPr.append(borders)


def _set_table_fixed_width(table, total_mm: float = 166.0) -> None:
    tblPr = table._tbl.tblPr
    w_dxa = int(total_mm * 56.6929)
    tblPr.append(parse_xml(f'<w:tblW {nsdecls("w")} w:w="{w_dxa}" w:type="dxa"/>'))
    tblPr.append(parse_xml(f'<w:tblLayout {nsdecls("w")} w:type="fixed"/>'))


def _set_col_widths(table, widths_mm: list[float]) -> None:
    tblGrid = table._tbl.tblGrid
    if tblGrid is not None:
        table._tbl.remove(tblGrid)
    new_grid = OxmlElement("w:tblGrid")
    for w in widths_mm:
        gc = OxmlElement("w:gridCol")
        gc.set(qn("w:w"), str(int(w * 56.6929)))
        new_grid.append(gc)
    table._tbl.insert(1, new_grid)
    for row in table.rows:
        for idx, w in enumerate(widths_mm):
            tcPr = row.cells[idx]._tc.get_or_add_tcPr()
            for old in tcPr.findall(qn("w:tcW")):
                tcPr.remove(old)
            tcPr.append(parse_xml(f'<w:tcW {nsdecls("w")} w:w="{int(w * 56.6929)}" w:type="dxa"/>'))


def _add_page_number_field(run) -> None:
    fldChar1 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="begin"/>')
    instrText = parse_xml(f'<w:instrText {nsdecls("w")} xml:space="preserve"> PAGE </w:instrText>')
    fldChar2 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="separate"/>')
    fldChar3 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="end"/>')
    run._r.extend([fldChar1, instrText, fldChar2, fldChar3])


def _add_numpages_field(run) -> None:
    fldChar1 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="begin"/>')
    instrText = parse_xml(f'<w:instrText {nsdecls("w")} xml:space="preserve"> NUMPAGES </w:instrText>')
    fldChar2 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="separate"/>')
    fldChar3 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="end"/>')
    run._r.extend([fldChar1, instrText, fldChar2, fldChar3])


def _configure_a4_section(section) -> None:
    section.page_width = Mm(210)
    section.page_height = Mm(297)
    section.top_margin = Mm(20)
    section.bottom_margin = Mm(20)
    section.left_margin = Mm(20)
    section.right_margin = Mm(20)
    section.header_distance = Mm(10)
    section.footer_distance = Mm(10)


def _set_run_font(run, name: str = "Aptos", size: float = 10, bold=False, italic=False, color=BODY) -> None:
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color


# Curated high-yield clinical key terms (bolded max once per paragraph for calm textbook scannability)
_KEY_TERMS_PATTERN = re.compile(
    r"("
    r"\b(?:Total Parenteral Nutrition|Peripheral Parenteral Nutrition|Central Parenteral Nutrition|"
    r"Parenteral Nutrition|Enteral Nutrition|Nutrition Care Process|Medical Nutrition Therapy|"
    r"peripheral venous thrombophlebitis|thrombophlebitis|refeeding syndrome|"
    r"bolus feeding|continuous feeding|intermittent feeding|cyclic feeding|"
    r"clear liquid diet|full liquid diet|soft diet|bland diet|low-residue diet|high-fiber diet|"
    r"nasogastric|nasojejunal|nasoduodenal|gastrostomy|jejunostomy|"
    r"paralytic ileus|mesenteric ischemia|small bowel obstruction|GI fistula|"
    r"nitrogen balance|osmolarity|hyperosmolarity|extravasation|cardiac tamponade|"
    r"cholestatic jaundice|hyperglycemia|hypoglycemia|hyperlipidemia|hyperammonaemia|azotemia|"
    r"dumping syndrome|peptic ulcer|celiac disease|diverticular disease|"
    r"ulcerative colitis|Crohn[’']s disease|steatorrhea|malabsorption|"
    r"phenylketonuria|galactos[ae]mia|lactose intolerance|cow[’']s milk protein allergy|"
    r"dysphagia|dyspepsia|kwashiorkor|marasmus|basal metabolic rate|"
    r"glycemic index|exchange list|dietary fiber|soluble fiber|insoluble fiber|"
    r"anaphylaxis|sepsis|SOAP format|PES statement|ADIME|"
    r"PPN|CPN|TPN|PEG|PEJ|GERD|PKU|MSUD|BMI|MUAC|BMR|REE|TEE|BEE)\b"
    r"|(?<!\w)(?:[<>≤≥]=?\s*)?\d+(?:[–\-]\d+)?\s*(?:mOsm/(?:L|kg)|kcal/(?:kg|day|mL|d)|g/kg(?:/day)?|mL/(?:kg|hr|h|day|d)|hours?|hrs?|°)(?!\w)"
    r")",
    re.I,
)


# Strip inline reference citations & expand unclear shorthand abbreviations for clean student-facing prose
_INLINE_CITE_RE = re.compile(
    r"\s*\[[^\]]*(?:Krause|Nelms|KFCT|MoH|PNP|LN\s+Pediatrics|Lecturer\s+Review|PDF\s+p\.|App\.\s*\d+)[^\]]*\]",
    re.I,
)
_INLINE_PAGE_PAREN_RE = re.compile(
    r"\s*\((?:Printed p\.|PDF p\.\s*[\d–,\s]+|p\.\s*\d+|pp\.\s*[\d–,\s]+|Harmonized to Krause[^)]*|KRAUSE NCP[^)]*)\)",
    re.I,
)
_SHORTHAND_REPLACEMENTS: list[tuple[re.Pattern, str]] = [
    (re.compile(r"\bverify local guideline\b\s*;\s*note\s+Krause[^)]*", re.I), "verify against local clinical guideline"),
    (re.compile(r"\bWessel's Rule of Threes\s*[—–-]\s*verify[^)]*", re.I), "Wessel's Rule of Threes"),
    (re.compile(r"\bCa\s*/\s*Vit\.?\s*D\b", re.I), "calcium and vitamin D"),
    (re.compile(r"\bVit\.?\s*(B6|B12|A|C|D|E|K)\b"), r"Vitamin \1"),
    (re.compile(r"\bVit\.?\s+"), "Vitamin "),
    (re.compile(r"\bCore IEM MNT Principles\b"), "Core Management Principles for Inborn Errors of Metabolism"),
    (re.compile(r"\bIEMs\b"), "inborn errors of metabolism"),
    (re.compile(r"\bIEM\b"), "inborn error of metabolism"),
    (re.compile(r"\bMNT\b"), "Medical Nutrition Therapy"),
    (re.compile(r"\bCMPA\b"), "cow’s milk protein allergy"),
    (re.compile(r"\bBBB\b"), "blood–brain barrier"),
    (re.compile(r"(?<!Na\+/)(?<!\w)K\+(?!(?:\w|-ATPase))"), "potassium"),
    (re.compile(r"(?<!\w)Mg2\+(?!\w)"), "magnesium"),
    (re.compile(r"(?<!\w)Ca2\+(?!\w)"), "calcium"),
    (re.compile(r"(?<!\w)Na\+(?!(?:\w|/K\+))"), "sodium"),
    (re.compile(r"(?<!\w)PO4(?!\w)"), "phosphate"),
    (re.compile(r"(?<!\w)Cl−(?!\w)"), "chloride"),
    (re.compile(r"\bCa citrate\b"), "calcium citrate"),
    (re.compile(r"\bnon-haeme Fe\b"), "non-haeme iron"),
    (re.compile(r"\bCa \(mg\)\b"), "Calcium (mg)"),
    (re.compile(r"\bFe \(mg\)\b"), "Iron (mg)"),
    (re.compile(r"\bZn \(mg\)\b"), "Zinc (mg)"),
    (re.compile(r"\bCa, Fe\b"), "calcium, iron"),
    (re.compile(r"\bB12, Fe, C\b"), "vitamin B12, iron, and vitamin C"),
    (re.compile(r"\b↓\s*"), "Decreased "),
    (re.compile(r"\b↑\s*"), "Increased "),
    (re.compile(r"(?<!\w)↓\s*"), "Decreased "),
    (re.compile(r"(?<!\w)↑\s*"), "Increased "),
    (re.compile(r"\s*↔\s*"), " and "),
    (re.compile(r"\bCHO-"), "Carbohydrate "),
    (re.compile(r"\bPRO-"), "Protein "),
    (re.compile(r"\bFAT-"), "Fat "),
    (re.compile(r"\bCHO\b"), "carbohydrate"),
    (re.compile(r"\bPRO\b"), "protein"),
    (re.compile(r"\bapprox\.\s*"), "approximately "),
    (re.compile(r"\bwks\b"), "weeks"),
    (re.compile(r"\bwt\b"), "weight"),
    (re.compile(r"\bht\b"), "height"),
    (re.compile(r"\bveg\b"), "vegetables"),
    (re.compile(r"\bRx\b"), "treatment"),
    (re.compile(r"\bEFAD\b"), "essential fatty acid deficiency"),
    (re.compile(r"\b(\d+)\s*h\b(?!\w)"), r"\1 hours"),
    (re.compile(r"\bmin–2 hours\b"), "minutes to 2 hours"),
]


def polish_student_text(text: str, strip_citations: bool = True) -> str:
    """Remove inline PDF/book citations and expand unclear shorthand abbreviations for clean student reading."""
    s = str(text)
    if strip_citations:
        s = _INLINE_CITE_RE.sub("", s)
        s = _INLINE_PAGE_PAREN_RE.sub("", s)
    for pat, repl in _SHORTHAND_REPLACEMENTS:
        s = pat.sub(repl, s)
    # Collapse accidental duplicate expansions like "Medical Nutrition Therapy (Medical Nutrition Therapy)"
    s = re.sub(r"\b([A-Za-z][A-Za-z\s’'-]{3,45}?)\s*\(\s*\1\s*\)", r"\1", s, flags=re.I)
    # Fix punctuation spacing left behind after removing inline citations
    s = re.sub(r"\s+([.,;:!?])", r"\1", s)
    s = re.sub(r"\(\s*\)", "", s)
    s = re.sub(r"  +", " ", s)
    # Keep "Decreased/Increased" lowercase mid-sentence unless start of line/cell
    s = re.sub(r"([,;:\u2014–] )\b(Decreased|Increased)\b", lambda m: m.group(1) + m.group(2).lower(), s)
    return s.strip()


def _add_rich_runs(p, text: str, size: float = 9.5, base_color=BODY, highlight_terms: bool = True) -> None:
    """Render paragraph prose with optional restrained textbook bolding of key clinical terms."""
    if not highlight_terms:
        _set_run_font(p.add_run(text), size=size, color=base_color)
        return
    seen: set[str] = set()
    pos = 0
    for m in _KEY_TERMS_PATTERN.finditer(text):
        key = m.group(0).lower()
        if key in seen:
            continue
        seen.add(key)
        if m.start() > pos:
            _set_run_font(p.add_run(text[pos : m.start()]), size=size, color=base_color)
        _set_run_font(p.add_run(m.group(0)), size=size, bold=True, color=HEADING)
        pos = m.end()
    if pos < len(text):
        _set_run_font(p.add_run(text[pos:]), size=size, color=base_color)


def add_accent_stripe(doc: Document, height_pt: int = 5, width_mm: float = 170.0) -> None:
    tbl = doc.add_table(rows=1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    _set_table_fixed_width(tbl, width_mm)
    _set_col_widths(tbl, [width_mm * 0.60, width_mm * 0.40])
    for idx, hex_c in enumerate((NAVY_HEX, GOLD_HEX)):
        c = tbl.cell(0, idx)
        _set_cell_shading(c, hex_c)
        _set_cell_borders(c)
        _set_cell_margins(c, top=0, bottom=0, left=0, right=0)
        p = c.paragraphs[0]
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        r = p.add_run(" ")
        r.font.size = Pt(height_pt)
    # Set exact row height
    trPr = tbl.rows[0]._tr.get_or_add_trPr()
    trPr.append(parse_xml(f'<w:trHeight {nsdecls("w")} w:val="{height_pt * 20}" w:hRule="exact"/>'))


def _apply_running_hf(section, unit_label: str, topic_label: str, ink_color=NAVY) -> None:
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    section.different_first_page_header_footer = False

    # Keep header empty (user preference: no running header, retain footer)
    hp = section.header.paragraphs[0]
    hp.text = ""

    fp = section.footer.paragraphs[0]
    fp.paragraph_format.space_before = Pt(4)
    fpPr = fp._p.get_or_add_pPr()
    fpPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="3" w:color="{BORDER_HEX}"/></w:pBdr>'))
    fpPr.append(parse_xml(f'<w:tabs {nsdecls("w")}><w:tab w:val="right" w:pos="9638"/></w:tabs>'))
    fr1 = fp.add_run("BrightPath Portal")
    _set_run_font(fr1, size=7.8, color=MUTED)
    fr_url = fp.add_run("  ·  www.tvethub.co.ke")
    _set_run_font(fr_url, size=7.6, color=MUTED)
    fr2 = fp.add_run("\tPage ")
    _set_run_font(fr2, size=7.8, color=MUTED)
    r_pg = fp.add_run()
    _set_run_font(r_pg, size=7.8, bold=True, color=ink_color)
    _add_page_number_field(r_pg)
    fr3 = fp.add_run(" of ")
    _set_run_font(fr3, size=7.8, color=MUTED)
    r_np = fp.add_run()
    _set_run_font(r_np, size=7.8, color=MUTED)
    _add_numpages_field(r_np)


class BrightPathHandbook:
    """High-level builder for institutional BrightPath A4 DOCX handbooks."""

    def __init__(self, unit_code: str, unit_title: str, module_label: str, subtitle: str, hours_text: str, hierarchical_indent: bool = False, plain_academic: bool = False):
        self.doc = Document()
        self.unit_code = unit_code
        self.unit_title = unit_title
        self.module_label = module_label
        self.subtitle = subtitle
        self.hours_text = hours_text
        self.hierarchical_indent = hierarchical_indent
        self.plain_academic = plain_academic
        self._cur_depth = 2
        self._h2_prefix = ""
        self._h3_seq = 0
        self._h4_seq = 0

        # Configure base Normal style
        normal = self.doc.styles["Normal"]
        normal.font.name = "Aptos"
        normal.font.size = Pt(9.8)
        normal.font.color.rgb = BODY
        normal.paragraph_format.line_spacing = 1.18
        normal.paragraph_format.space_after = Pt(4.5)

        # Configure document core properties
        cp = self.doc.core_properties
        cp.title = f"{unit_code} {unit_title} — Complete Study Notes"
        cp.author = "BrightPath Learning Portal"
        cp.subject = f"KNEC Diploma in Nutrition and Dietetics — {module_label}"
        cp.category = "Nutrition & Dietetics"

        # Configure cover section
        cover = self.doc.sections[0]
        _configure_a4_section(cover)
        cover.different_first_page_header_footer = True
        self._build_cover()

    def _build_cover(self) -> None:
        # Always retain BrightPath brand Navy & Kenyan Gold styling on the cover page
        add_accent_stripe(self.doc, height_pt=6, width_mm=170.0)
        self.add_spacer(44)

        logo_png = Path(__file__).resolve().parent.parent / "public" / "logo" / "brightpath-icon-192.png"
        if logo_png.exists():
            p_logo = self.doc.add_paragraph()
            p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_logo.paragraph_format.space_before = Pt(0)
            p_logo.paragraph_format.space_after = Pt(6)
            p_logo.add_run().add_picture(str(logo_png), width=Mm(13.0))

        p_brand = self.doc.add_paragraph()
        p_brand.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_brand.paragraph_format.space_before = Pt(0)
        p_brand.paragraph_format.space_after = Pt(46)
        r_brand = p_brand.add_run("BRIGHTPATH LEARNING PORTAL  ·  KENYA TVET")
        _set_run_font(r_brand, size=8.5, bold=True, color=GOLD_TEXT)

        p2 = self.doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p2.paragraph_format.space_before = Pt(0)
        p2.paragraph_format.space_after = Pt(44)
        r2 = p2.add_run("Diploma in Nutrition and Dietetics")
        _set_run_font(r2, size=11.0, bold=True, color=NAVY)

        p_title = self.doc.add_paragraph()
        p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_title.paragraph_format.line_spacing = 1.1
        p_title.paragraph_format.space_before = Pt(0)
        p_title.paragraph_format.space_after = Pt(18)
        rt = p_title.add_run(self.unit_title.upper())
        _set_run_font(rt, name="Georgia", size=34, bold=True, color=NAVY)

        # Centered Kenyan Gold rule
        div = self.doc.add_table(rows=1, cols=1)
        div.alignment = WD_TABLE_ALIGNMENT.CENTER
        _set_table_fixed_width(div, 42.0)
        _set_col_widths(div, [42.0])
        c = div.cell(0, 0)
        _set_cell_shading(c, GOLD_HEX)
        _set_cell_borders(c)
        _set_cell_margins(c, 0, 0, 0, 0)
        cp = c.paragraphs[0]
        cp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cp.paragraph_format.space_after = Pt(0)
        cp.add_run(" ").font.size = Pt(3)
        div.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:trHeight {nsdecls("w")} w:val="60" w:hRule="exact"/>'))

        self.add_spacer(18)

        p_badge = self.doc.add_paragraph()
        p_badge.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_badge.paragraph_format.space_before = Pt(0)
        p_badge.paragraph_format.space_after = Pt(4)
        if self.unit_code and self.unit_code != self.module_label:
            badge_txt = f"Unit {self.unit_code}  ·  {self.module_label}"
        else:
            badge_txt = f"Diploma in Nutrition and Dietetics  ·  {self.module_label}"
        rb = p_badge.add_run(badge_txt)
        _set_run_font(rb, size=10.5, bold=True, color=GOLD_TEXT)

        if self.subtitle:
            p_sub = self.doc.add_paragraph()
            p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_sub.paragraph_format.space_before = Pt(0)
            p_sub.paragraph_format.space_after = Pt(4)
            rs = p_sub.add_run(self.subtitle)
            _set_run_font(rs, size=9.8, bold=True, color=NAVY)

        self.add_spacer(200)

        p_foot = self.doc.add_paragraph()
        p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_foot.paragraph_format.space_before = Pt(0)
        p_foot.paragraph_format.space_after = Pt(0)
        pPr = p_foot._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="6" w:color="{BORDER_HEX}"/></w:pBdr>'))
        rf = p_foot.add_run("www.tvethub.co.ke")
        _set_run_font(rf, size=8.5, color=MUTED)

    def add_spacer(self, pt: float = 8) -> None:
        p = self.doc.add_paragraph()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(pt)
        r = p.add_run("")
        r.font.size = Pt(1)

    def new_section(self, topic_label: str) -> None:
        sec = self.doc.add_section(WD_SECTION.NEW_PAGE)
        _configure_a4_section(sec)
        _apply_running_hf(sec, self.unit_title, topic_label, ink_color=HEADING if self.plain_academic else NAVY)
        self._cur_depth = 2
        self._h2_prefix = ""
        self._h3_seq = 0
        self._h4_seq = 0

    def _body_indents(self, role: str) -> tuple[float, float]:
        """Return progressive (left_mm, first_line_mm) under the active heading depth."""
        d = self._cur_depth
        if role == "para":
            return (0.0, 0.0) if d <= 2 else ((5.0, 0.0) if d == 3 else (9.5, 0.0))
        if role == "list":
            return (6.5, -4.5) if d <= 2 else ((11.0, -4.5) if d == 3 else (15.0, -4.5))
        # sublist
        return (11.5, -4.5) if d <= 2 else ((16.0, -4.5) if d == 3 else (19.5, -4.5))

    def add_topic_banner(self, code: str, title: str, meta_line: str) -> None:
        ink = HEADING if self.plain_academic else NAVY
        if not self.plain_academic:
            add_accent_stripe(self.doc, height_pt=4)
            self.add_spacer(4)
        if code and code.strip():
            p_k = self.doc.add_paragraph()
            p_k.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p_k.paragraph_format.space_before = Pt(3)
            p_k.paragraph_format.space_after = Pt(1)
            p_k.paragraph_format.keep_with_next = True
            _set_run_font(p_k.add_run(code.upper()), size=8.5, bold=True, color=MUTED if self.plain_academic else GOLD_TEXT)
        p_t = self.doc.add_paragraph()
        p_t.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_t.paragraph_format.space_before = Pt(1)
        p_t.paragraph_format.space_after = Pt(8)
        p_t.paragraph_format.keep_with_next = True
        _set_run_font(p_t.add_run(title), size=17.5, bold=True, color=ink)
        pPr = p_t._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="8" w:space="4" w:color="{BORDER_HEX}"/></w:pBdr>'))

    def add_h2(self, text: str) -> None:
        text = polish_student_text(text)
        ink = HEADING if self.plain_academic else NAVY
        m_h2 = re.match(r"^(\d+\.\d+)\b", text.strip())
        self._h2_prefix = m_h2.group(1) if m_h2 else ""
        self._h3_seq = 0
        self._h4_seq = 0
        self._cur_depth = 2
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Mm(0)
        p.paragraph_format.first_line_indent = Mm(0)
        p.paragraph_format.space_before = Pt(15)
        p.paragraph_format.space_after = Pt(5)
        p.paragraph_format.keep_with_next = True
        _set_run_font(p.add_run(text.upper()), size=11.4, bold=True, color=ink)
        pPr = p._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="4" w:space="2" w:color="{BORDER_HEX}"/></w:pBdr>'))

    def add_h3(self, text: str) -> None:
        text = polish_student_text(text)
        ink = HEADING if self.plain_academic else NAVY
        self._h3_seq += 1
        self._h4_seq = 0
        self._cur_depth = 3
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(10.5)
        p.paragraph_format.space_after = Pt(3.0)
        p.paragraph_format.keep_with_next = True
        if self.hierarchical_indent:
            p.paragraph_format.left_indent = Mm(2.0)
            p.paragraph_format.first_line_indent = Mm(0)
            m_pre = re.match(r"^(\d+\.\d+\.\d+)\s+(.+)$", text.strip())
            if m_pre:
                lbl, title = m_pre.group(1), m_pre.group(2)
            elif self._h2_prefix:
                lbl, title = f"{self._h2_prefix}.{self._h3_seq}", text.strip()
            else:
                lbl, title = f"{self._h3_seq}.", text.strip()
            _set_run_font(p.add_run(f"{lbl}  "), size=10.1, bold=True, color=ink)
            _set_run_font(p.add_run(title), size=10.1, bold=True, color=ink)
        else:
            p.paragraph_format.left_indent = Mm(3.8)
            p.paragraph_format.first_line_indent = Mm(-3.8)
            _set_run_font(p.add_run("▸  "), size=8.6, bold=True, color=MUTED if self.plain_academic else GOLD_TEXT)
            _set_run_font(p.add_run(text), size=10.2, bold=True, color=ink)

    def add_h4(self, text: str) -> None:
        """Minor nested sub-heading (e.g. Symptoms, Causes, Management, Advantages) indented clearly under H3."""
        text = polish_student_text(text)
        ink = HEADING if self.plain_academic else NAVY
        self._h4_seq += 1
        self._cur_depth = 4
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(7.0)
        p.paragraph_format.space_after = Pt(2.2)
        p.paragraph_format.keep_with_next = True
        if self.hierarchical_indent:
            idx = self._h4_seq - 1
            alpha = chr(97 + (idx % 26)) if idx < 26 else f"{chr(97 + (idx // 26) - 1)}{chr(97 + (idx % 26))}"
            p.paragraph_format.left_indent = Mm(9.5)
            p.paragraph_format.first_line_indent = Mm(-4.5)
            _set_run_font(p.add_run(f"({alpha})  "), size=9.2, bold=True, color=ink)
            _set_run_font(p.add_run(text), size=9.5, bold=True, italic=False, color=HEADING)
        else:
            p.paragraph_format.left_indent = Mm(3.8)
            p.paragraph_format.first_line_indent = Mm(0)
            _set_run_font(p.add_run(text), size=9.5, bold=True, italic=False, color=HEADING if self.plain_academic else RGBColor(0x92, 0x40, 0x0E))

    def add_table_caption(self, text: str) -> None:
        text = polish_student_text(text)
        ink = HEADING if self.plain_academic else NAVY
        p = self.doc.add_paragraph()
        p.paragraph_format.space_before = Pt(7.5)
        p.paragraph_format.space_after = Pt(2.5)
        p.paragraph_format.keep_with_next = True
        if ":" in text:
            lead, rest = text.split(":", 1)
            _set_run_font(p.add_run(lead + ":"), size=8.8, bold=True, color=ink)
            _set_run_font(p.add_run(rest), size=8.8, bold=True, color=HEADING)
        else:
            _set_run_font(p.add_run(text), size=8.8, bold=True, color=ink)

    def add_numbered_raw(self, label: str, text: str, bold_lead: bool = True) -> None:
        """Render a single numbered item preserving its exact original number/letter (never resets to 1.)."""
        text = polish_student_text(text)
        ink = HEADING if self.plain_academic else NAVY
        li, fl = self._body_indents("list") if self.hierarchical_indent else (5.2, -5.2)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Mm(li)
        p.paragraph_format.first_line_indent = Mm(fl)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(2.8)
        p.paragraph_format.line_spacing = 1.15
        _set_run_font(p.add_run(f"{label}  "), size=9.3, bold=True, color=ink)
        if bold_lead and ":" in text and len(text.split(":", 1)[0]) <= 45 and not text.split(":", 1)[0].startswith("http"):
            lead, rest = text.split(":", 1)
            _set_run_font(p.add_run(lead + ":"), size=9.5, bold=True, color=HEADING)
            _add_rich_runs(p, rest, size=9.5, base_color=BODY, highlight_terms=not self.plain_academic)
        else:
            _add_rich_runs(p, text, size=9.5, base_color=BODY, highlight_terms=not self.plain_academic)

    def add_para(self, text: str, bold_lead: str | None = None, space_after: float = 5.0) -> None:
        text = polish_student_text(text)
        if bold_lead:
            bold_lead = polish_student_text(bold_lead)
        li, fl = self._body_indents("para") if self.hierarchical_indent else (0.0, 0.0)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Mm(li)
        p.paragraph_format.first_line_indent = Mm(fl)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.line_spacing = 1.18
        if bold_lead:
            _set_run_font(p.add_run(bold_lead + " "), size=9.6, bold=True, color=HEADING)
        _add_rich_runs(p, text, size=9.6, base_color=BODY, highlight_terms=not self.plain_academic)

    def _emit_list_runs(self, p, item: str, bold_lead_max: int, size: float = 9.5) -> None:
        if ":" in item and len(item.split(":", 1)[0]) <= bold_lead_max and not item.split(":", 1)[0].startswith("http"):
            lead, rest = item.split(":", 1)
            _set_run_font(p.add_run(lead + ":"), size=size, bold=True, color=HEADING)
            _add_rich_runs(p, rest, size=size, base_color=BODY, highlight_terms=not self.plain_academic)
        else:
            _add_rich_runs(p, item, size=size, base_color=BODY, highlight_terms=not self.plain_academic)

    def add_bullets(
        self,
        items: Iterable[str],
        strip_citations: bool = True,
        style: str = "dot",
        bold_lead_max: int = 42,
        level: int = 0,
    ) -> None:
        """Render clean flush-margin bullets with optional nested sub-bullet level (`level=1` renders `◦  ` indented deeper)."""
        glyph_map = {
            "dot": ("•  ", 9.6, NAVY if self.hierarchical_indent else GOLD_TEXT),
            "check": ("✓  ", 9.0, RGBColor(0x0F, 0x51, 0x32)),
            "diamond": ("◆  ", 7.4, NAVY),
            "dash": ("–  ", 9.8, NAVY if self.hierarchical_indent else GOLD_TEXT),
            "square": ("▪  ", 8.5, NAVY if self.hierarchical_indent else GOLD_TEXT),
        }
        ink = HEADING if self.plain_academic else NAVY
        if level >= 1:
            glyph, g_sz, g_col = ("◦  ", 9.0, ink)
            text_sz = 9.2
            li, fl = self._body_indents("sublist") if self.hierarchical_indent else (8.8, -4.5)
        else:
            glyph, g_sz, g_col = ("•  ", 9.5, ink) if self.plain_academic else glyph_map.get(style, glyph_map["dot"])
            text_sz = 9.5
            li, fl = self._body_indents("list") if self.hierarchical_indent else (3.8, -3.8)
        for item in items:
            if strip_citations:
                item = polish_student_text(item)
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Mm(li)
            p.paragraph_format.first_line_indent = Mm(fl)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.4 if level >= 1 else 2.8)
            p.paragraph_format.line_spacing = 1.15
            _set_run_font(p.add_run(glyph), size=g_sz, bold=True, color=g_col)
            self._emit_list_runs(p, item, bold_lead_max=bold_lead_max, size=text_sz)

    def add_sub_bullets(self, items: Iterable[str], strip_citations: bool = True, bold_lead_max: int = 42) -> None:
        """Render visually distinct Level-1 nested child bullets (`◦  `, deeper indent) beneath a parent item."""
        self.add_bullets(items, strip_citations=strip_citations, bold_lead_max=bold_lead_max, level=1)

    def add_multi_column_list(
        self,
        items: Iterable[str],
        cols: int = 2,
        style: str = "dot",
        strip_citations: bool = True,
        bold_lead_max: int = 42,
        numbered: bool = False,
    ) -> None:
        """Render short bullets or numbered items in a borderless multi-column grid to utilize horizontal page width."""
        item_list = [polish_student_text(x) if strip_citations else str(x) for x in items]
        item_list = [x for x in item_list if x.strip()]
        if not item_list:
            return
        cols = max(2, min(3, int(cols)))
        n_rows = (len(item_list) + cols - 1) // cols
        inset_mm = self._body_indents("para")[0] if self.hierarchical_indent else 3.8
        total_w = round(170.0 - inset_mm, 2)

        tbl = self.doc.add_table(rows=n_rows, cols=cols)
        tbl.alignment = WD_TABLE_ALIGNMENT.LEFT
        _set_table_fixed_width(tbl, total_w)
        tblPr = tbl._tbl.tblPr
        for old_bdr in tblPr.findall(qn("w:tblBorders")):
            tblPr.remove(old_bdr)
        for old_ind in tblPr.findall(qn("w:tblInd")):
            tblPr.remove(old_ind)
        tblPr.append(parse_xml(f'<w:tblInd {nsdecls("w")} w:w="{int(round(inset_mm * 56.6929))}" w:type="dxa"/>'))
        tblPr.append(
            parse_xml(
                f'<w:tblBorders {nsdecls("w")}>'
                f'<w:top w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
                f'<w:left w:val="single" w:sz="4" w:space="0" w:color="{BORDER_LIGHT_HEX}"/>'
                f'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
                f'<w:right w:val="single" w:sz="4" w:space="0" w:color="{BORDER_LIGHT_HEX}"/>'
                f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{BORDER_LIGHT_HEX}"/>'
                f'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="{BORDER_LIGHT_HEX}"/>'
                '</w:tblBorders>'
            )
        )
        col_w = round(total_w / cols, 2)
        col_widths = [col_w] * (cols - 1) + [round(total_w - col_w * (cols - 1), 2)]
        _set_col_widths(tbl, col_widths)

        glyph_map = {
            "dot": ("•  ", 9.6, NAVY if self.hierarchical_indent else GOLD_TEXT),
            "check": ("✓  ", 9.0, RGBColor(0x0F, 0x51, 0x32)),
            "diamond": ("◆  ", 7.4, NAVY),
            "dash": ("–  ", 9.8, NAVY if self.hierarchical_indent else GOLD_TEXT),
            "square": ("▪  ", 8.5, NAVY if self.hierarchical_indent else GOLD_TEXT),
        }
        glyph, g_sz, g_col = ("•  ", 9.5, HEADING) if self.plain_academic else glyph_map.get(style, glyph_map["dot"])

        for r in range(n_rows):
            tbl.rows[r]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
            for c in range(cols):
                idx = r * cols + c
                cell = tbl.cell(r, c)
                cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
                _set_cell_shading(cell, "FFFFFF")
                _set_cell_margins(cell, top=55, bottom=55, left=105, right=105)
                p = cell.paragraphs[0]
                p.alignment = WD_ALIGN_PARAGRAPH.LEFT
                p.paragraph_format.space_before = Pt(0)
                p.paragraph_format.space_after = Pt(0)
                p.paragraph_format.line_spacing = 1.14
                if idx < len(item_list):
                    p.paragraph_format.left_indent = Mm(4.2)
                    p.paragraph_format.first_line_indent = Mm(-4.2)
                    if numbered:
                        _set_run_font(p.add_run(f"{idx + 1}.  "), size=9.2, bold=True, color=HEADING if self.plain_academic else NAVY)
                    else:
                        _set_run_font(p.add_run(glyph), size=g_sz, bold=True, color=g_col)
                    self._emit_list_runs(p, item_list[idx], bold_lead_max=bold_lead_max, size=9.4)
        self.add_spacer(4)

    def add_subbullets(self, items: Iterable[str], strip_citations: bool = True) -> None:
        """Level-2 nested bullets (◦) cleanly indented beneath top-level bullets or numbered items."""
        li, fl = self._body_indents("sublist") if self.hierarchical_indent else (9.0, -3.6)
        for item in items:
            if strip_citations:
                item = polish_student_text(item)
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Mm(li)
            p.paragraph_format.first_line_indent = Mm(fl)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.2)
            p.paragraph_format.line_spacing = 1.14
            _set_run_font(p.add_run("◦  "), size=8.8, bold=True, color=MUTED)
            if ":" in item and len(item.split(":", 1)[0]) <= 40 and not item.split(":", 1)[0].startswith("http"):
                lead, rest = item.split(":", 1)
                _set_run_font(p.add_run(lead + ":"), size=9.3, bold=True, color=HEADING)
                _add_rich_runs(p, rest, size=9.3, base_color=BODY, highlight_terms=not self.plain_academic)
            else:
                _add_rich_runs(p, item, size=9.3, base_color=BODY, highlight_terms=not self.plain_academic)

    def add_subnumbered(self, items: Iterable[str], labels: list[str] | None = None, bold_lead_max: int = 42) -> None:
        """Level-2 nested lettering/roman numbering ((a), (b), ... or (i), (ii), ...) indented cleanly under Level 1."""
        li, fl = self._body_indents("sublist") if self.hierarchical_indent else (10.2, -5.0)
        lbl_col = NAVY if self.hierarchical_indent else GOLD_TEXT
        for idx, item in enumerate(items):
            item = polish_student_text(item)
            lbl = labels[idx] if labels and idx < len(labels) else f"({chr(97 + (idx % 26))})"
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Mm(li)
            p.paragraph_format.first_line_indent = Mm(fl)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.2)
            p.paragraph_format.line_spacing = 1.14
            _set_run_font(p.add_run(f"{lbl}  "), size=9.0, bold=True, color=lbl_col)
            if ":" in item and len(item.split(":", 1)[0]) <= bold_lead_max and not item.split(":", 1)[0].startswith("http"):
                lead, rest = item.split(":", 1)
                _set_run_font(p.add_run(lead + ":"), size=9.3, bold=True, color=HEADING)
                _add_rich_runs(p, rest, size=9.3, base_color=BODY, highlight_terms=not self.plain_academic)
            else:
                _add_rich_runs(p, item, size=9.3, base_color=BODY, highlight_terms=not self.plain_academic)

    def add_numbered(self, items: Iterable[str], bold_lead_max: int = 45) -> None:
        ink = HEADING if self.plain_academic else NAVY
        li, fl = self._body_indents("list") if self.hierarchical_indent else (5.2, -5.2)
        for idx, item in enumerate(items, 1):
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Mm(li)
            p.paragraph_format.first_line_indent = Mm(fl)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.8)
            p.paragraph_format.line_spacing = 1.15
            _set_run_font(p.add_run(f"{idx}.  "), size=9.3, bold=True, color=ink)
            if ":" in item and len(item.split(":", 1)[0]) <= bold_lead_max and not item.split(":", 1)[0].startswith("http"):
                lead, rest = item.split(":", 1)
                _set_run_font(p.add_run(lead + ":"), size=9.5, bold=True, color=HEADING)
                _set_run_font(p.add_run(rest), size=9.5, color=BODY)
            else:
                _set_run_font(p.add_run(item), size=9.5, color=BODY)

    def add_callout(self, title: str, lines: Iterable[str], accent_hex: str = NAVY_HEX, fill_hex: str = TINT_HEX, icon_path: Path | str | None = None, trailing_spacer: bool = True) -> None:
        if self.plain_academic:
            icon_path = None
            accent_hex = BODY_HEX
            fill_hex = "FFFFFF"
        elif icon_path is None:
            icon_dir = Path(__file__).resolve().parent.parent / "materials" / "POLISHED NOTES" / "_assets" / "icons"
            t_low = title.lower()
            if "practical" in t_low:
                cand = icon_dir / "icon_practical.png"
            elif "review" in t_low or "question" in t_low:
                cand = icon_dir / "icon_review.png"
            elif "competence" in t_low or "objective" in t_low:
                cand = icon_dir / "icon_objectives.png"
            elif "safety" in t_low or "confidential" in t_low or "rule" in t_low:
                cand = icon_dir / "icon_alert.png"
            else:
                cand = None
            icon_path = cand if cand and cand.exists() else None

        tbl = self.doc.add_table(rows=1, cols=2 if icon_path else 1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        _set_table_fixed_width(tbl, 170.0)
        title_col = HEADING if self.plain_academic else (NAVY if accent_hex == NAVY_HEX else GOLD_TEXT)
        if icon_path:
            # 2-column callout: left = vertically centered large icon badge, right = title + bullets
            _set_col_widths(tbl, [16.0, 154.0])
            ci, c = tbl.cell(0, 0), tbl.cell(0, 1)
            ci.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            _set_cell_shading(ci, fill_hex)
            _set_cell_margins(ci, top=125, bottom=115, left=150, right=40)
            _set_cell_borders(
                ci,
                top=(BORDER_LIGHT_HEX, 4, "single"),
                bottom=(BORDER_LIGHT_HEX, 4, "single"),
                left=(accent_hex, 24, "single"),
                right=None,
            )
            pi = ci.paragraphs[0]
            pi.alignment = WD_ALIGN_PARAGRAPH.CENTER
            pi.paragraph_format.space_before = Pt(2)
            pi.paragraph_format.space_after = Pt(0)
            pi.add_run().add_picture(str(icon_path), width=Mm(10.8))

            _set_cell_shading(c, fill_hex)
            _set_cell_margins(c, top=115, bottom=115, left=90, right=160)
            _set_cell_borders(
                c,
                top=(BORDER_LIGHT_HEX, 4, "single"),
                bottom=(BORDER_LIGHT_HEX, 4, "single"),
                left=None,
                right=(BORDER_LIGHT_HEX, 4, "single"),
            )
        else:
            _set_col_widths(tbl, [170.0])
            c = tbl.cell(0, 0)
            _set_cell_shading(c, fill_hex)
            _set_cell_margins(c, top=115, bottom=115, left=180, right=160)
            _set_cell_borders(
                c,
                top=(BORDER_LIGHT_HEX, 4, "single"),
                bottom=(BORDER_LIGHT_HEX, 4, "single"),
                left=(accent_hex, 24, "single"),
                right=(BORDER_LIGHT_HEX, 4, "single"),
            )

        display_title = (
            "Learning Objectives"
            if ("competence" in title.lower() and "objective" in title.lower())
            or re.match(r"^(?:specific\s+)?learning\s+objectives?$", title.strip(), re.I)
            else title
        )
        normalized_lines: list[str] = []
        for raw_line in lines:
            text_line = polish_student_text(raw_line)
            if not text_line:
                continue
            if display_title == "Learning Objectives":
                if re.match(r"^competence\s*:", text_line, re.I):
                    normalized_lines.append(re.sub(r"^competence\s*:\s*", "", text_line, flags=re.I).strip())
                    continue
                if "• " in text_line and not text_line.startswith("• "):
                    head, tail = text_line.split("•", 1)
                    if head.strip():
                        normalized_lines.append(head.strip())
                    for part in tail.split("•"):
                        if part.strip():
                            normalized_lines.append(f"• {part.strip()}")
                    continue
            normalized_lines.append(text_line)

        p0 = c.paragraphs[0]
        p0.paragraph_format.space_before = Pt(0)
        p0.paragraph_format.space_after = Pt(3.5)
        _set_run_font(p0.add_run(display_title.upper()), size=9.0, bold=True, color=title_col)
        for line in normalized_lines:
            p = c.add_paragraph()
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.4)
            p.paragraph_format.line_spacing = 1.15
            if line.startswith("• "):
                p.paragraph_format.left_indent = Mm(4.2)
                p.paragraph_format.first_line_indent = Mm(-2.8)
                _set_run_font(p.add_run("•  "), size=8.8, bold=True, color=title_col)
                _set_run_font(p.add_run(line[2:]), size=9.2, color=BODY)
            elif re.match(r"^\d+\.\s+", line):
                m_q = re.match(r"^(\d+\.)\s+(.*)$", line)
                p.paragraph_format.left_indent = Mm(5.2)
                p.paragraph_format.first_line_indent = Mm(-4.0)
                _set_run_font(p.add_run(m_q.group(1) + "  "), size=9.0, bold=True, color=title_col)
                _set_run_font(p.add_run(m_q.group(2)), size=9.2, color=BODY)
            else:
                _set_run_font(p.add_run(line), size=9.2, color=BODY)
        # Prevent splitting callout across pages
        tbl.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        if trailing_spacer:
            self.add_spacer(5)
        else:
            p_end = self.doc.add_paragraph()
            p_end.paragraph_format.space_before = Pt(0)
            p_end.paragraph_format.space_after = Pt(0)
            p_end.paragraph_format.line_spacing = Pt(1)
            r_end = p_end.add_run("")
            r_end.font.size = Pt(1)

    def add_summary_box(self, points: list[str], title: str = "Key Takeaways") -> None:
        """Optional compact end-of-topic summary box for dense clinical units."""
        self.add_callout(
            title,
            [f"• {pt}" for pt in points],
            accent_hex=NAVY_HEX,
            fill_hex=TINT_HEX,
        )

    def add_activity_box(
        self,
        steps: Iterable[str],
        title: str | None = None,
        materials: str | None = None,
        output: str | None = None,
        numbered: bool = True,
    ) -> None:
        """Render a concise, bordered gray-background box for direct student practical activities."""
        label = polish_student_text(title) if title and title.strip() else "Activity"
        ink = HEADING if self.plain_academic else NAVY
        if self.hierarchical_indent:
            self._h3_seq += 1
            self._h4_seq = 0
            if self._h2_prefix:
                title_lbl = f"{self._h2_prefix}.{self._h3_seq}  {label}"
            else:
                title_lbl = f"{self._h3_seq}.  {label}"
        else:
            title_lbl = label

        tbl = self.doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        _set_table_fixed_width(tbl, 170.0)
        _set_col_widths(tbl, [170.0])

        c = tbl.cell(0, 0)
        _set_cell_shading(c, STRIPE_HEX)
        _set_cell_margins(c, top=105, bottom=105, left=150, right=140)
        _set_cell_borders(
            c,
            top=(BORDER_HEX, 6, "single"),
            bottom=(BORDER_HEX, 6, "single"),
            left=(MUTED_HEX, 18, "single"),
            right=(BORDER_HEX, 6, "single"),
        )

        p0 = c.paragraphs[0]
        p0.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p0.paragraph_format.space_before = Pt(0)
        p0.paragraph_format.space_after = Pt(4)
        p0._p.get_or_add_pPr().append(
            parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="4" w:space="3" w:color="{BORDER_HEX}"/></w:pBdr>')
        )
        _set_run_font(p0.add_run(title_lbl), size=9.8, bold=True, color=ink)

        if materials and materials.strip():
            pm = c.add_paragraph()
            pm.alignment = WD_ALIGN_PARAGRAPH.LEFT
            pm.paragraph_format.space_before = Pt(0)
            pm.paragraph_format.space_after = Pt(3.5)
            pm.paragraph_format.line_spacing = 1.14
            _set_run_font(pm.add_run("Materials: "), size=8.9, bold=True, color=HEADING)
            _set_run_font(pm.add_run(polish_student_text(materials)), size=8.9, color=BODY)

        for idx, raw_step in enumerate(steps, 1):
            step = polish_student_text(raw_step)
            if not step:
                continue
            ps = c.add_paragraph()
            ps.alignment = WD_ALIGN_PARAGRAPH.LEFT
            ps.paragraph_format.left_indent = Mm(5.2)
            ps.paragraph_format.first_line_indent = Mm(-4.5)
            ps.paragraph_format.space_before = Pt(0)
            ps.paragraph_format.space_after = Pt(2.2)
            ps.paragraph_format.line_spacing = 1.14
            prefix = f"{idx}.  " if numbered else "•  "
            _set_run_font(ps.add_run(prefix), size=9.0, bold=True, color=ink)
            self._emit_list_runs(ps, step, bold_lead_max=36, size=9.2)

        if output and output.strip():
            po = c.add_paragraph()
            po.alignment = WD_ALIGN_PARAGRAPH.LEFT
            po.paragraph_format.space_before = Pt(3.0)
            po.paragraph_format.space_after = Pt(0)
            po.paragraph_format.line_spacing = 1.14
            _set_run_font(po.add_run("Output: "), size=9.0, bold=True, color=HEADING)
            _set_run_font(po.add_run(polish_student_text(output)), size=9.0, color=BODY)

        tbl.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        self.add_spacer(3)

    def add_table(self, headers: list[str], rows: list[list[str]], col_widths_mm: list[float] | None = None, font_size: float = 8.7) -> None:
        tbl = self.doc.add_table(rows=1 + len(rows), cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        total_w = 170.0
        _set_table_fixed_width(tbl, total_w)
        if self.plain_academic:
            tblPr = tbl._tbl.tblPr
            tblPr.append(
                parse_xml(
                    f'<w:tblBorders {nsdecls("w")}>'
                    f'<w:top w:val="single" w:sz="8" w:space="0" w:color="{HEADING_HEX}"/>'
                    f'<w:bottom w:val="single" w:sz="8" w:space="0" w:color="{HEADING_HEX}"/>'
                    f'<w:left w:val="none"/>'
                    f'<w:right w:val="none"/>'
                    f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="{BORDER_HEX}"/>'
                    f'<w:insideV w:val="none"/>'
                    f'</w:tblBorders>'
                )
            )
        else:
            _set_table_borders(tbl)
        if col_widths_mm is None:
            w = total_w / len(headers)
            col_widths_mm = [w] * len(headers)
        else:
            s_w = sum(col_widths_mm) or 1.0
            col_widths_mm = [round(cw * total_w / s_w, 2) for cw in col_widths_mm]
        _set_col_widths(tbl, col_widths_mm)

        # Header row
        hdr_tr = tbl.rows[0]._tr.get_or_add_trPr()
        hdr_tr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
        hdr_tr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        for j, h in enumerate(headers):
            h = polish_student_text(h)
            c = tbl.cell(0, j)
            c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            _set_cell_shading(c, "FFFFFF" if self.plain_academic else NAVY_HEX)
            if self.plain_academic:
                _set_cell_borders(
                    c,
                    top=(HEADING_HEX, 8, "single"),
                    bottom=(HEADING_HEX, 8, "single"),
                )
            _set_cell_margins(c, top=80, bottom=80, left=95, right=95)
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            _set_run_font(p.add_run(h), size=font_size, bold=True, color=HEADING if self.plain_academic else WHITE)

        # Body rows
        for i, row in enumerate(rows, 1):
            tbl.rows[i]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
            fill = "FFFFFF" if self.plain_academic else (STRIPE_HEX if i % 2 == 0 else "FFFFFF")
            for j, val in enumerate(row):
                c = tbl.cell(i, j)
                c.vertical_alignment = WD_ALIGN_VERTICAL.TOP
                _set_cell_shading(c, fill)
                _set_cell_margins(c, top=68, bottom=68, left=95, right=95)
                s_val = polish_student_text(str(val))
                lines = [ln for ln in s_val.split("\n") if ln.strip()] or [""]
                is_first_col_label = (
                    j == 0
                    and len(lines) == 1
                    and not lines[0].startswith(("▪ ", "• "))
                    and len(lines[0]) <= 36
                )
                for li, line in enumerate(lines):
                    p = c.paragraphs[0] if li == 0 else c.add_paragraph()
                    p.paragraph_format.space_before = Pt(0)
                    p.paragraph_format.space_after = Pt(1.8 if li < len(lines) - 1 else 0)
                    p.paragraph_format.line_spacing = 1.13
                    if line.startswith(("▪ ", "• ")):
                        p.paragraph_format.left_indent = Mm(3.6)
                        p.paragraph_format.first_line_indent = Mm(-2.3)
                        _set_run_font(p.add_run("• " if self.plain_academic else "▪ "), size=font_size - 0.5, bold=True, color=HEADING if self.plain_academic else GOLD_TEXT)
                        _set_run_font(p.add_run(line[2:].strip()), size=font_size, color=BODY)
                    else:
                        _set_run_font(
                            p.add_run(line),
                            size=font_size,
                            bold=is_first_col_label,
                            color=HEADING if is_first_col_label else BODY,
                        )
        self.add_spacer(5)

    def add_figure(self, image_path: Path | str, caption: str, width_mm: float = 160.0) -> None:
        img_p = Path(image_path)
        if not img_p.exists():
            raise FileNotFoundError(f"Missing figure asset: {img_p}")
        tbl = self.doc.add_table(rows=1, cols=1)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        _set_table_fixed_width(tbl, width_mm + 4)
        _set_col_widths(tbl, [width_mm + 4])
        c = tbl.cell(0, 0)
        _set_cell_shading(c, "FFFFFF")
        _set_cell_margins(c, top=60, bottom=60, left=60, right=60)
        _set_cell_borders(
            c,
            top=(BORDER_HEX, 4, "single"),
            bottom=(BORDER_HEX, 4, "single"),
            left=(BORDER_HEX, 4, "single"),
            right=(BORDER_HEX, 4, "single"),
        )
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(str(img_p), width=Mm(width_mm))
        tbl.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))

        pc = self.doc.add_paragraph()
        pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pc.paragraph_format.space_before = Pt(3)
        pc.paragraph_format.space_after = Pt(7)
        if ":" in caption:
            lead, rest = caption.split(":", 1)
            _set_run_font(pc.add_run(lead + ":"), size=8.2, bold=True, color=HEADING if self.plain_academic else NAVY)
            _set_run_font(pc.add_run(rest), size=8.2, italic=True, color=MUTED)
        else:
            _set_run_font(pc.add_run(caption), size=8.2, italic=True, color=MUTED)

    def add_review_box(self, questions: list[str]) -> None:
        self.add_callout(
            "Review Questions",
            [f"{i}.  {q}" for i, q in enumerate(questions, 1)],
            accent_hex=GOLD_HEX,
            fill_hex="FFFBEB",
            trailing_spacer=False,
        )

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(str(path))
