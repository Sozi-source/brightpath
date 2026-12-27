"""Generate 7 high-clarity, print-friendly, minimal-color BrightPath diagrams for 16.1.0 Diet Therapy I.

Design principles (user feedback):
- Clarity & visibility FIRST: large crisp fonts (17-26 pt on 1400px canvas) so text stays
  effortlessly legible at A4 print width AND on mobile screens.
- Minimal color styling: clean white cards, charcoal/navy (#0F172A / #092B68) borders and text,
  subtle neutral tint (#F1F5F9), restrained single accent (#092B68 navy + subtle #B45309 amber).
  Reads cleanly in both color and grayscale/B&W photocopies.
- Tight framing: no redundant slide title bar or footer strip inside the image
  (the DOCX caption and running header/footer handle that).
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\dt1")
OUT.mkdir(parents=True, exist_ok=True)

INK = "#0F172A"      # Primary dark charcoal text & outlines
NAVY = "#092B68"     # Single institutional dark accent
SLATE = "#334155"    # Secondary body text
MUTED = "#475569"    # Subtle captions/sublabels
BORDER = "#64748B"   # Crisp printable box borders
LIGHT = "#CBD5E1"    # Subtle dividers
TINT = "#F1F5F9"     # Light header / panel fill
WHITE = "#FFFFFF"
ACCENT = "#B45309"   # Restrained dark amber/gold text accent
GOLD = "#D97706"     # Restrained thin highlight rule

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"

S = 2  # 2x supersampling for crisp anti-aliased edges


def fnt(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size * S)


def canvas(w: int, h: int):
    img = Image.new("RGB", (w * S, h * S), WHITE)
    draw = ImageDraw.Draw(img)
    return img, draw


def save_img(img: Image.Image, name: str, w: int, h: int) -> None:
    out = img.resize((w, h), Image.Resampling.LANCZOS)
    p = OUT / name
    out.save(str(p), "PNG", optimize=True)
    print(f"Saved {p.name} ({w}x{h}, {p.stat().st_size//1024} KB)")


def wrap(draw: ImageDraw.ImageDraw, text: str, font, max_w: int) -> list[str]:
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


def rbox(draw, xy, radius=10, fill=WHITE, outline=NAVY, width=2.5):
    x1, y1, x2, y2 = [v * S for v in xy]
    draw.rounded_rectangle([x1, y1, x2, y2], radius=radius * S, fill=fill, outline=outline, width=int(width * S))


def center_text(draw, cx, cy, lines_spec, gap=6):
    """lines_spec: list of (text, font, color)."""
    total_h = sum(fn.size for _, fn, _ in lines_spec) + gap * S * max(0, len(lines_spec) - 1)
    y = cy * S - total_h / 2
    for txt, fn, col in lines_spec:
        tw = draw.textlength(txt, font=fn)
        draw.text((cx * S - tw / 2, y), txt, font=fn, fill=col)
        y += fn.size + gap * S


def draw_block(draw, cx, cy, title, body_lines, tfont, bfont, tcol=INK, bcol=SLATE, max_w=300, gap=6):
    spec = []
    if title:
        for ln in wrap(draw, title, tfont, max_w * S):
            spec.append((ln, tfont, tcol))
    for b in body_lines:
        for ln in wrap(draw, b, bfont, max_w * S):
            spec.append((ln, bfont, bcol))
    center_text(draw, cx, cy, spec, gap=gap)


def arrow(draw, p1, p2, color=INK, width=4, head=14):
    x1, y1 = p1[0] * S, p1[1] * S
    x2, y2 = p2[0] * S, p2[1] * S
    draw.line([x1, y1, x2, y2], fill=color, width=int(width * S))
    ang = math.atan2(y2 - y1, x2 - x1)
    hs = head * S
    a1 = (x2 - hs * math.cos(ang - 0.45), y2 - hs * math.sin(ang - 0.45))
    a2 = (x2 - hs * math.cos(ang + 0.45), y2 - hs * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), a1, a2], fill=color)


# ---------------------------------------------------------------------------
# FIG 1.1: Malnutrition-Infection Cycle (high-contrast monochrome + thin gold)
# ---------------------------------------------------------------------------
def fig1_malnutrition_infection():
    w, h = 1360, 740
    img, draw = canvas(w, h)

    # Center intervention circle (white with crisp double ring)
    cx, cy, r = 680, 370, 128
    draw.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=TINT, outline=INK, width=3 * S)
    draw.ellipse([(cx - r + 10) * S, (cy - r + 10) * S, (cx + r - 10) * S, (cy + r - 10) * S], fill=TINT, outline=GOLD, width=2 * S)
    draw_block(
        draw, cx, cy,
        "BREAK THE CYCLE",
        ["• Antimicrobials / ORS", "• High-kcal, high-protein", "• Vitamin A & Zinc", "• WASH & breastfeeding"],
        fnt(19, True), fnt(16.5), NAVY, INK, 220, gap=6
    )

    nodes = [
        (680, 105, 480, 150, "1. INADEQUATE DIETARY INTAKE",
         ["Anorexia, mouth ulcers, sore throat, nausea,", "vomiting, or withholding food during fever"]),
        (1105, 370, 440, 175, "2. UNDERNUTRITION & DEFICIENCY",
         ["Weight loss, muscle wasting, depleted", "protein, vitamin A, zinc & iron stores"]),
        (680, 635, 480, 150, "3. INCREASED INFECTION RISK",
         ["Weakened immunity, thinned mucosa,", "longer & more severe illness episodes"]),
        (255, 370, 440, 175, "4. MALABSORPTION & ↑ DEMAND",
         ["Diarrhoea, villous atrophy, fever", "(+7–13% BMR/°C) & nutrient losses"]),
    ]
    for nx, ny, nw, nh, title, body in nodes:
        x1, y1, x2, y2 = nx - nw // 2, ny - nh // 2, nx + nw // 2, ny + nh // 2
        rbox(draw, (x1, y1, x2, y2), 12, fill=WHITE, outline=NAVY, width=3)
        draw.rectangle([x1 * S, y1 * S, x2 * S, (y1 + 52) * S], fill=TINT)
        draw.line([x1 * S, (y1 + 52) * S, x2 * S, (y1 + 52) * S], fill=NAVY, width=2 * S)
        center_text(draw, nx, y1 + 26, [(title, fnt(17.5, True), NAVY)], gap=2)
        draw_block(draw, nx, y1 + 52 + (nh - 52) / 2, "", body, fnt(16, True), fnt(17), INK, INK, nw - 32, gap=7)

    arrow(draw, (930, 130), (1095, 274), INK, 4, 15)
    arrow(draw, (1095, 466), (930, 610), INK, 4, 15)
    arrow(draw, (430, 610), (265, 466), INK, 4, 15)
    arrow(draw, (265, 274), (430, 130), INK, 4, 15)

    save_img(img, "fig1_malnutrition_infection.png", w, h)


# ---------------------------------------------------------------------------
# FIG 1.2: 4-Step ADIME Nutrition Care Process (ultra-clean, minimal color)
# ---------------------------------------------------------------------------
def fig2_adime_ncp():
    w, h = 1400, 560
    img, draw = canvas(w, h)

    cards = [
        ("A", "1. ASSESSMENT",
         ["• Food & diet history", "• BMI, MUAC, weight", "• Lab / biochemical data", "• Physical signs (oedema)", "• Medical & drug history"],
         "Baseline vs standards"),
        ("D", "2. DIAGNOSIS",
         ["PES Statement format:", "• P — Problem", "• E — Etiology (cause)", "• S — Signs & symptoms", "Domains: NI · NC · NB"],
         "Written PES statement"),
        ("I", "3. INTERVENTION",
         ["• Food & nutrient delivery", "• Nutrition education", "• Nutrition counselling", "• Care coordination", "• Set SMART goals"],
         "Care plan & prescription"),
        ("M/E", "4. MONITOR & EVAL",
         ["• Weight & intake %", "• Lab & hydration trends", "• GI tolerance / symptoms", "• Resolve or revise PES", "• Chart documentation"],
         "Updated outcomes"),
    ]
    cw, ch, gap = 310, 390, 34
    sx = (w - (4 * cw + 3 * gap)) // 2
    yt = 50
    for i, (badge, title, bullets, out_txt) in enumerate(cards):
        x1, x2 = sx + i * (cw + gap), sx + i * (cw + gap) + cw
        rbox(draw, (x1, yt, x2, yt + ch), 10, fill=WHITE, outline=NAVY, width=2.5)
        # Clean light header band with thin navy bottom rule
        draw.rectangle([(x1 + 2) * S, (yt + 2) * S, (x2 - 2) * S, (yt + 74) * S], fill=TINT)
        draw.line([x1 * S, (yt + 74) * S, x2 * S, (yt + 74) * S], fill=NAVY, width=5)
        # Step badge circle
        bcx, bcy = x1 + cw // 2, yt
        draw.ellipse([(bcx - 28) * S, (bcy - 28) * S, (bcx + 28) * S, (bcy + 28) * S], fill=NAVY, outline=WHITE, width=3 * S)
        bf = fnt(19 if len(badge) == 1 else 15, True)
        center_text(draw, bcx, bcy, [(badge, bf, WHITE)], gap=0)
        # Title
        center_text(draw, x1 + cw // 2, yt + 50, [(title, fnt(18, True), NAVY)], gap=0)
        # Bullets (LARGE & CRISP)
        yy = yt + 96
        for b in bullets:
            draw.text(((x1 + 18) * S, yy * S), b, font=fnt(17), fill=INK)
            yy += 42
        # Output footer strip
        rbox(draw, (x1 + 14, yt + ch - 56, x2 - 14, yt + ch - 14), 6, fill=TINT, outline=BORDER, width=1.5)
        center_text(draw, x1 + cw // 2, yt + ch - 35, [(f"Output: {out_txt}", fnt(14.5, True), INK)], gap=0)
        if i < 3:
            arrow(draw, (x2 + 3, yt + ch // 2), (x2 + gap - 3, yt + ch // 2), NAVY, 4, 12)

    # Clean feedback loop arrow
    lx1 = sx + 3 * (cw + gap) + cw // 2
    lx2 = sx + cw // 2
    ly = yt + ch + 62
    draw.line([lx1 * S, (yt + ch + 2) * S, lx1 * S, ly * S], fill=GOLD, width=4 * S)
    draw.line([lx1 * S, ly * S, lx2 * S, ly * S], fill=GOLD, width=4 * S)
    arrow(draw, (lx2, ly), (lx2, yt + ch + 6), GOLD, 4, 13)
    msg = "Continuous Reassessment Loop  —  revise plan until goals are met"
    mw = draw.textlength(msg, font=fnt(16, True)) / S
    rbox(draw, (w // 2 - int(mw / 2) - 20, ly - 20, w // 2 + int(mw / 2) + 20, ly + 20), 8, fill=WHITE, outline=GOLD, width=2)
    center_text(draw, w / 2, ly, [(msg, fnt(16, True), INK)], gap=0)

    save_img(img, "fig2_adime_ncp.png", w, h)


# ---------------------------------------------------------------------------
# FIG 4.1: EN vs PN Decision Algorithm (minimal monochrome + clear borders)
# ---------------------------------------------------------------------------
def fig3_en_pn_decision():
    w, h = 1400, 740
    img, draw = canvas(w, h)

    # Start question
    rbox(draw, (460, 24, 1020, 114), 10, fill=TINT, outline=NAVY, width=3)
    draw_block(draw, 740, 69, "Can patient safely eat ≥75% orally?", ["Assess swallow, appetite & GI tolerance"], fnt(20, True), fnt(16), NAVY, SLATE, 530, 5)

    # YES -> Oral
    arrow(draw, (460, 69), (305, 69), INK, 4, 14)
    rbox(draw, (348, 36, 420, 62), 5, fill=WHITE, outline=BORDER, width=1.5)
    center_text(draw, 384, 49, [("YES", fnt(14, True), INK)], 0)
    rbox(draw, (30, 24, 298, 128), 10, fill=WHITE, outline=INK, width=2.5)
    draw_block(draw, 164, 76, "ORAL DIET + ONS", ["Fortified food, small", "meals & supplements"], fnt(18, True), fnt(15.5), NAVY, INK, 245, 5)

    # NO -> GI Functional?
    arrow(draw, (740, 114), (740, 178), INK, 4, 14)
    draw.text((758 * S, 132 * S), "NO (<60–75% × 5–7 days)", font=fnt(15, True), fill=ACCENT)
    rbox(draw, (440, 184, 1040, 274), 10, fill=TINT, outline=NAVY, width=3)
    draw_block(draw, 740, 229, "Is the GI Tract Functional?", ["No obstruction, ileus, severe bleed, or intractable vomiting"], fnt(20, True), fnt(15.5), NAVY, SLATE, 565, 5)

    # Left: EN
    arrow(draw, (550, 274), (370, 344), INK, 4, 14)
    rbox(draw, (382, 286, 540, 316), 5, fill=WHITE, outline=NAVY, width=1.5)
    center_text(draw, 461, 301, [("YES — Gut works", fnt(14.5, True), NAVY)], 0)
    rbox(draw, (80, 350, 645, 422), 10, fill=NAVY, outline=NAVY, width=2)
    center_text(draw, 362, 386, [("ENTERAL NUTRITION (Tube Feeding)", fnt(19, True), WHITE)], 0)

    arrow(draw, (220, 422), (195, 470), INK, 3.5, 12)
    arrow(draw, (505, 422), (530, 470), INK, 3.5, 12)
    rbox(draw, (30, 475, 348, 622), 10, fill=WHITE, outline=INK, width=2)
    draw_block(draw, 189, 548, "Short-Term (≤3–4 wks)", ["• NG Tube (low risk)", "• ND / NJ (aspiration risk)", "• Polymeric 1.0–1.2 kcal/mL"], fnt(16.5, True), fnt(15.5), NAVY, INK, 295, 7)
    rbox(draw, (372, 475, 686, 622), 10, fill=WHITE, outline=INK, width=2)
    draw_block(draw, 529, 548, "Long-Term (>3–4 wks)", ["• PEG (normal stomach)", "• PEJ (GERD / aspiration)", "• Monitor stoma & weight"], fnt(16.5, True), fnt(15.5), NAVY, INK, 295, 7)

    # Right: PN
    arrow(draw, (930, 274), (1095, 344), INK, 4, 14)
    rbox(draw, (930, 286, 1110, 316), 5, fill=WHITE, outline=GOLD, width=1.5)
    center_text(draw, 1020, 301, [("NO — Non-functional GI", fnt(14.5, True), ACCENT)], 0)
    rbox(draw, (755, 350, 1320, 422), 10, fill=WHITE, outline=INK, width=3)
    draw.rectangle([755 * S, 350 * S, 1320 * S, 359 * S], fill=GOLD)
    center_text(draw, 1037, 389, [("PARENTERAL NUTRITION (IV Feeding)", fnt(19, True), INK)], 0)

    arrow(draw, (895, 422), (870, 470), INK, 3.5, 12)
    arrow(draw, (1180, 422), (1205, 470), INK, 3.5, 12)
    rbox(draw, (714, 475, 1032, 622), 10, fill=WHITE, outline=INK, width=2)
    draw_block(draw, 873, 548, "Short-Term (<7–14 days)", ["• Peripheral PN (PPN)", "• ≤800–900 mOsm/kg", "• Check phlebitis daily"], fnt(16.5, True), fnt(15.5), NAVY, INK, 295, 7)
    rbox(draw, (1056, 475, 1370, 622), 10, fill=WHITE, outline=INK, width=2)
    draw_block(draw, 1213, 548, "Long-Term (>7–14 days)", ["• Central PN / TPN (SVC)", "• Dedicated lumen ONLY", "• Guard refeeding risk"], fnt(16.5, True), fnt(15.5), NAVY, INK, 295, 7)

    # Bottom transition rule
    rbox(draw, (30, 650, 1370, 718), 8, fill=TINT, outline=NAVY, width=2)
    center_text(
        draw, 700, 684,
        [("TRANSITION:  PN  →  Trophic EN  →  Full EN  →  Oral Diet    (taper PN at 60–75% EN; stop EN at ≥75% oral × 2–3 days)", fnt(16, True), NAVY)],
        0
    )
    save_img(img, "fig3_en_pn_decision.png", w, h)


# ---------------------------------------------------------------------------
# FIG 6.1: Kenyan Healthy Eating Plate & Food Guide Pyramid (calm, printable)
# ---------------------------------------------------------------------------
def fig4_food_plate_pyramid():
    w, h = 1400, 680
    img, draw = canvas(w, h)

    # LEFT: Plate (subtle monochrome/navy-tint shading, bold legible text)
    px, py, pr = 355, 325, 225
    center_text(draw, px, 42, [("KENYAN HEALTHY EATING PLATE", fnt(20, True), NAVY)], 0)
    draw.ellipse([(px - pr - 12) * S, (py - pr - 12) * S, (px + pr + 12) * S, (py + pr + 12) * S], fill=WHITE, outline=NAVY, width=4 * S)
    draw.pieslice([(px - pr) * S, (py - pr) * S, (px + pr) * S, (py + pr) * S], 90, 225, fill="#E2E8F0", outline=NAVY, width=3 * S)
    draw.pieslice([(px - pr) * S, (py - pr) * S, (px + pr) * S, (py + pr) * S], 225, 270, fill="#FEF3C7", outline=NAVY, width=3 * S)
    draw.pieslice([(px - pr) * S, (py - pr) * S, (px + pr) * S, (py + pr) * S], 270, 360, fill="#F8FAFC", outline=NAVY, width=3 * S)
    draw.pieslice([(px - pr) * S, (py - pr) * S, (px + pr) * S, (py + pr) * S], 0, 90, fill="#DBEAFE", outline=NAVY, width=3 * S)

    draw_block(draw, px - 102, py + 24, "VEGETABLES", ["~35%", "Sukuma wiki,", "managu, terere,", "carrots"], fnt(16.5, True), fnt(14.5), NAVY, INK, 150, 4)
    draw_block(draw, px - 52, py - 135, "FRUITS", ["~15%", "Pawpaw,", "mango"], fnt(15.5, True), fnt(13.5), ACCENT, INK, 100, 3)
    draw_block(draw, px + 95, py - 88, "STAPLES", ["25%", "Ugali, wimbi,", "brown rice,", "sweet potato"], fnt(16.5, True), fnt(14.5), NAVY, INK, 145, 4)
    draw_block(draw, px + 95, py + 95, "PROTEIN", ["25%", "Beans, omena,", "fish, eggs,", "lean meat"], fnt(16.5, True), fnt(14.5), NAVY, INK, 145, 4)

    rbox(draw, (65, 586, 645, 646), 8, fill=TINT, outline=NAVY, width=2)
    center_text(draw, 355, 616, [("+ Dairy / Mala (1–2 cups)  ·  Safe Water  ·  Daily Activity", fnt(16, True), INK)], 0)

    draw.line([700 * S, 36 * S, 700 * S, 646 * S], fill=LIGHT, width=2 * S)

    # RIGHT: Pyramid (progressive subtle neutral shading — zero garish rainbow!)
    pcx = 1020
    center_text(draw, pcx, 42, [("FOOD GUIDE PYRAMID", fnt(20, True), NAVY)], 0)
    levels = [
        (105, 225, 130, 275, "#FEF3C7", ACCENT, "FATS, OILS\n& SUGARS", ["Sparingly"]),
        (235, 360, 275, 420, "#DBEAFE", NAVY, "PROTEIN & DAIRY (2–3 servings)", ["Beans · Omena · Eggs · Fish · Milk"]),
        (370, 495, 420, 565, "#E2E8F0", NAVY, "VEGETABLES & FRUITS (5+ servings)", ["Sukuma wiki · Managu · Mango · Banana"]),
        (505, 646, 565, 700, TINT, NAVY, "WHOLE GRAINS & STAPLES (Base)", ["Ugali · Wimbi · Sorghum · Rice · Potatoes"]),
    ]
    for y1, y2, tw, bw, fill, tcol, title, sub in levels:
        pts = [
            ((pcx - tw / 2) * S, y1 * S),
            ((pcx + tw / 2) * S, y1 * S),
            ((pcx + bw / 2) * S, y2 * S),
            ((pcx - bw / 2) * S, y2 * S),
        ]
        draw.polygon(pts, fill=fill, outline=NAVY)
        # thick crisp outline
        draw.line(pts + [pts[0]], fill=NAVY, width=3 * S)
        spec = [(ln, fnt(16.5 if tw >= 290 else 14.5, True), tcol) for ln in title.split("\n")]
        spec += [(ln, fnt(14.5), INK) for ln in sub]
        center_text(draw, pcx, (y1 + y2) / 2, spec, gap=5)

    save_img(img, "fig4_food_plate_pyramid.png", w, h)


# ---------------------------------------------------------------------------
# FIG 7.1: WHO Adult BMI Scale (clean progressive slate/navy scale)
# ---------------------------------------------------------------------------
def fig5_who_bmi_chart():
    w, h = 1400, 490
    img, draw = canvas(w, h)

    cats = [
        ("Underweight", "< 18.5", 15, 18.5, "#E2E8F0", INK, "↑ Infection risk\n↑ Energy + protein"),
        ("Normal", "18.5–24.9", 18.5, 25, "#FFFFFF", NAVY, "Lowest risk\nMaintain balance"),
        ("Overweight", "25.0–29.9", 25, 30, "#FEF3C7", INK, "Mild–mod. risk\nPrevent gain"),
        ("Obesity I", "30.0–34.9", 30, 35, "#E2E8F0", INK, "High NCD risk\n5–10% loss goal"),
        ("Obesity II", "35.0–39.9", 35, 40, "#CBD5E1", INK, "Severe risk\nIntensive MNT"),
        ("Obesity III", "≥ 40.0", 40, 46, NAVY, WHITE, "Very high risk\nSpecialist care"),
    ]
    x_min, x_max = 45, 1355
    bmi_min, bmi_max = 15.0, 46.0
    def bx(v):
        return x_min + (v - bmi_min) / (bmi_max - bmi_min) * (x_max - x_min)

    by1, by2 = 128, 224
    for label, rng, lo, hi, fill, tcol, note in cats:
        xa, xb = bx(lo), bx(hi)
        cx = (xa + xb) / 2
        draw.rectangle([xa * S, by1 * S, xb * S, by2 * S], fill=fill, outline=NAVY, width=3 * S)
        center_text(draw, cx, by1 - 36, [(label, fnt(17, True), NAVY)], 0)
        center_text(draw, cx, (by1 + by2) / 2, [(rng, fnt(18, True), tcol)], 0)
        rbox(draw, (xa + 4, by2 + 22, xb - 4, by2 + 114), 8, fill=WHITE, outline=BORDER, width=1.8)
        center_text(draw, cx, by2 + 68, [(ln, fnt(15), INK) for ln in note.split("\n")], gap=6)

    # Axis ticks
    for tick in [15, 18.5, 25, 30, 35, 40, 45]:
        tx = bx(tick)
        draw.line([tx * S, (by1 - 12) * S, tx * S, by1 * S], fill=NAVY, width=5)
        center_text(draw, tx, by1 - 68, [(str(tick), fnt(15, True), MUTED)], 0)

    rbox(draw, (45, 376, 1355, 460), 8, fill=TINT, outline=NAVY, width=2)
    center_text(
        draw, 700, 418,
        [("BMI = Weight (kg) ÷ Height² (m²)   ·   Waist risk: >102 cm (M) / >88 cm (F)   ·   WHR: >0.90 (M) / >0.85 (F)", fnt(16.5, True), NAVY),
         ("Safe weight-loss rate: 0.5–1.0 kg/week (500–1,000 kcal/day deficit).  Interpret cautiously in oedema, pregnancy, or athletes.", fnt(15), SLATE)],
        gap=7
    )
    save_img(img, "fig5_who_bmi_chart.png", w, h)


# ---------------------------------------------------------------------------
# FIG 9.1: True Food Allergy vs Food Intolerance (minimal, super crisp)
# ---------------------------------------------------------------------------
def fig6_allergy_vs_intolerance():
    w, h = 1400, 620
    img, draw = canvas(w, h)

    rbox(draw, (390, 22, 1010, 106), 10, fill=TINT, outline=NAVY, width=3)
    draw_block(draw, 700, 64, "Adverse Reaction After Eating", ["Is the reaction IMMUNE-MEDIATED?"], fnt(20, True), fnt(16.5), NAVY, SLATE, 590, 4)

    arrow(draw, (530, 106), (350, 178), INK, 4, 14)
    rbox(draw, (368, 122, 535, 152), 6, fill=WHITE, outline=NAVY, width=1.5)
    center_text(draw, 451, 137, [("YES — Immune", fnt(15, True), NAVY)], 0)

    arrow(draw, (870, 106), (1050, 178), INK, 4, 14)
    rbox(draw, (865, 122, 1055, 152), 6, fill=WHITE, outline=GOLD, width=1.5)
    center_text(draw, 960, 137, [("NO — Non-immune", fnt(15, True), ACCENT)], 0)

    # Left card: Allergy
    rbox(draw, (35, 184, 675, 592), 10, fill=WHITE, outline=NAVY, width=3)
    draw.rectangle([35 * S, 184 * S, 675 * S, 246 * S], fill=NAVY)
    center_text(draw, 355, 215, [("TRUE FOOD ALLERGY (IgE / Non-IgE)", fnt(19, True), WHITE)], 0)
    a_items = [
        ("Trigger", "Food PROTEIN (milk, egg, peanut, soy, wheat, fish, shellfish, sesame)."),
        ("Dose", "Even TRACE amounts can trigger a reaction."),
        ("Onset", "Rapid (minutes–2 h) or delayed (hours–days)."),
        ("Severity", "Can be life-threatening (anaphylaxis)."),
        ("Action", "Strict avoidance, label reading, adrenaline auto-injector, EHF formula."),
    ]
    yy = 274
    for k, v in a_items:
        draw.text((62 * S, yy * S), k + ":", font=fnt(17, True), fill=NAVY)
        for ln in wrap(draw, v, fnt(16.5), 480 * S):
            draw.text((170 * S, yy * S), ln, font=fnt(16.5), fill=INK)
            yy += 26
        yy += 12

    # Right card: Intolerance
    rbox(draw, (725, 184, 1365, 592), 10, fill=WHITE, outline=INK, width=3)
    draw.rectangle([725 * S, 184 * S, 1365 * S, 246 * S], fill=TINT)
    draw.line([725 * S, 246 * S, 1365 * S, 246 * S], fill=GOLD, width=4 * S)
    center_text(draw, 1045, 215, [("FOOD INTOLERANCE (Non-Immune)", fnt(19, True), INK)], 0)
    i_items = [
        ("Trigger", "Sugars (lactose, FODMAPs), additives (sulphites, MSG), amines."),
        ("Dose", "Dose-dependent; small amounts often tolerated."),
        ("Onset", "Gradual / delayed (30 min to several hours)."),
        ("Severity", "Bloating, gas, diarrhoea, cramps — NOT anaphylactic."),
        ("Action", "Limit to threshold; fermented dairy, lactase drops, alternate Ca/Vit D."),
    ]
    yy = 274
    for k, v in i_items:
        draw.text((752 * S, yy * S), k + ":", font=fnt(17, True), fill=ACCENT)
        for ln in wrap(draw, v, fnt(16.5), 480 * S):
            draw.text((860 * S, yy * S), ln, font=fnt(16.5), fill=INK)
            yy += 26
        yy += 12

    save_img(img, "fig6_allergy_vs_intolerance.png", w, h)


# ---------------------------------------------------------------------------
# FIG 10.1: WHO Acute Childhood Diarrhoea Plans A/B/C (minimal, crisp print)
# ---------------------------------------------------------------------------
def fig7_diarrhoea_plans():
    w, h = 1400, 610
    img, draw = canvas(w, h)

    plans = [
        ("PLAN A  ·  NO DEHYDRATION", TINT, NAVY,
         ["Alert, drinks normally, fast skin pinch",
          "• Home ORS after each loose stool:",
          "  <2 yr: 50–100 mL  |  ≥2 yr: 100–200 mL",
          "• CONTINUE breastfeeding & meals",
          "• +1 extra catch-up meal/day × 2 wks"]),
        ("PLAN B  ·  SOME DEHYDRATION", "#FEF3C7", ACCENT,
         ["Restless, sunken eyes, thirsty, slow pinch",
          "• Facility low-osmolarity ORS:",
          "  75 mL / kg over 4 hours",
          "• Reassess hydration after 4 hours",
          "• Continue breast milk throughout"]),
        ("PLAN C  ·  SEVERE DEHYDRATION", NAVY, WHITE,
         ["Lethargic, unable to drink, pinch >2 s",
          "• URGENT IV Ringer's Lactate 100 mL/kg:",
          "  <12 mo: 30 in 1 h + 70 in 5 h",
          "  ≥12 mo: 30 in 30 min + 70 in 2.5 h",
          "• Start ORS as soon as child can drink"]),
    ]
    cw, ch, gap = 426, 400, 31
    sx = (w - (3 * cw + 2 * gap)) // 2
    yt = 34
    for i, (title, hfill, tcol, lines) in enumerate(plans):
        x1, x2 = sx + i * (cw + gap), sx + i * (cw + gap) + cw
        rbox(draw, (x1, yt, x2, yt + ch), 10, fill=WHITE, outline=NAVY, width=2.5)
        draw.rectangle([x1 * S, yt * S, x2 * S, (yt + 64) * S], fill=hfill)
        draw.line([x1 * S, (yt + 64) * S, x2 * S, (yt + 64) * S], fill=NAVY, width=5)
        center_text(draw, (x1 + x2) / 2, yt + 32, [(title, fnt(16.5, True), tcol)], 0)
        yy = yt + 86
        for idx, ln in enumerate(lines):
            fn = fnt(15.5, True) if idx == 0 else fnt(16)
            col = SLATE if idx == 0 else INK
            for wln in wrap(draw, ln, fn, (cw - 34) * S):
                draw.text(((x1 + 18) * S, yy * S), wln, font=fn, fill=col)
                yy += 30
            yy += 16 if idx == 0 else 10
        if i < 2:
            arrow(draw, (x2 + 2, yt + ch // 2), (x2 + gap - 2, yt + ch // 2), NAVY, 4, 12)

    rbox(draw, (sx, 466, sx + 3 * cw + 2 * gap, 574), 10, fill=TINT, outline=NAVY, width=2.5)
    draw.rectangle([sx * S, 466 * S, (sx + 3 * cw + 2 * gap) * S, 474 * S], fill=GOLD)
    center_text(
        draw, w / 2, 524,
        [("ALL PLANS:  ZINC  +  CONTINUED FEEDING  +  WASH", fnt(19, True), NAVY),
         ("Zinc: 10 mg/day (<6 mo) or 20 mg/day (≥6 mo) × 10–14 days  ·  NO antidiarrhoeals or sugary sodas!", fnt(16), INK)],
        gap=10
    )
    save_img(img, "fig7_diarrhoea_plans.png", w, h)


if __name__ == "__main__":
    fig1_malnutrition_infection()
    fig2_adime_ncp()
    fig3_en_pn_decision()
    fig4_food_plate_pyramid()
    fig5_who_bmi_chart()
    fig6_allergy_vs_intolerance()
    fig7_diarrhoea_plans()
    print(f"Regenerated 7 minimal, high-clarity diagrams in {OUT}")
