"""6x9 Enterprise Non-Fiction Trade Parenting Book Builder for:
'Starting Solids Right: A Practical Kenyan Parent's Guide to Feeding Your Baby 6 to 24 Months'.

Editorial & typographic architecture modeled on trade parenting paperbacks:
- 6" x 9" trim with balanced mirror margins (0.68" top/bottom, 0.80" inside gutter, 0.56" outside)
- Classic trade pairing: Georgia 10.5 pt body (1.26 leading) + Calibri headings
- Minimalist leading space on chapter openers (Pt(14)) to avoid empty upper page whitespace
- Enterprise preliminary matter: Title Page, Copyright & Disclaimer, Abstract, Preface,
  Acknowledgements, Auto-Updated Table of Contents, and Acronyms & Abbreviations
- Strictly chronological & psychological chapter arc with natural teaser bridges at chapter ends
- Direct paragraph image placement (no wrapper tables) so figures flow cleanly without page-top gaps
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
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath")
ASSETS = ROOT / "materials" / "BOOKS" / "_assets" / "child_feeding"
OPT_ASSETS = ROOT / "materials" / "BOOKS" / "_assets" / "_docx_opt"
OUT_DOCX = ROOT / "materials" / "BOOKS" / "Starting Solids Right - Kenyan Parent Edition.docx"
OUT_WEB_DOCX = ROOT / "materials" / "BOOKS" / "Starting Solids Right - Web Reader.docx"
OUT_PDF = ROOT / "materials" / "BOOKS" / "Starting Solids Right - Kenyan Parent Edition.pdf"

BODY_INK = RGBColor(0x1F, 0x29, 0x37)
HEAD_INK = RGBColor(0x11, 0x18, 0x27)
ACCENT_INK = RGBColor(0x14, 0x53, 0x2D)
MUTED_INK = RGBColor(0x6B, 0x72, 0x80)
RULE_HEX = "D1D5DB"
ACCENT_RULE_HEX = "14532D"

SERIF = "Georgia"
SANS = "Calibri"

PRINTABLE_WIDTH_IN = 6.0 - 0.80 - 0.56  # 4.64 inches inside 6x9 mirror margins


def _font(
    run,
    name: str = SERIF,
    size: float = 10.5,
    bold: bool = False,
    italic: bool = False,
    color: RGBColor = BODY_INK,
) -> None:
    run.font.name = name
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color


def _add_field(run, instr_text: str) -> None:
    fld1 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="begin" w:dirty="true"/>')
    instr = parse_xml(f'<w:instrText {nsdecls("w")} xml:space="preserve"> {instr_text} </w:instrText>')
    fld2 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="separate"/>')
    fld3 = parse_xml(f'<w:fldChar {nsdecls("w")} w:fldCharType="end"/>')
    run._r.append(fld1)
    run._r.append(instr)
    run._r.append(fld2)
    run._r.append(fld3)


def _configure_trade_section(section) -> None:
    section.page_width = Inches(6.0)
    section.page_height = Inches(9.0)
    section.top_margin = Inches(0.62)
    section.bottom_margin = Inches(0.62)
    section.left_margin = Inches(0.80)   # inside gutter when mirrorMargins=True
    section.right_margin = Inches(0.56)  # outside margin
    section.header_distance = Inches(0.30)
    section.footer_distance = Inches(0.30)


def _apply_body_running_hf(section, book_title: str) -> None:
    """Single shared section header/footer using Word STYLEREF so chapters do NOT need section breaks."""
    section.different_first_page_header_footer = False
    section.header.is_linked_to_previous = False
    section.footer.is_linked_to_previous = False
    section.even_page_header.is_linked_to_previous = False
    section.even_page_footer.is_linked_to_previous = False

    # Odd pages (right-hand page): dynamic current Heading 1 via STYLEREF
    ohp = section.header.paragraphs[0]
    ohp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    ohp.paragraph_format.space_after = Pt(2)
    r_st = ohp.add_run()
    _font(r_st, name=SERIF, size=8.2, italic=True, color=MUTED_INK)
    _add_field(r_st, 'STYLEREF "Heading 1"')

    # Even pages (left-hand page): Book title centered in small muted italics
    ehp = section.even_page_header.paragraphs[0]
    ehp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    ehp.paragraph_format.space_after = Pt(2)
    _font(ehp.add_run(book_title), name=SERIF, size=8.2, italic=True, color=MUTED_INK)

    # Running page numbers centered quietly at bottom on all content pages
    for fp in (section.footer.paragraphs[0], section.even_page_footer.paragraphs[0]):
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        fp.paragraph_format.space_before = Pt(2)
        r = fp.add_run()
        _font(r, name=SERIF, size=8.5, color=MUTED_INK)
        _add_field(r, "PAGE")


def _optimize_image_for_word(img_path: Path, max_px_w: int = 1050) -> tuple[Path, int, int]:
    """Create lightweight RGB JPEG cache (~100 KB vs 1.6 MB PNG) so Word scrolls smoothly."""
    from PIL import Image as PILImage

    OPT_ASSETS.mkdir(parents=True, exist_ok=True)
    with PILImage.open(img_path) as im:
        if im.mode in ("RGBA", "LA", "P"):
            bg = PILImage.new("RGB", im.size, (255, 255, 255))
            rgba = im.convert("RGBA")
            bg.paste(rgba, mask=rgba.split()[3])
            rgb = bg
        else:
            rgb = im.convert("RGB")
        if rgb.width > max_px_w:
            new_h = max(1, int(round(rgb.height * (max_px_w / rgb.width))))
            rgb = rgb.resize((max_px_w, new_h), PILImage.Resampling.LANCZOS)
        w, h = rgb.size
        out = OPT_ASSETS / f"{img_path.stem}.jpg"
        rgb.save(str(out), "JPEG", quality=90, optimize=True, subsampling=0)
        return out, w, h


class TradeParentBook:
    """Clean 6x9 enterprise non-fiction trade parenting book manuscript builder."""

    def __init__(self, book_title: str, subtitle: str, web_reader: bool = False) -> None:
        self.doc = Document()
        self.book_title = book_title
        self.subtitle = subtitle
        self.web_reader = web_reader
        self._after_heading = True
        self._front_matter_started = False
        self._body_started = False

        if web_reader:
            # Web reader DOCX: store clean metadata for WebStudyReader without visual cover/copyright clutter
            sec = self.doc.sections[0]
            _configure_trade_section(sec)
            p_sub = self.doc.add_paragraph()
            _font(p_sub.add_run(subtitle), name=SANS, size=11.0, color=MUTED_INK)
            return

        # Enable mirror margins, odd/even headers, and auto-update fields on open
        settings = self.doc.settings.element
        if settings.find(qn("w:mirrorMargins")) is None:
            settings.append(parse_xml(f'<w:mirrorMargins {nsdecls("w")}/>'))
        if settings.find(qn("w:updateFields")) is None:
            settings.append(parse_xml(f'<w:updateFields {nsdecls("w")} w:val="true"/>'))
        self.doc.settings.odd_and_even_pages_header_footer = True

        normal = self.doc.styles["Normal"]
        normal.font.name = SERIF
        normal.font.size = Pt(10.2)
        normal.font.color.rgb = BODY_INK
        normal.paragraph_format.line_spacing = 1.20
        normal.paragraph_format.space_before = Pt(0)
        normal.paragraph_format.space_after = Pt(3)

        # Configure Heading 1 style cleanly so TOC picks up neat typography
        h1_style = self.doc.styles["Heading 1"]
        h1_style.font.name = SERIF
        h1_style.font.size = Pt(18.5)
        h1_style.font.bold = True
        h1_style.font.color.rgb = HEAD_INK

        cp = self.doc.core_properties
        cp.title = f"{book_title}: {subtitle}"
        cp.author = "Wilfred Osozi"
        cp.subject = "Parent Guide to Feeding Children 6-24 Months in Kenya"

        cover_sec = self.doc.sections[0]
        cover_sec.page_width = Inches(6.0)
        cover_sec.page_height = Inches(9.0)
        cover_sec.top_margin = Inches(0.0)
        cover_sec.bottom_margin = Inches(0.0)
        cover_sec.left_margin = Inches(0.0)
        cover_sec.right_margin = Inches(0.0)
        cover_sec.header_distance = Inches(0.0)
        cover_sec.footer_distance = Inches(0.0)
        cover_sec.different_first_page_header_footer = False
        cover_sec.header.paragraphs[0].text = ""
        cover_sec.footer.paragraphs[0].text = ""
        cover_sec.even_page_header.paragraphs[0].text = ""
        cover_sec.even_page_footer.paragraphs[0].text = ""
        self._build_visual_cover_page()

        front_sec = self.doc.add_section(WD_SECTION.NEW_PAGE)
        _configure_trade_section(front_sec)
        front_sec.different_first_page_header_footer = False
        front_sec.header.is_linked_to_previous = False
        front_sec.footer.is_linked_to_previous = False
        front_sec.even_page_header.is_linked_to_previous = False
        front_sec.even_page_footer.is_linked_to_previous = False
        front_sec.header.paragraphs[0].text = ""
        front_sec.footer.paragraphs[0].text = ""
        front_sec.even_page_header.paragraphs[0].text = ""
        front_sec.even_page_footer.paragraphs[0].text = ""
        self._build_title_page()
        self._build_copyright_page()

    def _build_visual_cover_page(self) -> None:
        cover_path = ASSETS / "cover_front_6x9.png"
        if not cover_path.exists():
            return
        opt_cover, _, _ = _optimize_image_for_word(cover_path, max_px_w=1200)
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        p.add_run().add_picture(str(opt_cover), width=Inches(6.0), height=Inches(9.0))

    def _start_front_matter_paragraph(self):
        """Start clean preliminary section (quiet centered page numbers only, blank running headers)."""
        if not self._front_matter_started:
            sec = self.doc.add_section(WD_SECTION.NEW_PAGE)
            _configure_trade_section(sec)
            sec.different_first_page_header_footer = False
            sec.header.is_linked_to_previous = False
            sec.footer.is_linked_to_previous = False
            sec.even_page_header.is_linked_to_previous = False
            sec.even_page_footer.is_linked_to_previous = False
            sec.header.paragraphs[0].text = ""
            sec.even_page_header.paragraphs[0].text = ""
            for fp in (sec.footer.paragraphs[0], sec.even_page_footer.paragraphs[0]):
                fp.text = ""
                fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
                fp.paragraph_format.space_before = Pt(2)
                r = fp.add_run()
                _font(r, name=SERIF, size=8.5, color=MUTED_INK)
                _add_field(r, "PAGE")
            self._front_matter_started = True
            return self.doc.add_paragraph()
        p = self.doc.add_paragraph()
        p.paragraph_format.page_break_before = True
        return p

    def _start_body_chapter_paragraph(self):
        """Start Section 3 cleanly once for all chapters (enables STYLEREF running headers without mid-body section breaks)."""
        if not self._body_started:
            sec = self.doc.add_section(WD_SECTION.NEW_PAGE)
            _configure_trade_section(sec)
            _apply_body_running_hf(sec, self.book_title)
            self._body_started = True
            return self.doc.add_paragraph()
        p = self.doc.add_paragraph()
        p.paragraph_format.page_break_before = True
        return p

    def _build_title_page(self) -> None:
        sp = self.doc.add_paragraph()
        sp.paragraph_format.space_before = Pt(48)
        sp.paragraph_format.space_after = Pt(10)
        sp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        _font(sp.add_run("A PRACTICAL KENYAN PARENT HANDBOOK"), name=SANS, size=9.2, bold=True, color=ACCENT_INK)

        p_title = self.doc.add_paragraph()
        p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_title.paragraph_format.line_spacing = 1.12
        p_title.paragraph_format.space_after = Pt(12)
        _font(p_title.add_run(self.book_title), name=SERIF, size=27, bold=True, color=HEAD_INK)

        p_rule = self.doc.add_paragraph()
        p_rule.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_rule.paragraph_format.space_after = Pt(12)
        _font(p_rule.add_run("—  •  —"), name=SERIF, size=11, color=ACCENT_INK)

        p_sub = self.doc.add_paragraph()
        p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_sub.paragraph_format.line_spacing = 1.25
        p_sub.paragraph_format.space_after = Pt(64)
        _font(p_sub.add_run(self.subtitle), name=SERIF, size=12.5, italic=True, color=BODY_INK)

        p_auth = self.doc.add_paragraph()
        p_auth.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_auth.paragraph_format.line_spacing = 1.28
        p_auth.paragraph_format.space_after = Pt(58)
        _font(p_auth.add_run("Wilfred Osozi\n"), name=SERIF, size=13.5, bold=True, color=HEAD_INK)
        _font(
            p_auth.add_run("Clinical Nutritionist"),
            name=SANS,
            size=9.5,
            color=ACCENT_INK,
        )

        p_ed = self.doc.add_paragraph()
        p_ed.alignment = WD_ALIGN_PARAGRAPH.CENTER
        _font(
            p_ed.add_run("First Kenyan Caregiver Edition (2027)\nAligned to WHO (2023) & Kenya Ministry of Health Guidelines\nBrightPath Parenting Series  •  Nairobi, Kenya"),
            name=SANS,
            size=8.8,
            color=MUTED_INK,
        )

    def _build_copyright_page(self) -> None:
        p0 = self.doc.add_paragraph()
        p0.paragraph_format.page_break_before = True
        p0.paragraph_format.space_before = Pt(6)
        p0.paragraph_format.space_after = Pt(2)
        p0.paragraph_format.keep_with_next = True
        _font(p0.add_run("EDITION INFO"), name=SANS, size=8.8, bold=True, color=ACCENT_INK)

        p_hdr = self.doc.add_paragraph()
        p_hdr.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_hdr.paragraph_format.space_before = Pt(0)
        p_hdr.paragraph_format.space_after = Pt(10)
        p_hdr.paragraph_format.keep_with_next = True
        _font(p_hdr.add_run("Copyright & Care Notice"), name=SERIF, size=16.5, bold=True, color=HEAD_INK)
        pPr = p_hdr._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="5" w:color="{ACCENT_RULE_HEX}"/></w:pBdr>'))

        notes = [
            "Copyright © 2027 Wilfred Osozi. First Kenyan Edition — Nairobi, Kenya.",
            "Sharing Rights: All rights reserved. You may quote short lines for reviews or free parent teaching, but please do not copy or sell this book without written permission from the author.",
            "Medical Care Note: This guide shares everyday feeding advice based on World Health Organization and Kenya Ministry of Health guidelines. It does not replace seeing a nurse or doctor. Take your baby to a clinic right away if they lose weight, refuse to feed or drink, have swollen feet, look very weak or dry, breathe fast or hard, or were born too early or very small (under 2.5 kg).",
            "Pictures: Mother and baby home-care drawings are adapted from the Kenya Ministry of Health booklet, The First 1000 Days (2018), for family learning.",
        ]
        for txt in notes:
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.line_spacing = 1.24
            p.paragraph_format.space_after = Pt(8)
            _font(p.add_run(txt), name=SERIF, size=9.2, color=BODY_INK)

    def add_front_section(self, label_tag: str, title: str, include_in_toc: bool = True) -> None:
        """Start a clean preliminary section without creating an extra Word section break."""
        if self.web_reader:
            p_ch = self.doc.add_paragraph(style="Heading 1")
            _font(p_ch.add_run(title), name=SERIF, size=18.5, bold=True, color=HEAD_INK)
            self._after_heading = True
            return
        p_num = self._start_front_matter_paragraph()
        p_num.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_num.paragraph_format.space_before = Pt(6)
        p_num.paragraph_format.space_after = Pt(2)
        p_num.paragraph_format.keep_with_next = True
        _font(p_num.add_run(label_tag.upper()), name=SANS, size=8.8, bold=True, color=ACCENT_INK)

        p_ch = self.doc.add_paragraph(style="Heading 1" if include_in_toc else "Normal")
        p_ch.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_ch.paragraph_format.space_before = Pt(0)
        p_ch.paragraph_format.space_after = Pt(8)
        p_ch.paragraph_format.line_spacing = 1.12
        p_ch.paragraph_format.keep_with_next = True
        _font(p_ch.add_run(title), name=SERIF, size=18.5, bold=True, color=HEAD_INK)
        pPr = p_ch._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="5" w:color="{ACCENT_RULE_HEX}"/></w:pBdr>'))
        self._after_heading = True

    def add_toc_page(self) -> None:
        """Add an automatic Word Table of Contents populated on save/update via Heading 1."""
        if self.web_reader:
            return
        self.add_front_section("Contents", "Table of Contents", include_in_toc=False)
        p_toc = self.doc.add_paragraph()
        p_toc.paragraph_format.space_before = Pt(4)
        p_toc.paragraph_format.space_after = Pt(6)
        r = p_toc.add_run()
        _font(r, name=SERIF, size=10.2, color=BODY_INK)
        _add_field(r, 'TOC \\o "1-1" \\h \\z \\u')
        self._after_heading = True

    def add_chapter(self, number_word: str, title: str, lead_line: str = "") -> None:
        if self.web_reader:
            prefix = f"{number_word}: " if number_word and not number_word.lower().startswith(("sources", "about")) else ""
            p_ch = self.doc.add_paragraph(style="Heading 1")
            _font(p_ch.add_run(f"{prefix}{title}"), name=SERIF, size=18.5, bold=True, color=HEAD_INK)
            if lead_line:
                p_lead = self.doc.add_paragraph()
                _font(p_lead.add_run(lead_line), name=SERIF, size=10.3, italic=True, color=MUTED_INK)
            self._after_heading = True
            return
        p_num = self._start_body_chapter_paragraph()
        p_num.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_num.paragraph_format.space_before = Pt(8)
        p_num.paragraph_format.space_after = Pt(2)
        p_num.paragraph_format.keep_with_next = True
        _font(p_num.add_run(number_word.upper()), name=SANS, size=9.0, bold=True, color=ACCENT_INK)

        p_ch = self.doc.add_paragraph(style="Heading 1")
        p_ch.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_ch.paragraph_format.space_before = Pt(0)
        p_ch.paragraph_format.space_after = Pt(6)
        p_ch.paragraph_format.line_spacing = 1.12
        p_ch.paragraph_format.keep_with_next = True
        _font(p_ch.add_run(title), name=SERIF, size=18.5, bold=True, color=HEAD_INK)
        pPr = p_ch._p.get_or_add_pPr()
        pPr.append(parse_xml(f'<w:pBdr {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="5" w:color="{ACCENT_RULE_HEX}"/></w:pBdr>'))

        if lead_line:
            p_lead = self.doc.add_paragraph()
            p_lead.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p_lead.paragraph_format.space_before = Pt(3)
            p_lead.paragraph_format.space_after = Pt(10)
            p_lead.paragraph_format.line_spacing = 1.24
            _font(p_lead.add_run(lead_line), name=SERIF, size=10.3, italic=True, color=MUTED_INK)

        self._after_heading = True

    def add_subhead(self, text: str) -> None:
        p = self.doc.add_paragraph(style="Heading 2")
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Inches(0)
        p.paragraph_format.first_line_indent = Inches(0)
        p.paragraph_format.space_before = Pt(11)
        p.paragraph_format.space_after = Pt(3.5)
        p.paragraph_format.keep_with_next = True
        _font(p.add_run(text), name=SANS, size=11.5, bold=True, color=HEAD_INK)
        self._after_heading = True

    def _emit_styled_text(self, p, text: str, size: float = 10.5, default_color: RGBColor = BODY_INK) -> None:
        token_re = re.compile(r"(\*\*[^*]+\*\*|\*[^*]+\*)")
        pos = 0
        for m in token_re.finditer(text):
            if m.start() > pos:
                _font(p.add_run(text[pos : m.start()]), name=SERIF, size=size, color=default_color)
            seg = m.group(0)
            if seg.startswith("**") and seg.endswith("**"):
                _font(p.add_run(seg[2:-2]), name=SERIF, size=size, bold=True, color=HEAD_INK)
            else:
                _font(p.add_run(seg[1:-1]), name=SERIF, size=size, italic=True, color=default_color)
            pos = m.end()
        if pos < len(text):
            _font(p.add_run(text[pos:]), name=SERIF, size=size, color=default_color)

    def add_p(self, text: str, bold_lead: str | None = None, align_left: bool = False) -> None:
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT if align_left else WD_ALIGN_PARAGRAPH.JUSTIFY
        p.paragraph_format.line_spacing = 1.20
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(2.8)
        p.paragraph_format.first_line_indent = Inches(0.0 if self._after_heading or bold_lead or align_left else 0.18)
        if bold_lead:
            _font(p.add_run(bold_lead + " "), name=SERIF, size=10.2, bold=True, color=HEAD_INK)
        self._emit_styled_text(p, text, size=10.2, default_color=BODY_INK)
        self._after_heading = False

    def add_bridge(self, text: str) -> None:
        """Warm psychological hook/transition at the end of a chapter leading into the next."""
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.line_spacing = 1.24
        pPr = p._p.get_or_add_pPr()
        pPr.append(
            parse_xml(
                f'<w:pBdr {nsdecls("w")}><w:top w:val="single" w:sz="4" w:space="5" w:color="{RULE_HEX}"/></w:pBdr>'
            )
        )
        _font(p.add_run("Up Next: "), name=SANS, size=9.2, bold=True, color=ACCENT_INK)
        self._emit_styled_text(p, text, size=10.0, default_color=MUTED_INK)
        self._after_heading = True

    def add_pull_quote(self, label: str, text: str) -> None:
        if self.web_reader:
            p = self.doc.add_paragraph()
            prefix = f"Key Point: {label} — " if label else "Key Point: "
            _font(p.add_run(prefix), name=SERIF, size=10.0, bold=True, color=HEAD_INK)
            _font(p.add_run(text), name=SERIF, size=10.0, color=BODY_INK)
            self._after_heading = True
            return
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.left_indent = Inches(0.24)
        p.paragraph_format.right_indent = Inches(0.24)
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(8)
        p.paragraph_format.line_spacing = 1.24
        pPr = p._p.get_or_add_pPr()
        pPr.append(
            parse_xml(
                f'<w:pBdr {nsdecls("w")}>'
                f'<w:top w:val="single" w:sz="4" w:space="5" w:color="{RULE_HEX}"/>'
                f'<w:bottom w:val="single" w:sz="4" w:space="5" w:color="{RULE_HEX}"/>'
                f'</w:pBdr>'
            )
        )
        if label:
            _font(p.add_run(label + " — "), name=SANS, size=9.2, bold=True, color=ACCENT_INK)
        _font(p.add_run(text), name=SERIF, size=10.0, italic=True, color=BODY_INK)
        self._after_heading = True

    def add_list(self, items: Iterable[str], numbered: bool = False, font_size: float = 10.0, space_after: float = 2.2) -> None:
        for idx, item in enumerate(items, 1):
            p = self.doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.left_indent = Inches(0.24)
            p.paragraph_format.first_line_indent = Inches(-0.15)
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(space_after)
            p.paragraph_format.line_spacing = 1.19
            marker = f"{idx}.  " if numbered else "•  "
            _font(p.add_run(marker), name=SANS, size=font_size - 0.5, bold=True, color=ACCENT_INK)
            if ":" in item and len(item.split(":", 1)[0]) <= 100:
                head, rest = item.split(":", 1)
                _font(p.add_run(head + ":"), name=SERIF, size=font_size, bold=True, color=HEAD_INK)
                self._emit_styled_text(p, rest, size=font_size, default_color=BODY_INK)
            else:
                self._emit_styled_text(p, item, size=font_size, default_color=BODY_INK)
        self._after_heading = True

    def add_clean_table(self, headers: list[str], rows: list[list[str]], col_widths_in: list[float], font_size: float = 7.8) -> None:
        """Restrained book table: plain light horizontal rules only, no dark banners, no zebra fills."""
        tbl = self.doc.add_table(rows=len(rows) + 1, cols=len(headers))
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        total_dxa = int(round(sum(col_widths_in) * 1440))
        tblPr = tbl._tbl.tblPr
        tblPr.append(parse_xml(f'<w:tblW {nsdecls("w")} w:w="{total_dxa}" w:type="dxa"/>'))
        tblPr.append(parse_xml(f'<w:tblLayout {nsdecls("w")} w:type="fixed"/>'))
        tblPr.append(
            parse_xml(
                f'<w:tblBorders {nsdecls("w")}>'
                f'<w:top w:val="single" w:sz="8" w:space="0" w:color="374151"/>'
                f'<w:bottom w:val="single" w:sz="8" w:space="0" w:color="374151"/>'
                f'<w:left w:val="none"/><w:right w:val="none"/>'
                f'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E5E7EB"/>'
                f'<w:insideV w:val="none"/>'
                f'</w:tblBorders>'
            )
        )
        tblGrid = tbl._tbl.tblGrid
        if tblGrid is not None:
            tbl._tbl.remove(tblGrid)
        new_grid = OxmlElement("w:tblGrid")
        for w in col_widths_in:
            gc = OxmlElement("w:gridCol")
            gc.set(qn("w:w"), str(int(round(w * 1440))))
            new_grid.append(gc)
        tbl._tbl.insert(1, new_grid)

        def set_cell(cell, text: str, width_in: float, is_hdr: bool) -> None:
            tcPr = cell._tc.get_or_add_tcPr()
            for old in tcPr.findall(qn("w:tcW")):
                tcPr.remove(old)
            tcPr.append(parse_xml(f'<w:tcW {nsdecls("w")} w:w="{int(round(width_in * 1440))}" w:type="dxa"/>'))
            tcPr.append(
                parse_xml(
                    f'<w:tcMar {nsdecls("w")}><w:top w:w="70" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/>'
                    f'<w:left w:w="65" w:type="dxa"/><w:right w:w="65" w:type="dxa"/></w:tcMar>'
                )
            )
            if is_hdr:
                tcPr.append(
                    parse_xml(f'<w:tcBorders {nsdecls("w")}><w:bottom w:val="single" w:sz="6" w:space="0" w:color="6B7280"/></w:tcBorders>')
                )
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP
            p = cell.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.space_before = Pt(0)
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = 1.14
            _font(
                p.add_run(text),
                name=SANS if is_hdr else SERIF,
                size=font_size,
                bold=is_hdr,
                color=HEAD_INK if is_hdr else BODY_INK,
            )

        tbl.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
        tbl.rows[0]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        for ci, h in enumerate(headers):
            set_cell(tbl.cell(0, ci), h, col_widths_in[ci], True)
        for ri, row in enumerate(rows, 1):
            tbl.rows[ri]._tr.get_or_add_trPr().append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
            for ci, val in enumerate(row):
                set_cell(tbl.cell(ri, ci), val, col_widths_in[ci], False)

        p_after = self.doc.add_paragraph()
        p_after.paragraph_format.space_after = Pt(4)
        self._after_heading = True

    def add_figure(self, img_path: Path, caption: str, max_height_in: float = 2.08) -> None:
        """Direct centered paragraph image using cached fast JPEG so Word scrolls smoothly."""
        if not img_path.exists():
            raise FileNotFoundError(img_path)
        opt_path, px_w, px_h = _optimize_image_for_word(img_path)
        max_w_in = PRINTABLE_WIDTH_IN - 0.10
        aspect = px_h / max(px_w, 1)
        w_in = min(max_w_in, max_height_in / max(aspect, 0.01))

        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(5)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(str(opt_path), width=Inches(w_in))

        pc = self.doc.add_paragraph()
        pc.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pc.paragraph_format.space_before = Pt(0)
        pc.paragraph_format.space_after = Pt(7)
        _font(pc.add_run(caption), name=SANS, size=8.4, italic=True, color=MUTED_INK)
        self._after_heading = True

    def add_author_bio_block(self, img_path: Path, text: str) -> None:
        """Render a clean borderless two-column trade paperback author bio with portrait on the left."""
        if not img_path.exists():
            self.add_p(text)
            return
        if self.web_reader:
            self.add_figure(img_path, "Wilfred Osozi — Clinical Nutritionist", max_height_in=1.5)
            self.add_p(text)
            return
        opt_path, _, _ = _optimize_image_for_word(img_path, max_px_w=600)
        col_widths = [1.28, PRINTABLE_WIDTH_IN - 1.28]
        tbl = self.doc.add_table(rows=1, cols=2)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        tblPr = tbl._tbl.tblPr
        tblPr.append(parse_xml(f'<w:tblW {nsdecls("w")} w:w="{int(round(PRINTABLE_WIDTH_IN * 1440))}" w:type="dxa"/>'))
        tblPr.append(parse_xml(f'<w:tblLayout {nsdecls("w")} w:type="fixed"/>'))
        tblPr.append(
            parse_xml(
                f'<w:tblBorders {nsdecls("w")}>'
                f'<w:top w:val="none"/><w:bottom w:val="none"/>'
                f'<w:left w:val="none"/><w:right w:val="none"/>'
                f'<w:insideH w:val="none"/><w:insideV w:val="none"/>'
                f'</w:tblBorders>'
            )
        )
        tblGrid = tbl._tbl.tblGrid
        if tblGrid is not None:
            tbl._tbl.remove(tblGrid)
        new_grid = OxmlElement("w:tblGrid")
        for w in col_widths:
            gc = OxmlElement("w:gridCol")
            gc.set(qn("w:w"), str(int(round(w * 1440))))
            new_grid.append(gc)
        tbl._tbl.insert(1, new_grid)

        c_img, c_txt = tbl.cell(0, 0), tbl.cell(0, 1)
        for cell, w_in, r_pad in ((c_img, col_widths[0], 120), (c_txt, col_widths[1], 0)):
            tcPr = cell._tc.get_or_add_tcPr()
            tcPr.append(parse_xml(f'<w:tcW {nsdecls("w")} w:w="{int(round(w_in * 1440))}" w:type="dxa"/>'))
            tcPr.append(
                parse_xml(
                    f'<w:tcMar {nsdecls("w")}><w:top w:w="20" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/>'
                    f'<w:left w:w="0" w:type="dxa"/><w:right w:w="{r_pad}" w:type="dxa"/></w:tcMar>'
                )
            )
            cell.vertical_alignment = WD_ALIGN_VERTICAL.TOP

        p_img = c_img.paragraphs[0]
        p_img.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_img.paragraph_format.space_before = Pt(2)
        p_img.paragraph_format.space_after = Pt(0)
        p_img.add_run().add_picture(str(opt_path), width=Inches(1.12))

        p_txt = c_txt.paragraphs[0]
        p_txt.alignment = WD_ALIGN_PARAGRAPH.LEFT
        p_txt.paragraph_format.space_before = Pt(0)
        p_txt.paragraph_format.space_after = Pt(0)
        p_txt.paragraph_format.line_spacing = 1.22
        self._emit_styled_text(p_txt, text, size=10.1, default_color=BODY_INK)

        p_after = self.doc.add_paragraph()
        p_after.paragraph_format.space_after = Pt(4)
        self._after_heading = True

    def save_and_update_toc(self, out_path: Path, pdf_out_path: Path | None = None) -> tuple[Path, Path | None]:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        try:
            self.doc.save(str(out_path))
            target = out_path
        except PermissionError:
            rev = 2
            while True:
                alt = out_path.with_name(f"{out_path.stem} (Rev {rev}){out_path.suffix}")
                try:
                    self.doc.save(str(alt))
                    target = alt
                    break
                except PermissionError:
                    rev += 1

        # Update Table of Contents & PAGE fields via Word COM in a temp workspace file, then copy back & export PDF
        import shutil
        import tempfile

        pdf_saved: Path | None = None
        try:
            import win32com.client  # type: ignore

            with tempfile.TemporaryDirectory() as td:
                tmp_doc = Path(td) / target.name
                shutil.copy2(target, tmp_doc)
                word = win32com.client.DispatchEx("Word.Application")
                word.Visible = False
                word.DisplayAlerts = 0
                try:
                    wdoc = word.Documents.Open(str(tmp_doc))
                    for toc in wdoc.TablesOfContents:
                        toc.Update()
                    for sec in wdoc.Sections:
                        sec.Headers(1).Range.Fields.Update()
                        sec.Headers(2).Range.Fields.Update()
                        sec.Footers(1).Range.Fields.Update()
                        sec.Footers(2).Range.Fields.Update()
                        sec.Footers(3).Range.Fields.Update()
                    wdoc.Save()
                    if pdf_out_path is not None:
                        tmp_pdf = Path(td) / pdf_out_path.name
                        wdoc.ExportAsFixedFormat(str(tmp_pdf), 17, False, 0)
                        try:
                            shutil.copy2(tmp_pdf, pdf_out_path)
                            pdf_saved = pdf_out_path
                        except PermissionError:
                            alt_pdf = pdf_out_path.with_name(f"{pdf_out_path.stem} (Rev 2){pdf_out_path.suffix}")
                            shutil.copy2(tmp_pdf, alt_pdf)
                            pdf_saved = alt_pdf
                    wdoc.Close(False)
                finally:
                    word.Quit()
                try:
                    shutil.copy2(tmp_doc, target)
                except PermissionError:
                    alt = target.with_name(f"{target.stem} (Rev 2){target.suffix}")
                    try:
                        shutil.copy2(tmp_doc, alt)
                        target = alt
                    except PermissionError:
                        pass
        except Exception as exc:
            print(f"Word TOC/PDF step skipped ({exc})")

        return target, pdf_saved


def populate_book(book: TradeParentBook) -> None:

    # =========================================================================
    # PRELIMINARY PAGES (ENTERPRISE TRADE STANDARD)
    # =========================================================================
    book.add_front_section("Overview", "Abstract")
    book.add_p(
        "*Starting Solids Right* turns trusted child-feeding guidance into simple daily meals for Kenyan kitchens. Across Kenya, most babies grow well on breast milk alone for the first six months, yet growth often slows down once thin maize or wimbi porridge, sweet shop snacks, and confusing advice replace thick, healthy family meals."
    )
    book.add_p(
        "Made for Kenyan mothers, fathers, grandmothers, and home caregivers—and easy to use tonight if you are feeding a six- to twenty-four-month-old child—this guide takes you step by step from the First 1,000 Days and starting solids at six months through enriching porridge, age-sized cup portions, safe chewing, clearing up common feeding myths (such as mixing milk with porridge, added sugar, and honey), sick-day and caregiver routines, and a simple 7-day Kenyan meal plan."
    )

    book.add_front_section("From the Author", "Preface")
    book.add_p(
        "Around five or six months after birth, almost every Kenyan parent hears a loud mix of confusing advice. A neighbour insists the baby looks hungry and needs thin porridge right away; shops promote sweet cereal boxes; and busy clinic days leave mothers trying to remember food groups and tablet rules all at once."
    )
    book.add_p(
        "This handbook replaces that worry with calm, clear steps. Everyday Kenyan market foods—wimbi, sorghum, potatoes, omena, eggs, liver, beans, ndengu, sukuma wiki, terere, ripe avocado, pumpkin, banana, and fresh mango—already hold everything your child needs to grow strong. Each chapter follows your baby step by step from six months toward the second birthday, answering the real kitchen questions parents ask every day."
    )
    book.add_p("**Wilfred Osozi**\nClinical Nutritionist", align_left=True)

    book.add_front_section("Gratitude", "Acknowledgements")
    book.add_p(
        "Warm thanks go to the Kenyan mothers, fathers, grandmothers, and home caregivers whose everyday kitchen questions shaped every chapter of this guide."
    )
    book.add_p(
        "Special thanks go to the Ministry of Health (Republic of Kenya), Nutrition and Dietetics Unit, for the child feeding guides and *The First 1000 Days* pictures that shaped our cup sizes, food hygiene steps, and family illustrations; and to the World Health Organization (WHO), UNICEF, FAO, and child health researchers whose studies helped clear up common myths."
    )

    book.add_toc_page()

    book.add_front_section("Quick Key", "Acronyms and Abbreviations")
    book.add_p("Abbreviations used in Kenyan child health clinics and reference documents:")
    book.add_list([
        "AAP: American Academy of Pediatrics",
        "CDC: Centers for Disease Control and Prevention",
        "FAO: Food and Agriculture Organization",
        "IYCF: Infant and Young Child Feeding",
        "MIYCN: Maternal, Infant and Young Child Nutrition",
        "MNP: Multiple Micronutrient Powder",
        "MoH: Ministry of Health",
        "ORS: Oral Rehydration Salts",
        "UNICEF: United Nations Children's Fund",
        "WHO: World Health Organization",
    ], font_size=10.2, space_after=5.0)

    # =========================================================================
    # INTRODUCTION: THE FIRST 1,000 DAYS (THE "WHY NOW?" FOUNDATION)
    # =========================================================================
    book.add_chapter(
        "Introduction",
        "Why the First 1,000 Days Matter",
        "How one unrepeatable window shapes your child's height, health, and learning for life.",
    )
    book.add_figure(
        ASSETS / "moh_first_1000_family.png",
        "A Kenyan family supporting mother and baby across the First 1,000 Days (Illustration: Kenya MoH, First 1000 Days).",
        max_height_in=1.68,
    )
    book.add_p(
        "The **First 1,000 Days** stretches from the day a baby is conceived in the womb through pregnancy, across the first year of life, and finishes on your child's **second birthday**. Child health experts call this short window the single greatest opportunity in a human life: during these 1,000 days, your child's brain, bones, and immune defences grow faster than they ever will again."
    )
    book.add_p(
        "Good feeding during these months pays back for a lifetime: it lowers repeated diarrhoea and chest infections, prevents early stunting so your child reaches full height, builds focus for school learning later on, and protects against low iron and chronic illness. Yet national checks across Kenya show most babies thrive on breast milk early on and only slow down after six months when thin uji crowds out rich family foods. Whether your baby is six, ten, or eighteen months old today, you are standing right inside that powerful window."
    )
    book.add_bridge(
        "Before heating the first pot of porridge, how can you tell your baby's body is truly ready—and what simple tools keep mealtimes calm and germ-free? Turn to Chapter One to start at Month Six."
    )

    # =========================================================================
    # CHAPTER 1: MONTH SIX — READINESS, CLEAN TOOLS & PATIENT FIRST BITES
    # =========================================================================
    book.add_chapter(
        "Chapter One",
        "Starting Solids at Six Months",
        "Moving gently from breast milk alone to a baby's first tastes at six months.",
    )
    book.add_p(
        "For the first six full months, breast milk gives all the nourishment, germ protection, and clean water a healthy baby needs—even on hot afternoons. Giving plain water, glucose water, gripe water, or thin porridge before six months fills stomach space with zero growth power and can bring stomach bugs and diarrhoea."
    )
    book.add_p(
        "Around six months, breast milk alone is no longer enough for your baby's fast brain growth and rising iron needs. Keep breastfeeding often while adding soft, healthy family foods alongside three readiness signs:"
    )
    book.add_subhead("Three Signs of Readiness")
    book.add_list([
        "Sits upright with little help: Baby holds their head steady in your lap so swallowing stays safe.",
        "Reaches for food on purpose: Baby watches family plates eagerly and guides hands to their mouth.",
        "Stops pushing the spoon out: The automatic tongue push fades so baby moves soft food back and swallows calmly.",
    ])

    book.add_subhead("Clean Tools and Calm Feeding")
    book.add_figure(
        ASSETS / "moh_lap_spoon_feeding.png",
        "Calm, eye-to-eye spoon-feeding with baby sitting upright in your lap (Illustration: Kenya MoH, First 1000 Days).",
        max_height_in=1.85,
    )
    book.add_p(
        "Skip expensive baby gadgets and avoid feeding bottles or spouted sippy cups—narrow teats trap sour milk and germs. Use a clean fork for mashing, one dedicated 250 mL teacup or small bowl to track exact portions, a small soft spoon, and a smooth open cup for clean boiled water. Wash hands with soap before preparing or feeding food, after changing nappies, after toilet use, and after caring for anyone unwell."
    )
    book.add_p(
        "Sit eye-to-eye away from screens, offer a spoon only when your baby opens willingly, and stop warmly when they turn away or close their lips. Never pinch a baby's nose or force porridge down while they cry—force-feeding creates fear of meals and risks choking into the airway."
    )
    book.add_bridge(
        "Once your baby opens happily for that first spoon, what should actually go onto it so watery porridge does not starve their growth? Next, let's build an enriched Kenyan baby bowl."
    )

    # =========================================================================
    # CHAPTER 2: BUILDING THE BOWL — ENRICHING MEALS & FOODS TO LEAVE OUT
    # =========================================================================
    book.add_chapter(
        "Chapter Two",
        "Enriching Meals and Foods to Avoid",
        "Fixing the watery uji trap, enriching small portions cheaply, and keeping sugar, salt, and honey out.",
    )
    book.add_p(
        "Thin, beige maize or wimbi porridge brewed with water and sugar is mostly plain water. Because a baby's tummy holds only a small bowl at one sitting, watery porridge fills every inch before your child gets enough energy, protein, or iron to grow."
    )
    book.add_subhead("Watery Porridge vs. Thick Enriched Food")
    book.add_figure(
        ASSETS / "Spoon Test_ Thin Versus Thick Porridge.png",
        "Thin watery uji fills a tiny tummy mostly with water, while thick enriched meals pack real nourishment into every bite.",
        max_height_in=2.35,
    )

    book.add_subhead("The Spoon Test and Four Food Groups")
    book.add_p(
        "Always check thickness before serving: scoop a spoonful and tilt the spoon sideways. If porridge pours off like tea, cook it thicker until it clings briefly and drops off in a soft mound. Build complete daily meals from four everyday Kenyan food groups:"
    )
    book.add_list([
        "Energy staple: Thick wimbi, maize, sorghum, mashed Irish potato, orange sweet potato, arrowroot (nduma), or matoke.",
        "Daily animal food: Minced beef or chicken liver, pounded roasted omena, flaked boneless tilapia, mashed boiled egg, minced meat, boiled whole milk, or plain mala.",
        "Beans, peas & smooth nuts: Soft skinned beans, green grams (ndengu), lentils (kamande), pigeon peas (mbaazi), or smooth unsalted groundnut paste.",
        "Bright greens, fruit & fat: Steamed terere, sukuma wiki, pumpkin, carrots, mashed avocado, or 1/2 to 1 teaspoon clean oil.",
    ], numbered=True)

    book.add_subhead("Four Ways to Enrich Any Meal")
    book.add_figure(
        ASSETS / "moh_preparing_enriched_bowl.png",
        "Enriching baby's small bowl at the kitchen table with banana, avocado, egg, and boiled milk (Illustration: Kenya MoH, First 1000 Days).",
        max_height_in=1.85,
    )
    book.add_list([
        "Swirl in half to one teaspoon of oil, butter, or mashed avocado: A touch of clean oil, butter, or mashed ripe avocado packs dense energy in tiny spoons and makes thick mash glide softly. Avoid over-oiling, though—excess grease fills baby up before they eat beans, meat, or greens.",
        "Use traditional fermented or sprouted flour uji: Lightly fermenting porridge overnight—or stirring in a pinch of sprouted wimbi or sorghum flour—keeps flour-packed porridge wonderfully soft without thinning to water, helps tummies absorb more iron, stays safe longer, and creates zero alcohol.",
        "Stir in pounded omena, egg, or liver: Mix 1 tablespoon roasted omena powder, 1 mashed cooked egg, or minced liver right into warm porridge or potato mash to boost iron levels directly.",
        "Pair plant meals with tomato, pawpaw, or mango: Cooking ripe tomato into beans and greens, or serving fresh mango, pawpaw, or orange in the same meal, doubles how well your child absorbs iron from plant foods.",
    ])

    book.add_subhead("Foods to Avoid Under Age Two")
    book.add_p(
        "**Should you add sugar or jaggery to porridge? No.** Global child-feeding guidance advises zero added sugar, jaggery, sweet biscuits, sodas, boxed juices, and sweetened milks under age two. Added sugar gives empty sweetness that crowds out real food, rots incoming teeth, and hooks babies onto sweet tastes so they reject beans and greens. Sweeten uji naturally with mashed ripe banana, yellow pumpkin, pawpaw, or mango."
    )
    book.add_p(
        "**Keep all honey out before the first birthday (12 months).** Never give raw honey, honey in warm cough water, honey on gums, or honey baked into cakes under age one. Honey can carry rare invisible spores that older guts stop harmlessly, yet inside an infant's immature tummy those spores can grow and cause dangerous weakness and floppy muscles (called infant botulism). Boiling does not destroy those spores. Breastfeeding mothers can safely enjoy honey themselves."
    )
    book.add_pull_quote(
        "Five Things to Keep Out Under Age Two",
        "Zero table sugar or jaggery; zero honey before 12 months; zero table salt, Royco, or stock cubes; zero black tea or coffee around meals; and zero sodas, crisps, sweet biscuits, or boxed juices.",
    )
    book.add_bridge(
        "Now that you know what goes into the pot—and what must stay out—how much should fit into your baby's bowl month by month, and when should you switch from smooth mash to chopped family food?"
    )

    # =========================================================================
    # CHAPTER 3: 6 TO 24 MONTHS — PORTIONS, TEXTURES & SAFE MILKS
    # =========================================================================
    book.add_chapter(
        "Chapter Three",
        "Portions, Textures, and Milk",
        "Growing smoothly from two tablespoons at six months to a full teacup family plate at age two.",
    )
    book.add_p(
        "Feed your child from their own separate 250 mL Kenyan teacup or baby bowl so you see every spoonful eaten rather than guessing from a shared family plate."
    )
    book.add_subhead("How Portions and Texture Grow")
    book.add_figure(
        ASSETS / "Portion and Texture Guide_ 6–24 Months.png",
        "How teacup portions, daily meal frequency, and texture grow alongside breastfeeding from 6 to 24 months.",
        max_height_in=2.35,
    )
    book.add_list([
        "At 6 months (2–3 tablespoons, 2 meals/day): Smooth thick mash as calm taste practice alongside 8+ breastfeeds daily.",
        "At 7–8 months (up to 1/2 teacup, 3 meals/day): Fork-mashed soft lumps with daily omena, egg, liver or meat, beans, greens, and healthy fat.",
        "At 9–11 months (3/4 teacup, 3 meals + 1 snack): Finely chopped family food plus soft finger pieces baby picks up with thumb and first finger.",
        "At 12–23 months (1 full teacup, 3 meals + 2 snacks): Soft family food; breastfeed after or between meals so milk does not spoil lunch appetite.",
    ])

    book.add_subhead("Tonight's Checklist at 9 to 11 Months")
    book.add_figure(
        ASSETS / "moh_baby_self_feeding_mat.png",
        "Encouraging independent spoon and finger eating beside an open cup (Illustration: Kenya MoH, First 1000 Days).",
        max_height_in=1.60,
    )
    book.add_list([
        "Stop mashing everything completely smooth by 10 months: Blending everything flat past 10 months makes babies gag later and resist chewing. Chop soft foods finely and mash gently with a fork instead.",
        "Give safe finger foods at every sitting: Set soft mango cubes, ripe banana slices, boiled pumpkin chunks, avocado wedges, or pea-sized soft ugali bites on a clean plate for independent practice.",
        "Feed main meals before breastfeeds or milk cups: Aim for three three-quarter-cup meals plus one healthy snack, paired with open-cup sips of clean boiled water.",
    ])

    book.add_subhead("Choosing Milk and Vitamin Powders")
    book.add_list([
        "6 to 11 months (if breast milk is absent or insufficient): Either infant formula OR well-boiled full-fat animal milk (whole cow, goat, or camel milk, plain unsweetened mala/yoghurt) works alongside daily iron-rich meals. Never use low-fat or skimmed milk under age two.",
        "12 to 23 months: Plain boiled full-fat cow's milk or plain mala is ideal—costly 'growing-up' formulas are unnecessary, and flavoured packet milks add sugar.",
        "Vitamin-and-mineral booster sachets: Wait until 2–3 spoons of mashed food cool to eating warmth (boiling heat destroys goodness), mix the sachet gently in, and feed those spoons first within 30 minutes.",
    ])
    book.add_bridge(
        "As food gets thicker and chopped pieces enter the plate, nearly every parent worries about two big dangers: choking on lumps and reacting to foods like eggs or groundnuts. Let's make every bite safe."
    )

    # =========================================================================
    # CHAPTER 4: SAFE EATING — CHOKING, ALLERGENS & CLEAN STORAGE
    # =========================================================================
    book.add_chapter(
        "Chapter Four",
        "Choking, Allergies, and Food Safety",
        "Telling normal gagging apart from choking, starting eggs and nuts early, and keeping mould out.",
    )
    book.add_p(
        "Fear of choking pushes many caregivers back into watering down porridge. Knowing the clear difference between harmless **gagging** and dangerous **choking** lets you feed thick chopped food calmly."
    )
    book.add_list([
        "Gagging is loud and protective: Young babies have a gag reflex near the front of the tongue, triggering noisy coughing or watery eyes while learning to chew lumps. Sit baby upright and wait—never poke fingers blindly into their mouth.",
        "Choking is silent and urgent: A blocked airway stops coughing, crying, or breathing cleanly. Prevent choking with three rules: always sit upright to eat (never lying down or in moving vehicles); grind all groundnuts and seeds into smooth diluted paste and ban popcorn or raw carrot coins under age 3; and squish cooked pumpkin/carrots between fingers while checking fish and omena carefully for pin bones.",
    ])

    book.add_subhead("Starting Eggs, Fish, and Nuts Early—Plus Safe Storage")
    book.add_figure(
        ASSETS / "moh_clean_kitchen_utensils.png",
        "Soap, clean running water, and a raised drying rack keep baby bowls free of diarrhoea germs (Illustration: Kenya MoH, First 1000 Days).",
        max_height_in=1.80,
    )
    book.add_p(
        "Do not wait past age one for well-cooked egg, boneless fish, or smooth thinned groundnut paste. Giving them calmly from six months in daytime meals helps prevent food allergies later on. Stop feeding and visit a clinic fast if a food triggers skin hives, swollen lips or eyelids, repeated vomiting, or wheezing."
    )
    book.add_p(
        "Also guard the food store: damp maize, sorghum, and groundnuts grow hidden mould poison that boiling cannot destroy. Hand-sort grains and nuts before milling, throw away discoloured or musty kernels, and store flour in clean dry airtight tins raised off damp floors."
    )
    book.add_bridge(
        "Even with a safe kitchen, conflicting voices at the gate or family table can still shake your confidence—starting with the loud warning never to put milk into baby's porridge. Let's settle those myths plainly."
    )

    # =========================================================================
    # CHAPTER 5: SETTLING DOUBTS — MILK WITH PORRIDGE & SEVEN COMMON MYTHS
    # =========================================================================
    book.add_chapter(
        "Chapter Five",
        "Milk in Porridge and Common Myths",
        "Plain-language science behind milk in uji, black tea, clear meat broth, eggs, and fermented porridge.",
    )

    book.add_subhead("Can I Mix Milk Into Porridge?")
    book.add_p(
        "Many mothers have been warned: *'Never add milk to porridge—calcium blocks iron and causes low iron!'* Much of that confusion started with clinic talks advising pregnant mothers to take **daily iron pills** a couple of hours apart from milk or tea—a pill rule that accidentally got carried over to baby porridge at home. Here is what nutrition studies actually found, in plain language:"
    )
    book.add_list([
        "In a single isolated meal: Calcium in milk can slightly slow down how much iron the tummy absorbs during that single spoonful—especially from plant foods like porridge and beans. Black tea and coffee block iron far more sharply, which is why tea should never sit beside a child's meal.",
        "Across normal daily meals: Longer studies tracking people over weeks of varied everyday meals proved that regular daily calcium does NOT lower blood iron levels. Over days and weeks, a healthy tummy naturally adjusts and takes in the iron it needs.",
        "When cow's milk actually causes low iron: Babies under one year develop low iron when whole cow's milk is fed in large amounts INSTEAD of breast milk and iron-rich foods—not from stirring two or three spoons of boiled milk into breakfast uji.",
    ], numbered=True)
    book.add_p(
        "**The Practical Kitchen Rule:** Go ahead and swirl 2–3 tablespoons of boiled whole milk or plain mala into thickened morning porridge—it adds healthy fat, protein, and bone-building calcium. Protect and boost iron levels in your child's blood with three simple daily habits:"
    )
    book.add_list([
        "Serve iron-rich animal foods at lunch and supper: Iron in beef liver, pounded omena, flaked fish, minced meat, and egg absorbs strongly even alongside other foods—just keep tall milk drinks away from main iron meals.",
        "Mix clinic iron drops or booster sachets into veg/meat—not milk: Stir vitamin-and-mineral sachets into cooled pumpkin, greens, or bean mash for full uptake.",
        "Ban black tea and coffee—and pair greens with tomato or fruit: Never give tea or coffee under age two, and serve beans and greens with ripe tomato, pawpaw, or mango.",
    ], space_after=1.5)

    book.add_subhead("Seven Feeding Myths and Facts")
    book.add_list([
        "Myth 1 — 'Babies need plain water or gripe water before 6 months in hot areas': Breast milk is mostly water and adjusts naturally to heat. Under 6 months, extra water or thin porridge brings diarrhoea germs and crowds out breast milk.",
        "Myth 2 — 'Clear beef or fish soup gives all the meat's strength': Broth carries flavour and salt, while protein, energy, and iron stay trapped inside the meat, liver, fish, or omena flesh. Always mash, mince, or pound the real meat or fish into baby's bowl.",
        "Myth 3 — 'Eggs before age one delay talking': Cooked egg yolk and whole egg never delay speech; they feed rapid brain growth, boost blood iron, and starting early from 6 months lowers allergy risk.",
        "Myth 4 — 'Watery porridge is gentler; thick food blocks a baby's stomach': Thin porridge starves growth inside tiny stomachs. Thick spoon-clinging mash softened with oil, avocado, or milk digests gently—while fruit and open-cup water keep stools soft.",
        "Myth 5 — 'Traditional sour fermented uji makes babies drunk': Short overnight fermentation creates zero alcohol. It softens thick porridge, helps tummies absorb grain iron better, and discourages stomach germs.",
        "Myth 6 — 'Honey is a safe natural cough medicine or sweetener under age one': Raw, warmed, or baked honey risks serious infant botulism before 12 months. Wait until after the first birthday for honey; use mashed ripe banana or mango instead.",
        "Myth 7 — 'Expensive toddler formula tins beat homemade Kenyan food': After 12 months, children do not need growing-up formulas. Plain boiled full-fat cow's milk or mala paired with omena, eggs, liver, beans, greens, and fresh fruit gives stronger nutrition for less money.",
    ], font_size=9.6, space_after=1.4)
    book.add_bridge(
        "Now that the myths are out of the way, how do you handle real-life rough days—when your baby spits out greens, catches a cold, or stays with a caregiver while you work?"
    )

    # =========================================================================
    # CHAPTER 6: REAL-LIFE HURDLES — FUSSY DAYS, ILLNESS & CAREGIVER HANDOVERS
    # =========================================================================
    book.add_chapter(
        "Chapter Six",
        "Fussy Eating, Illness, and Work",
        "Simple steps when a baby refuses food, gets sick, or stays with a caregiver.",
    )

    book.add_subhead("When Baby Refuses New Foods")
    book.add_p(
        "Do not give up if your baby pulls faces at spinach or pumpkin. Children often need **10 to 15 calm tries** before liking a new taste—serve tiny tastes beside a favourite like banana or sweet potato with no pressure. Expect appetite ups and downs around 12–18 months too, when growth naturally slows compared to the first year."
    )

    book.add_subhead("Sick Days, Caregiver Handovers, and Clinic Signs")
    book.add_figure(
        ASSETS / "moh_clinic_visit.png",
        "Monthly clinic growth checks spot slow weight gain or low iron early (Illustration: Kenya MoH, First 1000 Days).",
        max_height_in=1.12,
    )
    book.add_list([
        "During fever, cough, or diarrhoea: Breastfeed even more often, offer soft favourite mashes every 2–3 hours, give clinic ORS and zinc just as the nurse shows you, and feed one extra meal daily for 14 days afterward.",
        "When baby stays with a caregiver: Covered hand-expressed breast milk keeps safely ~8 hours in a cool room or 24 hours in a fridge. Warm the jar in warm water (never boil) and feed by open cup; pre-pack labelled bowls the night before.",
        "Visit a clinic right away if: Weight stays flat for two visits or drops, upper arms turn thin and loose, both feet swell, palms or lower eyelids turn pale (low iron), or baby refuses all chopped food past 10 months.",
    ])
    book.add_bridge(
        "Finally, turn to Chapter Seven for a practical 7-day Kenyan meal plan and eight ten-minute family recipes."
    )

    # =========================================================================
    # CHAPTER 7: PUTTING IT ON THE PLATE — 7-DAY PLAN & EIGHT RECIPES
    # =========================================================================
    book.add_chapter(
        "Chapter Seven",
        "7-Day Meal Plan and Quick Recipes",
        "Cook once before adding table salt or chilli: scoop baby's bowl first, then season the family pot.",
    )
    book.add_p(
        "Scale bowl sizes cleanly to age (1/2 cup at 7–8m, 3/4 cup + 1 snack at 9–11m, 1 full 250 mL teacup + 2 snacks at 12–23m) alongside breastfeeding. Notice how every day pairs a milk-or-fat-enriched breakfast with an iron-rich liver, omena, fish, meat, egg, or bean meal at lunch and supper."
    )

    book.add_subhead("7-Day Kenyan Menu Plan")
    book.add_clean_table(
        ["Day", "Breakfast", "Lunch", "Supper", "Daily Snack"],
        [
            ["Mon", "Thick wimbi uji + 1 tbsp omena flour + mashed pawpaw", "Potato mash + minced beef liver + steamed terere + 1 tsp oil", "Soft ugali + mashed skinned beans + kanzera + avocado", "Ripe banana"],
            ["Tue", "Thick sorghum uji + scrambled egg + mango", "Boiled matoke + minced chicken/beef + pumpkin mash", "Soft rice + thick ndengu stew + spinach + avocado", "Plain unsweetened mala"],
            ["Wed", "Thick uji + 1 tsp smooth groundnut paste + boiled whole milk", "Soft ugali + pounded omena tomato stew + managu/terere", "Boiled sweet potato + mashed hard-boiled egg + avocado", "Soft diced mango"],
            ["Thu", "Thick oat/maize mash + egg yolk + avocado", "Soft rice + lentil (kamande) & carrot stew + steamed greens", "Mashed potato + flaked boneless tilapia + pumpkin + 1 tsp oil", "Boiled nduma + milk"],
            ["Fri", "Thick wimbi uji + plain mala/yoghurt + pawpaw", "Well-mashed skinned githeri + sukuma wiki + avocado", "Soft matoke + minced beef/liver + mashed pumpkin", "Soft papaya pieces"],
            ["Sat", "Thick uji + 1 tbsp omena powder + mashed banana", "Potato & pumpkin mash + mashed beans + terere + 1 tsp oil", "Soft ugali + egg in tomato + kale + avocado", "Boiled egg or banana"],
            ["Sun", "Thick sorghum uji + boiled milk + smooth groundnut paste", "Soft rice + shredded chicken & carrot stew (no salt)", "Sweet potato mash + flaked fish/omena + spinach + avocado", "Avocado & mango slices"],
        ],
        col_widths_in=[0.42, 1.15, 1.15, 1.15, 0.72],
        font_size=7.7,
    )

    book.add_subhead("Eight 10-Minute Recipes")
    book.add_list([
        "Omena & Terere Uji (6–24m): Cook 3 tbsp wimbi or maize flour in 1 cup water 10–12 min until thick on a tilted spoon. Off heat, stir in 1 tbsp roasted omena powder, finely chopped steamed terere, and 1 tsp oil or butter.",
        "Golden Pumpkin, Egg & Potato Mash (6–11m): Boil 2 chunks yellow pumpkin + 1 peeled potato until very soft. Mash with 2–3 tbsp boiled milk and 1 grated hard-boiled egg. Naturally sweet without sugar.",
        "Power Ndengu & Avocado Bowl (7–23m): Simmer 3 tbsp pre-boiled unsalted ndengu with chopped ripe tomato, onion, and dhania. Mix with 2 tbsp soft rice or matoke and fold in 2 tbsp mashed avocado off heat.",
        "Groundnut-Milk Wimbi Uji (6–23m): Cook thick fermented or plain wimbi porridge, cool slightly, and whisk in 1 heaped tsp smooth unsalted groundnut paste + 3 tbsp boiled whole milk. Serve with mashed banana or mango.",
        "Gentle Liver, Carrot & Matoke Mash (7–23m): Boil 2 green bananas + 1 grated carrot until soft. Simmer a golf-ball piece of liver in tomato, garlic, and 1 tsp oil until cooked completely through (zero pink centres), then mince finely into the warm mash.",
        "Fish-Flake & Greens Sweet Potato (8–23m): Boil 1 sweet potato and steam 3 shredded sukuma or kanzera leaves. Rub 2 tbsp cooked tilapia carefully between fingertips to confirm zero pin bones remain, and mash with 1 tsp oil.",
        "Skinned-Bean & Soft Ugali Fingers (9–23m): Scoop 3 tbsp cooked beans before adding salt, slip off thick skins if needed, mash lightly with tomato gravy, and serve with soft pea-sized ugali bites and steamed pumpkin cubes for 10-month self-feeding.",
        "Sick-Day Banana, Mala & Oat Soother (6–23m): Mash 1/2 ripe banana into 3 tbsp thick lukewarm oats or cooled wimbi porridge with 2 tbsp plain unsweetened mala. Offer small teaspoons frequently during colds or teething.",
    ], numbered=True)

    book.add_chapter(
        "Quick Fridge Guide",
        "Weekly Market List & Kitchen Rules",
        "Pin this one-page checklist in your kitchen so every caregiver prepares the right bowl every day.",
    )
    book.add_subhead("Weekly Kenyan Market Basket (6 to 24 Months)")
    book.add_list([
        "Energy bases: Whole wimbi flour, sorghum flour, whole maize flour, Irish potatoes, orange sweet potatoes, green bananas (matoke), arrowroot (nduma).",
        "Daily iron & body-building foods: Dried omena (to roast & pound), fresh boneless tilapia, beef or chicken liver, eggs, minced beef/chicken, whole cow's milk & plain unsweetened mala, red beans, ndengu, kamande.",
        "Vitamins, iron-helpers & good fats: Terere, sukuma wiki, kanzera, yellow pumpkin, carrots, ripe tomatoes, mango, pawpaw, ripe banana, avocado, clean cooking oil/butter.",
    ])
    book.add_subhead("Five Non-Negotiable Kitchen Rules")
    book.add_list([
        "Test spoon thickness first: Porridge must drop in a soft thick mound—never pour off like tea.",
        "Serve your baby's bowl before adding table salt or chilli: Share the family pot plainly without salt or Royco.",
        "Never fear milk in morning uji—protect iron at lunch & supper: Add a modest splash of boiled milk to porridge; serve liver, omena, fish, or egg at lunch and supper; ban black tea and coffee.",
        "Boost plant iron naturally: Serve beans and greens alongside ripe tomato, pawpaw, or mango—and stir clinic booster sachets into cooled veg/meat mash, never milk.",
        "Keep out under age two: Zero table sugar or jaggery, zero salt/Royco, zero sodas/biscuits, and strictly zero honey before the first birthday.",
    ], numbered=True)

    # =========================================================================
    # BACK MATTER: AUTHORITATIVE SOURCES
    # =========================================================================
    book.add_chapter(
        "Sources & Verification",
        "Reference Sources",
        "Verified clinical and scientific sources underlying every recommendation in this handbook.",
    )
    book.add_p(
        "While body chapters use everyday household language without citation clutter, every portion size, food rule, and scientific explanation in this guide was verified against these primary sources:"
    )
    book.add_list([
        "World Health Organization (WHO): WHO Guideline for Complementary Feeding of Infants and Young Children 6-23 Months of Age (Geneva, 2023; ISBN 978-92-4-008186-4) — Recommendations 1-7 covering continued breastfeeding, milk options at 6-11m vs. 12-23m, added sugar/salt/juice limits, aflatoxin caution, and responsive feeding.",
        "WHO & UNICEF: Infant and Young Child Feeding Counselling: An Integrated Course — Participant's Manual (Sessions 29-30: fat enrichment, fermented and germinated/sprouted porridge, vitamin C enhancers, and iron inhibitors).",
        "Gropper S. S., Smith J. L. & Groff J. L.: Advanced Nutrition and Human Metabolism, 5th Edition (Chapters 11-12, pp. 439 & 474-475: single-meal calcium-iron studies [Hallberg et al., 1991, 1992; Cook et al., 1991] and tea/coffee polyphenols inhibition).",
        "Erdman J. W., Macdonald I. A. & Zeisel S. H. (eds.): Present Knowledge in Nutrition, 10th Edition (Weaver, p. 443; Chapter 70 Table 70.4: chronic multi-meal calcium adaptation studies [Minihane & Fairweather-Tait, 1998; McKenna et al., 1997] and Clostridium botulinum honey link in infants).",
        "Ministry of Health (Republic of Kenya), FAO & MoAI: Kenya Food Composition Tables (Nairobi, 2018) and Kenya Strategy for Maternal, Infant and Young Child Nutrition 2023-2028.",
        "Ministry of Health (Republic of Kenya): The First 1000 Days: Ensuring Good Health of Mother and Baby (2018), MIYCN National Counselling Cards, and Kenya National Clinical Nutrition Guidelines (Tables 8-9). Family and kitchen scene illustrations adapted from Kenya MoH The First 1000 Days (2018) for caregiver education.",
        "Koletzko B. et al. (eds.): Pediatric Nutrition in Practice, 2nd Revised Edition (Basel: Karger, 2015).",
        "CDC & American Academy of Pediatrics (AAP): Infant Botulism & Complementary Feeding Safety Consensus — avoiding all raw, cooked, or medicinal honey before 12 months of age.",
    ], numbered=True, font_size=8.9, space_after=1.6)

    # =========================================================================
    # BACK MATTER: EDITION & BACK-COVER OVERVIEW
    # =========================================================================
    book.add_chapter(
        "About the Author",
        "About the Author & Edition Note",
        "Clinical expertise meets real everyday parenting in Kenyan kitchens.",
    )
    book.add_author_bio_block(
        ASSETS / "author_wilfred_osozi.jpg",
        "**Wilfred Osozi** is a Clinical Nutritionist. Drawing on clinical nutrition practice and daily experience as a parent raising a young child in Kenya, he wrote *Starting Solids Right* to replace frightening jargon and conflicting market myths with clear, affordable, evidence-backed meals every family can cook tonight.",
    )
    book.add_subhead("Inside This Handbook")
    book.add_list([
        "Confidence at six months: Exact readiness signs and the two-second porridge Spoon Test.",
        "Smarter enrichment: Packing real iron, energy, and vitamins into small bowls with omena, eggs, liver, greens, and avocado.",
        "Myth-free feeding: Plain answers on mixing milk with porridge, sugar, honey under age one, and egg allergies.",
        "Zero-stress meal planning: A 7-day Kenyan menu, eight ten-minute recipes, and a printable market list.",
    ])
    book.add_subhead("Edition & Publishing Details")
    book.add_p(
        "First Kenyan Caregiver Edition (2027)  •  Published by BrightPath Parenting Series, Nairobi, Kenya (www.tvethub.co.ke). Copyright © 2027 Wilfred Osozi."
    )


def main() -> None:
    book_title = "Starting Solids Right"
    subtitle = "A Practical Kenyan Parent's Guide to Feeding Your Baby 6 to 24 Months"

    # 1. Print/PDF trade book edition
    book = TradeParentBook(book_title=book_title, subtitle=subtitle, web_reader=False)
    populate_book(book)
    saved_docx, saved_pdf = book.save_and_update_toc(OUT_DOCX, OUT_PDF)
    print(f"SAVED ENTERPRISE TRADE BOOK DOCX: {saved_docx} ({saved_docx.stat().st_size / 1024:.1f} KB)")
    if saved_pdf:
        print(f"EXPORTED EMBEDDED PDF EDITION: {saved_pdf} ({saved_pdf.stat().st_size / 1024:.1f} KB)")

    # 2. Clean Web Reader DOCX edition (structured for continuous Read Aloud + paragraph highlighting)
    web_book = TradeParentBook(book_title=book_title, subtitle=subtitle, web_reader=True)
    populate_book(web_book)
    web_book.doc.save(str(OUT_WEB_DOCX))
    print(f"SAVED WEB READER DOCX: {OUT_WEB_DOCX} ({OUT_WEB_DOCX.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
