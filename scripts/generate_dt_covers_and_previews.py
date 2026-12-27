"""Generate BrightPath 1200x520 PNG covers and 4-page watermarked PDF previews for DT I–III."""

from __future__ import annotations

import math
import shutil
from pathlib import Path

import pymupdf
import win32com.client
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES")
OUT_DIR = ROOT / "_assets" / "marketplace"
TMP_DIR = Path(r"C:\Users\sozi\.gemini\antigravity-cli\brain\ca75e43f-f105-4959-a4f2-0d4bf803ddd5\scratch\preview_tmp")
OUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

ITEMS = [
    {
        "slug": "dt1",
        "docx": ROOT / "Diet Therapy I.docx",
        "title": "Diet Therapy I",
        "subtitle": "Unit 16.1.0  ·  Module I  ·  11 Topics + Appendix",
        "motif": "plate",
    },
    {
        "slug": "dt2",
        "docx": ROOT / "Diet Therapy II.docx",
        "title": "Diet Therapy II",
        "subtitle": "Unit 23.2.0  ·  Module II  ·  6 Topics + Appendix",
        "motif": "pulse",
    },
    {
        "slug": "dt3",
        "docx": ROOT / "Diet Therapy III.docx",
        "title": "Diet Therapy III",
        "subtitle": "Unit 38.3.0  ·  Module III  ·  8 Core Topics",
        "motif": "cross",
    },
]


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def make_cover(item: dict) -> Path:
    W, H = 1200, 520
    S = 2
    sw, sh = W * S, H * S
    img = Image.new("RGB", (sw, sh))
    draw = ImageDraw.Draw(img)

    # Smooth royal navy horizontal gradient matching Basic Biochemistry / Nutrition Epidemiology
    c1 = (6, 36, 98)
    c2 = (14, 56, 132)
    for x in range(sw):
        t = x / max(1, sw - 1)
        r = int(c1[0] + (c2[0] - c1[0]) * t)
        g = int(c1[1] + (c2[1] - c1[1]) * t)
        b = int(c1[2] + (c2[2] - c1[2]) * t)
        draw.line([(x, 0), (x, sh)], fill=(r, g, b))

    # Top two-tone institutional stripe (Kenyan Gold ~65% + Crisp White ~35%)
    draw.rectangle([0, 0, int(sw * 0.65), 14 * S], fill=(245, 160, 0))
    draw.rectangle([int(sw * 0.65), 0, sw, 14 * S], fill=(255, 255, 255))

    # Left vertical gold accent bar
    draw.rectangle([62 * S, 118 * S, 74 * S, 405 * S], fill=(245, 160, 0))

    # Pill badge: LECTURE NOTES
    bx1, by1, bx2, by2 = 96 * S, 118 * S, 286 * S, 158 * S
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=10 * S, fill=(245, 160, 0))
    f_badge = _font(17 * S, bold=True)
    btxt = "LECTURE NOTES"
    btw = draw.textlength(btxt, font=f_badge)
    draw.text(((bx1 + bx2) / 2 - btw / 2, by1 + 8 * S), btxt, font=f_badge, fill=(10, 32, 78))

    # Portal label beside badge
    draw.text((306 * S, 126 * S), "BRIGHTPATH PORTAL", font=_font(18 * S, bold=True), fill=(240, 245, 255))

    # Main title
    draw.text((96 * S, 212 * S), item["title"], font=_font(68 * S, bold=True), fill=(255, 255, 255))

    # Subtitle
    draw.text((96 * S, 318 * S), item["subtitle"], font=_font(24 * S, bold=False), fill=(214, 228, 250))

    # Bottom white divider + tagline
    draw.line([(96 * S, 438 * S), (770 * S, 438 * S)], fill=(235, 242, 255), width=2 * S)
    draw.text(
        (96 * S, 460 * S),
        "VERIFIED STUDY RESOURCE  ·  www.tvethub.co.ke",
        font=_font(16 * S, bold=True),
        fill=(245, 160, 0),
    )

    # Minimalist right-side geometric clinical motif (matching house muted blue/gray palette)
    fill_soft = (36, 76, 148)
    stroke_soft = (88, 124, 186)
    accent_gray = (106, 114, 118)
    accent_gold = (196, 152, 68)
    cx, cy = 995 * S, 268 * S

    if item["motif"] == "plate":
        # Stylized Balanced Nutrition Plate (quadrants) + concentric ring
        r_out = 132 * S
        draw.ellipse([cx - r_out, cy - r_out, cx + r_out, cy + r_out], fill=(22, 58, 124), outline=stroke_soft, width=3 * S)
        r_in = 104 * S
        draw.pieslice([cx - r_in, cy - r_in, cx + r_in, cy + r_in], 180, 360, fill=fill_soft, outline=stroke_soft, width=2 * S)
        draw.pieslice([cx - r_in, cy - r_in, cx + r_in, cy + r_in], 0, 90, fill=(48, 86, 152), outline=stroke_soft, width=2 * S)
        draw.pieslice([cx - r_in, cy - r_in, cx + r_in, cy + r_in], 90, 180, fill=accent_gray, outline=(138, 146, 150), width=2 * S)
        r_mid = 34 * S
        draw.ellipse([cx - r_mid, cy - r_mid, cx + r_mid, cy + r_mid], fill=(10, 42, 108), outline=accent_gold, width=3 * S)
    elif item["motif"] == "pulse":
        # Stylized Clinical Heartbeat / ECG Pulse inside rounded frame
        draw.rounded_rectangle([850 * S, 138 * S, 1140 * S, 398 * S], radius=22 * S, fill=(20, 56, 122), outline=stroke_soft, width=3 * S)
        # Subtle grid lines
        for gy in [202, 268, 334]:
            draw.line([(872 * S, gy * S), (1118 * S, gy * S)], fill=(38, 74, 138), width=2 * S)
        pts = [
            (868, 286), (918, 286), (942, 240), (964, 332),
            (994, 182), (1026, 356), (1052, 264), (1080, 286), (1122, 286),
        ]
        draw.line([(x * S, y * S) for x, y in pts], fill=accent_gold, width=8 * S, joint="curve")
    else:
        # Stylized Critical Care Medical Cross + Shield Orbit
        r_ring = 132 * S
        draw.ellipse([cx - r_ring, cy - r_ring, cx + r_ring, cy + r_ring], fill=(20, 56, 122), outline=stroke_soft, width=3 * S)
        r_inner = 104 * S
        draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], outline=accent_gold, width=3 * S)
        cw, cl = 26 * S, 76 * S
        draw.rounded_rectangle([cx - cw, cy - cl, cx + cw, cy + cl], radius=8 * S, fill=fill_soft, outline=stroke_soft, width=3 * S)
        draw.rounded_rectangle([cx - cl, cy - cw, cx + cl, cy + cw], radius=8 * S, fill=fill_soft, outline=stroke_soft, width=3 * S)
        draw.ellipse([cx - 18 * S, cy - 18 * S, cx + 18 * S, cy + 18 * S], fill=accent_gold)

    out = img.resize((W, H), Image.Resampling.LANCZOS)
    p = OUT_DIR / f"{item['slug']}_cover.png"
    out.save(str(p), "PNG", optimize=True)
    print(f"COVER SAVED: {p.name} ({W}x{H}, {p.stat().st_size/1024:.1f} KB)")
    return p


