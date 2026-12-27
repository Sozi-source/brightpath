"""Generate 2 crisp, print-friendly BrightPath diagrams for KNEC 19.1.0 Legal Aspects of Nutrition and Dietetics."""

from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\legal")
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


def box(draw, x, y, w, h, title, body="", fill=TINT, outline=NAVY, title_col=NAVY, r=10, title_sz=15, body_sz=12):
    draw.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], radius=r * S, fill=fill, outline=outline, width=2 * S)
    tf = fnt(title_sz, True)
    bf = fnt(body_sz, False)
    pad = 12
    tlines = wrap(draw, title, tf, (w - 2 * pad) * S)
    cy = y + 10
    for ln in tlines:
        tw = draw.textlength(ln, font=tf)
        draw.text((x * S + (w * S - tw) / 2, cy * S), ln, font=tf, fill=title_col)
        cy += title_sz + 4
    if body:
        cy += 3
        blines = wrap(draw, body, bf, (w - 2 * pad) * S)
        for ln in blines:
            bw = draw.textlength(ln, font=bf)
            draw.text((x * S + (w * S - bw) / 2, cy * S), ln, font=bf, fill=SLATE)
            cy += body_sz + 4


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


def build_fig0():
    """Hierarchy Flowchart of Sources of Kenyan Law (Art. 2 & Judicature Act Cap 8)."""
    W, H = 1360, 560
    img, d = canvas(W, H)
    draw_title(d, W, "Hierarchy of Sources of Kenyan Law (Constitution 2010 & Judicature Act Cap 8)",
               "Descending order of legal validity governing clinical practice, food standards, and commercial disputes")

    box(d, 360, 88, 640, 74, "1. Constitution of Kenya 2010 (Supreme Law - Art. 2)",
        "Highest legal norm; binds all persons and State organs. Any inconsistent statute, by-law, or custom is void.",
        fill=TINT_RED, outline=RED, title_col=RED, title_sz=15, body_sz=12)

    box(d, 80, 196, 560, 88, "2. Acts of Parliament & County Legislation",
        "Written statutes (Cap 242, Cap 254, KNDI Act 2007, OSHA 2007, Employment Act) and Delegated Legislation (Regulations, Legal Notices & County Bylaws).",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY, title_sz=14, body_sz=12)
    box(d, 720, 196, 560, 88, "3. Treaties, Conventions & International Law",
        "General rules of international law and ratified treaties form part of Kenyan law (Art. 2(5)-(6)): e.g., Codex Alimentarius, WHO BMS Code, TRIPS.",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY, title_sz=14, body_sz=12)
    arrow(d, 360, 196, 560, 162, RED, 2.5)
    arrow(d, 1000, 196, 800, 162, RED, 2.5)

    box(d, 80, 326, 560, 88, "4. Substance of Common Law, Equity & Case Law",
        "English common law doctrines (Donoghue v Stevenson), principles of equity, and binding judicial precedents where Kenyan statutes are silent.",
        fill=TINT_WARM, outline=ACCENT, title_col=ACCENT, title_sz=14, body_sz=12)
    box(d, 720, 326, 560, 88, "5. Written Applied Laws (Judicature Act Schedules)",
        "Specific retained statutes referenced in the Judicature Act (Cap 8) applied subject to local Kenyan circumstances.",
        fill=TINT, outline=SLATE, title_col=SLATE, title_sz=14, body_sz=12)
    arrow(d, 360, 326, 360, 284, NAVY, 2)
    arrow(d, 1000, 326, 1000, 284, NAVY, 2)

    box(d, 120, 452, 540, 82, "6. African Customary Law (Sec. 3(2) Judicature Act)",
        "Guides civil disputes when not repugnant to justice and morality and consistent with written law.",
        fill=TINT_GREEN, outline=GREEN, title_col=GREEN, title_sz=14, body_sz=12)
    box(d, 700, 452, 540, 82, "7. Islamic Law (Kadhis' Courts - Art. 170)",
        "Applied by Kadhis' Courts on personal status, marriage, divorce, and inheritance where all parties profess Islam.",
        fill=TINT_GREEN, outline=GREEN, title_col=GREEN, title_sz=14, body_sz=12)
    arrow(d, 390, 452, 360, 414, SLATE, 2)
    arrow(d, 970, 452, 1000, 414, SLATE, 2)

    save_img(img, "fig1_1_sources_kenya_law.png", W, H)


