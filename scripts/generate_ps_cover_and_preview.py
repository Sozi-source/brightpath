"""Generate BrightPath 1200x520 PNG cover and 4-page watermarked PDF preview for Physical Science."""

from __future__ import annotations

import math
import shutil
import sys
from pathlib import Path

import pymupdf
import win32com.client
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES")
OUT_DIR = ROOT / "_assets" / "marketplace"
TMP_DIR = Path(r"C:\Users\sozi\Desktop\projects\brightpath\tmp\ps_preview_tmp")
OUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

DOCX_PATH = ROOT / (sys.argv[1] if len(sys.argv) > 1 else "Physical Science.docx")
SLUG = "ps"
SUBTITLE = "Unit 8.1.0  ·  Module I  ·  32 Topics + End Matter"


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def make_cover() -> Path:
    W, H = 1200, 520
    S = 2
    sw, sh = W * S, H * S
    img = Image.new("RGB", (sw, sh))
    draw = ImageDraw.Draw(img)

    c1 = (6, 36, 98)
    c2 = (14, 56, 132)
    for x in range(sw):
        t = x / max(1, sw - 1)
        r = int(c1[0] + (c2[0] - c1[0]) * t)
        g = int(c1[1] + (c2[1] - c1[1]) * t)
        b = int(c1[2] + (c2[2] - c1[2]) * t)
        draw.line([(x, 0), (x, sh)], fill=(r, g, b))

    draw.rectangle([0, 0, int(sw * 0.65), 14 * S], fill=(245, 160, 0))
    draw.rectangle([int(sw * 0.65), 0, sw, 14 * S], fill=(255, 255, 255))
    draw.rectangle([62 * S, 118 * S, 74 * S, 405 * S], fill=(245, 160, 0))

    bx1, by1, bx2, by2 = 96 * S, 118 * S, 286 * S, 158 * S
    draw.rounded_rectangle([bx1, by1, bx2, by2], radius=10 * S, fill=(245, 160, 0))
    f_badge = _font(17 * S, bold=True)
    btxt = "LECTURE NOTES"
    btw = draw.textlength(btxt, font=f_badge)
    draw.text(((bx1 + bx2) / 2 - btw / 2, by1 + 8 * S), btxt, font=f_badge, fill=(10, 32, 78))

    draw.text((306 * S, 126 * S), "BRIGHTPATH PORTAL", font=_font(18 * S, bold=True), fill=(240, 245, 255))
    draw.text((96 * S, 212 * S), "Physical Science", font=_font(68 * S, bold=True), fill=(255, 255, 255))
    draw.text((96 * S, 318 * S), SUBTITLE, font=_font(24 * S, bold=False), fill=(214, 228, 250))

    draw.line([(96 * S, 438 * S), (770 * S, 438 * S)], fill=(235, 242, 255), width=2 * S)
    draw.text(
        (96 * S, 460 * S),
        "VERIFIED STUDY RESOURCE  ·  www.tvethub.co.ke",
        font=_font(16 * S, bold=True),
        fill=(245, 160, 0),
    )

    # Right-side Bohr Atomic Orbital motif
    fill_soft = (36, 76, 148)
    stroke_soft = (88, 124, 186)
    accent_gold = (245, 160, 0)
    cx, cy = 995 * S, 268 * S

    draw.ellipse([cx - 134 * S, cy - 134 * S, cx + 134 * S, cy + 134 * S], fill=(20, 56, 122), outline=stroke_soft, width=3 * S)
    # Three rotated elliptical electron orbits
    for ang_deg in (0, 60, 120):
        ang = math.radians(ang_deg)
        pts = []
        for k in range(73):
            th = math.radians(k * 5)
            rx, ry = 104 * S * math.cos(th), 38 * S * math.sin(th)
            px = cx + rx * math.cos(ang) - ry * math.sin(ang)
            py = cy + rx * math.sin(ang) + ry * math.cos(ang)
            pts.append((px, py))
        draw.line(pts, fill=stroke_soft, width=3 * S)
        # Electron dot on each orbit
        ex = cx + 104 * S * math.cos(ang)
        ey = cy + 104 * S * math.sin(ang)
        draw.ellipse([ex - 9 * S, ey - 9 * S, ex + 9 * S, ey + 9 * S], fill=accent_gold)

    # Central nucleus
    draw.ellipse([cx - 24 * S, cy - 24 * S, cx + 24 * S, cy + 24 * S], fill=fill_soft, outline=accent_gold, width=4 * S)
    draw.ellipse([cx - 9 * S, cy - 9 * S, cx + 9 * S, cy + 9 * S], fill=accent_gold)

    out = img.resize((W, H), Image.Resampling.LANCZOS)
    p = OUT_DIR / f"{SLUG}_cover.png"
    out.save(str(p), "PNG", optimize=True)
    print(f"COVER SAVED: {p.name} ({W}x{H}, {p.stat().st_size / 1024:.1f} KB)")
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

    print(f"PREVIEW SAVED: {out_pdf.name} ({take}/{total_pages} pages, {out_pdf.stat().st_size / 1024:.1f} KB)")
    return out_pdf


def main() -> None:
    make_cover()
    export_preview_pdf(preview_pages=4)


if __name__ == "__main__":
    main()
