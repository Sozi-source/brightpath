"""Generate 3 crisp, print-friendly BrightPath diagrams for KNEC 20.1.0 Principles of Human Nutrition."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\phn")
OUT.mkdir(parents=True, exist_ok=True)

INK = "#0F172A"
NAVY = "#092B68"
SLATE = "#334155"
BORDER = "#64748B"
LIGHT = "#CBD5E1"
TINT = "#F1F5F9"
TINT_BLUE = "#EFF6FF"
TINT_WARM = "#FFFBEB"
WHITE = "#FFFFFF"
ACCENT = "#B45309"
GOLD = "#D97706"

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
S = 2


def fnt(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size * S)


def canvas(w: int, h: int):
    img = Image.new("RGB", (w * S, h * S), WHITE)
    return img, ImageDraw.Draw(img)


def save_img(img: Image.Image, name: str, w: int, h: int) -> None:
    out = img.resize((w, h), Image.Resampling.LANCZOS)
    p = OUT / name
    out.save(str(p), "PNG", optimize=True)
    print(f"SAVED {p.name}: {w}x{h} ({p.stat().st_size / 1024:.1f} KB)")


def wrap(draw, text: str, font, max_w: int) -> list[str]:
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


def rbox(draw, xy, radius=9, fill=WHITE, outline=NAVY, width=2.0):
    x1, y1, x2, y2 = [v * S for v in xy]
    draw.rounded_rectangle([x1, y1, x2, y2], radius=radius * S, fill=fill, outline=outline, width=int(width * S))


def center_block(draw, cx, cy, specs, gap=4):
    total_h = sum(fn.size for _, fn, _ in specs) + gap * S * max(0, len(specs) - 1)
    y = cy * S - total_h / 2
    for txt, fn, col in specs:
        tw = draw.textlength(txt, font=fn)
        draw.text((cx * S - tw / 2, y), txt, font=fn, fill=col)
        y += fn.size + gap * S


def arrow(draw, p1, p2, color=NAVY, width=3.2, head=12):
    x1, y1 = p1[0] * S, p1[1] * S
    x2, y2 = p2[0] * S, p2[1] * S
    draw.line([x1, y1, x2, y2], fill=color, width=int(width * S))
    ang = math.atan2(y2 - y1, x2 - x1)
    hs = head * S
    a1 = (x2 - hs * math.cos(ang - 0.45), y2 - hs * math.sin(ang - 0.45))
    a2 = (x2 - hs * math.cos(ang + 0.45), y2 - hs * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), a1, a2], fill=color)


def draw_card(draw, xy, title, lines, *, hdr_fill=TINT, outline=NAVY, badge=None, t_size=14, b_size=13, hdr_h=36):
    x1, y1, x2, y2 = xy
    rbox(draw, (x1, y1, x2, y2), radius=8, fill=WHITE, outline=outline, width=2.0)
    draw.rounded_rectangle([x1 * S, y1 * S, x2 * S, (y1 + hdr_h) * S], radius=8 * S, fill=hdr_fill, outline=outline, width=int(2.0 * S))
    draw.rectangle([(x1 + 2) * S, (y1 + hdr_h - 8) * S, (x2 - 2) * S, (y1 + hdr_h) * S], fill=hdr_fill)
    draw.line([x1 * S, (y1 + hdr_h) * S, x2 * S, (y1 + hdr_h) * S], fill=LIGHT, width=int(1.6 * S))

    tf = fnt(t_size, True)
    if badge:
        bf_b = fnt(12, True)
        bw = draw.textlength(badge, font=bf_b) + 14 * S
        bx1, by1 = (x1 + 9) * S, (y1 + 7) * S
        draw.rounded_rectangle([bx1, by1, bx1 + bw, by1 + 22 * S], radius=5 * S, fill=NAVY)
        draw.text((bx1 + 7 * S, by1 + 3 * S), badge, font=bf_b, fill=WHITE)
        draw.text((bx1 + bw + 9 * S, (y1 + 8) * S), title, font=tf, fill=INK)
    else:
        tw = draw.textlength(title, font=tf)
        draw.text((((x1 + x2) / 2) * S - tw / 2, (y1 + 8) * S), title, font=tf, fill=INK)

    bf = fnt(b_size, False)
    max_w = (x2 - x1 - 22) * S
    y = (y1 + hdr_h + 10) * S
    for line in lines:
        for ln in wrap(draw, line, bf, max_w):
            draw.text(((x1 + 11) * S, y), ln, font=bf, fill=SLATE)
            y += bf.size + 4 * S
        y += 3 * S


# 1. Six Diet Planning Principles (ABCDMV)
def fig1_diet_planning():
    w, h = 1380, 520
    img, d = canvas(w, h)

    cx, cy, r = 690, 260, 108
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=TINT_WARM, outline=NAVY, width=3 * S)
    center_block(d, cx, cy, [
        ("HEALTHY DIET", fnt(17, True), ACCENT),
        ("PLANNING", fnt(17, True), ACCENT),
        ("ABCDMV Principles", fnt(13, True), NAVY),
    ], gap=4)

    cards = [
        (34, 24, 430, 158, "ADEQUACY", "A", ["Supplies sufficient energy & essential nutrients to meet daily needs."], TINT_BLUE),
        (34, 192, 430, 326, "BALANCE", "B", ["Provides foods in right proportions without over- or under-supplying."], TINT),
        (34, 360, 430, 494, "CALORIE CONTROL", "C", ["Matches energy intake to expenditure to maintain healthy body weight."], TINT_BLUE),
        (950, 24, 1346, 158, "NUTRIENT DENSITY", "D", ["Maximizes vitamins & minerals per kilocalorie (e.g., omena, greens)."], TINT_BLUE),
        (950, 192, 1346, 326, "MODERATION", "M", ["Limits added sugars, excess salt, saturated fats, & alcohol."], TINT),
        (950, 360, 1346, 494, "VARIETY", "V", ["Includes diverse foods across & within all food groups daily."], TINT_WARM),
    ]
    for x1, y1, x2, y2, ttl, bdg, lns, hf in cards:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hf, badge=bdg, t_size=14, b_size=13, hdr_h=36)
        px = x2 + 2 if x2 < cx else x1 - 2
        py = (y1 + y2) / 2
        ang = math.atan2(cy - py, cx - px)
        arrow(d, (px, py), (cx - (r + 8) * math.cos(ang), cy - (r + 8) * math.sin(ang)), color=NAVY, width=2.6, head=11)

    save_img(img, "fig1_1_diet_planning_principles.png", w, h)


# 2. Macronutrient Digestion & Absorption Map
def fig5_digestion_map():
    w, h = 1380, 500
    img, d = canvas(w, h)

    cols = [
        (28, 30, 328, 470, "1. MOUTH", [
            "• Mechanical chewing + saliva moistening.",
            "• Salivary amylase begins starch → maltose.",
            "• Lingual lipase starts minor lipid breakdown.",
        ], TINT),
        (368, 30, 668, 470, "2. STOMACH", [
            "• HCl acid denatures food proteins & kills microbes.",
            "• Pepsin hydrolyses proteins → polypeptides.",
            "• Gastric lipase digests short-chain triglycerides.",
        ], TINT_WARM),
        (708, 30, 1008, 470, "3. SMALL INTESTINE", [
            "• Bile salts emulsify fats into micelles.",
            "• Pancreatic amylase, trypsin, chymotrypsin, & lipase digest macros.",
            "• Brush-border sucrase, lactase, maltase, & peptidases finish hydrolysis.",
        ], TINT_BLUE),
        (1048, 30, 1352, 470, "4. ABSORPTION", [
            "• Monosaccharides & amino acids → portal blood → liver.",
            "• Long-chain fatty acids & fat-soluble vitamins → chylomicrons → lymph.",
            "• Water, electrolytes, & vitamins absorbed across villi & colon.",
        ], TINT),
    ]
    for x1, y1, x2, y2, ttl, lns, hf in cols:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hf, t_size=14, b_size=13, hdr_h=38)

    arrow(d, (330, 250), (366, 250), color=NAVY)
    arrow(d, (670, 250), (706, 250), color=NAVY)
    arrow(d, (1010, 250), (1046, 250), color=NAVY)

    save_img(img, "fig5_1_nutrient_digestion_map.png", w, h)


# 3. Total Energy Expenditure & Energy Balance
def fig6_energy_balance():
    w, h = 1380, 440
    img, d = canvas(w, h)

    draw_card(d, (28, 36, 390, 404), "ENERGY INTAKE", [
        "• Carbohydrates: 4 kcal/g (17 kJ/g).",
        "• Proteins: 4 kcal/g (17 kJ/g).",
        "• Lipids (Fats): 9 kcal/g (37 kJ/g).",
        "• Alcohol (non-nutrient): 7 kcal/g.",
    ], hdr_fill=TINT_BLUE, t_size=15, b_size=14)

    draw_card(d, (440, 36, 940, 404), "TOTAL ENERGY EXPENDITURE (TEE)", [
        "1. Basal Metabolic Rate (BMR): ~60–70% of TEE (heart, brain, breathing, cell maintenance at rest).",
        "2. Physical Activity (PAL): ~15–30% of TEE (most variable component).",
        "3. Thermic Effect of Food (TEF): ~10% of TEE (digestion, absorption, & storage of meals).",
    ], hdr_fill=TINT_WARM, t_size=15, b_size=13)

    draw_card(d, (990, 36, 1352, 404), "ENERGY BALANCE STATES", [
        "• Neutral (Intake = Output): Stable adult weight.",
        "• Positive (Intake > Output): Weight gain / pregnancy / child growth.",
        "• Negative (Intake < Output): Weight loss / wasting / marasmus.",
    ], hdr_fill=TINT, t_size=15, b_size=13)

    arrow(d, (392, 220), (438, 220), color=NAVY)
    arrow(d, (942, 220), (988, 220), color=NAVY)

    save_img(img, "fig6_1_energy_balance.png", w, h)


def main() -> None:
    fig1_diet_planning()
    fig5_digestion_map()
    fig6_energy_balance()


if __name__ == "__main__":
    main()