def export_preview_pdf(word, item: dict, preview_pages: int = 4) -> Path:
    # Copy DOCX to scratch so we never hit Word locks on user-open files
    tmp_docx = TMP_DIR / f"{item['slug']}.docx"
    tmp_full_pdf = TMP_DIR / f"{item['slug']}_full.pdf"
    shutil.copy2(item["docx"], tmp_docx)

    doc = word.Documents.Open(str(tmp_docx), ReadOnly=True, AddToRecentFiles=False)
    try:
        # 17 = wdExportFormatPDF
        doc.ExportAsFixedFormat(
            OutputFileName=str(tmp_full_pdf),
            ExportFormat=17,
            OpenAfterExport=False,
            OptimizeFor=0,  # wdExportOptimizeForPrint
            Range=0,        # wdExportAllDocument
            Item=0,
            IncludeDocProps=False,
            KeepIRM=False,
            CreateBookmarks=0,
            DocStructureTags=False,
            BitmapMissingFonts=True,
            UseISO19005_1=False,
        )
    finally:
        doc.Close(SaveChanges=False)

    full_pdf = pymupdf.open(str(tmp_full_pdf))
    total_pages = len(full_pdf)
    take = min(preview_pages, total_pages)
    prev = pymupdf.open()
    prev.insert_pdf(full_pdf, from_page=0, to_page=take - 1)
    full_pdf.close()

    # Add subtle diagonal watermark + crisp bottom preview strip on pages 2..take
    for pno in range(1, take):
        page = prev[pno]
        rect = page.rect
        # Centered bottom-left -> top-right faint watermark (never clips off page!)
        pt = pymupdf.Point(rect.width * 0.13, rect.height * 0.74)
        page.insert_text(
            pt,
            "BRIGHTPATH SAMPLE PREVIEW",
            fontsize=34,
            fontname="hebo",
            color=(0.76, 0.80, 0.86),
            fill_opacity=0.28,
            morph=(pt, pymupdf.Matrix(45)),
        )
        # Thin institutional preview note bar right above bottom edge (pure ASCII for Base14 Helvetica)
        note = f"SAMPLE PREVIEW  |  Pages 1-{take} of {total_pages}  |  Full notes at www.tvethub.co.ke"
        bar = pymupdf.Rect(0, rect.height - 17, rect.width, rect.height)
        page.draw_rect(bar, color=(0.04, 0.17, 0.41), fill=(0.04, 0.17, 0.41))
        page.insert_textbox(
            pymupdf.Rect(20, rect.height - 14.5, rect.width - 20, rect.height - 1),
            note,
            fontsize=7.2,
            fontname="hebo",
            color=(1, 1, 1),
            align=pymupdf.TEXT_ALIGN_CENTER,
        )

    out_pdf = OUT_DIR / f"{item['slug']}_sample.pdf"
    prev.save(str(out_pdf), deflate=True, garbage=4)
    prev.close()

    # Cleanup temporary full files
    tmp_full_pdf.unlink(missing_ok=True)
    tmp_docx.unlink(missing_ok=True)

    print(
        f"PREVIEW SAVED: {out_pdf.name} ({take}/{total_pages} pages, {out_pdf.stat().st_size/1024:.1f} KB)"
    )
    return out_pdf


def main() -> None:
    for item in ITEMS:
        make_cover(item)

    word = win32com.client.DispatchEx("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0
    try:
        for item in ITEMS:
            export_preview_pdf(word, item, preview_pages=4)
    finally:
        word.Quit()


if __name__ == "__main__":
    main()
