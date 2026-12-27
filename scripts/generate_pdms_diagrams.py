"""Generate 3 crisp, print-friendly BrightPath diagrams for KNEC 43.3.0 Product Development, Marketing & Sales."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\pdms")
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


# ---------------------------------------------------------------------------
# 1. Stage-Gate New Product Development (NPD) Process (8 stages, 2 rows)
# ---------------------------------------------------------------------------
def fig1_stage_gate():
    w, h = 1380, 500
    img, d = canvas(w, h)

    top_row = [
        ("1", "IDEA GENERATION", ["Brainstorming, customer gaps, & market trends."], TINT_BLUE),
        ("2", "IDEA SCREENING", ["Filter weak concepts for feasibility & fit."], TINT),
        ("3", "CONCEPT TESTING", ["Test value proposition with target buyers."], TINT_BLUE),
        ("4", "PROTOTYPE & LAB TEST", ["Formulate food/product & run sensory/KEBS checks."], TINT_WARM),
    ]
    bot_row = [
        ("8", "COMMERCIALIZATION", ["Scale production, distribution, & post-launch tracking."], TINT_WARM),
        ("7", "PRODUCT LAUNCH", ["Full market rollout, pricing, & promotion."], TINT_BLUE),
        ("6", "MARKET SAMPLING", ["Pilot sales in target outlets to gather feedback."], TINT),
        ("5", "INITIAL PRODUCT RUN", ["Small trial batch, costing, & packaging checks."], TINT_BLUE),
    ]

    cw, ch, gap = 300, 178, 36
    x0 = 36
    for idx, (num, ttl, lns, hf) in enumerate(top_row):
        x1 = x0 + idx * (cw + gap)
        draw_card(d, (x1, 30, x1 + cw, 30 + ch), ttl, lns, hdr_fill=hf, badge=num, t_size=13, b_size=13)
        if idx < 3:
            arrow(d, (x1 + cw + 2, 30 + ch / 2), (x1 + cw + gap - 2, 30 + ch / 2), color=NAVY)

    # Down arrow from Stage 4 -> Stage 5 (far right)
    x4_mid = x0 + 3 * (cw + gap) + cw / 2
    arrow(d, (x4_mid, 30 + ch + 4), (x4_mid, 286), color=ACCENT, width=3.5)

    for idx, (num, ttl, lns, hf) in enumerate(bot_row):
        x1 = x0 + idx * (cw + gap)
        draw_card(d, (x1, 290, x1 + cw, 290 + ch), ttl, lns, hdr_fill=hf, badge=num, t_size=13, b_size=13)
        if idx < 3:
            # Right-to-left flow on bottom row (5 -> 6 -> 7 -> 8)
            arrow(d, (x1 + cw + gap - 2, 290 + ch / 2), (x1 + cw + 2, 290 + ch / 2), color=NAVY)

    save_img(img, "fig1_1_stage_gate_pd.png", w, h)


# ---------------------------------------------------------------------------
# 2. Product Life Cycle (PLC) Curve (Sales & Profit across 4 stages)
# ---------------------------------------------------------------------------
def fig2_product_life_cycle():
    w, h = 1360, 560
    img, d = canvas(w, h)

    # Plot frame
    px1, py1, px2, py2 = 110, 50, 1300, 440
    d.line([px1 * S, py1 * S, px1 * S, py2 * S], fill=INK, width=3 * S)
    d.line([px1 * S, py2 * S, px2 * S, py2 * S], fill=INK, width=3 * S)

    # Stage dividers
    stage_x = [px1, 370, 680, 1000, px2]
    stages = [
        ("INTRODUCTION", "Slow sales; high launch cost; negative/low profit."),
        ("GROWTH", "Rapid sales rise; economies of scale; rising profit."),
        ("MATURITY", "Peak sales; intense competition; defend market share."),
        ("DECLINE", "Falling sales; harvest, rebrand, or phase out."),
    ]
    for i in range(1, 4):
        sx = stage_x[i] * S
        for y in range(py1 * S, py2 * S, 16 * S):
            d.line([sx, y, sx, min(y + 8 * S, py2 * S)], fill=BORDER, width=2 * S)

    # Sales curve (navy smooth bell/S curve)
    sales_pts = []
    for i in range(101):
        t = i / 100.0
        x = px1 + (px2 - px1) * t
        # Smooth curve peaking around t=0.68
        val = math.exp(-((t - 0.68) ** 2) / 0.11) * 0.88 + 0.06 * math.sin(t * math.pi)
        if t < 0.25:
            val *= (t / 0.25) ** 0.7
        y = py2 - 30 - val * 300
        sales_pts.append((x * S, y * S))
    d.line(sales_pts, fill=NAVY, width=5 * S)

    # Profit curve (gold dashed-look solid curve, starts lower, peaks mid-maturity)
    prof_pts = []
    for i in range(101):
        t = i / 100.0
        x = px1 + (px2 - px1) * t
        val = math.exp(-((t - 0.58) ** 2) / 0.08) * 0.68 - 0.16 * max(0.0, 1.0 - t / 0.28)
        y = py2 - 55 - val * 260
        prof_pts.append((x * S, y * S))
    d.line(prof_pts, fill=GOLD, width=4 * S)

    # Legend
    rbox(d, (1030, 62, 1280, 134), radius=8, fill=TINT, outline=BORDER, width=1.6)
    d.line([1048 * S, 86 * S, 1094 * S, 86 * S], fill=NAVY, width=5 * S)
    d.text((1106 * S, 76 * S), "Sales Volume", font=fnt(14, True), fill=NAVY)
    d.line([1048 * S, 114 * S, 1094 * S, 114 * S], fill=GOLD, width=4 * S)
    d.text((1106 * S, 104 * S), "Net Profit", font=fnt(14, True), fill=ACCENT)

    # Axis labels
    d.text((34 * S, 200 * S), "KES /", font=fnt(14, True), fill=INK)
    d.text((34 * S, 222 * S), "Units", font=fnt(14, True), fill=INK)
    d.text((640 * S, 518 * S), "TIME / PRODUCT LIFE STAGES", font=fnt(14, True), fill=INK)

    # Stage cards below axis
    for i, (st, desc) in enumerate(stages):
        x1 = stage_x[i] + 6
        x2 = stage_x[i + 1] - 6
        rbox(d, (x1, 450, x2, 510), radius=6, fill=TINT_BLUE if i % 2 == 0 else TINT_WARM, outline=BORDER, width=1.5)
        center_block(d, (x1 + x2) / 2, 480, [
            (st, fnt(13, True), NAVY),
            (desc, fnt(11, False), SLATE),
        ], gap=2)

    save_img(img, "fig1_2_product_life_cycle.png", w, h)


# ---------------------------------------------------------------------------
# 3. Extended Marketing Mix (7Ps) Around the Target Customer
# ---------------------------------------------------------------------------
def fig8_marketing_mix():
    w, h = 1360, 620
    img, d = canvas(w, h)

    cx, cy, r = 680, 310, 108
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=TINT_WARM, outline=NAVY, width=3 * S)
    center_block(d, cx, cy, [
        ("TARGET", fnt(17, True), ACCENT),
        ("CUSTOMER", fnt(17, True), ACCENT),
        ("Nutrition Quality", fnt(13, False), SLATE),
        ("Value & Trust", fnt(13, False), SLATE),
    ], gap=4)

    cards = [
        (40, 28, 410, 152, "1. PRODUCT", ["Quality, nutrition profile, packaging, & brand."], TINT_BLUE),
        (950, 28, 1320, 152, "2. PRICE", ["Cost-plus, competitive, & value pricing (KES)."], TINT_BLUE),
        (40, 178, 410, 302, "3. PLACE", ["Retailers, supermarkets, clinics, & e-commerce."], TINT),
        (950, 178, 1320, 302, "4. PROMOTION", ["Advertising, sampling, digital, & health education."], TINT),
        (40, 328, 410, 452, "5. PEOPLE", ["Trained sales staff, nutritionists, & service culture."], TINT),
        (950, 328, 1320, 452, "6. PROCESS", ["Hygienic production, ordering, & delivery flow."], TINT),
        (485, 474, 875, 596, "7. PHYSICAL EVIDENCE", ["KEBS mark, clean label, outlet hygiene, & receipts."], TINT_WARM),
    ]
    for x1, y1, x2, y2, ttl, lns, hf in cards:
        draw_card(d, (x1, y1, x2, y2), ttl, lns, hdr_fill=hf, t_size=14, b_size=13, hdr_h=36)

    # Spokes to center
    for px, py in [(412, 90), (412, 240), (412, 390), (948, 90), (948, 240), (948, 390), (680, 472)]:
        ang = math.atan2(cy - py, cx - px)
        tx = cx - (r + 6) * math.cos(ang)
        ty = cy - (r + 6) * math.sin(ang)
        arrow(d, (px, py), (tx, ty), color=NAVY, width=2.5, head=10)

    save_img(img, "fig8_1_marketing_mix_7ps.png", w, h)


def main() -> None:
    fig1_stage_gate()
    fig2_product_life_cycle()
    fig8_marketing_mix()


if __name__ == "__main__":
    main()
