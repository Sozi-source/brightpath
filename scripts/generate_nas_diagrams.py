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


def build_fig1():
    """UNICEF Conceptual Framework of Malnutrition."""
    W, H = 1360, 640
    img, d = canvas(W, H)
    draw_title(d, W, "UNICEF Conceptual Framework of Malnutrition", "Hierarchical pathways from basic societal determinants to immediate nutritional outcomes")

    box(d, 410, 86, 540, 88, "Maternal & Child Undernutrition, Morbidity & Mortality",
        "Wasting, stunting, underweight, micronutrient deficiencies & impaired cognition", fill=TINT_RED, outline=RED, title_col=RED, title_sz=15, body_sz=13)

    box(d, 150, 210, 460, 94, "Immediate Cause 1: Inadequate Dietary Intake",
        "Insufficient energy, protein, or micronutrients relative to physiological needs", fill=TINT_WARM, outline=ACCENT, title_col=ACCENT)
    box(d, 750, 210, 460, 94, "Immediate Cause 2: Infectious Disease",
        "Diarrhoea, malaria, measles & ARI driving the malnutrition-infection cycle", fill=TINT_WARM, outline=ACCENT, title_col=ACCENT)
    arrow(d, 380, 210, 560, 174, RED)
    arrow(d, 980, 210, 800, 174, RED)
    arrow(d, 610, 248, 750, 248, ACCENT, 2)
    arrow(d, 750, 264, 610, 264, ACCENT, 2)

    box(d, 55, 344, 396, 110, "Underlying 1: Household Food Insecurity",
        "Insufficient access to adequate, safe, diverse food due to low production, poverty, or shocks", fill=TINT_BLUE, outline=NAVY, title_col=NAVY)
    box(d, 482, 344, 396, 110, "Underlying 2: Inadequate Care & Feeding",
        "Suboptimal breastfeeding, delayed complementary feeding, and heavy maternal workload", fill=TINT_BLUE, outline=NAVY, title_col=NAVY)
    box(d, 909, 344, 396, 110, "Underlying 3: Unhealthy Environment & Health",
        "Unsafe water, poor sanitation, overcrowding, and weak clinic or immunization access", fill=TINT_BLUE, outline=NAVY, title_col=NAVY)

    arrow(d, 253, 344, 330, 304, NAVY)
    arrow(d, 620, 344, 460, 304, NAVY)
    arrow(d, 740, 344, 900, 304, NAVY)
    arrow(d, 1107, 344, 1020, 304, NAVY)

    box(d, 110, 492, 1140, 116, "Basic Causes: Societal, Political, Economic & Resource Context",
        "Potential resources (environment, technology, people) shaped by governance, land tenure, cultural norms, education, and economic equity",
        fill=TINT, outline=SLATE, title_col=INK, title_sz=16, body_sz=14)
    arrow(d, 290, 492, 253, 454, SLATE)
    arrow(d, 680, 492, 680, 454, SLATE)
    arrow(d, 1070, 492, 1107, 454, SLATE)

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
    """Nutrition Surveillance Information-to-Action Cycle."""
    W, H = 1360, 500
    img, d = canvas(W, H)
    draw_title(d, W, "Nutrition Surveillance: Continuous Information-to-Action Cycle",
               "Core operational loop linking community data streams to timely policy and feeding responses")

    steps = [
        ("1. Data Collection", "Health clinics (GMP), sentinel sites, SMART surveys, market prices & climate alerts", TINT_BLUE, NAVY),
        ("2. Collation & QC", "Standardized case definitions, DHIS2 reporting, plausibility & Z-score checks", TINT, SLATE),
        ("3. Analysis & EWS", "Trend mapping, seasonal comparison, IPC & WHO emergency threshold screening", TINT_WARM, ACCENT),
        ("4. Decision & Action", "Targeted feeding (OTP/SFP), food assistance, WASH & Ministry response", TINT_GREEN, GREEN),
        ("5. M&E Feedback", "Track inputs, outputs, coverage & cure rates; refine indicators & targeting", TINT_BLUE, NAVY),
    ]

    bw, bh = 224, 190
    gap = 34
    start_x = 52
    top_y = 115

    for idx, (st, bd, fl, ol) in enumerate(steps):
        x = start_x + idx * (bw + gap)
        box(d, x, top_y, bw, bh, st, bd, fill=fl, outline=ol, title_col=ol, title_sz=15, body_sz=13)
        if idx < len(steps) - 1:
            arrow(d, x + bw, top_y + bh / 2, x + bw + gap, top_y + bh / 2, NAVY, 2.5)

    fy = 355
    x_start = start_x + 4 * (bw + gap) + bw / 2
    x_end = start_x + bw / 2
    d.line([(x_start * S, (top_y + bh) * S), (x_start * S, fy * S), (x_end * S, fy * S)], fill=GOLD, width=3 * S)
    arrow(d, x_end, fy, x_end, top_y + bh + 2, GOLD, 3)

    ff = fnt(13, True)
    flbl = "Continuous Feedback Loop: Information without timely action is ethically and operationally ineffective."
    fw = d.textlength(flbl, font=ff)
    d.rounded_rectangle([(W * S - fw) / 2 - 18 * S, (fy - 16) * S, (W * S + fw) / 2 + 18 * S, (fy + 18) * S],
                        radius=8 * S, fill=TINT_WARM, outline=GOLD, width=2 * S)
    d.text(((W * S - fw) / 2, (fy - 9) * S), flbl, font=ff, fill=ACCENT)

    save_img(img, "fig7_1_surveillance_cycle.png", W, H)


if __name__ == "__main__":
    build_fig1()
    build_fig2()
    build_fig3()
