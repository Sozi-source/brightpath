"""Generate crisp, colorful, high-visual-appeal BrightPath diagrams for KNEC 11.1.0 & 20.1.0 Principles of Human Nutrition."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\phn")
OUT.mkdir(parents=True, exist_ok=True)

INK = "#0F172A"
NAVY = "#092B68"
INDIGO = "#1E3A8A"
COBALT = "#1D4ED8"
SKY = "#0284C7"
TEAL = "#0F766E"
EMERALD = "#059669"
CRIMSON = "#BE123C"
ROSE = "#E11D48"
PURPLE = "#6D28D9"
SLATE = "#334155"
MUTED = "#475569"
BORDER = "#64748B"
LIGHT = "#CBD5E1"
TINT = "#F1F5F9"
TINT_BLUE = "#EFF6FF"
TINT_TEAL = "#F0FDFA"
TINT_EMERALD = "#ECFDF5"
TINT_WARM = "#FFFBEB"
TINT_ROSE = "#FFF1F2"
TINT_PURPLE = "#F5F3FF"
WHITE = "#FFFFFF"
ACCENT = "#B45309"
GOLD = "#D97706"
AMBER_FILL = "#FEF3C7"

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"
S = 3  # 3x supersampling for razor-sharp chemical bonds & typography


def fnt(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, int(size * S))


def canvas(w: int, h: int, bg: str = WHITE):
    img = Image.new("RGB", (w * S, h * S), bg)
    return img, ImageDraw.Draw(img)


def save_img(img: Image.Image, name: str, w: int, h: int) -> None:
    out = img.resize((w, h), Image.Resampling.LANCZOS)
    p = OUT / name
    out.save(str(p), "PNG", optimize=True)
    print(f"SAVED {p.name}: {w}x{h} ({p.stat().st_size / 1024:.1f} KB)")


def wrap(draw, text: str, font, max_w: float) -> list[str]:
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
    draw.rounded_rectangle([x1, y1, x2, y2], radius=radius * S, fill=fill, outline=outline, width=max(1, int(width * S)))


def banner(draw, w: int, title: str, subtitle: str | None = None, fill: str = NAVY, accent_strip: str = GOLD):
    bh = 62 if subtitle else 46
    draw.rounded_rectangle([14 * S, 10 * S, (w - 14) * S, (10 + bh) * S], radius=10 * S, fill=fill)
    draw.rectangle([14 * S, (10 + bh - 5) * S, (w - 14) * S, (10 + bh) * S], fill=accent_strip)
    tf = fnt(17, True)
    tw = draw.textlength(title, font=tf)
    draw.text(((w * S - tw) / 2, (16 if subtitle else 19) * S), title, font=tf, fill=WHITE)
    if subtitle:
        sf = fnt(11.5, False)
        sw = draw.textlength(subtitle, font=sf)
        draw.text(((w * S - sw) / 2, 41 * S), subtitle, font=sf, fill="#E2E8F0")
    return 10 + bh + 12


def center_block(draw, cx, cy, specs, gap=4):
    total_h = sum(fn.size for _, fn, _ in specs) + gap * S * max(0, len(specs) - 1)
    y = cy * S - total_h / 2
    for txt, fn, col in specs:
        tw = draw.textlength(txt, font=fn)
        draw.text((cx * S - tw / 2, y), txt, font=fn, fill=col)
        y += fn.size + gap * S


def center_txt(draw, cx: float, y: float, txt: str, fn, col: str = INK):
    tw = draw.textlength(txt, font=fn)
    draw.text((cx * S - tw / 2, y * S), txt, font=fn, fill=col)


def arrow(draw, p1, p2, color=NAVY, width=2.8, head=11):
    x1, y1 = p1[0] * S, p1[1] * S
    x2, y2 = p2[0] * S, p2[1] * S
    draw.line([x1, y1, x2, y2], fill=color, width=max(1, int(width * S)))
    ang = math.atan2(y2 - y1, x2 - x1)
    hs = head * S
    a1 = (x2 - hs * math.cos(ang - 0.44), y2 - hs * math.sin(ang - 0.44))
    a2 = (x2 - hs * math.cos(ang + 0.44), y2 - hs * math.sin(ang + 0.44))
    draw.polygon([(x2, y2), a1, a2], fill=color)


def draw_card(draw, xy, title, lines, *, hdr_fill=TINT, hdr_text=INK, outline=NAVY, badge=None, t_size=13.5, b_size=12, hdr_h=34):
    x1, y1, x2, y2 = xy
    rbox(draw, (x1, y1, x2, y2), radius=8, fill=WHITE, outline=outline, width=1.8)
    draw.rounded_rectangle([x1 * S, y1 * S, x2 * S, (y1 + hdr_h) * S], radius=8 * S, fill=hdr_fill, outline=outline, width=max(1, int(1.8 * S)))
    draw.rectangle([(x1 + 2) * S, (y1 + hdr_h - 8) * S, (x2 - 2) * S, (y1 + hdr_h) * S], fill=hdr_fill)
    draw.line([x1 * S, (y1 + hdr_h) * S, x2 * S, (y1 + hdr_h) * S], fill=outline, width=max(1, int(1.4 * S)))

    tf = fnt(t_size, True)
    if badge:
        bf_b = fnt(11.5, True)
        bw = draw.textlength(badge, font=bf_b) + 14 * S
        bx1, by1 = (x1 + 9) * S, (y1 + 6) * S
        draw.rounded_rectangle([bx1, by1, bx1 + bw, by1 + 22 * S], radius=5 * S, fill=NAVY)
        draw.text((bx1 + 7 * S, by1 + 3 * S), badge, font=bf_b, fill=WHITE)
        draw.text((bx1 + bw + 9 * S, (y1 + 8) * S), title, font=tf, fill=hdr_text)
    else:
        tw = draw.textlength(title, font=tf)
        draw.text((((x1 + x2) / 2) * S - tw / 2, (y1 + (hdr_h - t_size * 1.25) / 2) * S), title, font=tf, fill=hdr_text)

    bf = fnt(b_size, False)
    max_w = (x2 - x1 - 22) * S
    y = (y1 + hdr_h + 9) * S
    for line in lines:
        for ln in wrap(draw, line, bf, max_w):
            draw.text(((x1 + 11) * S, y), ln, font=bf, fill=SLATE)
            y += bf.size + 3.5 * S
        y += 3 * S


def bond(draw, p1, p2, col=INK, width=2.4, double=False, dashed=False):
    x1, y1 = p1[0] * S, p1[1] * S
    x2, y2 = p2[0] * S, p2[1] * S
    w = max(1, int(width * S))
    if dashed:
        dx, dy = x2 - x1, y2 - y1
        dist = math.hypot(dx, dy)
        steps = max(2, int(dist / (7 * S)))
        for i in range(0, steps, 2):
            t0, t1 = i / steps, min(1.0, (i + 1) / steps)
            draw.line([x1 + dx * t0, y1 + dy * t0, x1 + dx * t1, y1 + dy * t1], fill=col, width=w)
        return
    if not double:
        draw.line([x1, y1, x2, y2], fill=col, width=w)
    else:
        dx, dy = x2 - x1, y2 - y1
        L = max(1.0, math.hypot(dx, dy))
        nx, ny = -dy / L * 2.6 * S, dx / L * 2.6 * S
        draw.line([x1 + nx, y1 + ny, x2 + nx, y2 + ny], fill=col, width=max(1, int((width - 0.3) * S)))
        draw.line([x1 - nx, y1 - ny, x2 - nx, y2 - ny], fill=col, width=max(1, int((width - 0.3) * S)))


def atom_sphere(draw, cx: float, cy: float, r: float, label: str, fill: str, outline: str = INK, text_col: str = WHITE, font_sz: int = 10):
    x, y, rad = cx * S, cy * S, r * S
    draw.ellipse([x - rad, y - rad, x + rad, y + rad], fill=fill, outline=outline, width=max(1, int(1.4 * S)))
    # Subtle top-left highlight dot for visual polish
    hl = max(2.0, rad * 0.25)
    draw.ellipse([x - rad * 0.55, y - rad * 0.55, x - rad * 0.55 + hl, y - rad * 0.55 + hl], fill=WHITE)
    if label:
        fn = fnt(font_sz, True)
        tw = draw.textlength(label, font=fn)
        draw.text((x - tw / 2, y - fn.size * 0.62), label, font=fn, fill=text_col)


def badge_pill(draw, cx: float, cy: float, label: str, fill: str, outline: str | None = None, text_col: str = WHITE, font_sz: int = 10, pad_x: float = 7, pad_y: float = 3):
    fn = fnt(font_sz, True)
    tw = draw.textlength(label, font=fn)
    bw = tw / S + pad_x * 2
    bh = font_sz * 1.35 + pad_y * 2
    x1, y1 = (cx - bw / 2) * S, (cy - bh / 2) * S
    x2, y2 = (cx + bw / 2) * S, (cy + bh / 2) * S
    draw.rounded_rectangle([x1, y1, x2, y2], radius=5 * S, fill=fill, outline=outline or fill, width=max(1, int(1.3 * S)))
    draw.text((cx * S - tw / 2, cy * S - fn.size * 0.58), label, font=fn, fill=text_col)


# ---------------------------------------------------------------------------
# Existing 3 Figures (Preserved)
# ---------------------------------------------------------------------------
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


def fig5_digestion_map():
    w, h = 1380, 500
    img, d = canvas(w, h)

    cols = [
        (28, 30, 328, 470, "1. MOUTH", [
            "• Mechanical chewing + saliva moistening.",
            "• Salivary amylase begins starch -> maltose.",
            "• Lingual lipase starts minor lipid breakdown.",
        ], TINT),
        (368, 30, 668, 470, "2. STOMACH", [
            "• HCl acid denatures food proteins & kills microbes.",
            "• Pepsin hydrolyses proteins -> polypeptides.",
            "• Gastric lipase digests short-chain triglycerides.",
        ], TINT_WARM),
        (708, 30, 1008, 470, "3. SMALL INTESTINE", [
            "• Bile salts emulsify fats into micelles.",
            "• Pancreatic amylase, trypsin, chymotrypsin, & lipase digest macros.",
            "• Brush-border sucrase, lactase, maltase, & peptidases finish hydrolysis.",
        ], TINT_BLUE),
        (1048, 30, 1352, 470, "4. ABSORPTION", [
            "• Monosaccharides & amino acids -> portal blood -> liver.",
            "• Long-chain fatty acids & fat-soluble vitamins -> chylomicrons -> lymph.",
            "• Water, electrolytes, & vitamins absorbed across villi & colon.",
        ], TINT),
    ]
    for x1, y1, x2, y2, ttl, lns, hf in cols:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hf, t_size=14, b_size=13, hdr_h=38)

    arrow(d, (330, 250), (366, 250), color=NAVY)
    arrow(d, (670, 250), (706, 250), color=NAVY)
    arrow(d, (1010, 250), (1046, 250), color=NAVY)

    save_img(img, "fig5_1_nutrient_digestion_map.png", w, h)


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


# ---------------------------------------------------------------------------
# Figure 1.2: KNDI Separation of Nutritionist vs. Dietitian Flowchart
# High-contrast, minimal-color, compact A4-legible typography (1020x710)
# ---------------------------------------------------------------------------
def fig1_2_nutritionist_vs_dietitian():
    w, h = 1020, 730
    img, d = canvas(w, h, bg=WHITE)

    # Clean institutional top title (white background, crisp bottom Navy rule)
    center_txt(d, w / 2, 14, "KNDI PROFESSIONAL DIVISION: NUTRITIONIST vs. DIETITIAN", fnt(20, True), INK)
    center_txt(d, w / 2, 42, "Nutritionists & Dieticians Act (No. 18 of 2007) & KNDI Internship Guidelines", fnt(13.5, False), SLATE)
    d.line([24 * S, 66 * S, (w - 24) * S, 66 * S], fill=NAVY, width=int(2.4 * S))

    # Root Node (tight & clear)
    rx1, ry1, rx2, ry2 = 160, 80, 860, 148
    rbox(d, (rx1, ry1, rx2, ry2), radius=8, fill=TINT, outline=INK, width=2.0)
    center_txt(d, w / 2, ry1 + 10, "KNDI-ACCREDITED GRADUATE (BSc Nutrition & Dietetics)", fnt(16, True), INK)
    center_txt(d, w / 2, ry1 + 36, "Student Indexing  →  1-Year Internship  →  KNDI Exam & Registration", fnt(14, False), INK)

    # Clean black orthogonal split arrows
    mid_y = ry2 + 22
    bond(d, (w / 2, ry2), (w / 2, mid_y), col=INK, width=2.6)
    bond(d, (256, mid_y), (764, mid_y), col=INK, width=2.6)
    arrow(d, (256, mid_y), (256, mid_y + 22), color=INK, width=2.6, head=11)
    arrow(d, (764, mid_y), (764, mid_y + 22), color=INK, width=2.6, head=11)

    py1 = mid_y + 24
    py2 = 620

    # LEFT PILLAR: NUTRITIONIST (Calm clean white box, crisp Navy outline, subtle slate header)
    rbox(d, (20, py1, 494, py2), radius=8, fill=WHITE, outline=NAVY, width=2.2)
    d.rounded_rectangle([20 * S, py1 * S, 494 * S, (py1 + 38) * S], radius=8 * S, fill="#E2E8F0", outline=NAVY, width=int(2.0 * S))
    d.rectangle([22 * S, (py1 + 28) * S, 492 * S, (py1 + 38) * S], fill="#E2E8F0")
    d.line([20 * S, (py1 + 38) * S, 494 * S, (py1 + 38) * S], fill=NAVY, width=int(1.8 * S))
    center_txt(d, 257, py1 + 8, "1. THE NUTRITIONIST (4 KNDI Paths)", fnt(16.5, True), INK)
    center_txt(d, 257, py1 + 48, "Degree biased in Nutrition; registered by KNDI.", fnt(13.5, True), NAVY)
    center_txt(d, 257, py1 + 68, "Focus: Prevention, public health, community & food science.", fnt(12.5, False), INK)
    d.line([34 * S, (py1 + 92) * S, 480 * S, (py1 + 92) * S], fill=LIGHT, width=int(1.6 * S))

    n_items = [
        ("1.1 Clinical Nutritionist", "Screening, ABCD status assessment, counselling & referral of complex MNT cases.", 74),
        ("1.2 Public Health Nutritionist", "Macro-level policy, surveillance, emergencies & food premises inspection.", 62),
        ("1.3 Community Nutritionist", "Micro-level household outreach, growth promotion & nutrition education.", 62),
        ("1.4 Food Science Nutritionist", "Food formulation, fortification, GMP/HACCP & KEBS labelling compliance.", 62),
    ]
    ny = py1 + 102
    for sub_h, sub_b, ch_h in n_items:
        rbox(d, (34, ny, 480, ny + ch_h), radius=6, fill="#F8FAFC", outline=BORDER, width=1.4)
        d.text((46 * S, (ny + 7) * S), sub_h, font=fnt(14, True), fill=NAVY)
        y_ln = (ny + 29) * S
        bf = fnt(12.8, False)
        for ln in wrap(d, sub_b, bf, 422 * S):
            d.text((46 * S, y_ln), ln, font=bf, fill=INK)
            y_ln += bf.size + 3 * S
        ny += ch_h + 10

    # RIGHT PILLAR: DIETITIAN
    rbox(d, (526, py1, 1000, py2), radius=8, fill=WHITE, outline=NAVY, width=2.2)
    d.rounded_rectangle([526 * S, py1 * S, 1000 * S, (py1 + 38) * S], radius=8 * S, fill="#E2E8F0", outline=NAVY, width=int(2.0 * S))
    d.rectangle([528 * S, (py1 + 28) * S, 998 * S, (py1 + 38) * S], fill="#E2E8F0")
    d.line([526 * S, (py1 + 38) * S, 1000 * S, (py1 + 38) * S], fill=NAVY, width=int(1.8 * S))
    center_txt(d, 763, py1 + 8, "2. THE DIETITIAN (2 KNDI Paths)", fnt(16.5, True), INK)
    center_txt(d, 763, py1 + 48, "Degree biased in Dietetics; registered by KNDI.", fnt(13.5, True), NAVY)
    center_txt(d, 763, py1 + 68, "Focus: Disease diet therapy, EN/TPN feeds & diet manuals.", fnt(12.5, False), INK)
    d.line([540 * S, (py1 + 92) * S, 986 * S, (py1 + 92) * S], fill=LIGHT, width=int(1.6 * S))

    d_items = [
        ("2.1 Clinical Dietitian", [
            "• Diagnoses nutrition deficits in illness & prescribes individualized Medical Nutrition Therapy (MNT).",
            "• Designs Enteral (EN) & Parenteral (TPN) regimens across ICU, Renal, Burns, Oncology & CCC units.",
            "• Leads ward therapy decisions & supervises Technologists.",
        ], 178),
        ("2.2 Food Service Diet Therapist", [
            "• Authors & updates KNDI-approved Hospital Facility Diet Manuals.",
            "• Validates regular & therapeutic cyclic menus against RDAs and oversees kitchen food hygiene.",
        ], 124),
    ]
    dy = py1 + 102
    for sub_h, bullets, box_h in d_items:
        rbox(d, (540, dy, 986, dy + box_h), radius=6, fill="#F8FAFC", outline=BORDER, width=1.4)
        d.text((552 * S, (dy + 8) * S), sub_h, font=fnt(14.5, True), fill=NAVY)
        y_ln = (dy + 34) * S
        bf = fnt(12.8, False)
        for b_txt in bullets:
            for ln in wrap(d, b_txt, bf, 420 * S):
                d.text((552 * S, y_ln), ln, font=bf, fill=INK)
                y_ln += bf.size + 3 * S
            y_ln += 4 * S
        dy += box_h + 12

    # Bottom Complementary Cadres Bar (High-contrast crisp outline)
    by1, by2 = 634, 718
    rbox(d, (20, by1, 1000, by2), radius=8, fill=TINT, outline=INK, width=1.8)
    center_txt(d, w / 2, by1 + 8, "SUPPORTING & SENIOR KNDI CADRES (Act No. 18 of 2007)", fnt(13.5, True), NAVY)
    center_txt(d, w / 2, by1 + 31, "Diploma: Nutrition / Dietetics Technologist   •   Certificate: Nutrition / Dietetics Technician", fnt(13, True), INK)
    center_txt(d, w / 2, by1 + 55, "Practise under supervision of registered Degree / Consultant (>=15 yrs post-Master's) staff.", fnt(12.3, False), INK)

    save_img(img, "fig1_2_nutritionist_vs_dietitian.png", w, h)


# ---------------------------------------------------------------------------
# Chemical Drawing Helper: Crisp Haworth Hexose & Furanose Rings
# ---------------------------------------------------------------------------
def _draw_haworth_hex(d, cx: float, cy: float, rx: float, ry: float, *, o_col=CRIMSON, ring_col=NAVY, labels=None, bond_labels=True):
    # Vertices clockwise starting at C1 (right), C2 (bottom-right), C3 (bottom-left), C4 (left), C5 (top-left), O (top-right)
    pts = [
        (cx + rx, cy),                   # C1 (0)
        (cx + rx * 0.52, cy + ry),       # C2 (1)
        (cx - rx * 0.52, cy + ry),       # C3 (2)
        (cx - rx, cy),                   # C4 (3)
        (cx - rx * 0.52, cy - ry),       # C5 (4)
        (cx + rx * 0.52, cy - ry),       # Ring Oxygen (5)
    ]
    for i in range(6):
        w_b = 3.6 if i == 1 else 2.4  # front bottom bond bolder for 3D Haworth look
        bond(d, pts[i], pts[(i + 1) % 6], col=ring_col, width=w_b)
    # Ring oxygen sphere
    atom_sphere(d, pts[5][0], pts[5][1], 11, "O", o_col, outline=INK, font_sz=9.5)
    if bond_labels:
        for idx, tag in enumerate(["C1", "C2", "C3", "C4", "C5"]):
            tx = pts[idx][0] + (10 if idx in (0,) else -12 if idx == 3 else 0)
            ty = pts[idx][1] + (-13 if idx == 4 else 5 if idx in (1, 2) else -14)
            center_txt(d, tx, ty, tag, fnt(8.5, True), MUTED)
    return pts


def _draw_furanose_pent(d, cx: float, cy: float, rx: float, ry: float, *, o_col=CRIMSON, ring_col=PURPLE):
    # Apex O (0), C2 right (1), C3 br (2), C4 bl (3), C5 left (4)
    pts = [
        (cx, cy - ry),                  # Ring O (0)
        (cx + rx, cy - ry * 0.1),       # C2 (1)
        (cx + rx * 0.62, cy + ry),      # C3 (2)
        (cx - rx * 0.62, cy + ry),      # C4 (3)
        (cx - rx, cy - ry * 0.1),       # C5 (4)
    ]
    for i in range(5):
        w_b = 3.6 if i == 2 else 2.4
        bond(d, pts[i], pts[(i + 1) % 5], col=ring_col, width=w_b)
    atom_sphere(d, pts[0][0], pts[0][1], 11, "O", o_col, outline=INK, font_sz=9.5)
    return pts


# ---------------------------------------------------------------------------
# NEW Figure 4.1: Colorful Carbohydrate Structures
# ---------------------------------------------------------------------------
def fig4_1_carbohydrate_structures():
    w, h = 1440, 910
    img, d = canvas(w, h, bg="#F8FAFC")

    top = banner(
        d, w,
        "CARBOHYDRATE CHEMICAL STRUCTURES: MONOSACCHARIDES, DISACCHARIDES & POLYSACCHARIDES",
        "Color-Coded Haworth Rings, Glycosidic Linkages (alpha-1,4 | beta-1,4 | alpha-1,2), and Polysaccharide Branching",
        fill=NAVY, accent_strip=SKY,
    )

    # ROW 1: MONOSACCHARIDES (y = top .. top+285)
    r1_y1, r1_y2 = top, top + 286
    mono_specs = [
        (24, 474, "1. alpha-D-GLUCOSE (Aldohexose, C6H12O6)", SKY, TINT_BLUE),
        (495, 945, "2. beta-D-FRUCTOSE (Ketohexose, C6H12O6)", PURPLE, TINT_PURPLE),
        (966, 1416, "3. beta-D-GALACTOSE (C4-Epimer, C6H12O6)", TEAL, TINT_TEAL),
    ]
    for x1, x2, ttl, col, bg_t in mono_specs:
        rbox(d, (x1, r1_y1, x2, r1_y2), radius=9, fill=WHITE, outline=col, width=2.0)
        d.rounded_rectangle([x1 * S, r1_y1 * S, x2 * S, (r1_y1 + 32) * S], radius=9 * S, fill=col)
        d.rectangle([x1 * S, (r1_y1 + 22) * S, x2 * S, (r1_y1 + 32) * S], fill=col)
        center_txt(d, (x1 + x2) / 2, r1_y1 + 7, ttl, fnt(12.2, True), WHITE)

    # Glucose
    gx, gy = 249, r1_y1 + 144
    pts_g = _draw_haworth_hex(d, gx, gy, 76, 44, ring_col=NAVY, bond_labels=False)
    # C5 CH2OH up
    bond(d, pts_g[4], (pts_g[4][0] - 8, pts_g[4][1] - 32), col=EMERALD, width=2.2)
    badge_pill(d, pts_g[4][0] - 12, pts_g[4][1] - 42, "6 CH2OH", EMERALD, text_col=WHITE, font_sz=9.5)
    # C1 alpha OH DOWN (Gold highlight!)
    bond(d, pts_g[0], (pts_g[0][0] + 12, pts_g[0][1] + 34), col=GOLD, width=2.5)
    badge_pill(d, pts_g[0][0] + 18, pts_g[0][1] + 44, "C1: -OH (alpha)", GOLD, text_col=WHITE, font_sz=9.2)
    # C2 OH down, C3 OH up, C4 OH down
    bond(d, pts_g[1], (pts_g[1][0], pts_g[1][1] + 30), col=SKY, width=2.0)
    badge_pill(d, pts_g[1][0], pts_g[1][1] + 40, "-OH", SKY, text_col=WHITE, font_sz=9.0)
    bond(d, pts_g[2], (pts_g[2][0], pts_g[2][1] - 28), col=SKY, width=2.0)
    badge_pill(d, pts_g[2][0], pts_g[2][1] - 36, "HO-", SKY, text_col=WHITE, font_sz=9.0)
    bond(d, pts_g[3], (pts_g[3][0] - 14, pts_g[3][1] + 30), col=SKY, width=2.0)
    badge_pill(d, pts_g[3][0] - 18, pts_g[3][1] + 40, "C4: -OH", SKY, text_col=WHITE, font_sz=9.0)
    center_txt(d, gx, r1_y2 - 42, "Primary blood & brain cellular energy fuel.", fnt(12.0, True), INK)
    center_txt(d, gx, r1_y2 - 22, "C1 hydroxyl points DOWN (alpha-D-glucose).", fnt(11.4, False), INK)

    # Fructose furanose
    fx, fy = 720, r1_y1 + 144
    pts_f = _draw_furanose_pent(d, fx, fy, 74, 46, ring_col=PURPLE)
    bond(d, pts_f[1], (pts_f[1][0] + 18, pts_f[1][1] - 30), col=GOLD, width=2.2)
    badge_pill(d, pts_f[1][0] + 24, pts_f[1][1] - 40, "C2: -OH (beta)", GOLD, font_sz=9.0)
    bond(d, pts_f[1], (pts_f[1][0] + 16, pts_f[1][1] + 32), col=EMERALD, width=2.2)
    badge_pill(d, pts_f[1][0] + 22, pts_f[1][1] + 42, "1 CH2OH", EMERALD, font_sz=9.0)
    bond(d, pts_f[4], (pts_f[4][0] - 18, pts_f[4][1] - 30), col=EMERALD, width=2.2)
    badge_pill(d, pts_f[4][0] - 24, pts_f[4][1] - 40, "6 CH2OH", EMERALD, font_sz=9.0)
    bond(d, pts_f[2], (pts_f[2][0], pts_f[2][1] + 28), col=PURPLE, width=2.0)
    badge_pill(d, pts_f[2][0], pts_f[2][1] + 38, "-OH", PURPLE, font_sz=9.0)
    bond(d, pts_f[3], (pts_f[3][0], pts_f[3][1] - 26), col=PURPLE, width=2.0)
    badge_pill(d, pts_f[3][0], pts_f[3][1] - 34, "HO-", PURPLE, font_sz=9.0)
    center_txt(d, fx, r1_y2 - 42, "Sweetest natural sugar (fruits, honey).", fnt(12.0, True), INK)
    center_txt(d, fx, r1_y2 - 22, "5-membered furanose ring; metabolized in liver.", fnt(11.4, False), INK)

    # Galactose (C4 OH UP!)
    lx, ly = 1191, r1_y1 + 144
    pts_l = _draw_haworth_hex(d, lx, ly, 76, 44, ring_col=TEAL, bond_labels=False)
    bond(d, pts_l[4], (pts_l[4][0] - 8, pts_l[4][1] - 32), col=EMERALD, width=2.2)
    badge_pill(d, pts_l[4][0] - 12, pts_l[4][1] - 42, "6 CH2OH", EMERALD, font_sz=9.5)
    bond(d, pts_l[0], (pts_l[0][0] + 12, pts_l[0][1] - 32), col=TEAL, width=2.2)
    badge_pill(d, pts_l[0][0] + 16, pts_l[0][1] - 42, "C1: -OH (beta)", TEAL, font_sz=9.2)
    bond(d, pts_l[3], (pts_l[3][0] - 16, pts_l[3][1] - 30), col=ROSE, width=2.6)
    badge_pill(d, pts_l[3][0] - 22, pts_l[3][1] - 40, "C4: HO- (UP!)", ROSE, font_sz=9.2)
    bond(d, pts_l[1], (pts_l[1][0], pts_l[1][1] + 28), col=TEAL, width=2.0)
    badge_pill(d, pts_l[1][0], pts_l[1][1] + 38, "-OH", TEAL, font_sz=9.0)
    bond(d, pts_l[2], (pts_l[2][0], pts_l[2][1] - 26), col=TEAL, width=2.0)
    badge_pill(d, pts_l[2][0], pts_l[2][1] - 34, "HO-", TEAL, font_sz=9.0)
    center_txt(d, lx, r1_y2 - 42, "Differs from glucose ONLY at C4 hydroxyl.", fnt(12.0, True), INK)
    center_txt(d, lx, r1_y2 - 22, "Combines with glucose to form milk lactose.", fnt(11.4, False), INK)

    # ROW 2: DISACCHARIDES & GLYCOSIDIC BONDS (y = r1_y2+16 .. +262)
    r2_y1, r2_y2 = r1_y2 + 16, r1_y2 + 264
    dis_specs = [
        (24, 474, "MALTOSE = Glucose + Glucose", GOLD, TINT_WARM, "alpha-1,4 Bond", "Malt sugar; intermediate of starch digestion."),
        (495, 945, "LACTOSE = Galactose + Glucose", TEAL, TINT_TEAL, "beta-1,4 Bond", "Milk sugar; digested by intestinal lactase."),
        (966, 1416, "SUCROSE = Glucose + Fructose", PURPLE, TINT_PURPLE, "alpha-1,2 Bond", "Cane/table sugar; non-reducing disaccharide."),
    ]
    for idx_d, (x1, x2, ttl, col, bg_t, b_lbl, note) in enumerate(dis_specs):
        rbox(d, (x1, r2_y1, x2, r2_y2), radius=9, fill=bg_t, outline=col, width=2.0)
        d.rounded_rectangle([x1 * S, r2_y1 * S, x2 * S, (r2_y1 + 30) * S], radius=9 * S, fill=col)
        d.rectangle([x1 * S, (r2_y1 + 20) * S, x2 * S, (r2_y1 + 30) * S], fill=col)
        cx_card = (x1 + x2) / 2
        center_txt(d, cx_card, r2_y1 + 6, ttl, fnt(12, True), WHITE)

        ym = (r2_y1 + r2_y2) / 2 - 4
        lx_r = cx_card - 92
        rx_r = cx_card + 92
        if idx_d == 0:  # Maltose: alpha-1,4 downward V-bridge
            pL = _draw_haworth_hex(d, lx_r, ym, 56, 32, ring_col=NAVY, bond_labels=False)
            pR = _draw_haworth_hex(d, rx_r, ym, 56, 32, ring_col=NAVY, bond_labels=False)
            bridge = (cx_card, ym + 28)
            bond(d, pL[0], bridge, col=GOLD, width=3.0)
            bond(d, bridge, pR[3], col=GOLD, width=3.0)
            atom_sphere(d, bridge[0], bridge[1], 11, "O", GOLD, font_sz=9.5)
            badge_pill(d, cx_card, ym - 46, b_lbl, GOLD, font_sz=9.5)
        elif idx_d == 1:  # Lactose: beta-1,4 slanted Z-bridge
            pL = _draw_haworth_hex(d, lx_r, ym, 56, 32, ring_col=TEAL, bond_labels=False)
            pR = _draw_haworth_hex(d, rx_r, ym, 56, 32, ring_col=NAVY, bond_labels=False)
            bridge = (cx_card, ym)
            bond(d, (pL[0][0], pL[0][1] - 12), bridge, col=ROSE, width=3.0)
            bond(d, bridge, (pR[3][0], pR[3][1] + 12), col=ROSE, width=3.0)
            atom_sphere(d, bridge[0], bridge[1], 11, "O", ROSE, font_sz=9.5)
            badge_pill(d, cx_card, ym - 46, b_lbl, TEAL, font_sz=9.5)
        else:  # Sucrose: hexose + pentose alpha-1,2
            pL = _draw_haworth_hex(d, lx_r, ym, 56, 32, ring_col=NAVY, bond_labels=False)
            pR = _draw_furanose_pent(d, rx_r, ym, 54, 34, ring_col=PURPLE)
            bridge = (cx_card, ym + 22)
            bond(d, pL[0], bridge, col=PURPLE, width=3.0)
            bond(d, bridge, pR[4], col=PURPLE, width=3.0)
            atom_sphere(d, bridge[0], bridge[1], 11, "O", PURPLE, font_sz=9.5)
            badge_pill(d, cx_card, ym - 46, b_lbl, PURPLE, font_sz=9.5)

        center_txt(d, cx_card, r2_y2 - 28, note, fnt(11.8, True), INK)

    # ROW 3: POLYSACCHARIDE ARCHITECTURES (y = r2_y2+16 .. 894)
    r3_y1, r3_y2 = r2_y2 + 16, 894
    poly_cards = [
        (24, 474, "AMYLOSE (Unbranched Starch, 20–30%)", NAVY),
        (495, 945, "AMYLOPECTIN & GLYCOGEN (Branched)", EMERALD),
        (966, 1416, "CELLULOSE (Insoluble Dietary Fibre)", CRIMSON),
    ]
    for idx_p, (x1, x2, ttl, col) in enumerate(poly_cards):
        rbox(d, (x1, r3_y1, x2, r3_y2), radius=9, fill=WHITE, outline=col, width=2.0)
        d.rounded_rectangle([x1 * S, r3_y1 * S, x2 * S, (r3_y1 + 30) * S], radius=9 * S, fill=col)
        d.rectangle([x1 * S, (r3_y1 + 20) * S, x2 * S, (r3_y1 + 30) * S], fill=col)
        cx_p = (x1 + x2) / 2
        center_txt(d, cx_p, r3_y1 + 6, ttl, fnt(11.8, True), WHITE)

        ym = (r3_y1 + r3_y2) / 2 - 4
        if idx_p == 0:
            # Linear helical chain of 7 glowing hexagons/beads
            pts_h = [(x1 + 52 + k * 56, ym + 18 * math.sin(k * 1.1)) for k in range(7)]
            for k in range(len(pts_h) - 1):
                bond(d, pts_h[k], pts_h[k + 1], col=NAVY, width=3.2)
            for k, (px, py) in enumerate(pts_h):
                atom_sphere(d, px, py, 14, "G", SKY, outline=NAVY, font_sz=10)
            badge_pill(d, cx_p, r3_y1 + 48, "Coiled Helical alpha-1,4 Chain", TINT_BLUE, outline=SKY, text_col=NAVY, font_sz=9.5)
            center_txt(d, cx_p, r3_y2 - 26, "Tightly packed helix; digests steadily (lower GI).", fnt(10.3, True), SLATE)
        elif idx_p == 1:
            # Main chain + alpha-1,6 branch
            main_pts = [(x1 + 48 + k * 56, ym + 26) for k in range(7)]
            for k in range(len(main_pts) - 1):
                bond(d, main_pts[k], main_pts[k + 1], col=EMERALD, width=3.0)
            # Branch upwards from index 2 and index 4
            br1 = [(main_pts[2][0], main_pts[2][1] - 42), (main_pts[2][0] + 52, main_pts[2][1] - 42), (main_pts[2][0] + 104, main_pts[2][1] - 42)]
            bond(d, main_pts[2], br1[0], col=GOLD, width=3.4)
            for k in range(len(br1) - 1):
                bond(d, br1[k], br1[k + 1], col=EMERALD, width=2.8)
            for px, py in main_pts:
                atom_sphere(d, px, py, 13, "G", EMERALD, outline=INK, font_sz=9.5)
            for k, (px, py) in enumerate(br1):
                atom_sphere(d, px, py, 13, "G", GOLD if k == 0 else EMERALD, outline=INK, font_sz=9.5)
            badge_pill(d, main_pts[2][0] - 58, main_pts[2][1] - 24, "alpha-1,6", GOLD, font_sz=9.0)
            center_txt(d, cx_p, r3_y2 - 26, "Multiple branch ends allow rapid enzymatic glucose release.", fnt(10.3, True), SLATE)
        else:
            # Two parallel rigid chains connected by dashed H-bonds
            rowA = [(x1 + 52 + k * 56, ym - 20) for k in range(7)]
            rowB = [(x1 + 52 + k * 56, ym + 22) for k in range(7)]
            for k in range(6):
                bond(d, rowA[k], rowA[k + 1], col=CRIMSON, width=3.0)
                bond(d, rowB[k], rowB[k + 1], col=CRIMSON, width=3.0)
            for k in range(7):
                bond(d, (rowA[k][0], rowA[k][1] + 12), (rowB[k][0], rowB[k][1] - 12), col=SKY, width=2.0, dashed=True)
                atom_sphere(d, rowA[k][0], rowA[k][1], 12, "G", ROSE, outline=INK, font_sz=9.5)
                atom_sphere(d, rowB[k][0], rowB[k][1], 12, "G", ROSE, outline=INK, font_sz=9.5)
            badge_pill(d, cx_p, r3_y1 + 48, "Rigid beta-1,4 Chains + H-Bonds", TINT_ROSE, outline=ROSE, text_col=CRIMSON, font_sz=9.5)
            center_txt(d, cx_p, r3_y2 - 26, "Indigestible by human amylase → adds stool bulk.", fnt(10.3, True), SLATE)

    save_img(img, "fig4_1_carbohydrate_structures.png", w, h)


# ---------------------------------------------------------------------------
# NEW Figure 5.2: Colorful Protein Structures
# ---------------------------------------------------------------------------
def fig5_2_protein_structures():
    w, h = 1440, 910
    img, d = canvas(w, h, bg="#F8FAFC")

    top = banner(
        d, w,
        "PROTEIN BIOCHEMISTRY: AMINO ACID ANATOMY, PEPTIDE BOND & FOUR STRUCTURAL LEVELS",
        "Zwitterionic Functional Groups, Dehydration Condensation Synthesis, and 1° -> 4° Conformational Hierarchy",
        fill=NAVY, accent_strip=EMERALD,
    )

    # TOP LEFT: AMINO ACID ZWITTERION (x=24..685, y=top..top+364)
    y1_t, y2_t = top, top + 366
    rbox(d, (24, y1_t, 685, y2_t), radius=10, fill=WHITE, outline=NAVY, width=2.2)
    d.rounded_rectangle([24 * S, y1_t * S, 685 * S, (y1_t + 34) * S], radius=10 * S, fill=NAVY)
    d.rectangle([24 * S, (y1_t + 22) * S, 685 * S, (y1_t + 34) * S], fill=NAVY)
    center_txt(d, 354, y1_t + 8, "A. GENERAL AMINO ACID STRUCTURE (Zwitterion at pH 7.0)", fnt(12.8, True), WHITE)

    cx_a, cy_a = 354, y1_t + 162
    # Bonds from central alpha carbon
    bond(d, (cx_a, cy_a), (cx_a, cy_a - 68), col=SLATE, width=3.0)       # H
    bond(d, (cx_a, cy_a), (cx_a - 115, cy_a), col=COBALT, width=3.4)    # NH3+
    bond(d, (cx_a, cy_a), (cx_a + 115, cy_a), col=CRIMSON, width=3.4)   # COO-
    bond(d, (cx_a, cy_a), (cx_a, cy_a + 72), col=EMERALD, width=3.6)    # R-group

    atom_sphere(d, cx_a, cy_a, 21, "Cα", SLATE, outline=INK, font_sz=12)
    atom_sphere(d, cx_a, cy_a - 74, 16, "H", "#94A3B8", outline=SLATE, font_sz=11)
    badge_pill(d, cx_a - 165, cy_a, "+H3N  (Amino Group)", COBALT, font_sz=11, pad_x=10, pad_y=6)
    badge_pill(d, cx_a + 165, cy_a, "COO-  (Carboxyl Group)", CRIMSON, font_sz=11, pad_x=10, pad_y=6)
    badge_pill(d, cx_a, cy_a + 82, "R  (Variable Side Chain)", EMERALD, font_sz=11.5, pad_x=14, pad_y=6)

    # 4 R-group mini pills at bottom
    r_classes = [
        (110, "Nonpolar: Leu, Val", "#475569"),
        (274, "Polar: Ser, Gln", SKY),
        (434, "Acidic (-): Glu, Asp", CRIMSON),
        (596, "Basic (+): Lys, Arg", COBALT),
    ]
    for rx_c, r_lbl, r_col in r_classes:
        badge_pill(d, rx_c, y2_t - 32, r_lbl, r_col, font_sz=9.5, pad_x=8, pad_y=4)
    center_txt(d, 354, y1_t + 46, "Chiral central carbon links basic amino, acidic carboxyl, H, and unique R side chain:", fnt(10.8, False), MUTED)

    # TOP RIGHT: PEPTIDE BOND FORMATION (x=706..1416, y=y1_t..y2_t)
    rbox(d, (706, y1_t, 1416, y2_t), radius=10, fill=TINT_WARM, outline=GOLD, width=2.2)
    d.rounded_rectangle([706 * S, y1_t * S, 1416 * S, (y1_t + 34) * S], radius=10 * S, fill=ACCENT)
    d.rectangle([706 * S, (y1_t + 22) * S, 1416 * S, (y1_t + 34) * S], fill=ACCENT)
    center_txt(d, 1061, y1_t + 8, "B. PEPTIDE BOND SYNTHESIS (Condensation / Dehydration)", fnt(12.8, True), WHITE)

    # Left reactants
    ym_p = y1_t + 168
    badge_pill(d, 795, ym_p - 54, "+H3N—CH(R1)—C(=O)", COBALT, font_sz=10.2, pad_x=8, pad_y=5)
    badge_pill(d, 916, ym_p - 54, "—OH", ROSE, font_sz=10.2, pad_x=7, pad_y=5)
    center_txt(d, 962, ym_p - 63, "+", fnt(14, True), INK)
    badge_pill(d, 1004, ym_p - 54, "H—", ROSE, font_sz=10.2, pad_x=7, pad_y=5)
    badge_pill(d, 1136, ym_p - 54, "NH—CH(R2)—COO-", TEAL, font_sz=10.2, pad_x=8, pad_y=5)
    # Dashed loss oval around -OH + H-
    d.rounded_rectangle([882 * S, (ym_p - 72) * S, 1036 * S, (ym_p - 36) * S], radius=14 * S, outline=ROSE, width=2 * S)
    center_txt(d, 959, ym_p - 26, "Removes H2O molecule", fnt(10, True), ROSE)

    arrow(d, (1061, ym_p - 4), (1061, ym_p + 44), color=ACCENT, width=3.2, head=12)
    badge_pill(d, 1152, ym_p + 18, "+  H2O Released", TEAL, font_sz=10.2)

    # Resulting Dipeptide highlighting C-N amide bond
    ry_d = ym_p + 84
    rbox(d, (746, ry_d - 34, 1376, ry_d + 38), radius=8, fill=WHITE, outline=GOLD, width=2.0)
    badge_pill(d, 858, ry_d, "+H3N—CH(R1)", COBALT, font_sz=10.8, pad_x=9, pad_y=6)
    bond(d, (928, ry_d), (976, ry_d), col=INK, width=2.8)
    badge_pill(d, 1054, ry_d, "C(=O)—NH", GOLD, font_sz=11.5, pad_x=11, pad_y=7)
    bond(d, (1126, ry_d), (1174, ry_d), col=INK, width=2.8)
    badge_pill(d, 1258, ry_d, "CH(R2)—COO-", TEAL, font_sz=10.8, pad_x=9, pad_y=6)
    center_txt(d, 1054, ry_d + 46, "Rigid planar C—N Peptide Bond links residues; hydrolysed by pepsin & trypsin.", fnt(10.5, True), SLATE)

    # BOTTOM ROW: 4 STRUCTURAL LEVELS (y=y2_t+18 .. 894)
    b_y1, b_y2 = y2_t + 18, 894
    levels = [
        (24, 344, "1° PRIMARY", COBALT, TINT_BLUE),
        (381, 701, "2° SECONDARY", PURPLE, TINT_PURPLE),
        (738, 1058, "3° TERTIARY", EMERALD, TINT_EMERALD),
        (1095, 1416, "4° QUATERNARY", CRIMSON, TINT_ROSE),
    ]
    for idx_l, (x1, x2, ttl, col, bg_c) in enumerate(levels):
        rbox(d, (x1, b_y1, x2, b_y2), radius=9, fill=bg_c, outline=col, width=2.0)
        d.rounded_rectangle([x1 * S, b_y1 * S, x2 * S, (b_y1 + 32) * S], radius=9 * S, fill=col)
        d.rectangle([x1 * S, (b_y1 + 22) * S, x2 * S, (b_y1 + 32) * S], fill=col)
        cx_l = (x1 + x2) / 2
        center_txt(d, cx_l, b_y1 + 7, ttl, fnt(12.5, True), WHITE)
        ym = (b_y1 + b_y2) / 2 - 12

        if idx_l == 0:
            beads = [("Met", COBALT), ("Ala", EMERALD), ("Ser", SKY), ("Val", GOLD), ("Lys", PURPLE), ("Cys", CRIMSON)]
            xs = [x1 + 44 + k * 46 for k in range(6)]
            ys = [ym + (16 if k % 2 else -16) for k in range(6)]
            for k in range(5):
                bond(d, (xs[k], ys[k]), (xs[k + 1], ys[k + 1]), col=INK, width=2.6)
            for k, (aa, ac) in enumerate(beads):
                atom_sphere(d, xs[k], ys[k], 17, aa, ac, font_sz=9.2)
            center_txt(d, cx_l, b_y2 - 58, "Linear amino-acid sequence", fnt(11, True), INK)
            center_txt(d, cx_l, b_y2 - 38, "encoded by DNA; held by", fnt(10, False), SLATE)
            center_txt(d, cx_l, b_y2 - 22, "covalent peptide bonds.", fnt(10, False), SLATE)
        elif idx_l == 1:
            # Draw neat 3D spiral alpha helix left + pleated strands right
            hx = x1 + 92
            pts_h = [(hx + 34 * math.sin(t * 0.68), (ym - 62) + t * 8.2) for t in range(17)]
            for k in range(len(pts_h) - 1):
                col_seg = "#C4B5FD" if math.cos(k * 0.68) < 0 else PURPLE
                bond(d, pts_h[k], pts_h[k + 1], col=col_seg, width=5.4)
            # Beta strands right
            sx = x2 - 96
            for sy in (ym - 44, ym - 4, ym + 36):
                arrow(d, (sx - 44, sy), (sx + 44, sy), color=COBALT, width=3.6, head=9)
            for sy in (ym - 40, ym):
                bond(d, (sx - 18, sy + 6), (sx - 18, sy + 32), col=ROSE, width=2.0, dashed=True)
                bond(d, (sx + 16, sy + 6), (sx + 16, sy + 32), col=ROSE, width=2.0, dashed=True)
            center_txt(d, hx, ym + 74, "alpha-Helix", fnt(10, True), PURPLE)
            center_txt(d, sx, ym + 74, "beta-Sheet", fnt(10, True), COBALT)
            center_txt(d, cx_l, b_y2 - 38, "Local coiling & pleating", fnt(11, True), INK)
            center_txt(d, cx_l, b_y2 - 20, "stabilized by Hydrogen bonds.", fnt(10, False), SLATE)
        elif idx_l == 2:
            # 3D globular fold loop
            pts_3 = [
                (cx_l - 76, ym - 42), (cx_l - 22, ym - 66), (cx_l + 68, ym - 36),
                (cx_l + 82, ym + 18), (cx_l + 10, ym + 56), (cx_l - 66, ym + 30),
                (cx_l - 28, ym - 12), (cx_l + 42, ym + 4),
            ]
            for k in range(len(pts_3) - 1):
                bond(d, pts_3[k], pts_3[k + 1], col=EMERALD, width=5.0)
            bond(d, (cx_l - 22, ym - 62), (cx_l + 10, ym + 52), col=GOLD, width=3.0)
            badge_pill(d, cx_l - 8, ym - 6, "-S-S- Disulphide", GOLD, font_sz=9.0)
            center_txt(d, cx_l, b_y2 - 58, "Full 3D globular folding", fnt(11, True), INK)
            center_txt(d, cx_l, b_y2 - 38, "Stabilized by -S-S-, ionic,", fnt(10, False), SLATE)
            center_txt(d, cx_l, b_y2 - 22, "hydrophobic & H interactions.", fnt(10, False), SLATE)
        else:
            # Tetrameric haemoglobin assembly (Fe discs nestled cleanly at corners away from text)
            subs = [
                (cx_l - 46, ym - 34, "alpha-1", COBALT, (-18, -16)),
                (cx_l + 46, ym - 34, "beta-1", TEAL, (18, -16)),
                (cx_l - 46, ym + 34, "beta-2", TEAL, (-18, 16)),
                (cx_l + 46, ym + 34, "alpha-2", COBALT, (18, 16)),
            ]
            for sx, sy, sl, sc, (fx_o, fy_o) in subs:
                atom_sphere(d, sx, sy, 37, sl, sc, outline=INK, font_sz=10.5)
                atom_sphere(d, sx + fx_o, sy + fy_o, 11, "Fe", CRIMSON, font_sz=8.0)
            center_txt(d, cx_l, b_y2 - 58, "Multi-chain assembly (e.g. Hb)", fnt(11, True), INK)
            center_txt(d, cx_l, b_y2 - 38, "Multiple folded subunits", fnt(10, False), SLATE)
            center_txt(d, cx_l, b_y2 - 22, "acting as one functional protein.", fnt(10, False), SLATE)

        if idx_l < 3:
            arrow(d, (x2 + 4, (b_y1 + b_y2) / 2), (x2 + 34, (b_y1 + b_y2) / 2), color=NAVY, width=2.8, head=10)

    save_img(img, "fig5_2_protein_structures.png", w, h)


# ---------------------------------------------------------------------------
# NEW Figure 6.2: Colorful Lipid Structures
# ---------------------------------------------------------------------------
def _zigzag_chain(d, x0: float, y0: float, n_seg: int, step_x: float, amp_y: float, col: str, *, double_at: int | None = None, kink_after: int | None = None, bend_rad: float = 0.28, dbl_col: str = EMERALD):
    pts = [(x0, y0)]
    cx, cy = x0, y0
    angle = 0.0
    for k in range(n_seg):
        if kink_after is not None and k == kink_after:
            angle += bend_rad
        dy = amp_y if k % 2 == 0 else -amp_y
        dx = step_x * math.cos(angle) - dy * math.sin(angle)
        ndy = step_x * math.sin(angle) + dy * math.cos(angle)
        cx += dx
        cy += ndy
        pts.append((cx, cy))
    for k in range(len(pts) - 1):
        is_dbl = double_at is not None and k == double_at
        bond(d, pts[k], pts[k + 1], col=dbl_col if is_dbl else col, width=3.4 if is_dbl else 2.6, double=is_dbl)
    return pts


def fig6_2_lipid_structures():
    w, h = 1440, 910
    img, d = canvas(w, h, bg="#F8FAFC")

    top = banner(
        d, w,
        "LIPID CHEMICAL STRUCTURES: TRIGLYCERIDES, FATTY ACIDS, PHOSPHOLIPIDS & CHOLESTEROL",
        "Esterification on Glycerol Backbone, Saturated vs. Cis/Trans Geometry, Membrane Bilayer, and Steroid Nucleus",
        fill=NAVY, accent_strip=GOLD,
    )

    # TOP LEFT: TRIGLYCERIDE (x=24..676, y=top..top+396)
    y1_t, y2_t = top, top + 398
    rbox(d, (24, y1_t, 676, y2_t), radius=10, fill=WHITE, outline=TEAL, width=2.2)
    d.rounded_rectangle([24 * S, y1_t * S, 676 * S, (y1_t + 34) * S], radius=10 * S, fill=TEAL)
    d.rectangle([24 * S, (y1_t + 22) * S, 676 * S, (y1_t + 34) * S], fill=TEAL)
    center_txt(d, 350, y1_t + 8, "A. TRIGLYCERIDE = 1 GLYCEROL + 3 FATTY ACIDS", fnt(12.8, True), WHITE)

    gx = 104
    gy_rows = [y1_t + 108, y1_t + 196, y1_t + 302]
    # Vertical Glycerol backbone
    bond(d, (gx, gy_rows[0]), (gx, gy_rows[2]), col=TEAL, width=5.0)
    for idx_g, gy in enumerate(gy_rows, 1):
        atom_sphere(d, gx, gy, 17, f"C{idx_g}", TEAL, font_sz=10.5)
        bond(d, (gx + 17, gy), (gx + 54, gy), col=GOLD, width=3.0)
        badge_pill(d, gx + 104, gy, "—O—CO—", GOLD, font_sz=10.2, pad_x=8, pad_y=4)
        chain_col = [ACCENT, EMERALD, SKY][idx_g - 1]
        dbl = 4 if idx_g == 2 else (3 if idx_g == 3 else None)
        kink = 4 if idx_g == 2 else None
        pts_c = _zigzag_chain(d, gx + 154, gy, 10, 26, 11, chain_col, double_at=dbl, kink_after=kink, bend_rad=0.22, dbl_col=EMERALD)
        badge_pill(d, min(636, pts_c[-1][0] + 24), pts_c[-1][1], "CH3", SLATE, font_sz=8.8, pad_x=5, pad_y=2)

    badge_pill(d, 104, y1_t + 58, "Glycerol", TEAL, font_sz=10)
    badge_pill(d, 210, y1_t + 58, "Ester Bonds", GOLD, font_sz=10)
    badge_pill(d, 446, y1_t + 58, "3 Hydrocarbon Fatty Acid Chains", NAVY, font_sz=10)
    center_txt(d, 350, y2_t - 32, "Makes up ~95% of dietary & adipose fats (9 kcal/g); cleaved by pancreatic lipase.", fnt(10.5, True), SLATE)

    # TOP RIGHT: FATTY ACID SATURATION & CIS/TRANS (x=698..1416)
    rbox(d, (698, y1_t, 1416, y2_t), radius=10, fill=WHITE, outline=INDIGO, width=2.2)
    d.rounded_rectangle([698 * S, y1_t * S, 1416 * S, (y1_t + 34) * S], radius=10 * S, fill=INDIGO)
    d.rectangle([698 * S, (y1_t + 22) * S, 1416 * S, (y1_t + 34) * S], fill=INDIGO)
    center_txt(d, 1057, y1_t + 8, "B. FATTY ACID GEOMETRY: SATURATED vs. CIS vs. TRANS", fnt(12.8, True), WHITE)

    fa_specs = [
        (y1_t + 96, "1. Saturated Fatty Acid (0 C=C bonds)", ACCENT, None, None, "Straight rigid packing (butter, palm oil, ghee) -> solid at 25 °C."),
        (y1_t + 198, "2. Cis-Unsaturated Fatty Acid (Bent C=C)", EMERALD, 3, 3, "Natural ~22° cis kink (avocado, sunflower, omena) -> liquid & heart-healthy."),
        (y1_t + 324, "3. Trans-Unsaturated Fatty Acid (Linear C=C)", CRIMSON, 4, None, "Hydrogenated flat chain (industrial shortenings) -> elevates LDL risk."),
    ]
    for fy, f_ttl, f_col, dbl_i, kink_i, f_note in fa_specs:
        d.text((718 * S, (fy - 44) * S), f_ttl, font=fnt(11.3, True), fill=f_col)
        badge_pill(d, 746, fy - 2, "HOOC", CRIMSON, font_sz=9.5, pad_x=6, pad_y=3)
        pts_fa = _zigzag_chain(d, 778, fy - 2, 10, 25, 10, f_col, double_at=dbl_i, kink_after=kink_i, bend_rad=0.25, dbl_col=EMERALD if kink_i else ROSE)
        if dbl_i is not None:
            y_lbl = pts_fa[dbl_i][1] + 24  # always below bond so title never collides
            badge_pill(d, pts_fa[dbl_i][0] + 10, y_lbl, "cis C=C" if kink_i else "trans C=C", EMERALD if kink_i else ROSE, font_sz=8.8)
        d.text((1058 * S, (fy - 16) * S), "\n".join(wrap(d, f_note, fnt(10.3, False), 340 * S)), font=fnt(10.3, False), fill=SLATE)

    # BOTTOM LEFT: PHOSPHOLIPID & BILAYER (x=24..770, y=y2_t+18..894)
    b_y1, b_y2 = y2_t + 18, 894
    rbox(d, (24, b_y1, 770, b_y2), radius=10, fill=TINT_BLUE, outline=COBALT, width=2.2)
    d.rounded_rectangle([24 * S, b_y1 * S, 770 * S, (b_y1 + 32) * S], radius=10 * S, fill=COBALT)
    d.rectangle([24 * S, (b_y1 + 22) * S, 770 * S, (b_y1 + 32) * S], fill=COBALT)
    center_txt(d, 397, b_y1 + 7, "C. AMPHIPATHIC PHOSPHOLIPID & CELL MEMBRANE BILAYER", fnt(12.2, True), WHITE)

    # Enlarged phospholipid left side
    px_0, py_0 = 148, b_y1 + 114
    atom_sphere(d, px_0, py_0, 26, "PO4-", COBALT, outline=NAVY, font_sz=11)
    badge_pill(d, px_0, py_0 - 38, "Polar Head (Water-Loving)", COBALT, font_sz=9.5)
    rbox(d, (px_0 - 34, py_0 + 34, px_0 + 34, py_0 + 58), radius=5, fill=TEAL, outline=NAVY, width=1.4)
    center_txt(d, px_0, py_0 + 39, "Glycerol", fnt(9.5, True), WHITE)
    for tx_off in (-18, 18):
        pts_t = [(px_0 + tx_off + (6 if k % 2 else -6), py_0 + 58 + k * 22) for k in range(7)]
        for k in range(len(pts_t) - 1):
            bond(d, pts_t[k], pts_t[k + 1], col=GOLD, width=2.8)
    center_txt(d, px_0, b_y2 - 58, "2 Nonpolar Fatty Acid Tails", fnt(10.5, True), ACCENT)
    center_txt(d, px_0, b_y2 - 40, "(Hydrophobic)", fnt(10, False), SLATE)

    # Bilayer right side
    bx_s = 326
    rbox(d, (310, b_y1 + 52, 748, b_y2 - 22), radius=8, fill=WHITE, outline=SKY, width=1.6)
    center_txt(d, 529, b_y1 + 58, "Extracellular Water (Hydrophilic Exterior)", fnt(9.8, True), COBALT)
    center_txt(d, 529, b_y2 - 42, "Intracellular Cytosol (Hydrophilic Interior)", fnt(9.8, True), COBALT)
    # Membrane core gold band
    d.rectangle([322 * S, (b_y1 + 114) * S, 736 * S, (b_y2 - 80) * S], fill="#FEF9C3")
    for k in range(11):
        hx = bx_s + 16 + k * 37
        # Top leaflet
        bond(d, (hx - 6, b_y1 + 116), (hx - 6, b_y1 + 164), col=GOLD, width=2.4)
        bond(d, (hx + 6, b_y1 + 116), (hx + 6, b_y1 + 164), col=GOLD, width=2.4)
        atom_sphere(d, hx, b_y1 + 100, 13, "", SKY, outline=NAVY)
        # Bottom leaflet
        bond(d, (hx - 6, b_y2 - 84), (hx - 6, b_y2 - 132), col=GOLD, width=2.4)
        bond(d, (hx + 6, b_y2 - 84), (hx + 6, b_y2 - 132), col=GOLD, width=2.4)
        atom_sphere(d, hx, b_y2 - 68, 13, "", SKY, outline=NAVY)
    badge_pill(d, 529, (b_y1 + b_y2) / 2, "Hydrophobic Lipid Core (Emulsifier & Membrane Barrier)", ACCENT, font_sz=9.5)

    # BOTTOM RIGHT: CHOLESTEROL STEROL RING (x=792..1416)
    rbox(d, (792, b_y1, 1416, b_y2), radius=10, fill=TINT_PURPLE, outline=PURPLE, width=2.2)
    d.rounded_rectangle([792 * S, b_y1 * S, 1416 * S, (b_y1 + 32) * S], radius=10 * S, fill=PURPLE)
    d.rectangle([792 * S, (b_y1 + 22) * S, 1416 * S, (b_y1 + 32) * S], fill=PURPLE)
    center_txt(d, 1104, b_y1 + 7, "D. CHOLESTEROL (Four-Ring Sterol Nucleus)", fnt(12.2, True), WHITE)

    # Draw fused A, B, C hexagons & regular pentagon D fused seamlessly on C's right edge
    def hex_ring(cx0, cy0, r0=34):
        return [(cx0 + r0 * math.cos(math.radians(a)), cy0 + r0 * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]

    r_hex = 34
    dx_r = r_hex * math.cos(math.radians(30)) * 2
    dy_r = r_hex * 1.5
    A = hex_ring(954, b_y1 + 224, r_hex)
    B = hex_ring(954 + dx_r, b_y1 + 224, r_hex)
    C = hex_ring(954 + dx_r * 1.5, b_y1 + 224 - dy_r, r_hex)
    # Regular pentagon fused along vertical edge C[1] (top-right) -> C[2] (bottom-right)
    edge_cx, edge_cy = (C[1][0] + C[2][0]) / 2, (C[1][1] + C[2][1]) / 2
    L_edge = math.hypot(C[2][0] - C[1][0], C[2][1] - C[1][1])
    D_pts = [
        C[1],
        (C[1][0] + L_edge * math.cos(math.radians(18)), C[1][1] - L_edge * math.sin(math.radians(18))),
        (edge_cx + L_edge * 1.44, edge_cy),
        (C[2][0] + L_edge * math.cos(math.radians(18)), C[2][1] + L_edge * math.sin(math.radians(18))),
        C[2],
    ]

    for ring_pts, r_lbl in [(A, "A"), (B, "B"), (C, "C"), (D_pts, "D")]:
        for k in range(len(ring_pts)):
            bond(d, ring_pts[k], ring_pts[(k + 1) % len(ring_pts)], col=PURPLE, width=2.8)
        cx_r = sum(p[0] for p in ring_pts) / len(ring_pts)
        cy_r = sum(p[1] for p in ring_pts) / len(ring_pts)
        center_txt(d, cx_r, cy_r - 8, r_lbl, fnt(12.5, True), INDIGO)

    # Double bond in B ring (bottom-left edge of B)
    bond(d, B[3], B[4], col=CRIMSON, width=2.6, double=True)
    # -OH on A ring left-bottom
    bond(d, A[3], (A[3][0] - 28, A[3][1] + 24), col=CRIMSON, width=2.6)
    badge_pill(d, A[3][0] - 46, A[3][1] + 32, "HO—", CRIMSON, font_sz=10.5)
    # Hydrocarbon tail off D ring top-right
    pts_tail = _zigzag_chain(d, D_pts[1][0], D_pts[1][1], 5, 22, 13, EMERALD)
    badge_pill(d, pts_tail[-1][0] + 44, pts_tail[-1][1] - 12, "Side Chain", EMERALD, font_sz=9.5)

    center_txt(d, 1104, b_y2 - 58, "4 Fused Hydrocarbon Rings (A–D) + Polar —OH Group", fnt(11, True), INK)
    center_txt(d, 1104, b_y2 - 38, "Found ONLY in animal foods; synthesizes Vitamin D3, bile salts & steroid hormones.", fnt(10, False), SLATE)

    save_img(img, "fig6_2_lipid_structures.png", w, h)


def fig5_3_amino_acid_structure():
    """Generate a clean, plain textbook chemical-structure diagram of an alpha-amino acid + Glycine & Alanine."""
    w, h = 1160, 400
    img, d = canvas(w, h, bg=WHITE)

    chem_f = fnt(21, True)
    chem_sub = fnt(15, True)
    lbl_b = fnt(12.5, True)
    lbl_r = fnt(11.5, False)
    hdr_f = fnt(14, True)

    def _draw_sub_formula(cx: float, cy: float, parts: list[tuple[str, bool]], col: str = INK):
        """Draw centered chemical formula supporting subscript digits cleanly (tuple: (text, is_sub))."""
        tot_w = sum(d.textlength(t, font=chem_sub if is_s else chem_f) for t, is_s in parts)
        x = cx * S - tot_w / 2
        y_base = cy * S - (chem_f.size * 0.56)
        for t, is_s in parts:
            fn = chem_sub if is_s else chem_f
            y = y_base + (chem_f.size * 0.34 if is_s else 0)
            d.text((x, y), t, font=fn, fill=col)
            x += d.textlength(t, font=fn)

    def _bond(x1: float, y1: float, x2: float, y2: float, width: float = 2.2):
        d.line([x1 * S, y1 * S, x2 * S, y2 * S], fill=INK, width=max(1, int(width * S)))

    # Subtle outer frame and clean vertical divider between Panel A and Panel B
    d.rectangle([8 * S, 8 * S, (w - 8) * S, (h - 8) * S], outline=LIGHT, width=max(1, int(1.4 * S)))
    d.line([620 * S, 22 * S, 620 * S, (h - 22) * S], fill=LIGHT, width=max(1, int(1.4 * S)))

    # --- PANEL A: GENERAL AMINO ACID STRUCTURE ---
    center_txt(d, 314, 22, "(A)  General Structure of an α-Amino Acid", hdr_f, INK)
    ax, ay = 290, 206
    _draw_sub_formula(ax, ay, [("C", False)])
    _draw_sub_formula(ax, ay - 76, [("H", False)])
    _draw_sub_formula(ax - 92, ay, [("H", False), ("2", True), ("N", False)])
    _draw_sub_formula(ax + 106, ay, [("COOH", False)])
    _draw_sub_formula(ax, ay + 78, [("R", False)])

    # Covalent single bonds with generous whitespace around atom letters
    _bond(ax, ay - 22, ax, ay - 56)       # C -> H
    _bond(ax - 18, ay, ax - 58, ay)       # C -> H2N
    _bond(ax + 18, ay, ax + 64, ay)       # C -> COOH
    _bond(ax, ay + 22, ax, ay + 58)       # C -> R

    # Clean, concise plain labels (zero boxes, zero cartoon shapes)
    d.text(((ax + 24) * S, (ay - 96) * S), "Hydrogen atom", font=lbl_r, fill=MUTED)
    center_txt(d, ax - 110, ay + 22, "Amino group", lbl_b, INK)
    center_txt(d, ax - 110, ay + 40, "(basic)", lbl_r, MUTED)

    center_txt(d, ax + 116, ay + 22, "Carboxyl group", lbl_b, INK)
    center_txt(d, ax + 116, ay + 40, "(acidic)", lbl_r, MUTED)

    d.line([(ax + 14) * S, (ay - 12) * S, (ax + 44) * S, (ay - 36) * S], fill=BORDER, width=max(1, int(1.1 * S)))
    d.text(((ax + 48) * S, (ay - 45) * S), "Central α-carbon", font=lbl_r, fill=MUTED)

    center_txt(d, ax, ay + 108, "Variable side chain (R group)", lbl_b, INK)
    center_txt(d, ax, ay + 126, "Determines each amino acid’s identity and properties", lbl_r, MUTED)

    # --- PANEL B: GLYCINE & ALANINE EXAMPLES ---
    center_txt(d, 890, 22, "(B)  Examples of Side-Chain Variation", hdr_f, INK)

    def _draw_example(cx: float, cy: float, title: str, r_parts: list[tuple[str, bool]], note: str):
        # Plain molecular cross formula on the left, clean name on the right
        _draw_sub_formula(cx, cy, [("C", False)])
        _draw_sub_formula(cx, cy - 52, [("H", False)])
        _draw_sub_formula(cx - 72, cy, [("H", False), ("2", True), ("N", False)])
        _draw_sub_formula(cx + 82, cy, [("COOH", False)])
        _draw_sub_formula(cx, cy + 54, r_parts)

        _bond(cx, cy - 18, cx, cy - 36, width=2.0)
        _bond(cx - 16, cy, cx - 44, cy, width=2.0)
        _bond(cx + 16, cy, cx + 46, cy, width=2.0)
        _bond(cx, cy + 18, cx, cy + 36, width=2.0)

        d.text(((cx + 148) * S, (cy - 18) * S), title, font=hdr_f, fill=INK)
        d.text(((cx + 148) * S, (cy + 4) * S), note, font=lbl_r, fill=MUTED)

    _draw_example(760, 128, "Glycine", [("H", False)], "R group = —H atom")
    d.line([656 * S, 224 * S, 1126 * S, 224 * S], fill="#E2E8F0", width=max(1, int(1.2 * S)))
    _draw_example(760, 300, "Alanine", [("CH", False), ("3", True)], "R group = —CH₃ (methyl)")

    save_img(img, "fig5_3_amino_acid_structure.png", w, h)


def main() -> None:
    fig1_diet_planning()
    fig1_2_nutritionist_vs_dietitian()
    fig5_digestion_map()
    fig6_energy_balance()
    fig5_3_amino_acid_structure()


if __name__ == "__main__":
    main()
