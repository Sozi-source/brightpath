"""Generate 1200x520 PNG covers and 4-page watermarked PDF previews for the 5 remaining Tier 1 units."""

from __future__ import annotations

import math
import shutil
from pathlib import Path

import pymupdf
import win32com.client
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\PENDING_REVIEW_TIER1")
OUT_DIR = ROOT / "_assets" / "marketplace"
TMP_DIR = Path(r"C:\Users\sozi\Desktop\projects\brightpath\tmp\tier1_preview_tmp")
OUT_DIR.mkdir(parents=True, exist_ok=True)
TMP_DIR.mkdir(parents=True, exist_ok=True)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

UNITS = [
    {
        "slug": "pdms",
        "docx": "Product Development, Marketing and Sales.docx",
        "title": "Product Development, Marketing and Sales",
        "subtitle": "Unit 43.3.0  ·  Module III  ·  10 Topics + Practical Guides",
        "motif": "chart",
    },
    {
        "slug": "phn",
        "docx": "Principles of Human Nutrition.docx",
        "title": "Principles of Human Nutrition",
        "subtitle": "Units 11.1.0 & 20.1.0  ·  Module I  ·  11 Topics (Modified Syllabus)",
        "motif": "wheel",
    },
    {
        "slug": "nas",
        "base": Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES"),
        "docx": "Nutrition Assessment and Surveillance.docx",
        "title": "Nutrition Assessment and Surveillance",
        "subtitle": "Unit 42.3.0  ·  Module III  ·  12 Topics + WHO Cut-Offs",
        "motif": "bell",
    },
    {
        "slug": "nie",
        "docx": "Nutrition in Emergencies.docx",
        "title": "Nutrition in Emergencies",
        "subtitle": "Unit 40.3.0  ·  Module III  ·  8 Topics + CMAM & SPHERE",
        "motif": "shield",
    },
    {
        "slug": "legal",
        "docx": "Legal Aspects of Nutrition and Dietetics.docx",
        "title": "Legal Aspects of Nutrition and Dietetics",
        "subtitle": "Unit 19.1.0  ·  Module I  ·  12 Topics + Kenya Statutes",
        "motif": "scales",
    },
]


def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def _wrap(draw, text: str, font, max_w: float) -> list[str]:
    words = text.split()
    lines, cur = [], []
    for wd in words:
        trial = " ".join(cur + [wd])
        if draw.textlength(trial, font=font) <= max_w:
            cur.append(wd)
        else:
            if cur:
                lines.append(" ".join(cur))
            cur = [wd]
    if cur:
        lines.append(" ".join(cur))
    return lines


def draw_motif(draw: ImageDraw.ImageDraw, kind: str, S: int) -> None:
    fill_soft = (36, 76, 148)
    stroke_soft = (108, 144, 206)
    gold = (245, 160, 0)
    cx, cy = 995 * S, 268 * S
    draw.ellipse([cx - 134 * S, cy - 134 * S, cx + 134 * S, cy + 134 * S], fill=(20, 56, 122), outline=stroke_soft, width=3 * S)

    if kind == "chart":
        # Ascending bars + trend arrow
        bars = [(-76, 42), (-36, 68), (4, 96), (44, 126)]
        for bx, bh in bars:
            x0, y1 = cx + bx * S, cy + 72 * S
            draw.rounded_rectangle([x0, y1 - bh * S, x0 + 28 * S, y1], radius=4 * S, fill=fill_soft, outline=stroke_soft, width=2 * S)
        pts = [(cx - 64 * S, cy + 18 * S), (cx - 22 * S, cy - 12 * S), (cx + 18 * S, cy - 40 * S), (cx + 70 * S, cy - 78 * S)]
        draw.line(pts, fill=gold, width=5 * S)
        draw.ellipse([cx + 62 * S, cy - 86 * S, cx + 78 * S, cy - 70 * S], fill=gold)
    elif kind == "wheel":
        # Segmented nutrition food wheel rings
        draw.ellipse([cx - 88 * S, cy - 88 * S, cx + 88 * S, cy + 88 * S], outline=stroke_soft, width=4 * S)
        draw.ellipse([cx - 52 * S, cy - 52 * S, cx + 52 * S, cy + 52 * S], fill=fill_soft, outline=gold, width=3 * S)
        for deg in (0, 72, 144, 216, 288):
            a = math.radians(deg)
            draw.line([(cx + 52 * S * math.cos(a), cy + 52 * S * math.sin(a)),
                       (cx + 88 * S * math.cos(a), cy + 88 * S * math.sin(a))], fill=stroke_soft, width=3 * S)
            dx, dy = cx + 70 * S * math.cos(a + 0.35), cy + 70 * S * math.sin(a + 0.35)
            draw.ellipse([dx - 8 * S, dy - 8 * S, dx + 8 * S, dy + 8 * S], fill=gold)
    elif kind == "bell":
        # Z-score curve + axis + SD ticks
        pts = []
        base_y = cy + 55 * S
        for k in range(-32, 33):
            z = k / 10.0
            px = cx + z * 28 * S
            py = base_y - 110 * S * math.exp(-0.5 * z * z)
            pts.append((px, py))
        draw.line(pts, fill=gold, width=5 * S)
        draw.line([(cx - 96 * S, base_y), (cx + 96 * S, base_y)], fill=stroke_soft, width=3 * S)
        for z in (-2, -1, 0, 1, 2):
            tx = cx + z * 28 * S
            draw.line([(tx, base_y - 7 * S), (tx, base_y + 7 * S)], fill=(235, 242, 255), width=2 * S)
    elif kind == "shield":
        # Emergency protection shield + nutrition cross
        poly = [
            (cx, cy - 88 * S), (cx + 76 * S, cy - 56 * S),
            (cx + 68 * S, cy + 28 * S), (cx, cy + 92 * S),
            (cx - 68 * S, cy + 28 * S), (cx - 76 * S, cy - 56 * S),
        ]
        draw.polygon(poly, fill=fill_soft, outline=gold, width=4 * S)
        draw.rounded_rectangle([cx - 12 * S, cy - 38 * S, cx + 12 * S, cy + 38 * S], radius=4 * S, fill=gold)
        draw.rounded_rectangle([cx - 38 * S, cy - 12 * S, cx + 38 * S, cy + 12 * S], radius=4 * S, fill=gold)
    elif kind == "scales":
        # Balance scales of justice
        draw.line([(cx, cy - 76 * S), (cx, cy + 70 * S)], fill=stroke_soft, width=5 * S)
        draw.rounded_rectangle([cx - 46 * S, cy + 68 * S, cx + 46 * S, cy + 82 * S], radius=4 * S, fill=gold)
        draw.line([(cx - 78 * S, cy - 44 * S), (cx + 78 * S, cy - 44 * S)], fill=gold, width=5 * S)
        for side in (-72, 72):
            px = cx + side * S
            draw.line([(px, cy - 44 * S), (px - 26 * S, cy + 18 * S)], fill=stroke_soft, width=2 * S)
            draw.line([(px, cy - 44 * S), (px + 26 * S, cy + 18 * S)], fill=stroke_soft, width=2 * S)
            draw.chord([px - 32 * S, cy + 6 * S, px + 32 * S, cy + 34 * S], start=0, end=180, fill=fill_soft, outline=gold, width=3 * S)


