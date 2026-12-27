"""Generate BrightPath 1200x520 PNG cover and 4-page watermarked PDF preview for Communicable and Non-Communicable Diseases."""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

import pymupdf
import win32com.client
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES")
OUT_DIR = ROOT / "_assets" / "marketplace"
TMP_DIR = Path(r"C:\Users\sozi\Desktop\projects\brightpath\tmp\cnd_preview_tmp")
OUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

DOCX_PATH = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "Communicable and Non-Communicable Diseases.docx")
SLUG = "cnd"
SUBTITLE = "Unit 35.3.0  ·  Module III  ·  9 Topics + End Matter"


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def make_cover() -> Path:
    W, H = 1200, 520
    S = 2
    sw, sh = W * S, H * S
    img = Image.new("RGB", (sw, sh))
    draw = ImageDraw.Draw(img)

    # Smooth royal navy horizontal gradient matching BrightPath house standard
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

    # Two-line main title sized cleanly for the left rail
    f_title = _font(48 * S, bold=True)
    draw.text((96 * S, 198 * S), "Communicable &", font=f_title, fill=(255, 255, 255))
    draw.text((96 * S, 258 * S), "Non-Communicable Diseases", font=f_title, fill=(255, 255, 255))

    # Subtitle
    draw.text((96 * S, 344 * S), SUBTITLE, font=_font(23 * S, bold=False), fill=(214, 228, 250))

    # Bottom white divider + tagline
    draw.line([(96 * S, 438 * S), (770 * S, 438 * S)], fill=(235, 242, 255), width=2 * S)
    draw.text(
        (96 * S, 460 * S),
        "VERIFIED STUDY RESOURCE  ·  www.tvethub.co.ke",
        font=_font(16 * S, bold=True),
        fill=(245, 160, 0),
    )

    # Right-side geometric disease-control / shield-network motif
    fill_soft = (36, 76, 148)
    stroke_soft = (88, 124, 186)
    accent_gold = (196, 152, 68)
    cx, cy = 995 * S, 268 * S

    r_ring = 132 * S
    draw.ellipse([cx - r_ring, cy - r_ring, cx + r_ring, cy + r_ring], fill=(20, 56, 122), outline=stroke_soft, width=3 * S)
    r_inner = 96 * S
    draw.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], outline=accent_gold, width=3 * S)

    # Connected epidemiology nodes around central hub
    nodes = [
        (cx, cy - 82 * S),
        (cx + 76 * S, cy - 30 * S),
        (cx + 50 * S, cy + 72 * S),
        (cx - 50 * S, cy + 72 * S),
        (cx - 76 * S, cy - 30 * S),
    ]
    for nx, ny in nodes:
        draw.line([(cx, cy), (nx, ny)], fill=stroke_soft, width=4 * S)
        draw.ellipse([nx - 14 * S, ny - 14 * S, nx + 14 * S, ny + 14 * S], fill=fill_soft, outline=stroke_soft, width=3 * S)
    draw.ellipse([cx - 28 * S, cy - 28 * S, cx + 28 * S, cy + 28 * S], fill=fill_soft, outline=accent_gold, width=4 * S)
    draw.ellipse([cx - 10 * S, cy - 10 * S, cx + 10 * S, cy + 10 * S], fill=accent_gold)

    out = img.resize((W, H), Image.Resampling.LANCZOS)
    p = OUT_DIR / f"{SLUG}_cover.png"
    out.save(str(p), "PNG", optimize=True)
    print(f"COVER SAVED: {p.name} ({W}x{H}, {p.stat().st_size/1024:.1f} KB)")
    return p


def export_preview_pdf(preview_pages: int = 4) -> Path:
    tmp_docx = TMP_DIR / f"{SLUG}.docx"
    tmp_full_pdf = TMP_DIR / f"{SLUG}_full.pdf"
    shutil.copy2(DOCX_PATH, tmp_docx)

    word = win32com.client.DispatchEx("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0
    try:
        doc = word.Documents.Open(str(tmp_docx), ReadOnly=True, AddToRecentFiles=False)
        try:
            doc.ExportAsFixedFormat(
                OutputFileName=str(tmp_full_pdf),
                ExportFormat=17,
                OpenAfterExport=False,
                OptimizeFor=0,
                Range=0,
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
    finally:
        word.Quit()

    full_pdf = pymupdf.open(str(tmp_full_pdf))
    total_pages = len(full_pdf)
    take = min(preview_pages, total_pages)
    prev = pymupdf.open()
    prev.insert_pdf(full_pdf, from_page=0, to_page=take - 1)
    full_pdf.close()

    for pno in range(1, take):
        page = prev[pno]
        rect = page.rect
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

    out_pdf = OUT_DIR / f"{SLUG}_sample.pdf"
    prev.save(str(out_pdf), deflate=True, garbage=4)
    prev.close()

    tmp_full_pdf.unlink(missing_ok=True)
    tmp_docx.unlink(missing_ok=True)
    shutil.rmtree(TMP_DIR, ignore_errors=True)

    print(f"PREVIEW SAVED: {out_pdf.name} ({take}/{total_pages} pages, {out_pdf.stat().st_size/1024:.1f} KB)")
    return out_pdf


def main() -> None:
    make_cover()
    export_preview_pdf(preview_pages=4)


if __name__ == "__main__":
    main()
