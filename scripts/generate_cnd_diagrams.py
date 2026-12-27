"""Generate 7 high-clarity, print-friendly, minimal-color BrightPath diagrams for KNEC 35.3.0 Communicable & NCDs."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\cnd")
OUT.mkdir(parents=True, exist_ok=True)

INK = "#0F172A"
NAVY = "#092B68"
SLATE = "#334155"
MUTED = "#475569"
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


def rbox(draw, xy, radius=10, fill=WHITE, outline=NAVY, width=2.2):
    x1, y1, x2, y2 = [v * S for v in xy]
    draw.rounded_rectangle([x1, y1, x2, y2], radius=radius * S, fill=fill, outline=outline, width=int(width * S))


def draw_card(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float, float, float],
    title: str,
    lines: list[str],
    *,
    hdr_fill: str = TINT,
    outline: str = NAVY,
    fill: str = WHITE,
    t_size: int = 16,
    b_size: int = 14,
    hdr_h: int = 38,
    badge: str | None = None,
) -> None:
    x1, y1, x2, y2 = xy
    rbox(draw, (x1, y1, x2, y2), radius=9, fill=fill, outline=outline, width=2.0)
    draw.rounded_rectangle([x1 * S, y1 * S, x2 * S, (y1 + hdr_h) * S], radius=9 * S, fill=hdr_fill, outline=outline, width=int(2.0 * S))
    draw.rectangle([(x1 + 2) * S, (y1 + hdr_h - 9) * S, (x2 - 2) * S, (y1 + hdr_h) * S], fill=hdr_fill)
    draw.line([x1 * S, (y1 + hdr_h) * S, x2 * S, (y1 + hdr_h) * S], fill=LIGHT, width=int(1.6 * S))

    tf = fnt(t_size, True)
    if badge:
        bf_b = fnt(12, True)
        bw = draw.textlength(badge, font=bf_b) + 16 * S
        bx1, by1 = (x1 + 10) * S, (y1 + 8) * S
        draw.rounded_rectangle([bx1, by1, bx1 + bw, by1 + 22 * S], radius=5 * S, fill=NAVY)
        draw.text((bx1 + 8 * S, by1 + 3 * S), badge, font=bf_b, fill=WHITE)
        draw.text((bx1 + bw + 10 * S, (y1 + 9) * S), title, font=tf, fill=INK)
    else:
        tw = draw.textlength(title, font=tf)
        draw.text((((x1 + x2) / 2) * S - tw / 2, (y1 + 9) * S), title, font=tf, fill=INK)

    bf = fnt(b_size, False)
    max_w = (x2 - x1 - 24) * S
    y = (y1 + hdr_h + 12) * S
    for line in lines:
        for ln in wrap(draw, line, bf, max_w):
            draw.text(((x1 + 12) * S, y), ln, font=bf, fill=SLATE)
            y += bf.size + 4 * S
        y += 4 * S


def center_block(draw, cx, cy, specs, gap=5):
    total_h = sum(fn.size for _, fn, _ in specs) + gap * S * max(0, len(specs) - 1)
    y = cy * S - total_h / 2
    for txt, fn, col in specs:
        tw = draw.textlength(txt, font=fn)
        draw.text((cx * S - tw / 2, y), txt, font=fn, fill=col)
        y += fn.size + gap * S


def arrow(draw, p1, p2, color=NAVY, width=3.5, head=13):
    x1, y1 = p1[0] * S, p1[1] * S
    x2, y2 = p2[0] * S, p2[1] * S
    draw.line([x1, y1, x2, y2], fill=color, width=int(width * S))
    ang = math.atan2(y2 - y1, x2 - x1)
    hs = head * S
    a1 = (x2 - hs * math.cos(ang - 0.45), y2 - hs * math.sin(ang - 0.45))
    a2 = (x2 - hs * math.cos(ang + 0.45), y2 - hs * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), a1, a2], fill=color)


def curved_arrow(draw, cx, cy, rx, ry, deg1, deg2, color=NAVY, width=3.5, head=13):
    pts = []
    steps = 40
    for i in range(steps + 1):
        a = math.radians(deg1 + (deg2 - deg1) * i / steps)
        pts.append((cx * S + rx * S * math.cos(a), cy * S + ry * S * math.sin(a)))
    draw.line(pts, fill=color, width=int(width * S))
    x1, y1 = pts[-2]
    x2, y2 = pts[-1]
    ang = math.atan2(y2 - y1, x2 - x1)
    hs = head * S
    a1 = (x2 - hs * math.cos(ang - 0.45), y2 - hs * math.sin(ang - 0.45))
    a2 = (x2 - hs * math.cos(ang + 0.45), y2 - hs * math.sin(ang + 0.45))
    draw.polygon([(x2, y2), a1, a2], fill=color)


# ---------------------------------------------------------------------------
# 1. Chain of Infection & Disease Transmission Cycle (6-link loop)
# ---------------------------------------------------------------------------
def fig1_chain_of_infection():
    w, h = 1380, 690
    img, d = canvas(w, h)

    cx, cy, r = 690, 345, 118
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=TINT_WARM, outline=NAVY, width=3 * S)
    d.ellipse([(cx - r + 9) * S, (cy - r + 9) * S, (cx + r - 9) * S, (cy + r - 9) * S], fill=TINT_WARM, outline=GOLD, width=2 * S)
    center_block(d, cx, cy, [
        ("BREAK ANY LINK", fnt(17, True), ACCENT),
        ("TO STOP", fnt(17, True), ACCENT),
        ("TRANSMISSION", fnt(17, True), ACCENT),
        ("Treatment · Hygiene", fnt(13, False), SLATE),
        ("Vector Control · Vaccines", fnt(13, False), SLATE),
    ], gap=4)

    cards = [
        (505, 24, 875, 146, "INFECTIOUS AGENT", "1", [
            "Bacteria, viruses, fungi, or parasites.",
            "Examples: Vibrio cholerae, Plasmodium, HIV.",
        ], TINT_BLUE),
        (955, 146, 1345, 272, "RESERVOIR / SOURCE", "2", [
            "Natural habitat where pathogen multiplies.",
            "Humans (cases/carriers), animals, soil, water.",
        ], TINT),
        (955, 412, 1345, 538, "PORTAL OF EXIT", "3", [
            "Path by which agent leaves the host.",
            "Droplets, faeces, blood, skin lesions.",
        ], TINT),
        (505, 542, 875, 666, "MODE OF TRANSMISSION", "4", [
            "Direct (contact, droplets, placenta) or",
            "Indirect (vehicles, vectors, air, fomites, hands).",
        ], TINT_BLUE),
        (35, 412, 425, 538, "PORTAL OF ENTRY", "5", [
            "Route by which agent enters a new host.",
            "Mouth/gut, airway, broken skin, mucosa.",
        ], TINT),
        (35, 146, 425, 272, "SUSCEPTIBLE HOST", "6", [
            "Person lacking adequate immunity.",
            "Low immunity, malnutrition, infants, elderly.",
        ], TINT),
    ]
    for x1, y1, x2, y2, ttl, bdg, lns, hfill in cards:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hfill, badge=bdg, t_size=15, b_size=14, hdr_h=38)

    arrow(d, (878, 92), (966, 142), color=NAVY, width=3.5)
    arrow(d, (1150, 276), (1150, 408), color=NAVY, width=3.5)
    arrow(d, (966, 542), (878, 594), color=NAVY, width=3.5)
    arrow(d, (502, 594), (414, 542), color=NAVY, width=3.5)
    arrow(d, (230, 408), (230, 276), color=NAVY, width=3.5)
    arrow(d, (414, 142), (502, 92), color=NAVY, width=3.5)

    save_img(img, "figure-transmission-chain.png", w, h)


# ---------------------------------------------------------------------------
# 2. Direct vs Indirect Modes of Disease Transmission (tight clean tree)
# ---------------------------------------------------------------------------
def fig1_2_modes_of_transmission():
    w, h = 1380, 520
    img, d = canvas(w, h)

    rbox(d, (465, 20, 915, 84), radius=10, fill=NAVY, outline=NAVY)
    center_block(d, 690, 52, [("MODES OF DISEASE TRANSMISSION", fnt(19, True), WHITE)])

    d.line([690 * S, 84 * S, 690 * S, 118 * S], fill=NAVY, width=3 * S)
    d.line([345 * S, 118 * S, 1035 * S, 118 * S], fill=NAVY, width=3 * S)
    arrow(d, (345, 118), (345, 150), color=NAVY, width=3.2)
    arrow(d, (1035, 118), (1035, 150), color=NAVY, width=3.2)

    draw_card(
        d, (40, 154, 642, 492),
        "DIRECT TRANSMISSION (Immediate Transfer)",
        [
            "1. Direct Contact: Skin-to-skin or sexual contact (scabies, STIs, HIV).",
            "2. Droplet Infection: Coughing or sneezing within ~1 m (influenza, measles, pertussis).",
            "3. Contact with Soil: Direct exposure to spores/larvae (tetanus, hookworm).",
            "4. Inoculation into Skin/Mucosa: Animal bites or needles (rabies, hepatitis B).",
            "5. Transplacental (Vertical): Mother-to-foetus via placenta (HIV, syphilis, Zika).",
        ],
        hdr_fill=TINT_BLUE, outline=NAVY, t_size=15, b_size=14, hdr_h=40,
    )

    draw_card(
        d, (738, 154, 1340, 492),
        "INDIRECT TRANSMISSION (Vehicle / Vector / Air)",
        [
            "1. Vehicle-Borne: Contaminated water, milk, food, or blood (cholera, typhoid).",
            "2. Vector-Borne: Mechanical (houseflies) or Biological — propagative, cyclo-propagative, or cyclo-developmental (malaria, plague, schistosomiasis).",
            "3. Airborne: Droplet nuclei & dust suspended in air (tuberculosis, measles).",
            "4. Fomite-Borne: Contaminated utensils, towels, or medical instruments.",
            "5. Unclean Hands & Fingers: Faecal–oral contamination during food handling.",
        ],
        hdr_fill=TINT_WARM, outline=NAVY, t_size=15, b_size=14, hdr_h=40,
    )

    save_img(img, "figure-modes-of-transmission.png", w, h)


# ---------------------------------------------------------------------------
# 3. The 5-F Oral-Faecal Transmission Diagram & Sanitation Barriers
# ---------------------------------------------------------------------------
def fig2_five_fs():
    w, h = 1380, 620
    img, d = canvas(w, h)

    draw_card(
        d, (28, 210, 266, 404),
        "SOURCE: FAECES",
        [
            "Infected human or animal stool containing pathogens.",
        ],
        hdr_fill=TINT_WARM, outline=ACCENT, t_size=15, b_size=14, hdr_h=40,
    )

    paths = [
        ("1. FLUIDS", "Contaminated water for drinking & washing."),
        ("2. FINGERS", "Unwashed hands after toilet use or nappy change."),
        ("3. FLIES", "Houseflies moving from open stool to uncovered food."),
        ("4. FIELDS / SOIL", "Open defecation or raw sewage contaminating crops."),
        ("5. FOOD", "Unwashed produce, raw milk, or poorly cooked food."),
    ]
    py = 26
    row_h = 102
    for idx, (pt, desc) in enumerate(paths):
        y1 = py + idx * 114
        y2 = y1 + row_h
        mid_y = (y1 + y2) / 2
        rbox(d, (370, y1, 804, y2), radius=8, fill=WHITE, outline=NAVY, width=2.0)
        d.rounded_rectangle([370 * S, y1 * S, 540 * S, y2 * S], radius=8 * S, fill=TINT_BLUE, outline=NAVY, width=2 * S)
        d.rectangle([530 * S, (y1 + 2) * S, 542 * S, (y2 - 2) * S], fill=TINT_BLUE)
        d.line([540 * S, y1 * S, 540 * S, y2 * S], fill=LIGHT, width=int(1.6 * S))
        center_block(d, 455, mid_y, [(pt, fnt(15, True), NAVY)])

        bf = fnt(14, False)
        y_t = (y1 + 20) * S
        for ln in wrap(d, desc, bf, 240 * S):
            d.text((554 * S, y_t), ln, font=bf, fill=SLATE)
            y_t += bf.size + 4 * S

        arrow(d, (268, 250 + idx * 28), (366, mid_y), color=ACCENT, width=2.6, head=11)
        arrow(d, (806, mid_y), (906, 200 + idx * 54), color=NAVY, width=2.6, head=11)

    draw_card(
        d, (910, 126, 1352, 492),
        "PRIMARY BARRIERS & NEW HOST",
        [
            "Target: Susceptible Host (diarrhoea, cholera, typhoid, shigellosis, amoebiasis).",
            "• Safe Excreta Disposal: Pit latrines & flush toilets block Flies and Fields.",
            "• Safe Water Treatment: Boiling, chlorination, & covered storage block Fluids.",
            "• Handwashing with Soap: After toilet & before eating/feeding blocks Fingers.",
            "• Food Hygiene: Washing produce, covering food, & thorough cooking block Food.",
        ],
        hdr_fill=TINT_BLUE, outline=NAVY, t_size=15, b_size=14, hdr_h=42,
    )

    save_img(img, "fig2_1_five_fs_oral_faecal.png", w, h)


# ---------------------------------------------------------------------------
# 4. Normal Bronchus vs Acute Bronchitis
# ---------------------------------------------------------------------------
def fig3_bronchitis_airway():
    w, h = 1320, 580
    img, d = canvas(w, h)

    rbox(d, (36, 24, 636, 554), radius=12, fill=WHITE, outline=NAVY, width=2.2)
    d.rounded_rectangle([36 * S, 24 * S, 636 * S, 76 * S], radius=12 * S, fill=TINT_BLUE, outline=NAVY, width=2 * S)
    d.rectangle([38 * S, 66 * S, 634 * S, 76 * S], fill=TINT_BLUE)
    center_block(d, 336, 50, [("NORMAL HEALTHY BRONCHUS", fnt(18, True), NAVY)])

    cx1, cy1 = 336, 248
    d.ellipse([(cx1 - 134) * S, (cy1 - 134) * S, (cx1 + 134) * S, (cy1 + 134) * S], fill="#CBD5E1", outline=INK, width=int(2.5 * S))
    d.ellipse([(cx1 - 108) * S, (cy1 - 108) * S, (cx1 + 108) * S, (cy1 + 108) * S], fill="#E2E8F0", outline=BORDER, width=2 * S)
    d.ellipse([(cx1 - 86) * S, (cy1 - 86) * S, (cx1 + 86) * S, (cy1 + 86) * S], fill=WHITE, outline=NAVY, width=int(2.5 * S))
    center_block(d, cx1, cy1, [
        ("WIDE OPEN", fnt(16, True), NAVY),
        ("AIRWAY LUMEN", fnt(16, True), NAVY),
        ("(Unobstructed airflow)", fnt(13, False), MUTED),
    ])

    draw_card(
        d, (64, 404, 608, 532),
        "Normal Bronchial Features",
        [
            "• Thin smooth bronchial lining without mucosal swelling.",
            "• Minimal protective mucus cleared smoothly by cilia.",
            "• Normal airflow without wheezing or persistent cough.",
        ],
        hdr_fill=TINT, outline=BORDER, t_size=14, b_size=13, hdr_h=34,
    )

    rbox(d, (684, 24, 1284, 554), radius=12, fill=WHITE, outline=ACCENT, width=2.2)
    d.rounded_rectangle([684 * S, 24 * S, 1284 * S, 76 * S], radius=12 * S, fill=TINT_WARM, outline=ACCENT, width=2 * S)
    d.rectangle([686 * S, 66 * S, 1282 * S, 76 * S], fill=TINT_WARM)
    center_block(d, 984, 50, [("INFLAMED BRONCHUS (BRONCHITIS)", fnt(18, True), ACCENT)])

    cx2, cy2 = 984, 248
    d.ellipse([(cx2 - 134) * S, (cy2 - 134) * S, (cx2 + 134) * S, (cy2 + 134) * S], fill="#CBD5E1", outline=INK, width=int(2.5 * S))
    d.ellipse([(cx2 - 106) * S, (cy2 - 106) * S, (cx2 + 106) * S, (cy2 + 106) * S], fill="#FDE68A", outline=ACCENT, width=int(2.5 * S))
    d.ellipse([(cx2 - 62) * S, (cy2 - 62) * S, (cx2 + 62) * S, (cy2 + 62) * S], fill="#F59E0B", outline=ACCENT, width=2 * S)
    d.ellipse([(cx2 - 34) * S, (cy2 - 34) * S, (cx2 + 34) * S, (cy2 + 34) * S], fill=WHITE, outline=INK, width=2 * S)
    center_block(d, cx2, cy2, [("NARROWED", fnt(11, True), INK), ("LUMEN", fnt(11, True), INK)], gap=2)

    d.line([(cx2 + 86) * S, (cy2 - 86) * S, (cx2 + 152) * S, (cy2 - 112) * S], fill=INK, width=2 * S)
    d.text(((cx2 + 156) * S, (cy2 - 124) * S), "Swollen wall", font=fnt(13, True), fill=INK)
    d.line([(cx2 + 48) * S, (cy2 + 34) * S, (cx2 + 152) * S, (cy2 + 50) * S], fill=ACCENT, width=2 * S)
    d.text(((cx2 + 156) * S, (cy2 + 38) * S), "Excess mucus", font=fnt(13, True), fill=ACCENT)

    draw_card(
        d, (712, 404, 1256, 532),
        "Pathological Changes in Bronchitis",
        [
            "• Swollen, inflamed mucosal lining narrows airway diameter.",
            "• Excess thick sputum obstructs airflow → cough & wheezing.",
            "• Viral (>90% acute), bacterial, or smoke/dust irritation.",
        ],
        hdr_fill=TINT_WARM, outline=ACCENT, t_size=14, b_size=13, hdr_h=34,
    )

    save_img(img, "figure-bronchitis.png", w, h)


# ---------------------------------------------------------------------------
# 5. Malaria Vector Transmission Cycle & Prevention Points
# ---------------------------------------------------------------------------
def fig4_malaria_cycle():
    w, h = 1380, 640
    img, d = canvas(w, h)

    cx, cy, r = 690, 320, 114
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=TINT_BLUE, outline=NAVY, width=3 * S)
    center_block(d, cx, cy, [
        ("MALARIA CONTROL", fnt(16, True), NAVY),
        ("POINTS", fnt(16, True), NAVY),
        ("• Sleeping under LLINs", fnt(13, False), SLATE),
        ("• Indoor Residual Spraying", fnt(13, False), SLATE),
        ("• Draining breeding pools", fnt(13, False), SLATE),
        ("• Early ACT treatment", fnt(13, False), SLATE),
    ], gap=4)

    cards = [
        (480, 22, 900, 148, "INFECTED FEMALE ANOPHELES BITE", "1", [
            "Mosquito injects Plasmodium sporozoites into human",
            "bloodstream during a night-time blood meal.",
        ], TINT_WARM),
        (945, 240, 1345, 386, "LIVER & RED BLOOD CELL STAGES", "2", [
            "Parasites multiply in liver cells, then invade & rupture",
            "red blood cells → fever, chills, anaemia, splenomegaly.",
        ], TINT),
        (480, 488, 900, 616, "GAMETOCYTES IN HUMAN BLOOD", "3", [
            "Sexual forms (gametocytes) circulate in blood.",
            "Another Anopheles mosquito ingests them while biting.",
        ], TINT_BLUE),
        (35, 240, 435, 386, "SPOROGONIC CYCLE IN MOSQUITO", "4", [
            "Parasites develop in mosquito gut & migrate to salivary",
            "glands (10–14 days), ready to infect a new host.",
        ], TINT),
    ]
    for x1, y1, x2, y2, ttl, bdg, lns, hfill in cards:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hfill, badge=bdg, t_size=14, b_size=14, hdr_h=38)

    arrow(d, (904, 102), (1090, 236), color=NAVY, width=3.5)
    arrow(d, (1090, 390), (904, 526), color=NAVY, width=3.5)
    arrow(d, (476, 526), (290, 390), color=NAVY, width=3.5)
    arrow(d, (290, 236), (476, 102), color=NAVY, width=3.5)

    save_img(img, "fig4_1_malaria_transmission_cycle.png", w, h)


# ---------------------------------------------------------------------------
# 6. Vicious Cycle of HIV/AIDS and Malnutrition
# ---------------------------------------------------------------------------
def fig5_hiv_malnutrition_cycle():
    w, h = 1360, 640
    img, d = canvas(w, h)

    cx, cy, r = 680, 320, 118
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=TINT, outline=INK, width=3 * S)
    d.ellipse([(cx - r + 9) * S, (cy - r + 9) * S, (cx + r - 9) * S, (cy + r - 9) * S], fill=TINT, outline=GOLD, width=2 * S)
    center_block(d, cx, cy, [
        ("BREAK THE CYCLE", fnt(17, True), ACCENT),
        ("Early ART Adherence", fnt(14, True), NAVY),
        ("High-Energy & Protein", fnt(14, True), NAVY),
        ("Micronutrient Support", fnt(14, True), NAVY),
        ("Safe Water & Hygiene", fnt(14, True), NAVY),
    ], gap=4)

    nodes = [
        (490, 24, 870, 152, "HIV INFECTION", "1", [
            "Raises basal energy needs (+10% asymptomatic;",
            "+20–30% symptomatic) & impairs gut lining.",
        ], TINT_BLUE),
        (930, 250, 1325, 390, "POOR INTAKE & MALABSORPTION", "2", [
            "Oral thrush, nausea, diarrhoea, anorexia, & drug",
            "side effects reduce intake and nutrient absorption.",
        ], TINT),
        (490, 488, 870, 616, "WEIGHT LOSS & MALNUTRITION", "3", [
            "Depletion of fat, lean muscle mass, and key",
            "micronutrients (vitamin A, zinc, iron, selenium).",
        ], TINT_WARM),
        (35, 250, 430, 390, "WEAKENED IMMUNITY (LOW CD4)", "4", [
            "Accelerates immune decline, opportunistic infections",
            "(TB, herpes zoster, diarrhoea), & disease progression.",
        ], TINT),
    ]
    for x1, y1, x2, y2, ttl, bdg, lns, hfill in nodes:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hfill, badge=bdg, outline=NAVY, t_size=14, b_size=14, hdr_h=38)

    curved_arrow(d, cx, cy, 385, 222, -52, -21, color=NAVY, width=3.8)
    curved_arrow(d, cx, cy, 385, 222, 21, 52, color=NAVY, width=3.8)
    curved_arrow(d, cx, cy, 385, 222, 128, 159, color=NAVY, width=3.8)
    curved_arrow(d, cx, cy, 385, 222, 201, 232, color=NAVY, width=3.8)

    save_img(img, "fig5_1_hiv_malnutrition_cycle.png", w, h)


# ---------------------------------------------------------------------------
# 7. WHO Shared Risk Pathway for Non-Communicable Diseases
# ---------------------------------------------------------------------------
def fig7_ncd_risk_pathway():
    w, h = 1380, 360
    img, d = canvas(w, h)

    cols = [
        (28, 30, 326, 330, "1. UNDERLYING DRIVERS", [
            "• Rapid urbanization & sedentary work.",
            "• Nutrition transition (ultra-processed foods).",
            "• Population ageing.",
            "• Genetic susceptibility & poverty.",
        ], TINT),
        (366, 30, 664, 330, "2. BEHAVIOURAL RISKS", [
            "• Unhealthy diet (high salt, sugar, trans fats, low fibre).",
            "• Physical inactivity.",
            "• Tobacco smoking & smokeless use.",
            "• Harmful alcohol consumption.",
        ], TINT_WARM),
        (704, 30, 1002, 330, "3. METABOLIC CHANGES", [
            "• Overweight & abdominal obesity.",
            "• Raised blood pressure (hypertension).",
            "• Raised blood glucose (insulin resistance).",
            "• Dyslipidaemia & hyperuricaemia.",
        ], TINT_BLUE),
        (1042, 30, 1352, 330, "4. MAJOR NCD OUTCOMES", [
            "• Cardiovascular diseases (heart attack, stroke).",
            "• Type 2 diabetes mellitus.",
            "• Cancers & chronic respiratory disease.",
            "• Gout, osteoarthritis, & osteoporosis.",
        ], TINT),
    ]
    for x1, y1, x2, y2, ttl, lns, hfill in cols:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hfill, outline=NAVY, t_size=14, b_size=14, hdr_h=40)

    arrow(d, (328, 180), (364, 180), color=NAVY, width=3.5)
    arrow(d, (666, 180), (702, 180), color=NAVY, width=3.5)
    arrow(d, (1004, 180), (1040, 180), color=NAVY, width=3.5)

    save_img(img, "fig7_1_ncd_risk_pathway.png", w, h)


def main() -> None:
    fig1_chain_of_infection()
    fig1_2_modes_of_transmission()
    fig2_five_fs()
    fig3_bronchitis_airway()
    fig4_malaria_cycle()
    fig5_hiv_malnutrition_cycle()
    fig7_ncd_risk_pathway()


if __name__ == "__main__":
    main()