def make_cover(unit: dict) -> Path:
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
    btxt = "STUDY NOTES"
    btw = draw.textlength(btxt, font=f_badge)
    draw.text(((bx1 + bx2) / 2 - btw / 2, by1 + 8 * S), btxt, font=f_badge, fill=(10, 32, 78))

    draw.text((306 * S, 126 * S), "BRIGHTPATH PORTAL", font=_font(18 * S, bold=True), fill=(240, 245, 255))

    # Auto-wrap title inside 720px so it never collides with right motif
    title = unit["title"]
    tf_size = 58 if len(title) <= 28 else 48
    f_title = _font(tf_size * S, bold=True)
    tlines = _wrap(draw, title, f_title, 730 * S)
    ty = 192 * S if len(tlines) > 1 else 214 * S
    for ln in tlines:
        draw.text((96 * S, ty), ln, font=f_title, fill=(255, 255, 255))
        ty += int((tf_size + 10) * S)

    draw.text((96 * S, max(ty + 14 * S, 330 * S)), unit["subtitle"], font=_font(22 * S, bold=False), fill=(214, 228, 250))

    draw.line([(96 * S, 438 * S), (770 * S, 438 * S)], fill=(235, 242, 255), width=2 * S)
    draw.text((96 * S, 460 * S), "VERIFIED STUDY RESOURCE  ·  www.tvethub.co.ke", font=_font(16 * S, bold=True), fill=(245, 160, 0))

    draw_motif(draw, unit["motif"], S)

    out = img.resize((W, H), Image.Resampling.LANCZOS)
    out_dir = unit.get("base", ROOT) / "_assets" / "marketplace"
    out_dir.mkdir(parents=True, exist_ok=True)
    p = out_dir / f"{unit['slug']}_cover.png"
    out.save(str(p), "PNG", optimize=True)
    print(f"COVER SAVED: {p.name} ({W}x{H}, {p.stat().st_size / 1024:.1f} KB)")
    return p


def export_all_previews(preview_pages: int = 4, units: list[dict] | None = None) -> None:
    word = win32com.client.DispatchEx("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0
    try:
        for unit in (units if units is not None else UNITS):
            slug = unit["slug"]
            base_dir = unit.get("base", ROOT)
            src_docx = base_dir / unit["docx"]
            tmp_docx = TMP_DIR / f"{slug}.docx"
            tmp_pdf = TMP_DIR / f"{slug}_full.pdf"
            shutil.copy2(src_docx, tmp_docx)

            doc = word.Documents.Open(str(tmp_docx), ReadOnly=True, AddToRecentFiles=False)
            try:
                doc.ExportAsFixedFormat(
                    OutputFileName=str(tmp_pdf),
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

            full_pdf = pymupdf.open(str(tmp_pdf))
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
                    fontsize=8.5,
                    fontname="helv",
                    color=(1, 1, 1),
                    align=1,
                )

            out_dir = base_dir / "_assets" / "marketplace"
            out_dir.mkdir(parents=True, exist_ok=True)
            out_pdf = out_dir / f"{slug}_sample.pdf"
            prev.save(str(out_pdf), garbage=4, deflate=True)
            prev.close()
            print(f"PREVIEW SAVED: {out_pdf.name} ({take}/{total_pages} pages, {out_pdf.stat().st_size / 1024:.1f} KB)")
    finally:
        word.Quit()


if __name__ == "__main__":
    import sys
    wanted = set(sys.argv[1:])
    sel = [u for u in UNITS if not wanted or u["slug"] in wanted]
    for u in sel:
        make_cover(u)
    export_all_previews(units=sel)
