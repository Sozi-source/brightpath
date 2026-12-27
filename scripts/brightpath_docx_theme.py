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
    (re.compile(r"(?<!\w)K\+(?!\w)"), "potassium"),
    (re.compile(r"(?<!\w)Mg2\+(?!\w)"), "magnesium"),
    (re.compile(r"(?<!\w)Ca2\+(?!\w)"), "calcium"),
    (re.compile(r"(?<!\w)Na\+(?!\w)"), "sodium"),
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


def _add_rich_runs(p, text: str, size: float = 9.5, base_color=BODY) -> None:
    """Render paragraph prose with restrained textbook bolding of key clinical terms (max once per term per para)."""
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


def _apply_running_hf(section, unit_label: str, topic_label: str) -> None:
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    section.different_first_page_header_footer = False

    hp = section.header.paragraphs[0]
    hp.paragraph_format.space_after = Pt(4)
    pPr = hp._p.get_or_add_pPr()
    pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="4" w:space="3" w:color="{BORDER_HEX}"/></w:pBdr>'))
    pPr.append(parse_xml(f'<w:tabs {nsdecls("w")}><w:tab w:val="right" w:pos="9638"/></w:tabs>'))
    r1 = hp.add_run(unit_label)
    _set_run_font(r1, size=7.8, bold=True, color=NAVY)
    r2 = hp.add_run(f"\t{topic_label}")
    _set_run_font(r2, size=7.8, color=MUTED)

    fp = section.footer.paragraphs[0]
    fp.paragraph_format.space_before = Pt(4)
    fpPr = fp._p.get_or_add_pPr()
    fpPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="3" w:color="{BORDER_HEX}"/></w:pBdr>'))
    fpPr.append(parse_xml(f'<w:tabs {nsdecls("w")}><w:tab w:val="right" w:pos="9638"/></w:tabs>'))
    fr1 = fp.add_run("BrightPath")
    _set_run_font(fr1, size=7.8, color=MUTED)
    fr_url = fp.add_run("  ·  www.tvethub.co.ke")
    _set_run_font(fr_url, size=7.6, color=MUTED)
    fr2 = fp.add_run("\tPage ")
    _set_run_font(fr2, size=7.8, color=MUTED)
    r_pg = fp.add_run()
    _set_run_font(r_pg, size=7.8, bold=True, color=NAVY)
    _add_page_number_field(r_pg)
    fr3 = fp.add_run(" of ")
    _set_run_font(fr3, size=7.8, color=MUTED)
    r_np = fp.add_run()
    _set_run_font(r_np, size=7.8, color=MUTED)
    _add_numpages_field(r_np)


