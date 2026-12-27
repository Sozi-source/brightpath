"""Generate 3 crisp, print-friendly BrightPath diagrams for KNEC 40.3.0 Nutrition in Emergencies."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\nie")
OUT.mkdir(parents=True, exist_ok=True)

INK = "#0F172A"
NAVY = "#092B68"
SLATE = "#334155"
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
    """Disaster & Emergency Nutrition Management Cycle."""
    W, H = 1360, 520
    img, d = canvas(W, H)
    draw_title(d, W, "Disaster Risk Management & Emergency Nutrition Response Cycle",
               "Coordinating pre-crisis preparedness, rapid needs assessment, life-saving nutrition action, and recovery")

    box(d, 440, 92, 480, 118, "1. Preparedness & Early Warning",
        "Contingency stockpiling (RUTF, F-75, F-100), sentinel surveillance, hazard mapping & staff training",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY)
    box(d, 900, 210, 400, 128, "2. Impact & Rapid Assessment",
        "Acute crisis onset (drought, flood, conflict). Rapid MUAC screening, mortality checks, WASH & food security needs",
        fill=TINT_WARM, outline=ACCENT, title_col=ACCENT)
    box(d, 440, 355, 480, 122, "3. Emergency Relief & CMAM Response",
        "General Food Distribution (2,100 kcal/day), Inpatient SC, OTP, TSFP, IYCF-E protection, and micronutrient supplementation",
        fill=TINT_RED, outline=RED, title_col=RED)
    box(d, 60, 210, 400, 128, "4. Recovery & Resilience Building",
        "Livelihood restoration, cash transfers, resilient agriculture, health system handover, and lessons-learned review",
        fill=TINT_GREEN, outline=GREEN, title_col=GREEN)

    # Arrows forming clockwise loop
    arrow(d, 920, 150, 1100, 210, ACCENT, 3)
    arrow(d, 1100, 338, 920, 415, RED, 3)
    arrow(d, 440, 415, 260, 338, GREEN, 3)
    arrow(d, 260, 210, 440, 150, NAVY, 3)

    # Center badge
    box(d, 545, 238, 270, 82, "Coordinated Governance",
        "MoH, NDMA, WFP, UNICEF, NGOs & Community Leaders",
        fill=TINT, outline=GOLD, title_col=NAVY, title_sz=14, body_sz=12)

    save_img(img, "fig1_1_disaster_cycle.png", W, H)


def build_fig2():
    """CMAM / IMAM Four-Component Triage and Referral Pathway."""
    W, H = 1360, 580
    img, d = canvas(W, H)
    draw_title(d, W, "Community-Based Management of Acute Malnutrition (CMAM / IMAM) Pathway",
               "Screening, clinical triage, therapeutic care, and step-down referral across emergency nutrition components")

    # Top bar: Community Outreach & Screening
    box(d, 220, 88, 920, 82, "Component 1: Community Outreach, Active Case Finding & Screening",
        "CHPs & Mother-led MUAC triage (6-59m), bilateral pitting oedema checks, active defaulter tracing & IYCF-E counselling",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY, title_sz=15, body_sz=13)

    # Three clinical triage arms
    box(d, 50, 230, 390, 175, "Component 2: Stabilization Centre (SC)",
        "For SAM with medical complications OR failed appetite test OR grade +++ oedema. Inpatient 24h care: F-75 stabilization then F-100 / RUTF transition.",
        fill=TINT_RED, outline=RED, title_col=RED, title_sz=14, body_sz=12)

    box(d, 485, 230, 390, 175, "Component 3: Outpatient Therapeutic (OTP)",
        "For uncomplicated SAM (MUAC < 11.5 cm or WHZ < -3 SD or +/++ oedema) with good appetite. Weekly take-home RUTF ration & routine antibiotics.",
        fill=TINT_WARM, outline=ACCENT, title_col=ACCENT, title_sz=14, body_sz=12)

    box(d, 920, 230, 390, 175, "Component 4: Supplementary Feeding (TSFP)",
        "For MAM (MUAC 11.5-12.4 cm or WHZ -3 to < -2 SD) without oedema & at-risk PLW. Fortified blended flours (CSB++ / RUSF) & biweekly follow-up.",
        fill=TINT_GREEN, outline=GREEN, title_col=GREEN, title_sz=14, body_sz=12)

    # Arrows from Outreach down to the 3 arms
    arrow(d, 350, 170, 245, 230, RED, 2.5)
    arrow(d, 680, 170, 680, 230, ACCENT, 2.5)
    arrow(d, 1010, 170, 1115, 230, GREEN, 2.5)

    # Step-down / deterioration arrows between clinical components
    arrow(d, 440, 305, 485, 305, GREEN, 2.5)
    arrow(d, 485, 335, 440, 335, RED, 2.5)
    arrow(d, 875, 305, 920, 305, GREEN, 2.5)
    arrow(d, 920, 335, 875, 335, ACCENT, 2.5)

    # Bottom banner: BSFP & GFD prevention foundation
    box(d, 110, 448, 1140, 96, "Population-Wide Prevention: General Food Distribution (GFD) & Blanket Supplementary Feeding (BSFP)",
        "GFD provides baseline 2,100 kcal/person/day when households lose food access; BSFP protects all children 6-23m and PLW in acute hotspots before wasting escalates.",
        fill=TINT, outline=SLATE, title_col=INK, title_sz=14, body_sz=13)

    save_img(img, "fig5_1_cmam_triage.png", W, H)


def build_fig3():
    """SPHERE Humanitarian Nutrition & Performance Benchmarks."""
    W, H = 1360, 440
    img, d = canvas(W, H)
    draw_title(d, W, "SPHERE Humanitarian Minimum Standards & Emergency Thresholds",
               "Reference benchmarks for emergency severity grading, general rations, and CMAM programme quality")

    cards = [
        (50, TINT_RED, RED, "GAM Severity Thresholds (6-59m)",
         "Weight-for-Height < -2 SD and/or Oedema:",
         [
             "- Acceptable: < 5.0% GAM",
             "- Poor (Alert): 5.0% - 9.9% GAM",
             "- Serious: 10.0% - 14.9% GAM",
             "- Critical Emergency: >= 15.0% GAM",
             "- Lower triggers apply if measles or high CMR coexist.",
         ]),
        (480, TINT_BLUE, NAVY, "GFD Planning Ration Standards",
         "Minimum Initial Population Energy Target:",
         [
             "- 2,100 kcal per person per day",
             "- Protein: 10% - 12% of total energy",
             "- Fat: at least 17% of total energy",
             "- Cold climate (< 20 C): +100 kcal per 5 C drop",
             "- Pair with safe water (>= 15 L/person/day) & micronutrients.",
         ]),
        (910, TINT_GREEN, GREEN, "CMAM SPHERE Performance Targets",
         "Programme Exit Outcome Benchmarks:",
         [
             "- Recovered / Cured Rate: > 75%",
             "- Mortality / Death Rate: < 10% (< 3% OTP)",
             "- Defaulter Rate: < 15%",
             "- Mean Weight Gain: >= 8 g/kg/day (SC/OTP)",
             "- Coverage: > 50% rural / > 70% urban or camp.",
         ]),
    ]

    tf = fnt(15, True)
    sf = fnt(13, True)
    bf = fnt(13, False)
    for x, fill, col, title, lead, bullets in cards:
        w, h, y = 400, 305, 95
        d.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], radius=10 * S, fill=fill, outline=col, width=2 * S)
        tw = d.textlength(title, font=tf)
        d.text((x * S + (w * S - tw) / 2, (y + 14) * S), title, font=tf, fill=col)
        d.line([((x + 18) * S, (y + 44) * S), ((x + w - 18) * S, (y + 44) * S)], fill=LIGHT, width=2 * S)
        d.text(((x + 20) * S, (y + 56) * S), lead, font=sf, fill=INK)
        cy = y + 86
        for b in bullets:
            for ln in wrap(d, b, bf, (w - 40) * S):
                d.text(((x + 20) * S, cy * S), ln, font=bf, fill=SLATE)
                cy += 22
            cy += 6

    save_img(img, "fig7_1_sphere_benchmarks.png", W, H)


if __name__ == "__main__":
    build_fig1()
    build_fig2()
    build_fig3()
