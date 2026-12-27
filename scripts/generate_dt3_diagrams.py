"""Generate 3 monochrome black-and-white, publication-grade clinical diagrams for 38.3.0 Diet Therapy III.

Matches the approved Oxford/NEJM monochrome standard from Diet Therapy II v8:
- Pure white background (#FFFFFF)
- Rich black (#111827) borders, rules, arrows & headings
- Neutral gray (#4B5563 / #6B7280 / #F3F4F6) supporting hierarchy
- 2x supersampled PNGs compressed cleanly for fast BrightPath upload
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\dt3")
OUT.mkdir(parents=True, exist_ok=True)

BLK = (17, 24, 39)
DARK = (31, 41, 55)
BODY = (55, 65, 81)
MUTED = (107, 114, 128)
RULE = (209, 213, 219)
ZEBRA = (243, 244, 246)
HEAD_BG = (249, 250, 251)
WHITE = (255, 255, 255)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"


def fnt(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def arrow_right(d: ImageDraw.ImageDraw, x1: int, y: int, x2: int, width: int = 5) -> None:
    d.line([(x1, y), (x2 - 14, y)], fill=BLK, width=width)
    d.polygon([(x2, y), (x2 - 20, y - 11), (x2 - 20, y + 11)], fill=BLK)


def save_2x(img: Image.Image, name: str) -> None:
    out = img.resize((img.width // 2, img.height // 2), Image.Resampling.LANCZOS)
    p = OUT / f"{name}.png"
    out.save(p, "PNG", optimize=True)
    print(f"Saved: {p} ({out.width}x{out.height}, {p.stat().st_size/1024:.0f} KB)")


def make_febrile_metabolic() -> None:
    """Febrile Conditions: key metabolic changes & dietary priorities in crisp B&W."""
    W, H = 2200, 620
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    d.text((54, 48), "METABOLIC EFFECTS OF FEVER & NUTRITION PRIORITIES", fill=BLK, font=fnt(32, True), anchor="lm")
    d.line([(54, 76), (W - 54, 76)], fill=BLK, width=4)

    cards = [
        ("ENERGY DEMAND", "+10%", "Extra kcal per 1°C rise\nabove normal body temp.\n(high-energy meals)", True),
        ("PROTEIN LOSS", "↑ Catabolism", "Muscle breakdown rises;\nprovide high-value protein\n(eggs, fish, beans, milk)", False),
        ("FLUID & ELECTROLYTES", "2.5–3 L", "Daily fluids to replace\nsweating, urine & rapid\nbreathing losses", False),
        ("MEAL PATTERN", "Small / Freq.", "5–6 soft, nutrient-dense\nmeals/day during anorexia\nand fatigue", False),
    ]
    cw = (W - 108 - 3 * 30) // 4
    for i, (lbl, big, desc, emph) in enumerate(cards):
        x0 = 54 + i * (cw + 30)
        x1 = x0 + cw
        cx = (x0 + x1) // 2
        d.rounded_rectangle([x0, 108, x1, 540], radius=14, fill=ZEBRA if emph else WHITE, outline=BLK, width=5 if emph else 3)
        d.line([(x0 + 20, 114), (x1 - 20, 114)], fill=BLK, width=10 if emph else 6)
        d.text((cx, 174), lbl, fill=BLK, font=fnt(27, True), anchor="mm")
        d.line([(x0 + 44, 210), (x1 - 44, 210)], fill=RULE, width=2)
        d.text((cx, 286), big, fill=BLK, font=fnt(56 if len(big) <= 8 else 44, True), anchor="mm")
        dy = 376
        for dl in desc.split("\n"):
            d.text((cx, dy), dl, fill=BODY, font=fnt(28, False), anchor="mm")
            dy += 42

    d.text((W // 2, H - 36), "Never withhold food during fever (" + "“feed a fever”" + "); prioritize hydration, energy, protein, and vitamins A, C, and B-complex.",
           fill=MUTED, font=fnt(26, False), anchor="mm")
    save_2x(img, "fig2_1_febrile_metabolic")


def make_ebb_flow_stress() -> None:
    """Metabolic Response to Severe Stress / Surgery / Trauma: Ebb -> Flow -> Recovery."""
    W, H = 2200, 680
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    phases = [
        ("PHASE 1: EBB PHASE", "0 – 48 hours post-injury", False, [
            "•  Decreased metabolic rate & oxygen use",
            "•  Hypotension, cool skin, shock risk",
            "•  Low cardiac output & hyperglycaemia",
            "•  Priority: Resuscitation, fluids &",
            "   haemodynamic stability (not feeding)",
        ]),
        ("PHASE 2: FLOW PHASE", "Days 2 – 10+ (Hypermetabolic)", True, [
            "•  Surging cortisol, catecholamines, glucagon",
            "•  Severe muscle protein catabolism",
            "•  Insulin resistance & hyperglycaemia",
            "•  Priority: Early enteral nutrition,",
            "   adequate protein & glycaemic control",
        ]),
        ("PHASE 3: ANABOLIC / RECOVERY", "Weeks to months post-stabilization", False, [
            "•  Catabolism subsides; tissue repair begins",
            "•  Positive nitrogen balance restored",
            "•  Gradual regain of lean body mass",
            "•  Priority: High-energy, high-protein",
            "   diet + micronutrients & rehabilitation",
        ]),
    ]

    mx, gap = 48, 52
    cw = (W - 2 * mx - 2 * gap) // 3
    for i, (hdr, sub, inv, lines) in enumerate(phases):
        x0 = mx + i * (cw + gap)
        x1 = x0 + cw
        d.rounded_rectangle([x0, 44, x1, H - 56], radius=14, fill=WHITE, outline=BLK, width=5 if inv else 3)
        if inv:
            d.rounded_rectangle([x0, 44, x1, 134], radius=14, fill=BLK)
            d.rectangle([x0, 100, x1, 134], fill=BLK)
            d.text(((x0 + x1) // 2, 89), hdr, fill=WHITE, font=fnt(31, True), anchor="mm")
        else:
            d.rounded_rectangle([x0 + 3, 47, x1 - 3, 134], radius=10, fill=HEAD_BG)
            d.rectangle([x0 + 3, 100, x1 - 3, 134], fill=HEAD_BG)
            d.text(((x0 + x1) // 2, 89), hdr, fill=BLK, font=fnt(30, True), anchor="mm")
            d.line([(x0, 134), (x1, 134)], fill=BLK, width=4)

        d.text(((x0 + x1) // 2, 174), sub, fill=DARK, font=fnt(26, True), anchor="mm")
        d.line([(x0 + 32, 208), (x1 - 32, 208)], fill=RULE, width=3)

        by = 266
        for ln in lines:
            d.text((x0 + 36, by), ln, fill=BODY, font=fnt(28, False), anchor="lm")
            by += 62

        if i < 2:
            arrow_right(d, x1 + 6, 336, x1 + gap - 6, width=6)

    d.text((W // 2, H - 24), "Overfeeding during severe critical stress worsens hyperglycaemia and respiratory load — always advance feeding gradually.",
           fill=MUTED, font=fnt(25, False), anchor="mm")
    save_2x(img, "fig3_1_ebb_flow_stress")


def make_cancer_symptoms() -> None:
    """2x2 monochrome grid: Cancer nutrition impact symptoms & practical strategies."""
    W, H = 2200, 740
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    d.text((54, 46), "MANAGING COMMON NUTRITION IMPACT SYMPTOMS IN CANCER CARE", fill=BLK, font=fnt(32, True), anchor="lm")
    d.line([(54, 74), (W - 54, 74)], fill=BLK, width=4)

    boxes = [
        ("ANOREXIA & WEIGHT LOSS", [
            "•  Small, frequent energy-dense meals every 2–3 hours",
            "•  Fortify porridge/soups with milk powder, peanut butter, oil",
            "•  Serve favourite foods when appetite peaks (often morning)",
        ]),
        ("NAUSEA & VOMITING", [
            "•  Serve cool, dry, bland foods (toast, crackers, plain rice)",
            "•  Avoid strong cooking odours, greasy or overly sweet dishes",
            "•  Sip clear fluids between meals rather than with meals",
        ]),
        ("MUCOSITIS & SORE MOUTH", [
            "•  Soft, moist, pureed foods served cool or at room temperature",
            "•  Avoid acidic, spicy, salty, rough, or very hot foods",
            "•  Use a straw for liquids and rinse mouth gently after eating",
        ]),
        ("DIARRHOEA & MALABSORPTION", [
            "•  Replace fluid and electrolytes (ORS, soups, clear broths)",
            "•  Choose low-fibre soluble foods (bananas, rice, plain oats)",
            "•  Limit high-fat, very sugary, caffeinated, or lactose-heavy items",
        ]),
    ]
    cw = (W - 108 - 40) // 2
    ch = 286
    for idx, (title, items) in enumerate(boxes):
        col, row = idx % 2, idx // 2
        x0 = 54 + col * (cw + 40)
        y0 = 104 + row * (ch + 34)
        x1, y1 = x0 + cw, y0 + ch
        d.rounded_rectangle([x0, y0, x1, y1], radius=12, fill=WHITE, outline=BLK, width=3)
        d.rectangle([x0 + 3, y0 + 3, x1 - 3, y0 + 68], fill=ZEBRA)
        d.line([(x0, y0 + 68), (x1, y0 + 68)], fill=BLK, width=3)
        d.text((x0 + 30, y0 + 36), title, fill=BLK, font=fnt(27, True), anchor="lm")
        by = y0 + 114
        for it in items:
            d.text((x0 + 30, by), it, fill=BODY, font=fnt(26, False), anchor="lm")
            by += 60

    save_2x(img, "fig5_1_cancer_symptoms")


if __name__ == "__main__":
    make_febrile_metabolic()
    make_ebb_flow_stress()
    make_cancer_symptoms()