def build_fig1():
    """Hierarchy of Kenyan Courts under Constitution of Kenya 2010."""
    W, H = 1360, 580
    img, d = canvas(W, H)
    draw_title(d, W, "Structure and Hierarchy of Kenyan Courts (Constitution 2010, Chapter 10)",
               "Appellate pathway from specialized tribunals and subordinate courts up to the Supreme Court")

    # Tier 1: Supreme Court
    box(d, 380, 90, 600, 82, "Supreme Court of Kenya (Apex Court - Art. 163)",
        "Presidential election petitions, constitutional interpretation appeals from Court of Appeal, and advisory opinions.",
        fill=TINT_RED, outline=RED, title_col=RED, title_sz=15, body_sz=12)

    # Tier 2: Court of Appeal
    box(d, 380, 206, 600, 76, "Court of Appeal (Art. 164)",
        "Hears appeals from the High Court, ELRC, ELC, and tribunals/courts prescribed by Parliament.",
        fill=TINT_WARM, outline=ACCENT, title_col=ACCENT, title_sz=15, body_sz=12)
    arrow(d, 680, 206, 680, 172, RED, 2.5)

    # Tier 3: Superior Courts of Equal Status
    box(d, 60, 322, 400, 94, "High Court (Art. 165)",
        "Unlimited original civil and criminal jurisdiction, Bill of Rights enforcement, judicial review, and appeals from Magistrates' Courts.",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY, title_sz=14, body_sz=12)
    box(d, 480, 322, 400, 94, "Employment & Labour Relations Court",
        "Superior court handling workplace contracts, unfair dismissal, trade unions, and OSHA safety disputes (Art. 162(2)).",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY, title_sz=14, body_sz=12)
    box(d, 900, 322, 400, 94, "Environment & Land Court (ELC)",
        "Superior court hearing environmental compliance, EMCA, public land use, and waste/pollution disputes (Art. 162(2)).",
        fill=TINT_BLUE, outline=NAVY, title_col=NAVY, title_sz=14, body_sz=12)

    arrow(d, 260, 322, 520, 282, ACCENT, 2.5)
    arrow(d, 680, 322, 680, 282, ACCENT, 2.5)
    arrow(d, 1100, 322, 840, 282, ACCENT, 2.5)

    # Tier 4: Subordinate Courts (Art. 169)
    sub = [
        (60, 456, 290, 92, "Magistrates' Courts", "Chief, Senior Principal, Principal, Senior & Resident Magistrates (Cap 242/254 offences).", TINT, SLATE),
        (376, 456, 290, 92, "Kadhis' Courts", "Personal status, marriage, divorce & inheritance where all parties profess Islam.", TINT, SLATE),
        (692, 456, 290, 92, "Courts Martial", "Military service disciplinary offences under the Kenya Defence Forces Act.", TINT, SLATE),
        (1008, 456, 292, 92, "Specialized Tribunals", "KNDI Disciplinary, Rent, Standards & Environmental tribunals subject to High Court appeal.", TINT_GREEN, GREEN),
    ]
    for sx, sy, sw, sh, st, sb, sf, so in sub:
        box(d, sx, sy, sw, sh, st, sb, fill=sf, outline=so, title_col=so, title_sz=14, body_sz=11)
        arrow(d, sx + sw / 2, sy, 260 if sx < 900 else 680, 416, SLATE, 2)

    save_img(img, "fig2_1_kenya_courts_2010.png", W, H)


def build_fig2():
    """Kenyan Food, Health and Nutrition Regulatory Ecosystem."""
    W, H = 1360, 560
    img, d = canvas(W, H)
    draw_title(d, W, "Kenyan Statutory & Licensing Ecosystem for Nutrition and Dietetics",
               "Key Acts of Parliament, regulatory authorities, and compliance duties across clinical and food enterprises")

    # Center Practice Hub
    box(d, 470, 240, 420, 112, "Nutritionist & Food Enterprise Practice",
        "Clinical dietetics, therapeutic feeding, food manufacturing, catering & consultancy operating lawfully in Kenya.",
        fill=TINT_WARM, outline=GOLD, title_col=ACCENT, title_sz=15, body_sz=12)

    satellites = [
        (50, 96, 370, 116, "KNDI (Act No. 18 of 2007)",
         "Registration, annual practising licence, internship supervision, CPD points & professional ethics.",
         TINT_BLUE, NAVY, 235, 212, 470, 268),
        (495, 96, 370, 116, "Public Health & Food Safety (Cap 242 / 254)",
         "County health clearance, food hygiene inspection, food handler medical certificates & adulteration ban.",
         TINT_RED, RED, 680, 212, 680, 240),
        (940, 96, 370, 116, "KEBS (Standards Act Cap 496)",
         "Kenya food standards (KS), Diamond/Standardization Mark, mandatory flour/oil/salt fortification.",
         TINT_GREEN, GREEN, 1125, 212, 890, 268),
        (50, 396, 370, 116, "OSHA 2007 & NEMA (EMCA 1999)",
         "Occupational kitchen safety, fire exits, PPE, effluent treatment & food-processing waste permits.",
         TINT, SLATE, 235, 396, 470, 326),
        (495, 396, 370, 116, "Pharmacy & Poisons Board (Cap 244)",
         "Borderline therapeutic nutrition products, specialized medical formulas & fortified micronutrient claims.",
         TINT_BLUE, NAVY, 680, 396, 680, 352),
        (940, 396, 370, 116, "BRS, County Single Permit & KIPI",
         "Business registration (sole, partnership, Ltd), County trade licence, and KIPI trademarks/patents.",
         TINT, SLATE, 1125, 396, 890, 326),
    ]

    for sx, sy, sw, sh, st, sb, sf, so, ax1, ay1, ax2, ay2 in satellites:
        box(d, sx, sy, sw, sh, st, sb, fill=sf, outline=so, title_col=so, title_sz=14, body_sz=12)
        arrow(d, ax1, ay1, ax2, ay2, so, 2.5)

    save_img(img, "fig8_1_nutrition_regulatory_map.png", W, H)


if __name__ == "__main__":
    build_fig0()
    build_fig1()
    build_fig2()
