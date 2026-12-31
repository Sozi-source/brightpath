"""Generate 3 crisp, print-friendly BrightPath diagrams for KNEC 42.3.0 Nutrition Assessment and Surveillance."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\nas")
OUT.mkdir(parents=True, exist_ok=True)

INK = "#0F172A"
NAVY = "#092B68"
SLATE = "#334155"
BORDER = "#64748B"
LIGHT = "#CBD5E1"
TINT = "#F1F5F9"
TINT_BLUE = "#EFF6FF"
TINT_WARM = "#FFFBEB"
TINT_RED = "#FEF2F2"
TINT_GREEN = "#ECFDF5"
RED = "#B91C1C"
GREEN = "#15803D"
ACCENT = "#B45309"
GOLD = "#D97706"
WHITE = "#FFFFFF"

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


def box(draw, x, y, w, h, title, body="", fill=TINT, outline=NAVY, title_col=NAVY, r=10, title_sz=15, body_sz=13):
    draw.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], radius=r * S, fill=fill, outline=outline, width=2 * S)
    tf = fnt(title_sz, True)
    bf = fnt(body_sz, False)
    pad = 12
    tlines = wrap(draw, title, tf, (w - 2 * pad) * S)
    cy = y + 12
    for ln in tlines:
        tw = draw.textlength(ln, font=tf)
        draw.text((x * S + (w * S - tw) / 2, cy * S), ln, font=tf, fill=title_col)
        cy += title_sz + 5
    if body:
        cy += 4
        blines = wrap(draw, body, bf, (w - 2 * pad) * S)
        for ln in blines:
            bw = draw.textlength(ln, font=bf)
            draw.text((x * S + (w * S - bw) / 2, cy * S), ln, font=bf, fill=SLATE)
            cy += body_sz + 5


def arrow(draw, x1, y1, x2, y2, color=NAVY, width=2.5):
    draw.line([(x1 * S, y1 * S), (x2 * S, y2 * S)], fill=color, width=int(width * S))
    ang = math.atan2(y2 - y1, x2 - x1)
    ah = 10 * S
    a1 = ang + math.pi * 0.82
    a2 = ang - math.pi * 0.82
    p1 = (x2 * S + ah * math.cos(a1), y2 * S + ah * math.sin(a1))
    p2 = (x2 * S + ah * math.cos(a2), y2 * S + ah * math.sin(a2))
    draw.polygon([(x2 * S, y2 * S), p1, p2], fill=color)


def draw_title(draw, w, title, subtitle):
    tf = fnt(20, True)
    sf = fnt(13, False)
    tw = draw.textlength(title, font=tf)
    sw = draw.textlength(subtitle, font=sf)
    draw.text(((w * S - tw) / 2, 16 * S), title, font=tf, fill=NAVY)
    draw.text(((w * S - sw) / 2, 46 * S), subtitle, font=sf, fill=SLATE)
    draw.line([(40 * S, 70 * S), ((w - 40) * S, 70 * S)], fill=LIGHT, width=2 * S)


def _sketch_line(draw, x1, y1, x2, y2, color=INK, width=2.4, seed=1):
    """Draw a clean subtle hand-sketched line segment with slight organic pen character."""
    dist = math.hypot(x2 - x1, y2 - y1)
    steps = max(4, int(dist / 18))
    dx, dy = x2 - x1, y2 - y1
    nx, ny = (-dy / dist, dx / dist) if dist > 1e-6 else (0.0, 0.0)
    pts = []
    for i in range(steps + 1):
        t = i / steps
        jitter = 0.0 if (i == 0 or i == steps) else 0.75 * math.sin(seed * 3.1 + i * 1.7)
        pts.append(((x1 + dx * t + nx * jitter) * S, (y1 + dy * t + ny * jitter) * S))
    draw.line(pts, fill=color, width=int(width * S))


def sketch_box(draw, x, y, w, h, title, sub="", fill=WHITE, outline=INK, title_col=INK, title_sz=17, sub_sz=13, seed=1):
    """Minimalist hand-sketched rectangular node with crisp drop shadow and clear centered label."""
    # Subtle sketchy offset shadow
    draw.rectangle([(x + 4) * S, (y + 4) * S, (x + w + 4) * S, (y + h + 4) * S], fill="#E2E8F0")
    draw.rectangle([x * S, y * S, (x + w) * S, (y + h) * S], fill=fill)
    # Sketchy double-pass ink outline
    _sketch_line(draw, x, y, x + w, y, outline, 2.5, seed)
    _sketch_line(draw, x + w, y, x + w, y + h, outline, 2.5, seed + 2)
    _sketch_line(draw, x + w, y + h, x, y + h, outline, 2.5, seed + 4)
    _sketch_line(draw, x, y + h, x, y, outline, 2.5, seed + 6)

    tf = fnt(title_sz, True)
    sf = fnt(sub_sz, False)
    pad = 14
    tlines = wrap(draw, title, tf, (w - 2 * pad) * S)
    slines = wrap(draw, sub, sf, (w - 2 * pad) * S) if sub else []
    total_h = len(tlines) * (title_sz + 5) + (6 + len(slines) * (sub_sz + 4) if slines else 0)
    cy = y + (h - total_h) / 2
    for ln in tlines:
        tw = draw.textlength(ln, font=tf)
        draw.text((x * S + (w * S - tw) / 2, cy * S), ln, font=tf, fill=title_col)
        cy += title_sz + 5
    if slines:
        cy += 4
        for ln in slines:
            sw = draw.textlength(ln, font=sf)
            draw.text((x * S + (w * S - sw) / 2, cy * S), ln, font=sf, fill=SLATE)
            cy += sub_sz + 4


def sketch_arrow(draw, x1, y1, x2, y2, color=INK, width=3.0, seed=1):
    """Crisp minimalist hand-sketched arrow with large unmistakable arrowhead."""
    _sketch_line(draw, x1, y1, x2, y2, color, width, seed)
    ang = math.atan2(y2 - y1, x2 - x1)
    ah = 14 * S
    a1 = ang + math.pi * 0.80
    a2 = ang - math.pi * 0.80
    p1 = (x2 * S + ah * math.cos(a1), y2 * S + ah * math.sin(a1))
    p2 = (x2 * S + ah * math.cos(a2), y2 * S + ah * math.sin(a2))
    draw.polygon([(x2 * S, y2 * S), p1, p2], fill=color)


def build_fig1():
    """High-contrast, mobile-legible UNICEF Conceptual Framework of Malnutrition."""
    W, H = 1140, 880
    img, d = canvas(W, H)

    tf_hdr = fnt(23, True)
    sf_hdr = fnt(14, False)
    htitle = "UNICEF Conceptual Framework of Malnutrition"
    hsub = "Four-tier causal hierarchy: Basic -> Underlying -> Immediate -> Malnutrition"
    d.text(((W * S - d.textlength(htitle, font=tf_hdr)) / 2, 16 * S), htitle, font=tf_hdr, fill=NAVY)
    d.text(((W * S - d.textlength(hsub, font=sf_hdr)) / 2, 48 * S), hsub, font=sf_hdr, fill=SLATE)
    d.line([(36 * S, 74 * S), ((W - 36) * S, 74 * S)], fill=LIGHT, width=2 * S)

    def tier_pill(x: float, y: float, label: str, bg: str) -> None:
        pf = fnt(12, True)
        tw = d.textlength(label, font=pf) / S
        pw = tw + 24
        d.rounded_rectangle([x * S, y * S, (x + pw) * S, (y + 24) * S], radius=6 * S, fill=bg)
        d.text(((x + 12) * S, (y + 4) * S), label, font=pf, fill=WHITE)

    def bold_card(
        x: float,
        y: float,
        w: float,
        h: float,
        title: str,
        body: str,
        fill: str,
        outline: str,
        title_col: str,
        title_sz: int = 19,
        body_sz: int = 14,
    ) -> None:
        d.rounded_rectangle(
            [x * S, y * S, (x + w) * S, (y + h) * S],
            radius=12 * S,
            fill=fill,
            outline=outline,
            width=3 * S,
        )
        tf = fnt(title_sz, True)
        bf = fnt(body_sz, False)
        pad = 16
        tlines = wrap(draw=d, text=title, font=tf, max_w=(w - 2 * pad) * S)
        blines = wrap(draw=d, text=body, font=bf, max_w=(w - 2 * pad) * S) if body else []
        total_h = len(tlines) * (title_sz + 5) + (6 + len(blines) * (body_sz + 5) if blines else 0)
        cy = y + max(10, (h - total_h) / 2)
        for ln in tlines:
            lw = d.textlength(ln, font=tf)
            d.text((x * S + (w * S - lw) / 2, cy * S), ln, font=tf, fill=title_col)
            cy += title_sz + 5
        if blines:
            cy += 6
            for ln in blines:
                lw = d.textlength(ln, font=bf)
                d.text((x * S + (w * S - lw) / 2, cy * S), ln, font=bf, fill=INK)
                cy += body_sz + 5

    # Tier 1: Outcome / Manifestation
    tier_pill(48, 86, "TIER 1 · OUTCOME", RED)
    bold_card(
        40, 114, 1060, 92,
        "MALNUTRITION, MORBIDITY & MORTALITY",
        "Wasting, stunting, underweight & micronutrient deficiencies (Short & long-term consequences)",
        fill="#FEE2E2", outline=RED, title_col=RED, title_sz=21, body_sz=15,
    )

    # Upward arrows Immediate -> Outcome (placed right of Tier 2 pill)
    arrow(d, 405, 272, 465, 210, RED, 4.0)
    arrow(d, 866, 272, 740, 210, RED, 4.0)

    # Tier 2: Immediate Causes (Individual)
    tier_pill(48, 244, "TIER 2 · IMMEDIATE CAUSES (INDIVIDUAL LEVEL)", ACCENT)
    bold_card(
        40, 272, 468, 112,
        "Inadequate Dietary Intake",
        "Insufficient energy, protein, micronutrients & meal frequency",
        fill="#FEF3C7", outline=ACCENT, title_col="#92400E", title_sz=19, body_sz=14,
    )
    bold_card(
        632, 272, 468, 112,
        "Infectious Disease",
        "Diarrhoea, malaria, measles, ARI & intestinal parasites",
        fill="#FEF3C7", outline=ACCENT, title_col="#92400E", title_sz=19, body_sz=14,
    )

    # Bidirectional Synergistic Cycle arrows + badge
    arrow(d, 512, 312, 628, 312, ACCENT, 3.5)
    arrow(d, 628, 348, 512, 348, ACCENT, 3.5)
    cf = fnt(11, True)
    clbl = "CYCLE"
    cw = d.textlength(clbl, font=cf)
    d.rounded_rectangle([540 * S, 318 * S, 600 * S, 341 * S], radius=5 * S, fill=WHITE, outline=ACCENT, width=2 * S)
    d.text((570 * S - cw / 2, 322 * S), clbl, font=cf, fill="#92400E")

    # Upward arrows Underlying -> Immediate (routed cleanly inside box edges, right of Tier 3 pill)
    arrow(d, 358, 468, 358, 388, NAVY, 3.6)
    arrow(d, 495, 468, 435, 388, NAVY, 3.6)
    arrow(d, 645, 468, 725, 388, NAVY, 3.6)
    arrow(d, 932, 468, 895, 388, NAVY, 3.6)

    # Tier 3: Underlying Causes (Household & Community)
    tier_pill(48, 440, "TIER 3 · UNDERLYING CAUSES (HOUSEHOLD)", NAVY)
    bold_card(
        40, 468, 336, 134,
        "Household Food Insecurity",
        "Low production, poverty, poor access & food-price shocks",
        fill="#DBEAFE", outline=NAVY, title_col=NAVY, title_sz=18, body_sz=14,
    )
    bold_card(
        402, 468, 336, 134,
        "Inadequate Care & Feeding",
        "Suboptimal breastfeeding, weaning, hygiene & caregiver workload",
        fill="#DBEAFE", outline=NAVY, title_col=NAVY, title_sz=18, body_sz=14,
    )
    bold_card(
        764, 468, 336, 134,
        "Poor Health & Environment",
        "Unsafe water, poor sanitation (WASH) & weak clinic access",
        fill="#DBEAFE", outline=NAVY, title_col=NAVY, title_sz=18, body_sz=14,
    )

    # Upward arrows Basic -> Underlying (routed cleanly right of Tier 4 pill)
    arrow(d, 354, 678, 354, 606, SLATE, 3.6)
    arrow(d, 570, 678, 570, 606, SLATE, 3.6)
    arrow(d, 932, 678, 932, 606, SLATE, 3.6)

    # Tier 4: Basic Causes (Societal & Structural)
    tier_pill(48, 650, "TIER 4 · BASIC CAUSES (SOCIETAL & STRUCTURAL)", "#1E293B")
    bold_card(
        40, 678, 1060, 82,
        "Resource Control & Education (Human, Economic & Organizational)",
        "Intra-household income authority, literacy, extension & nutrition governance",
        fill="#E2E8F0", outline=SLATE, title_col=INK, title_sz=18, body_sz=14,
    )
    arrow(d, 570, 774, 570, 762, SLATE, 3.2)
    bold_card(
        40, 774, 1060, 82,
        "Potential Resources | Political, Economic, Cultural & Climate Context",
        "National policies, agricultural markets, climate droughts/floods & cultural norms",
        fill="#CBD5E1", outline=SLATE, title_col=INK, title_sz=18, body_sz=14,
    )

    save_img(img, "fig1_1_unicef_malnutrition.png", W, H)


def build_fig2():
    """WHO Anthropometric Z-Score Distribution & Acute Malnutrition Cut-Offs."""
    W, H = 1360, 560
    img, d = canvas(W, H)
    draw_title(d, W, "WHO Growth Standard Z-Score Distribution & Child Acute Malnutrition Cut-Offs",
               "Comparing population SD boundaries (Z-scores) with field MUAC triage thresholds (6-59 months)")

    px, py, pw, ph = 50, 92, 820, 420
    d.rounded_rectangle([px * S, py * S, (px + pw) * S, (py + ph) * S], radius=12 * S, fill=TINT, outline=LIGHT, width=2 * S)
    hf = fnt(15, True)
    d.text(((px + 20) * S, (py + 14) * S), "WHO 2006 Child Growth Standard (Weight-for-Height / Height-for-Age Z-Score)", font=hf, fill=NAVY)

    cx = px + pw * 0.50
    base_y = py + 290
    sigma_px = 95
    amp = 175
    pts = []
    for k in range(-38, 39):
        z = k / 10.0
        x = cx + z * sigma_px
        y = base_y - amp * math.exp(-0.5 * z * z)
        pts.append((x * S, y * S))

    def shade_band(z_lo, z_hi, col):
        bpts = []
        steps = 30
        for i in range(steps + 1):
            z = z_lo + (z_hi - z_lo) * i / steps
            x = cx + z * sigma_px
            y = base_y - amp * math.exp(-0.5 * z * z)
            bpts.append((x * S, y * S))
        bpts.append(((cx + z_hi * sigma_px) * S, base_y * S))
        bpts.append(((cx + z_lo * sigma_px) * S, base_y * S))
        d.polygon(bpts, fill=col)

    shade_band(-3.8, -3.0, "#FCA5A5")
    shade_band(-3.0, -2.0, "#FCD34D")
    shade_band(-2.0, 2.0, "#BBF7D0")
    shade_band(2.0, 3.8, "#FDE68A")

    d.line(pts, fill=NAVY, width=3 * S)
    d.line([((px + 30) * S, base_y * S), ((px + pw - 30) * S, base_y * S)], fill=INK, width=2 * S)

    sf = fnt(12, True)
    rf = fnt(11, False)
    for z in [-3, -2, -1, 0, 1, 2, 3]:
        tx = cx + z * sigma_px
        d.line([(tx * S, (base_y - 6) * S), (tx * S, (base_y + 8) * S)], fill=INK, width=2 * S)
        lbl = f"{z:+d} SD" if z != 0 else "0 (Median)"
        lw = d.textlength(lbl, font=sf)
        d.text((tx * S - lw / 2, (base_y + 12) * S), lbl, font=sf, fill=INK)

    d.text(((cx - 3.65 * sigma_px) * S, (py + 215) * S), "Severe\n(< -3 SD)", font=sf, fill=RED)
    d.text(((cx - 2.75 * sigma_px) * S, (py + 155) * S), "Moderate\n(-3 to < -2 SD)", font=sf, fill=ACCENT)
    nw = d.textlength("Normal Range (-2 SD to +2 SD: ~95% of Reference Population)", font=sf)
    d.text((cx * S - nw / 2, (py + 88) * S), "Normal Range (-2 SD to +2 SD: ~95% of Reference Population)", font=sf, fill=GREEN)
    d.text(((cx + 2.25 * sigma_px) * S, (py + 195) * S), "Overweight\n(> +2 SD)", font=sf, fill=ACCENT)

    note = "WHO Threshold Rule: WHZ < -3 SD or bilateral pitting oedema indicates Severe Acute Malnutrition (SAM); -3 <= WHZ < -2 SD indicates MAM."
    for idx, ln in enumerate(wrap(d, note, rf, pw - 40)):
        d.text(((px + 20) * S, (base_y + 52 + idx * 18) * S), ln, font=rf, fill=SLATE)

    rx, ry, rw, rh = 900, 92, 410, 420
    d.rounded_rectangle([rx * S, ry * S, (rx + rw) * S, (ry + rh) * S], radius=12 * S, fill=WHITE, outline=NAVY, width=2 * S)
    d.text(((rx + 18) * S, (ry + 14) * S), "Field MUAC Triage (6-59 Months)", font=hf, fill=NAVY)

    box(d, rx + 20, ry + 54, rw - 40, 104, "RED: < 11.5 cm (SAM)",
        "High mortality risk. Check bilateral oedema and appetite; admit to OTP or Inpatient SC.",
        fill=TINT_RED, outline=RED, title_col=RED, title_sz=14, body_sz=12)
    box(d, rx + 20, ry + 170, rw - 40, 108, "YELLOW: 11.5-12.4 cm (MAM)",
        "Moderate acute malnutrition. Admit to Supplementary Feeding (TSFP) and nutrition counselling.",
        fill=TINT_WARM, outline=ACCENT, title_col=ACCENT, title_sz=14, body_sz=12)
    box(d, rx + 20, ry + 290, rw - 40, 108, "GREEN: >= 12.5 cm (Normal)",
        "Well-nourished by MUAC. Continue routine GMP, IYCF counselling, and vitamin A schedule.",
        fill=TINT_GREEN, outline=GREEN, title_col=GREEN, title_sz=14, body_sz=12)

    save_img(img, "fig3_1_anthro_cutoffs.png", W, H)


def build_fig3():
    """WHO / FAO Four-Stage Nutrition Surveillance Process."""
    W, H = 1360, 500
    img, d = canvas(W, H)
    draw_title(d, W, "Nutrition Surveillance: Four-Stage Information-to-Action Process",
               "WHO / FAO operational cycle converting raw data into timely public health decisions")

    steps = [
        ("1. Data Collection", "Clinics (GMP), sentinel sites, surveys, market prices & climate alerts (Raw Data)", TINT_BLUE, NAVY),
        ("2. Data Processing", "Cleaning, collation, standard case definitions & plausibility checks (Organized Data)", TINT, SLATE),
        ("3. Analysis & Interpretation", "Trend mapping, seasonal context & threshold screening (Information)", TINT_WARM, ACCENT),
        ("4. Decision & Action", "Policy, targeted OTP/SFP feeding, food aid & Ministry response (Knowledge)", TINT_GREEN, GREEN),
    ]

    bw, bh = 280, 190
    gap = 46
    start_x = 51
    top_y = 115

    for idx, (st, bd, fl, ol) in enumerate(steps):
        x = start_x + idx * (bw + gap)
        box(d, x, top_y, bw, bh, st, bd, fill=fl, outline=ol, title_col=ol, title_sz=15, body_sz=13)
        if idx < len(steps) - 1:
            arrow(d, x + bw, top_y + bh / 2, x + bw + gap, top_y + bh / 2, NAVY, 2.5)

    fy = 355
    x_start = start_x + 3 * (bw + gap) + bw / 2
    x_end = start_x + bw / 2
    d.line([(x_start * S, (top_y + bh) * S), (x_start * S, fy * S), (x_end * S, fy * S)], fill=GOLD, width=3 * S)
    arrow(d, x_end, fy, x_end, top_y + bh + 2, GOLD, 3)

    ff = fnt(13, True)
    flbl = "Continuous Feedback Loop (Triple-A Cycle): Information without timely action is ineffective."
    fw = d.textlength(flbl, font=ff)
    d.rounded_rectangle([(W * S - fw) / 2 - 18 * S, (fy - 16) * S, (W * S + fw) / 2 + 18 * S, (fy + 18) * S],
                        radius=8 * S, fill=TINT_WARM, outline=GOLD, width=2 * S)
    d.text(((W * S - fw) / 2, (fy - 9) * S), flbl, font=ff, fill=ACCENT)

    save_img(img, "fig7_1_surveillance_cycle.png", W, H)


def build_fig2_growth_trends():
    """Child Growth Monitoring Weight Trend Curves."""
    W, H = 1360, 500
    img, d = canvas(W, H)
    draw_title(d, W, "Child Growth Monitoring: Interpreting Weight Trend Curves",
               "Direction of weight change over monthly clinic visits determines nutritional action")

    panels = [
        ("Trend 1: Good Trend (Weight Gain)", "Child progressing well; continue routine GMP and counselling.", GREEN, TINT_GREEN, [2, 3, 4, 5, 6, 7, 8], 1.0, 9.0, 1.0),
        ("Trend 2: Danger Trend (Static Weight)", "Constant weight; investigate IYCF, hygiene, and infection.", ACCENT, TINT_WARM, [4, 4, 4, 4, 4, 4, 4], 0.0, 5.0, 1.0),
        ("Trend 3: Very Dangerous (Weight Loss)", "Child may be ill; initiate urgent clinical & nutrition action.", RED, TINT_RED, [7, 6, 5, 4, 3, 2, 1], 0.0, 8.0, 1.0),
    ]

    pw, ph = 408, 336
    gap = 28
    start_x = 40
    top_y = 90

    tf = fnt(14, True)
    bf = fnt(11, False)
    axf = fnt(10, True)

    for idx, (ptitle, psub, col, fill, ys, y_min, y_max, y_step) in enumerate(panels):
        px = start_x + idx * (pw + gap)
        d.rounded_rectangle([px * S, top_y * S, (px + pw) * S, (top_y + ph) * S],
                            radius=12 * S, fill=fill, outline=col, width=2 * S)
        tw = d.textlength(ptitle, font=tf)
        d.text((px * S + (pw * S - tw) / 2, (top_y + 12) * S), ptitle, font=tf, fill=col)

        # Plot area inside card
        gx0, gy0 = px + 54, top_y + 46
        gw, gh = pw - 78, 206
        gx1, gy1 = gx0 + gw, gy0 + gh
        d.rectangle([gx0 * S, gy0 * S, gx1 * S, gy1 * S], fill=WHITE, outline=BORDER, width=1 * S)

        # Horizontal gridlines + Y ticks
        yv = y_min
        while yv <= y_max + 1e-6:
            py_val = gy1 - ((yv - y_min) / (y_max - y_min)) * gh
            d.line([(gx0 * S, py_val * S), (gx1 * S, py_val * S)], fill=LIGHT, width=1 * S)
            ylbl = f"{int(yv)}" if abs(yv - round(yv)) < 1e-6 else f"{yv:.1f}"
            yw = d.textlength(ylbl, font=axf)
            d.text(((gx0 - 8) * S - yw, (py_val - 6) * S), ylbl, font=axf, fill=SLATE)
            yv += y_step

        # Axis titles
        d.text(((px + 12) * S, (gy0 + gh / 2 - 14) * S), "Wt\n(kg)", font=axf, fill=SLATE)
        xlbl = "Time (Months)"
        xw = d.textlength(xlbl, font=axf)
        d.text(((gx0 + gx1) * S / 2 - xw / 2, (gy1 + 20) * S), xlbl, font=axf, fill=SLATE)

        # Data points + line (Months 1..7)
        pts = []
        for m_i, wv in enumerate(ys):
            mx = gx0 + 22 + m_i * ((gw - 44) / 6.0)
            my = gy1 - ((wv - y_min) / (y_max - y_min)) * gh
            pts.append((mx * S, my * S))
            mlbl = str(m_i + 1)
            mw = d.textlength(mlbl, font=axf)
            d.line([(mx * S, gy1 * S), (mx * S, (gy1 + 4) * S)], fill=BORDER, width=1 * S)
            d.text((mx * S - mw / 2, (gy1 + 6) * S), mlbl, font=axf, fill=SLATE)

        d.line(pts, fill=col, width=3 * S)
        for cx_p, cy_p in pts:
            r = 4.5 * S
            d.ellipse([cx_p - r, cy_p - r, cx_p + r, cy_p + r], fill=col, outline=WHITE, width=1 * S)

        # Footer caption inside card
        slines = wrap(d, psub, bf, (pw - 28) * S)
        cy = top_y + 294
        for ln in slines[:2]:
            sw = d.textlength(ln, font=bf)
            d.text((px * S + (pw * S - sw) / 2, cy * S), ln, font=bf, fill=INK)
            cy += 16

    fy = 456
    ff = fnt(12, True)
    flbl = "Clinical Rule: A child born with low birth weight below the lower reference line who gains weight steadily shows a GOOD growth trend."
    fw = d.textlength(flbl, font=ff)
    d.rounded_rectangle([(W * S - fw) / 2 - 18 * S, (fy - 14) * S, (W * S + fw) / 2 + 18 * S, (fy + 18) * S],
                        radius=8 * S, fill=TINT_BLUE, outline=NAVY, width=2 * S)
    d.text(((W * S - fw) / 2, (fy - 8) * S), flbl, font=ff, fill=NAVY)

    save_img(img, "fig2_1_growth_trends.png", W, H)


if __name__ == "__main__":
    build_fig1()
    build_fig2()
    build_fig3()
    build_fig2_growth_trends()
