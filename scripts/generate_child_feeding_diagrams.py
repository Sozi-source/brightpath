"""Generate flat, minimalist black-and-white print-book diagrams for Starting Solids Right.

No gradients, no pastel cards, no rounded badge pills—strictly crisp thin rules,
clear proportions, and high-contrast ink on pure white for 6x9 trade print and mobile reading.
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\BOOKS\_assets\child_feeding")
OUT.mkdir(parents=True, exist_ok=True)

BLACK = "#111827"
MID = "#4B5563"
LINE = "#9CA3AF"
FILL_LIGHT = "#F3F4F6"
FILL_DARK = "#1F2937"
WHITE = "#FFFFFF"

FONT_REG = r"C:\Windows\Fonts\georgia.ttf"
FONT_BOLD = r"C:\Windows\Fonts\georgiab.ttf"
FONT_SANS = r"C:\Windows\Fonts\segoeui.ttf"
FONT_SANS_B = r"C:\Windows\Fonts\segoeuib.ttf"
S = 2


def fnt(size: int, bold: bool = False, sans: bool = False) -> ImageFont.FreeTypeFont:
    if sans:
        path = FONT_SANS_B if bold else FONT_SANS
    else:
        path = FONT_BOLD if bold else FONT_REG
    return ImageFont.truetype(path, size * S)


def wrap(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: float) -> list[str]:
    words = text.split()
    lines, cur = [], []
    for w in words:
        trial = " ".join(cur + [w])
        if draw.textlength(trial, font=font) <= max_w:
            cur.append(w)
        else:
            if cur:
                lines.append(" ".join(cur))
            cur = [w]
    if cur:
        lines.append(" ".join(cur))
    return lines


def save_png(img: Image.Image, name: str, w: int, h: int) -> None:
    out = img.resize((w, h), Image.Resampling.LANCZOS)
    target = OUT / name
    out.save(str(target), "PNG", optimize=True)
    print(f"SAVED FLAT DIAGRAM {target.name}: {w}x{h} ({target.stat().st_size / 1024:.1f} KB)")


def draw_teacup(d: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int, fill_ratio: float) -> None:
    """Flat, minimalist outline of a standard 250 mL teacup showing fill level."""
    # Cup body
    if fill_ratio > 0:
        fill_top = y + int(h * (1.0 - fill_ratio))
        d.rectangle([x * S, fill_top * S, (x + w) * S, (y + h) * S], fill="#D1D5DB")
    d.rectangle([x * S, y * S, (x + w) * S, (y + h) * S], outline=BLACK, width=2 * S)
    # Simple handle on right
    hx0, hy0, hx1, hy1 = x + w, y + int(h * 0.22), x + w + 18, y + int(h * 0.72)
    d.line([(hx0 * S, hy0 * S), (hx1 * S, hy0 * S), (hx1 * S, hy1 * S), (hx0 * S, hy1 * S)], fill=BLACK, width=2 * S)
    # Measurement ticks at 1/4, 1/2, 3/4
    for frac in (0.25, 0.5, 0.75):
        ty = y + int(h * (1.0 - frac))
        d.line([(x * S, ty * S), ((x + 12) * S, ty * S)], fill=MID, width=1 * S)


def build_porridge_comparison() -> None:
    W, H = 1040, 560
    img = Image.new("RGB", (W * S, H * S), WHITE)
    d = ImageDraw.Draw(img)

    # Top title + thin editorial rule
    tf = fnt(20, True, sans=False)
    sf = fnt(13, False, sans=True)
    title = "Watery Porridge vs. Thick Enriched Family Food"
    sub = "Why spoon consistency determines how much nourishment fits inside a tiny tummy"
    d.text((36 * S, 20 * S), title, font=tf, fill=BLACK)
    d.text((36 * S, 48 * S), sub, font=sf, fill=MID)
    d.line([(36 * S, 76 * S), ((W - 36) * S, 76 * S)], fill=BLACK, width=2 * S)

    col_w = 456
    positions = [(36, 98), (548, 98)]

    # Left: Watery Uji
    lx, ly = positions[0]
    d.text((lx * S, ly * S), "1. THIN WATERY UJI (Pours like tea)", font=fnt(14, True, sans=True), fill=BLACK)
    bx, by, bw, bh = lx, ly + 32, col_w, 34
    d.rectangle([bx * S, by * S, (bx + bw) * S, (by + bh) * S], outline=BLACK, width=2 * S, fill=WHITE)
    water_w = int(bw * 0.88)
    d.rectangle([bx * S, by * S, (bx + water_w) * S, (by + bh) * S], fill=FILL_LIGHT, outline=BLACK, width=1 * S)
    d.rectangle([(bx + water_w) * S, by * S, (bx + bw) * S, (by + bh) * S], fill=FILL_DARK)
    d.text(((bx + 12) * S, (by + 8) * S), "~90% plain water (fills stomach fast)", font=fnt(12, False, sans=True), fill=MID)

    left_pts = [
        "Runs right off a tilted spoon.",
        "Plain maize or wimbi water leaves little room for real food.",
        "Lacks iron, fat, and body-building food.",
    ]
    cy = by + 56
    for pt in left_pts:
        d.text((lx * S, cy * S), "—", font=fnt(13, True, sans=True), fill=MID)
        for ln in wrap(d, pt, fnt(13, False, sans=False), (col_w - 28) * S):
            d.text(((lx + 24) * S, cy * S), ln, font=fnt(13, False, sans=False), fill=BLACK)
            cy += 21
        cy += 8

    # Right: Thick Enriched Bowl
    rx, ry = positions[1]
    d.text((rx * S, ry * S), "2. THICK ENRICHED FOOD (Stays on spoon)", font=fnt(14, True, sans=True), fill=BLACK)
    bx, by = rx, ry + 32
    d.rectangle([bx * S, by * S, (bx + bw) * S, (by + bh) * S], outline=BLACK, width=2 * S, fill=WHITE)
    segs = [
        ("Thick staple", 0.36, "#FFFFFF"),
        ("Egg/Omena/Milk", 0.28, "#E5E7EB"),
        ("Beans", 0.18, "#D1D5DB"),
        ("Veg+Oil", 0.18, "#9CA3AF"),
    ]
    cur_x = bx
    for label, frac, col in segs:
        sw = int(bw * frac)
        d.rectangle([cur_x * S, by * S, (cur_x + sw) * S, (by + bh) * S], fill=col, outline=BLACK, width=1 * S)
        d.text(((cur_x + 6) * S, (by + 9) * S), label, font=fnt(11, True, sans=True), fill=BLACK)
        cur_x += sw

    right_pts = [
        "Drops slowly off a tilted spoon in a soft mound.",
        "Half a spoon of omena or cooked egg boosts blood iron.",
        "1 tsp oil or mashed avocado adds energy in a small space.",
        "Mashed greens or pumpkin protect eyes and immunity.",
    ]
    cy = by + 56
    for pt in right_pts:
        d.text((rx * S, cy * S), "+", font=fnt(14, True, sans=True), fill=BLACK)
        for ln in wrap(d, pt, fnt(13, False, sans=False), (col_w - 28) * S):
            d.text(((rx + 24) * S, cy * S), ln, font=fnt(13, False, sans=False), fill=BLACK)
            cy += 21
        cy += 8

    # Vertical hairline divider
    d.line([(520 * S, 96 * S), (520 * S, 440 * S)], fill=LINE, width=1 * S)

    # Bottom Spoon Test rule
    d.line([(36 * S, 464 * S), ((W - 36) * S, 464 * S)], fill=BLACK, width=1 * S)
    d.text((36 * S, 480 * S), "THE SPOON TEST:", font=fnt(13, True, sans=True), fill=BLACK)
    d.text((178 * S, 480 * S), "Tilt a spoonful sideways. If it runs off like water or tea, cook it thicker and fold in real food.", font=fnt(13, False, sans=False), fill=MID)
    d.line([(36 * S, 514 * S), ((W - 36) * S, 514 * S)], fill=BLACK, width=2 * S)

    save_png(img, "fig_cf_porridge_vs_enriched.png", W, H)


def build_age_portions_chart() -> None:
    W, H = 1040, 620
    img = Image.new("RGB", (W * S, H * S), WHITE)
    d = ImageDraw.Draw(img)

    tf = fnt(20, True, sans=False)
    sf = fnt(13, False, sans=True)
    d.text((36 * S, 20 * S), "How Portions and Texture Grow (6 to 24 Months)", font=tf, fill=BLACK)
    d.text((36 * S, 48 * S), "Measured with one ordinary 250 mL Kenyan teacup or baby bowl", font=sf, fill=MID)
    d.line([(36 * S, 76 * S), ((W - 36) * S, 76 * S)], fill=BLACK, width=2 * S)

    rows = [
        ("6 Months", 0.20, "2–3 tablespoons per meal", "2 meals/day + frequent breastfeeding", "Smooth thick mash — never runny uji."),
        ("7–8 Months", 0.50, "Up to 1/2 teacup per meal", "3 meals/day + breastfeed on demand", "Fork-mashed soft lumps; add egg, omena, beans, greens, oil."),
        ("9–11 Months", 0.75, "3/4 teacup per meal", "3 meals + 1 healthy snack/day", "Finely chopped family food + soft finger pieces for self-feeding."),
        ("12–23 Months", 1.00, "1 full teacup per meal", "3 meals + 2 healthy snacks/day", "Soft family pot; serve on baby's own plate; breastfeed after meals."),
    ]

    y = 98
    row_h = 114
    for idx, (age, fill_frac, amt, freq, tex) in enumerate(rows):
        draw_teacup(d, 44, y + 10, 74, 68, fill_frac)
        d.text((156 * S, (y + 6) * S), age.upper(), font=fnt(13, True, sans=True), fill=BLACK)
        d.text((300 * S, (y + 4) * S), amt, font=fnt(15, True, sans=False), fill=BLACK)
        d.text((300 * S, (y + 30) * S), freq, font=fnt(13, False, sans=True), fill=MID)
        d.text((300 * S, (y + 54) * S), tex, font=fnt(13, False, sans=False), fill=BLACK)
        if idx < len(rows) - 1:
            d.line([(36 * S, (y + row_h - 8) * S), ((W - 36) * S, (y + row_h - 8) * S)], fill=LINE, width=1 * S)
        y += row_h

    d.line([(36 * S, (H - 42) * S), ((W - 36) * S, (H - 42) * S)], fill=BLACK, width=2 * S)
    save_png(img, "fig_cf_age_portions.png", W, H)


if __name__ == "__main__":
    build_porridge_comparison()
    build_age_portions_chart()
