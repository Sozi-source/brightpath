"""Generate 6 crisp, clearly-labelled, monochrome BrightPath flowcharts for KNEC 27.2.0 Nutrition in the Lifespan."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\lifespan")
OUT.mkdir(parents=True, exist_ok=True)

WHITE = "#FFFFFF"
INK = "#1E293B"      # Crisp dark charcoal text (never heavy black fills!)
NAVY = "#1E40AF"     # Clean subtle accent text
SLATE = "#334155"    # Secondary body text
MUTED = "#475569"    # Subtle captions
BORDER = "#64748B"   # Light-medium crisp printable borders
TINT = "#F1F5F9"     # Soft light tint header / panel
TINT_BLUE = "#EFF6FF" # Soft airy blue tint
TINT_WARM = "#FFFBEB" # Soft subtle warm tint for top outcome highlight
LIGHT = "#CBD5E1"    # Subtle dividers
GOLD = "#D97706"     # Thin accent highlight line
BLACK = "#1E293B"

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
    print(f"SAVED {p.name}: {w}x{h} ({p.stat().st_size/1024:.1f} KB)")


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


def rbox(draw, xy, radius=10, fill=WHITE, outline=INK, width=2.5):
    x1, y1, x2, y2 = [v * S for v in xy]
    draw.rounded_rectangle([x1, y1, x2, y2], radius=radius * S, fill=fill, outline=outline, width=int(width * S))


def center_block(draw, cx, cy, specs, gap=5):
    total_h = sum(fn.size for _, fn, _ in specs) + gap * S * max(0, len(specs) - 1)
    y = cy * S - total_h / 2
    for txt, fn, col in specs:
        tw = draw.textlength(txt, font=fn)
        draw.text((cx * S - tw / 2, y), txt, font=fn, fill=col)
        y += fn.size + gap * S


def draw_card(draw, xy, title, bullets, fill=WHITE, hdr_fill=TINT, outline=BORDER, t_size=17, b_size=14):
    x1, y1, x2, y2 = xy
    rbox(draw, (x1, y1, x2, y2), radius=8, fill=fill, outline=outline, width=1.8)
    hdr_h = 40
    # Draw light header tint with crisp bottom divider
    draw.rounded_rectangle([x1 * S, y1 * S, x2 * S, (y1 + hdr_h) * S], radius=8 * S, fill=hdr_fill, outline=outline, width=int(1.8 * S))
    draw.rectangle([(x1 + 1.5) * S, (y1 + hdr_h - 8) * S, (x2 - 1.5) * S, (y1 + hdr_h) * S], fill=hdr_fill)
    draw.line([(x1) * S, (y1 + hdr_h) * S, (x2) * S, (y1 + hdr_h) * S], fill=LIGHT, width=int(1.6 * S))
    tf = fnt(t_size, True)
    tw = draw.textlength(title, font=tf)
    draw.text((((x1 + x2) / 2) * S - tw / 2, (y1 + 9) * S), title, font=tf, fill=INK)

    bf = fnt(b_size, False)
    max_w = (x2 - x1 - 24) * S
    y = (y1 + hdr_h + 12) * S
    for b in bullets:
        for idx, ln in enumerate(wrap(draw, "• " + b, bf, max_w)):
            draw.text(((x1 + 12) * S, y), ln if idx == 0 else "  " + ln, font=bf, fill=SLATE)
            y += bf.size + 4 * S
        y += 3 * S


def arrow(draw, p1, p2, color=INK, width=3.5, head=13):
    x1, y1 = p1[0] * S, p1[1] * S
    x2, y2 = p2[0] * S, p2[1] * S
    draw.line([x1, y1, x2, y2], fill=color, width=int(width * S))
    ang = math.atan2(y2 - y1, x2 - x1)
    hs = head * S
    a1 = (x2 - hs * math.cos(ang - 0.45), y2 - hs * math.sin(ang - 0.45))
    a2 = (x2 - hs * math.cos(ang + 0.45), y2 - hs * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), a1, a2], fill=color)


# ---------------------------------------------------------------------------
# 1. UNICEF Conceptual Framework of Malnutrition (clear 4-tier hierarchy)
# ---------------------------------------------------------------------------
def fig_unicef_framework():
    w, h = 1400, 860
    img, d = canvas(w, h)

    # Left-side tier label rail
    tiers = [
        (30, 148, "OUTCOMES", INK),
        (188, 344, "IMMEDIATE\nDETERMINANTS", SLATE),
        (388, 608, "UNDERLYING\nDETERMINANTS", SLATE),
        (652, 822, "BASIC /\nENABLING", MUTED),
    ]
    for y1, y2, lbl, col in tiers:
        rbox(d, (26, y1, 186, y2), radius=6, fill=TINT, outline=INK, width=2)
        lines = [(ln, fnt(15, True), INK) for ln in lbl.split("\n")]
        center_block(d, 106, (y1 + y2) / 2, lines, gap=4)

    # Tier 1: Outcomes (Top — clean airy tinted box with crisp thin gold top rule)
    rbox(d, (236, 30, 1364, 148), radius=8, fill=TINT_BLUE, outline=BORDER, width=2.0)
    d.line([(236 * S, 30 * S), (1364 * S, 30 * S)], fill=GOLD, width=5 * S)
    center_block(d, 800, 89, [
        ("MATERNAL & CHILD MALNUTRITION", fnt(24, True), INK),
        ("Short-Term: Mortality, Morbidity, Disability  ·  Long-Term: Stunting, Impaired Cognition, Adult NCDs", fnt(15, False), SLATE),
    ], gap=8)

    # Tier 2: Immediate Determinants (2 boxes + bidirectional interaction)
    draw_card(d, (236, 188, 756, 344), "Inadequate Dietary Intake", [
        "Insufficient energy, protein, or micronutrients.",
        "Suboptimal breastfeeding or complementary feeding.",
        "Poor meal frequency, diversity, or density.",
    ], hdr_fill=TINT, t_size=17, b_size=14)
    draw_card(d, (844, 188, 1364, 344), "Disease & Infection", [
        "Diarrhoea, pneumonia, malaria, measles, HIV, TB.",
        "Reduced appetite and impaired nutrient absorption.",
        "Higher metabolic demand and nutrient losses.",
    ], hdr_fill=TINT, t_size=17, b_size=14)
    arrow(d, (758, 266), (842, 266), color=INK, width=3, head=11)
    arrow(d, (842, 266), (758, 266), color=INK, width=3, head=11)
    # Upward arrows to Outcomes
    arrow(d, (496, 188), (496, 150), color=INK, width=3.5, head=13)
    arrow(d, (1104, 188), (1104, 150), color=INK, width=3.5, head=13)

    # Tier 3: Underlying Determinants (3 boxes)
    draw_card(d, (236, 388, 590, 608), "Household Food Insecurity", [
        "Inadequate access, availability, or stability of safe nutritious food.",
        "Low purchasing power, seasonal shocks, or crop failure.",
        "Poor food storage or preservation.",
    ], hdr_fill=WHITE, t_size=16, b_size=13.5)
    draw_card(d, (622, 388, 978, 608), "Inadequate Care Practices", [
        "Poor infant and young child feeding practices.",
        "Limited maternal rest, support, or antenatal care.",
        "Suboptimal hygiene and hand-washing at home.",
    ], hdr_fill=WHITE, t_size=16, b_size=13.5)
    draw_card(d, (1010, 388, 1364, 608), "Unhealthy Environment & Services", [
        "Unsafe drinking water and poor sanitation (WASH).",
        "Overcrowding, indoor smoke, or vector exposure.",
        "Weak access to quality primary health care.",
    ], hdr_fill=WHITE, t_size=16, b_size=13.5)
    # Upward arrows to Immediate
    arrow(d, (413, 388), (413, 346), color=INK, width=3.2, head=12)
    arrow(d, (720, 388), (640, 346), color=INK, width=3.2, head=12)
    arrow(d, (880, 388), (960, 346), color=INK, width=3.2, head=12)
    arrow(d, (1187, 388), (1187, 346), color=INK, width=3.2, head=12)

    # Tier 4: Basic / Enabling Determinants (wide box)
    draw_card(d, (236, 652, 1364, 822), "Basic / Enabling Determinants (Societal, Economic & Political Context)", [
        "Governance, Policies & Financing: National health/nutrition budgets, food policies, social protection, and equity.",
        "Resources & Norms: Human, financial, and natural resources; education, gender equality, and cultural beliefs.",
        "External Shocks: Climate extremes, conflict, inflation, pandemics, and displacement.",
    ], hdr_fill=TINT, t_size=16.5, b_size=14)
    # Upward arrows to Underlying
    for bx in (413, 800, 1187):
        arrow(d, (bx, 652), (bx, 610), color=INK, width=3.2, head=12)

    save_img(img, "fig2_1_unicef_framework.png", w, h)


# ---------------------------------------------------------------------------
# 2. Intergenerational Cycle of Malnutrition
# ---------------------------------------------------------------------------
def fig_intergenerational_cycle():
    w, h = 1400, 820
    img, d = canvas(w, h)
    cx, cy, R = 700, 410, 290

    # Subtle outer track ring
    d.ellipse([(cx - R) * S, (cy - R) * S, (cx + R) * S, (cy + R) * S], outline=LIGHT, width=5 * S)

    # Center intervention box
    r_in = 132
    d.ellipse([(cx - r_in) * S, (cy - r_in) * S, (cx + r_in) * S, (cy + r_in) * S], fill=TINT, outline=INK, width=int(2.8 * S))
    d.ellipse([(cx - r_in + 8) * S, (cy - r_in + 8) * S, (cx + r_in - 8) * S, (cy + r_in - 8) * S], fill=TINT, outline=GOLD, width=int(2 * S))
    center_block(d, cx, cy, [
        ("HOW TO BREAK", fnt(16, True), INK),
        ("THE CYCLE", fnt(16, True), INK),
        ("• Adolescent iron & diet", fnt(13, False), SLATE),
        ("• Maternal ANC & IFAS", fnt(13, False), SLATE),
        ("• EBF 6m + CF 6–24m", fnt(13, False), SLATE),
        ("• Delay teen pregnancy", fnt(13, False), SLATE),
    ], gap=4)

    nodes = [
        (-90, "LOW-BIRTH-WEIGHT\nINFANT (< 2.5 kg)", "Born with low nutrient stores\nand higher infection risk"),
        (-18, "STUNTED /\nUNDERNOURISHED CHILD", "Growth faltering, poor immunity,\ndelayed school readiness"),
        (54, "STUNTED ADOLESCENT\nGIRL", "Short stature, anaemia,\nlow pre-pregnancy reserves"),
        (126, "UNDERNOURISHED\nPREGNANT WOMAN", "Poor weight gain, anaemia,\nhigher obstetric risk"),
        (198, "HIGHER RISK OF\nPOOR OUTCOME", "Preterm birth, IUGR, maternal\n& newborn complications"),
    ]

    bw, bh = 276, 108
    pts = []
    for ang_deg, title, sub in nodes:
        rad = math.radians(ang_deg)
        nx = cx + R * math.cos(rad)
        ny = cy + R * math.sin(rad)
        pts.append((ang_deg, nx, ny))

    # Draw directional arrows between adjacent boxes around ring
    for i in range(len(pts)):
        a1 = math.radians(pts[i][0] + 22)
        a2 = math.radians(pts[(i + 1) % len(pts)][0] - 22)
        p1 = (cx + (R - 2) * math.cos(a1), cy + (R - 2) * math.sin(a1))
        p2 = (cx + (R - 2) * math.cos(a2), cy + (R - 2) * math.sin(a2))
        arrow(d, p1, p2, color=INK, width=3.5, head=13)

    for _, nx, ny in pts:
        rbox(d, (nx - bw / 2, ny - bh / 2, nx + bw / 2, ny + bh / 2), radius=10, fill=WHITE, outline=INK, width=2.5)
        d.line([((nx - bw / 2 + 8) * S, (ny - bh / 2) * S), ((nx + bw / 2 - 8) * S, (ny - bh / 2) * S)], fill=INK, width=4 * S)

    for (ang_deg, title, sub), (_, nx, ny) in zip(nodes, pts):
        specs = [(ln, fnt(15, True), INK) for ln in title.split("\n")]
        specs.extend((ln, fnt(13, False), SLATE) for ln in sub.split("\n"))
        center_block(d, nx, ny + 2, specs, gap=3)

    save_img(img, "fig2_2_intergenerational_cycle.png", w, h)


# ---------------------------------------------------------------------------
# 3. The First 1,000 Days Window of Opportunity
# ---------------------------------------------------------------------------
def fig_first_1000_days():
    w, h = 1400, 420
    img, d = canvas(w, h)

    # Top timeline bar proportions: 270 + 180 + 550 = 1000 days across 1280 px
    x0, y0, total_w, bar_h = 60, 128, 1280, 62
    segs = [
        (270, "PREGNANCY\n270 Days", TINT_WARM, INK, "Conception → Birth\n• Folate, iron, iodine, calcium\n• Antenatal care & IFAS\n• Adequate gestational weight gain"),
        (180, "0–6 MONTHS\n180 Days", TINT_BLUE, INK, "Exclusive Breastfeeding\n• Early initiation (< 1 hr)\n• No water or other foods\n• Growth monitoring & vaccines"),
        (550, "6–24 MONTHS\n550 Days", TINT, INK, "Complementary Feeding + Breastfeeding\n• Timely, safe, nutrient-dense family foods\n• Responsive feeding & meal diversity\n• Continued breastfeeding to 2+ years"),
    ]
    d.text((60 * S, 24 * S), "THE FIRST 1,000 DAYS: CRITICAL WINDOW FOR GROWTH & BRAIN DEVELOPMENT", font=fnt(20, True), fill=INK)
    d.line([(60 * S, 62 * S), (1340 * S, 62 * S)], fill=GOLD, width=4 * S)

    cx = x0
    for days, label, fill_c, txt_c, details in segs:
        sw = total_w * (days / 1000.0)
        d.rectangle([cx * S, y0 * S, (cx + sw) * S, (y0 + bar_h) * S], fill=fill_c, outline=INK, width=int(2.2 * S))
        lines = [(ln, fnt(15, True), txt_c) for ln in label.split("\n")]
        center_block(d, cx + sw / 2, y0 + bar_h / 2, lines, gap=2)

        # Vertical tick down to details card
        d.line([(cx + sw / 2) * S, (y0 + bar_h) * S, (cx + sw / 2) * S, (y0 + bar_h + 24) * S], fill=INK, width=2 * S)
        # Detail box
        pad = 8
        bx1, bx2 = cx + pad, cx + sw - pad
        rbox(d, (bx1, y0 + bar_h + 24, bx2, 366), radius=8, fill=WHITE, outline=BORDER, width=1.8)
        dlines = details.split("\n")
        d.text(((bx1 + 12) * S, (y0 + bar_h + 36) * S), dlines[0], font=fnt(14.5, True), fill=INK)
        ly = (y0 + bar_h + 62) * S
        bf = fnt(13.5, False)
        for bullet in dlines[1:]:
            for idx, wl in enumerate(wrap(d, bullet, bf, (bx2 - bx1 - 24) * S)):
                d.text(((bx1 + 12) * S, ly), wl, font=bf, fill=SLATE)
                ly += bf.size + 4 * S
            ly += 3 * S
        cx += sw

    # Bracket note at bottom
    d.line([(60 * S, 386 * S), (1340 * S, 386 * S)], fill=INK, width=2 * S)
    center_block(d, 700, 401, [("270 + 180 + 550 = 1,000 CRITICAL DAYS  ·  Preventing stunting here protects lifelong health & learning", fnt(14, True), MUTED)], gap=0)

    save_img(img, "fig1_1_first_1000_days.png", w, h)


# ---------------------------------------------------------------------------
# 4. Pregnancy Trimesters & Extra Energy Needs (IOM 2005 values from text!)
# ---------------------------------------------------------------------------
def fig_pregnancy_trimesters():
    w, h = 1380, 470
    img, d = canvas(w, h)

    cols = [
        ("FIRST TRIMESTER", "Weeks 1 – 13", "+0 kcal / day", "Organ Formation (Organogenesis)", [
            "Foetal organs, heart, and neural tube form rapidly.",
            "Extra folate critical to prevent neural tube defects.",
            "Manage nausea, vomiting, and food aversions.",
            "Focus on nutrient density, not extra calories.",
        ]),
        ("SECOND TRIMESTER", "Weeks 14 – 27", "+340 kcal / day", "Maternal Tissue & Foetal Growth", [
            "Blood volume expands and placenta matures.",
            "Higher iron, protein, calcium, and iodine demands.",
            "Start routine iron–folic acid supplementation.",
            "Energy needs increase steadily above baseline.",
        ]),
        ("THIRD TRIMESTER", "Weeks 28 – 40", "+452 kcal / day", "Rapid Weight Gain & Reserves", [
            "Most foetal weight, fat, and iron stores are laid down.",
            "Highest energy and protein demand of pregnancy.",
            "Small, frequent meals help manage heartburn & fullness.",
            "Prepare nutritionally for birth and breastfeeding.",
        ]),
    ]

    cw = 414
    gap = 28
    x0 = 40
    for i, (hdr, wks, kcal, focus, bullets) in enumerate(cols):
        x1 = x0 + i * (cw + gap)
        x2 = x1 + cw
        rbox(d, (x1, 30, x2, 434), radius=10, fill=WHITE, outline=BORDER, width=1.8)
        h_fill = TINT_WARM if i == 2 else (TINT_BLUE if i == 1 else TINT)
        d.rounded_rectangle([x1 * S, 30 * S, x2 * S, 108 * S], radius=10 * S, fill=h_fill, outline=BORDER, width=int(1.8 * S))
        d.rectangle([(x1 + 2) * S, 92 * S, (x2 - 2) * S, 108 * S], fill=h_fill)
        d.line([(x1 * S, 108 * S), (x2 * S, 108 * S)], fill=LIGHT, width=int(1.6 * S))
        center_block(d, (x1 + x2) / 2, 69, [(hdr, fnt(18, True), INK), (wks, fnt(14, False), MUTED)], gap=3)

        # Big kcal callout pill
        rbox(d, (x1 + 52, 126, x2 - 52, 184), radius=8, fill=TINT, outline=GOLD, width=2.4)
        center_block(d, (x1 + x2) / 2, 155, [(kcal, fnt(23, True), INK)], gap=0)
        d.text(((x1 + 20) * S, 200 * S), focus, font=fnt(15, True), fill=NAVY)
        d.line([(x1 + 20) * S, 228 * S, (x2 - 20) * S, 228 * S], fill=LIGHT, width=2 * S)

        y = 244 * S
        bf = fnt(14, False)
        for b in bullets:
            for idx, ln in enumerate(wrap(d, "• " + b, bf, (cw - 40) * S)):
                d.text(((x1 + 20) * S, y), ln if idx == 0 else "  " + ln, font=bf, fill=SLATE)
                y += bf.size + 4 * S
            y += 6 * S

        if i < 2:
            arrow(d, (x2 + 2, 232), (x2 + gap - 2, 232), color=INK, width=3.5, head=11)

    center_block(d, w / 2, 452, [("Extra energy figures reflect Institute of Medicine (2005) singleton pregnancy guidance above non-pregnant baseline.", fnt(12.5, False), MUTED)], gap=0)
    save_img(img, "fig4_1_pregnancy_trimesters.png", w, h)


# ---------------------------------------------------------------------------
# 5. Complementary Feeding Ladder (6–24 Months)
# ---------------------------------------------------------------------------
def fig_complementary_ladder():
    w, h = 1380, 500
    img, d = canvas(w, h)

    # Bottom banner: Continued Breastfeeding throughout 6–24+ months (clean light tint)
    rbox(d, (40, 392, 1340, 456), radius=8, fill=TINT_BLUE, outline=BORDER, width=1.8)
    d.line([(40 * S, 392 * S), (1340 * S, 392 * S)], fill=GOLD, width=4 * S)
    center_block(d, 690, 424, [("CONTINUED BREASTFEEDING ON DEMAND THROUGHOUT 6–24 MONTHS AND BEYOND", fnt(18, True), INK)], gap=0)

    stages = [
        ("6 – 8 MONTHS", "Start Gradually", 232, [
            "Frequency: 2–3 meals / day (plus 1–2 snacks as needed).",
            "Amount: Start with 2–3 tbsp, increase to ½ cup (250 mL).",
            "Texture: Thick porridge, well-mashed & pureed foods.",
        ], TINT),
        ("9 – 11 MONTHS", "Build Variety", 162, [
            "Frequency: 3–4 meals / day + 1–2 nutritious snacks.",
            "Amount: About ½ cup (250 mL) per meal.",
            "Texture: Finely chopped, mashed, and safe finger foods.",
        ], WHITE),
        ("12 – 23 MONTHS", "Family Meals", 92, [
            "Frequency: 3–4 meals / day + 1–2 nutritious snacks.",
            "Amount: ¾ to 1 full cup (250 mL) per meal.",
            "Texture: Chopped family foods (soft, safe, nutrient-dense).",
        ], WHITE),
    ]

    cw = 408
    gap = 28
    x0 = 40
    for i, (age, tag, top_y, items, fill_c) in enumerate(stages):
        x1 = x0 + i * (cw + gap)
        x2 = x1 + cw
        draw_card(d, (x1, top_y, x2, 372), f"{age}  ·  {tag}", items, fill=WHITE, hdr_fill=TINT_BLUE if i == 1 else (TINT_WARM if i == 2 else TINT), t_size=15.5, b_size=13.5)
        if i < 2:
            arrow(d, (x2 + 2, top_y + 52), (x2 + gap - 2, top_y + 18), color=INK, width=3.2, head=11)

    # Top-left caption note
    d.text((40 * S, 24 * S), "WHO / KENYA IYCF COMPLEMENTARY FEEDING PROGRESSION", font=fnt(19, True), fill=INK)
    d.text((40 * S, 54 * S), "Keep feeds timely, adequate, safe (hygienic), and responsive — add animal-source foods, legumes, fruits & vegetables daily.", font=fnt(14, False), fill=MUTED)

    save_img(img, "fig7_1_complementary_ladder.png", w, h)


# ---------------------------------------------------------------------------
# 6. Ageing & Malnutrition Vulnerability Pathway (Topic 12)
# ---------------------------------------------------------------------------
def fig_ageing_pathway():
    w, h = 1380, 310
    img, d = canvas(w, h)

    cols = [
        ("1. AGEING CHANGES", [
            "Reduced taste, smell & thirst.",
            "Poor dentition / dry mouth.",
            "Lower gastric acid (B12 risk).",
            "Loss of lean muscle mass.",
        ], TINT),
        ("2. INTAKE & ACCESS", [
            "Anorexia & smaller meals.",
            "Chewing/swallowing difficulty.",
            "Chronic illness & medicines.",
            "Loneliness or fixed income.",
        ], WHITE),
        ("3. CLINICAL RISKS", [
            "Sarcopenia, frailty & falls.",
            "Dehydration & constipation.",
            "Osteoporosis & fractures.",
            "Poor immunity & slow healing.",
        ], WHITE),
        ("4. NUTRITION CARE", [
            "Small nutrient-dense meals.",
            "Adequate protein & fluids.",
            "Calcium, vitamin D & B12.",
            "Soft textures & social meals.",
        ], TINT_BLUE),
    ]

    cw = 304
    gap = 28
    x0 = 40
    for i, (title, bullets, hfill) in enumerate(cols):
        x1 = x0 + i * (cw + gap)
        x2 = x1 + cw
        draw_card(d, (x1, 30, x2, 246), title, bullets, fill=WHITE, hdr_fill=hfill, t_size=15.5, b_size=14)
        if i < 3:
            arrow(d, (x2 + 2, 138), (x2 + gap - 2, 138), color=INK, width=3.5, head=11)

    center_block(d, w / 2, 280, [("Early screening for weight loss, hydration, dentition, and medication side effects prevents frailty in older adults.", fnt(13, False), MUTED)], gap=0)
    save_img(img, "fig12_1_ageing_pathway.png", w, h)


if __name__ == "__main__":
    fig_first_1000_days()
    fig_unicef_framework()
    fig_intergenerational_cycle()
    fig_pregnancy_trimesters()
    fig_complementary_ladder()
    fig_ageing_pathway()