class BrightPathHandbook:
    """High-level builder for institutional BrightPath A4 DOCX handbooks."""

    def __init__(self, unit_code: str, unit_title: str, module_label: str, subtitle: str, hours_text: str):
        self.doc = Document()
        self.unit_code = unit_code
        self.unit_title = unit_title
        self.module_label = module_label
        self.subtitle = subtitle
        self.hours_text = hours_text

        # Configure base Normal style
        normal = self.doc.styles["Normal"]
        normal.font.name = "Aptos"
        normal.font.size = Pt(9.8)
        normal.font.color.rgb = BODY
        normal.paragraph_format.line_spacing = 1.18
        normal.paragraph_format.space_after = Pt(4.5)

        # Configure document core properties
        cp = self.doc.core_properties
        cp.title = f"{unit_code} {unit_title} — Complete Lecture Notes"
        cp.author = "BrightPath Learning Portal"
        cp.subject = f"KNEC Diploma in Nutrition and Dietetics — {module_label}"
        cp.category = "Nutrition & Dietetics"

        # Configure cover section
        cover = self.doc.sections[0]
        _configure_a4_section(cover)
        cover.different_first_page_header_footer = True
        self._build_cover()

    def _build_cover(self) -> None:
        add_accent_stripe(self.doc, height_pt=6, width_mm=170.0)
        self.add_spacer(130)

        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(4)
        r = p.add_run("BRIGHTPATH LEARNING PORTAL")
        _set_run_font(r, size=11.5, bold=True, color=NAVY)

        p2 = self.doc.add_paragraph()
        p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p2.paragraph_format.space_before = Pt(0)
        p2.paragraph_format.space_after = Pt(70)
        r2 = p2.add_run("Diploma in Nutrition and Dietetics")
        _set_run_font(r2, size=10.5, color=MUTED)

        p_title = self.doc.add_paragraph()
        p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_title.paragraph_format.line_spacing = 1.1
        p_title.paragraph_format.space_before = Pt(0)
        p_title.paragraph_format.space_after = Pt(18)
        rt = p_title.add_run(self.unit_title.upper())
        _set_run_font(rt, name="Georgia", size=34, bold=True, color=NAVY)

        # Centered short gold accent rule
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
        p_badge.paragraph_format.space_after = Pt(6)
        rb = p_badge.add_run(f"Unit {self.unit_code}  ·  {self.module_label}")
        _set_run_font(rb, size=10.5, bold=True, color=GOLD_TEXT)

        self.add_spacer(230)

        p_foot = self.doc.add_paragraph()
        p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_foot.paragraph_format.space_before = Pt(0)
        p_foot.paragraph_format.space_after = Pt(0)
        pPr = p_foot._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="6" w:color="{BORDER_HEX}"/></w:pBdr>'))
        rf = p_foot.add_run("BrightPath  ·  www.tvethub.co.ke")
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
        _apply_running_hf(sec, self.unit_title, topic_label)

    def add_topic_banner(self, code: str, title: str, meta_line: str) -> None:
        add_accent_stripe(self.doc, height_pt=4)
        self.add_spacer(6)
        p_t = self.doc.add_paragraph()
        p_t.paragraph_format.space_before = Pt(2)
        p_t.paragraph_format.space_after = Pt(8)
        p_t.paragraph_format.keep_with_next = True
        _set_run_font(p_t.add_run(title), size=16.5, bold=True, color=NAVY)
        pPr = p_t._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="8" w:space="4" w:color="{BORDER_HEX}"/></w:pBdr>'))

    def add_h2(self, text: str) -> None:
        text = polish_student_text(text)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Mm(0)
        p.paragraph_format.first_line_indent = Mm(0)
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(5)
        p.paragraph_format.keep_with_next = True
        _set_run_font(p.add_run(text.upper()), size=11.0, bold=True, color=NAVY)
        pPr = p._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="4" w:space="2" w:color="{BORDER_HEX}"/></w:pBdr>'))

    def add_h3(self, text: str) -> None:
        text = polish_student_text(text)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Mm(0)
        p.paragraph_format.first_line_indent = Mm(0)
        p.paragraph_format.space_before = Pt(10.0)
        p.paragraph_format.space_after = Pt(3.0)
        p.paragraph_format.keep_with_next = True
        _set_run_font(p.add_run("▸  "), size=8.5, bold=True, color=GOLD_TEXT)
        _set_run_font(p.add_run(text), size=10.2, bold=True, color=NAVY)

    def add_h4(self, text: str) -> None:
        """Minor nested sub-heading (e.g. Symptoms, Causes, Management, Advantages) with softer weight than H3."""
        text = polish_student_text(text)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Mm(0)
        p.paragraph_format.first_line_indent = Mm(0)
        p.paragraph_format.space_before = Pt(7.0)
        p.paragraph_format.space_after = Pt(2.5)
        p.paragraph_format.keep_with_next = True
        _set_run_font(p.add_run(text), size=9.6, bold=True, italic=False, color=RGBColor(0x1E, 0x29, 0x3B))

    def add_table_caption(self, text: str) -> None:
        text = polish_student_text(text)
        p = self.doc.add_paragraph()
        p.paragraph_format.space_before = Pt(7.5)
        p.paragraph_format.space_after = Pt(2.5)
        p.paragraph_format.keep_with_next = True
        if ":" in text:
            lead, rest = text.split(":", 1)
            _set_run_font(p.add_run(lead + ":"), size=8.8, bold=True, color=NAVY)
            _set_run_font(p.add_run(rest), size=8.8, bold=True, color=HEADING)
        else:
            _set_run_font(p.add_run(text), size=8.8, bold=True, color=NAVY)

    def add_numbered_raw(self, label: str, text: str) -> None:
        """Render a single numbered item preserving its exact original number/letter (never resets to 1.)."""
        text = polish_student_text(text)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Mm(5.2)
        p.paragraph_format.first_line_indent = Mm(-5.2)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(2.8)
        p.paragraph_format.line_spacing = 1.15
        _set_run_font(p.add_run(f"{label}  "), size=9.3, bold=True, color=NAVY)
        if ":" in text and len(text.split(":", 1)[0]) <= 45 and not text.split(":", 1)[0].startswith("http"):
            lead, rest = text.split(":", 1)
            _set_run_font(p.add_run(lead + ":"), size=9.5, bold=True, color=HEADING)
            _add_rich_runs(p, rest, size=9.5, base_color=BODY)
        else:
            _add_rich_runs(p, text, size=9.5, base_color=BODY)

    def add_para(self, text: str, bold_lead: str | None = None, space_after: float = 5.0) -> None:
        text = polish_student_text(text)
        if bold_lead:
            bold_lead = polish_student_text(bold_lead)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.left_indent = Mm(0)
        p.paragraph_format.first_line_indent = Mm(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.line_spacing = 1.18
        if bold_lead:
            _set_run_font(p.add_run(bold_lead + " "), size=9.6, bold=True, color=HEADING)
        _add_rich_runs(p, text, size=9.6, base_color=BODY)

    def add_bullets(self, items: Iterable[str], strip_citations: bool = True, style: str = "dot") -> None:
        """Render clean flush-margin bullets with disciplined semantic glyph variety:
        - 'dot'     : •  (general points, symptoms, causes) — subtle Gold
        - 'check'   : ✓  (advantages, aims, management, prevention, foods allowed) — calm dark forest
        - 'diamond' : ◆  (functions, characteristics, principles, types, indications) — Navy
        - 'dash'    : –  (disadvantages, contraindications, risks, complications, avoid) — Gold
        - 'square'  : ▪  (classic square fallback) — Gold
        """
        glyph_map = {
            "dot": ("•  ", 9.6, GOLD_TEXT),
            "check": ("✓  ", 9.0, RGBColor(0x0F, 0x51, 0x32)),
            "diamond": ("◆  ", 7.4, NAVY),
            "dash": ("–  ", 9.8, GOLD_TEXT),
            "square": ("▪  ", 8.5, GOLD_TEXT),
        }
        glyph, g_sz, g_col = glyph_map.get(style, glyph_map["dot"])
        for item in items:
            if strip_citations:
                item = polish_student_text(item)
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Mm(3.8)
            p.paragraph_format.first_line_indent = Mm(-3.8)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.8)
            p.paragraph_format.line_spacing = 1.15
            _set_run_font(p.add_run(glyph), size=g_sz, bold=True, color=g_col)
            if ":" in item and len(item.split(":", 1)[0]) <= 42 and not item.split(":", 1)[0].startswith("http"):
                lead, rest = item.split(":", 1)
                _set_run_font(p.add_run(lead + ":"), size=9.5, bold=True, color=HEADING)
                _add_rich_runs(p, rest, size=9.5, base_color=BODY)
            else:
                _add_rich_runs(p, item, size=9.5, base_color=BODY)

    def add_numbered(self, items: Iterable[str]) -> None:
        for idx, item in enumerate(items, 1):
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Mm(5.2)
            p.paragraph_format.first_line_indent = Mm(-5.2)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(2.8)
            p.paragraph_format.line_spacing = 1.15
            _set_run_font(p.add_run(f"{idx}.  "), size=9.3, bold=True, color=NAVY)
            if ":" in item and len(item.split(":", 1)[0]) <= 45 and not item.split(":", 1)[0].startswith("http"):
                lead, rest = item.split(":", 1)
                _set_run_font(p.add_run(lead + ":"), size=9.5, bold=True, color=HEADING)
                _set_run_font(p.add_run(rest), size=9.5, color=BODY)
            else:
                _set_run_font(p.add_run(item), size=9.5, color=BODY)

    def add_callout(self, title: str, lines: Iterable[str], accent_hex: str = NAVY_HEX, fill_hex: str = TINT_HEX, icon_path: Path | str | None = None) -> None:
        if icon_path is None:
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
        title_col = NAVY if accent_hex == NAVY_HEX else GOLD_TEXT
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

        p0 = c.paragraphs[0]
        p0.paragraph_format.space_before = Pt(0)
        p0.paragraph_format.space_after = Pt(3.5)
        _set_run_font(p0.add_run(title.upper()), size=9.0, bold=True, color=title_col)
        for line in lines:
            line = polish_student_text(line)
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
        self.add_spacer(5)

    def add_summary_box(self, points: list[str], title: str = "Key Takeaways") -> None:
        """Optional compact end-of-topic summary box for dense clinical units."""
        self.add_callout(
            title,
            [f"• {pt}" for pt in points],
            accent_hex=NAVY_HEX,
            fill_hex=TINT_HEX,
        )

    def add_table(self, headers: list[str], rows: list[list[str]], col_widths_mm: list[float] | None = None, font_size: float = 8.7) -> None:
        tbl = self.doc.add_table(rows=1 + len(rows), cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        total_w = 170.0
        _set_table_fixed_width(tbl, total_w)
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
            _set_cell_shading(c, NAVY_HEX)
            _set_cell_margins(c, top=85, bottom=85, left=105, right=105)
            p = c.paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            _set_run_font(p.add_run(h), size=font_size, bold=True, color=WHITE)

        # Body rows
        for i, row in enumerate(rows, 1):
            tbl.rows[i]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
            fill = STRIPE_HEX if i % 2 == 0 else "FFFFFF"
            for j, val in enumerate(row):
                c = tbl.cell(i, j)
                c.vertical_alignment = WD_ALIGN_VERTICAL.TOP
                _set_cell_shading(c, fill)
                _set_cell_margins(c, top=72, bottom=72, left=105, right=105)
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
                        _set_run_font(p.add_run("▪ "), size=font_size - 0.5, bold=True, color=GOLD_TEXT)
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
            _set_run_font(pc.add_run(lead + ":"), size=8.2, bold=True, color=NAVY)
            _set_run_font(pc.add_run(rest), size=8.2, italic=True, color=MUTED)
        else:
            _set_run_font(pc.add_run(caption), size=8.2, italic=True, color=MUTED)

    def add_review_box(self, questions: list[str]) -> None:
        self.add_callout(
            "Review Questions",
            [f"{i}.  {q}" for i, q in enumerate(questions, 1)],
            accent_hex=GOLD_HEX,
            fill_hex="FFFBEB",
        )

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(str(path))
