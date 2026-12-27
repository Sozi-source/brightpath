"""Generate 5 monochrome black-and-white, publication-grade clinical diagrams for 23.2.0 Diet Therapy II.

Design standard (Oxford / NEJM clinical-figure aesthetic):
- Pure white background (#FFFFFF) — zero color fills or ink-heavy solid blocks
- Rich black (#111827) borders, arrows, headings & primary data
- Crisp neutral gray (#4B5563 / #6B7280) secondary text & #D1D5DB hairline rules
- Ultra-subtle #F3F4F6 grayscale tint only for light zebra striping / headers
- Zero unclear shorthand abbreviations (e.g. "NUTRITION FOCUS", "Sodium, potassium, phosphate")
- 2x supersampled for razor-sharp rendering in Word & laser/B&W photocopy printing
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\dt2")
OUT.mkdir(parents=True, exist_ok=True)

BLK = (17, 24, 39)        # #111827 primary black
DARK = (31, 41, 55)       # #1F2937 secondary heading
BODY = (55, 65, 81)       # #374151 crisp body text
MUTED = (107, 114, 128)   # #6B7280 labels / captions
RULE = (209, 213, 219)    # #D1D5DB hairline divider
ZEBRA = (243, 244, 246)   # #F3F4F6 ultra-light neutral gray
HEAD_BG = (249, 250, 251) # #F9FAFB whisper header tint
WHITE = (255, 255, 255)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"


def fnt(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines, cur = [], []
    for w in words:
        test = " ".join(cur + [w])
        if draw.textbbox((0, 0), test, font=font)[2] <= max_w:
            cur.append(w)
        else:
            if cur:
                lines.append(" ".join(cur))
            cur = [w]
    if cur:
        lines.append(" ".join(cur))
    return lines


def arrow_right(d: ImageDraw.ImageDraw, x1: int, y: int, x2: int, width: int = 5) -> None:
    d.line([(x1, y), (x2 - 14, y)], fill=BLK, width=width)
    d.polygon([(x2, y), (x2 - 20, y - 11), (x2 - 20, y + 11)], fill=BLK)


def save_2x(img: Image.Image, name: str) -> None:
    out = img.resize((img.width // 2, img.height // 2), Image.Resampling.LANCZOS)
    p = OUT / f"{name}.png"
    out.save(p, "PNG")
    print(f"Saved: {p} ({out.width}x{out.height})")


def make_liver_progression() -> None:
    """5-stage liver disease progression — crisp monochrome cards with graduated top bar weight."""
    W, H = 2200, 720
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    stages = [
        ("STAGE 1", "Healthy Liver", "Balanced diet,\nnormal BMI,\navoid excess alcohol", 4, 4, False),
        ("STAGE 2", "Fatty Liver\n(Steatosis)", "Weight management,\nlimit refined sugars\nand saturated fat", 4, 4, False),
        ("STAGE 3", "Hepatitis\n(Inflammation)", "Adequate energy and\nprotein; zero alcohol;\nmanage nausea", 8, 4, False),
        ("STAGE 4", "Cirrhosis\n(Scarring)", "High-energy, adequate\nprotein, low sodium\nif ascites present", 12, 5, True),
        ("STAGE 5", "Liver Failure /\nEncephalopathy", "Avoid long fasts;\nlate-evening snack;\nmonitor ammonia", 16, 6, True),
    ]

    mx, gap = 48, 44
    cw = (W - 2 * mx - 4 * gap) // 5
    top_y, bot_y = 48, 636

    for i, (st, title, desc, top_w, bdr_w, invert_hdr) in enumerate(stages):
        x0 = mx + i * (cw + gap)
        x1 = x0 + cw
        cx = (x0 + x1) // 2

        d.rounded_rectangle([x0, top_y, x1, bot_y], radius=14, fill=WHITE, outline=BLK, width=bdr_w)
        # Clean monochrome header band: subtle tint for Stages 1-3, solid black for severe Stages 4-5
        hdr_bot = top_y + 94
        if invert_hdr:
            d.rounded_rectangle([x0, top_y, x1, hdr_bot], radius=14, fill=BLK)
            d.rectangle([x0, hdr_bot - 24, x1, hdr_bot], fill=BLK)
            d.text((cx, top_y + 47), st, fill=WHITE, font=fnt(32, True), anchor="mm")
        else:
            d.rounded_rectangle([x0 + bdr_w, top_y + bdr_w, x1 - bdr_w, hdr_bot], radius=10, fill=HEAD_BG)
            d.rectangle([x0 + bdr_w, hdr_bot - 20, x1 - bdr_w, hdr_bot], fill=HEAD_BG)
            # Crisp top accent rule showing stage progression
            d.line([(x0 + 14, top_y + top_w // 2 + 2), (x1 - 14, top_y + top_w // 2 + 2)], fill=BLK, width=top_w)
            d.text((cx, top_y + 52), st, fill=BLK, font=fnt(32, True), anchor="mm")
            d.line([(x0, hdr_bot), (x1, hdr_bot)], fill=RULE, width=3)

        t_lines = title.split("\n")
        ty = hdr_bot + 72
        for tl in t_lines:
            d.text((cx, ty), tl, fill=BLK, font=fnt(36, True), anchor="mm")
            ty += 46

        d.line([(x0 + 38, 356), (x1 - 38, 356)], fill=RULE, width=3)
        d.text((cx, 396), "NUTRITION FOCUS", fill=MUTED, font=fnt(23, True), anchor="mm")

        by = 452
        for dl in desc.split("\n"):
            d.text((cx, by), dl, fill=BODY, font=fnt(29, False), anchor="mm")
            by += 44

        if i < 4:
            arrow_right(d, x1 + 6, (top_y + bot_y) // 2, x1 + gap - 6, width=5)

    d.text((W // 2, H - 38), "Early nutrition and lifestyle changes can halt or reverse Stage 2 (steatosis); alcohol abstinence applies at every stage.",
           fill=MUTED, font=fnt(27, False), anchor="mm")
    save_2x(img, "fig2_1_liver_progression")


def make_pancreatitis_pathway() -> None:
    """3-column monochrome clinical comparison: Mild Acute vs Severe Acute vs Chronic Pancreatitis."""
    W, H = 2200, 740
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    cols = [
        ("MILD ACUTE PANCREATITIS", "Brief gut rest to early oral feeding", False, [
            "•  Short NPO only while pain persists",
            "•  Advance clear liquids to low-fat soft diet",
            "•  Small, frequent meals (5–6 per day)",
            "•  Monitor blood glucose and hydration",
            "•  Strict alcohol abstinence",
        ]),
        ("SEVERE ACUTE PANCREATITIS", "High demand — early nutrition support", True, [
            "•  Early enteral feeding preferred (NG / NJ)",
            "•  Low-fat or peptide / elemental formula",
            "•  Parenteral nutrition only if gut fails",
            "•  Prevent refeeding and hyperglycaemia",
            "•  Close fluid and electrolyte monitoring",
        ]),
        ("CHRONIC PANCREATITIS", "Malabsorption and diabetes care", False, [
            "•  Enzyme replacement (PERT) with meals",
            "•  High-energy, adequate-protein diet",
            "•  Moderate fat; MCT oil for steatorrhoea",
            "•  Monitor vitamins A, D, E, and K",
            "•  Lifelong alcohol and smoking cessation",
        ]),
    ]

    mx, gap = 48, 42
    cw = (W - 2 * mx - 2 * gap) // 3
    for i, (hdr, sub, inverted, bullets) in enumerate(cols):
        x0 = mx + i * (cw + gap)
        x1 = x0 + cw
        d.rounded_rectangle([x0, 36, x1, H - 36], radius=14, fill=WHITE, outline=BLK, width=5)
        if inverted:
            d.rounded_rectangle([x0, 36, x1, 130], radius=14, fill=BLK)
            d.rectangle([x0, 96, x1, 130], fill=BLK)
            d.text(((x0 + x1) // 2, 83), hdr, fill=WHITE, font=fnt(33, True), anchor="mm")
        else:
            d.rounded_rectangle([x0 + 5, 41, x1 - 5, 130], radius=10, fill=ZEBRA)
            d.rectangle([x0 + 5, 96, x1 - 5, 130], fill=ZEBRA)
            d.text(((x0 + x1) // 2, 84), hdr, fill=BLK, font=fnt(33, True), anchor="mm")
            d.line([(x0, 130), (x1, 130)], fill=BLK, width=4)

        d.line([(x0 + 28, 200), (x1 - 28, 200)], fill=RULE, width=3)
        d.text(((x0 + x1) // 2, 166), sub, fill=DARK, font=fnt(27, True), anchor="mm")

        by = 256
        for b in bullets:
            wrapped = wrap_text(d, b, fnt(29, False), cw - 72)
            for li, wl in enumerate(wrapped):
                d.text((x0 + (36 if li == 0 else 66), by), wl, fill=BODY, font=fnt(29, False), anchor="lm")
                by += 44
            by += 36

    save_2x(img, "fig3_1_pancreatitis_nutrition")


def make_bp_dash_chart() -> None:
    """Crisp monochrome BP continuum bar + DASH eating plan daily targets."""
    W, H = 2200, 740
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    # Section A: BP Continuum
    d.text((54, 48), "ADULT BLOOD PRESSURE CLASSIFICATION (mm Hg)", fill=BLK, font=fnt(32, True), anchor="lm")
    d.line([(54, 76), (W - 54, 76)], fill=BLK, width=4)
    bands = [
        ("NORMAL", "< 120 / < 80", WHITE, BLK, RULE, 3),
        ("PREHYPERTENSION", "120–139 / 80–89", HEAD_BG, BLK, MUTED, 3),
        ("STAGE 1 HYPERTENSION", "140–159 / 90–99", ZEBRA, BLK, BLK, 4),
        ("STAGE 2 HYPERTENSION", "≥ 160 / ≥ 100", BLK, WHITE, BLK, 4),
    ]
    bw = (W - 108 - 3 * 20) // 4
    for i, (lbl, rng, fill, tc, bc, bw_px) in enumerate(bands):
        x0 = 54 + i * (bw + 20)
        x1 = x0 + bw
        d.rounded_rectangle([x0, 102, x1, 256], radius=12, fill=fill, outline=bc, width=bw_px)
        d.text(((x0 + x1) // 2, 152), lbl, fill=tc, font=fnt(29, True), anchor="mm")
        d.text(((x0 + x1) // 2, 208), rng, fill=tc, font=fnt(33, False), anchor="mm")

    # Section B: DASH Daily Targets
    d.text((54, 326), "DASH EATING PLAN — DAILY TARGETS (2,000 kcal/day)", fill=BLK, font=fnt(32, True), anchor="lm")
    d.line([(54, 354), (W - 54, 354)], fill=BLK, width=4)
    tiles = [
        ("WHOLE GRAINS", "6–8", "servings / day", False),
        ("VEGETABLES", "4–5", "servings / day\n(potassium, magnesium)", False),
        ("FRUITS", "4–5", "servings / day\n(whole fruit)", False),
        ("LOW-FAT DAIRY", "2–3", "servings / day\n(calcium)", False),
        ("LEAN PROTEIN", "≤ 6", "oz / day\n(fish, poultry, beans)", False),
        ("SODIUM LIMIT", "≤ 2,300", "mg / day\n(1,500 mg ideal)", True),
    ]
    tw = (W - 108 - 5 * 22) // 6
    for i, (lbl, big, sub, emph) in enumerate(tiles):
        x0 = 54 + i * (tw + 22)
        x1 = x0 + tw
        cx = (x0 + x1) // 2
        d.rounded_rectangle([x0, 382, x1, 668], radius=12, fill=ZEBRA if emph else WHITE, outline=BLK, width=5 if emph else 3)
        d.line([(x0 + 18, 386), (x1 - 18, 386)], fill=BLK, width=10 if emph else 6)
        d.text((cx, 444), lbl, fill=BLK, font=fnt(25, True), anchor="mm")
        d.line([(x0 + 36, 474), (x1 - 36, 474)], fill=RULE, width=2)
        d.text((cx, 536), big, fill=BLK, font=fnt(64 if len(big) <= 4 else 50, True), anchor="mm")
        sy = 596
        for sl in sub.split("\n"):
            d.text((cx, sy), sl, fill=MUTED, font=fnt(23, False), anchor="mm")
            sy += 32

    d.text((W // 2, 706), "Limit saturated fat, sweets, sugary beverages, and alcohol; target 150 minutes/week aerobic activity.",
           fill=MUTED, font=fnt(26, False), anchor="mm")
    save_2x(img, "fig4_1_dash_bp_chart")


def make_ckd_stages() -> None:
    """5-stage CKD GFR scale — crisp monochrome Oxford/NEJM aesthetic (no color clutter)."""
    W, H = 2200, 720
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    stages = [
        ("STAGE 1", "≥ 90", "Normal or high GFR\nwith kidney damage", "Balanced healthy diet;\ncontrol BP & glucose;\nsodium < 2,300 mg/day", 4, False),
        ("STAGE 2", "60–89", "Mildly decreased\nkidney function", "Healthy diet, BP control,\nweight management;\nannual lab monitoring", 4, False),
        ("STAGE 3", "30–59", "Moderately decreased\nkidney function", "Moderate protein limit;\nlimit sodium & phosphorus;\nwatch potassium if high", 8, False),
        ("STAGE 4", "15–29", "Severely decreased\nkidney function", "Low-protein diet;\nstrict sodium, potassium &\nphosphate; plan dialysis", 12, True),
        ("STAGE 5", "< 15", "Kidney failure\n(ESRD / Dialysis)", "Dialysis: HIGH protein;\nstrict fluid, electrolytes;\nwater-soluble vitamins", 16, True),
    ]
    mx, gap = 48, 34
    cw = (W - 2 * mx - 4 * gap) // 5
    top_y, bot_y = 48, 648

    for i, (st, gfr, desc, nut, top_w, invert_hdr) in enumerate(stages):
        x0 = mx + i * (cw + gap)
        x1 = x0 + cw
        cx = (x0 + x1) // 2
        d.rounded_rectangle([x0, top_y, x1, bot_y], radius=14, fill=WHITE, outline=BLK, width=5 if invert_hdr else 3)

        hdr_bot = top_y + 84
        if invert_hdr:
            d.rounded_rectangle([x0, top_y, x1, hdr_bot], radius=14, fill=BLK)
            d.rectangle([x0, hdr_bot - 24, x1, hdr_bot], fill=BLK)
            d.text((cx, top_y + 42), st, fill=WHITE, font=fnt(32, True), anchor="mm")
        else:
            d.rounded_rectangle([x0 + 3, top_y + 3, x1 - 3, hdr_bot], radius=10, fill=HEAD_BG)
            d.rectangle([x0 + 3, hdr_bot - 18, x1 - 3, hdr_bot], fill=HEAD_BG)
            d.line([(x0 + 12, top_y + top_w // 2 + 2), (x1 - 12, top_y + top_w // 2 + 2)], fill=BLK, width=top_w)
            d.text((cx, top_y + 46), st, fill=BLK, font=fnt(32, True), anchor="mm")
            d.line([(x0, hdr_bot), (x1, hdr_bot)], fill=RULE, width=3)

        d.text((cx, 204), gfr, fill=BLK, font=fnt(66, True), anchor="mm")
        d.text((cx, 256), "mL/min/1.73 m²", fill=MUTED, font=fnt(23, True), anchor="mm")

        dy = 318
        for dl in desc.split("\n"):
            d.text((cx, dy), dl, fill=DARK, font=fnt(26, True), anchor="mm")
            dy += 36

        d.line([(x0 + 36, 408), (x1 - 36, 408)], fill=RULE, width=3)
        d.text((cx, 444), "NUTRITION FOCUS", fill=MUTED, font=fnt(22, True), anchor="mm")

        ny = 496
        for nl in nut.split("\n"):
            d.text((cx, ny), nl, fill=BODY, font=fnt(25, False), anchor="mm")
            ny += 38

        if i < 4:
            arrow_right(d, x1 + 4, 348, x1 + gap - 4, width=5)

    d.text((W // 2, H - 36), "GFR = Glomerular Filtration Rate  ·  ESRD = End-Stage Renal Disease  ·  Individualise targets using current laboratory values.",
           fill=MUTED, font=fnt(25, False), anchor="mm")
    save_2x(img, "fig5_1_ckd_stages_gfr")


def make_hd_vs_pd() -> None:
    """Crisp monochrome black-and-white comparison table: Pre-Dialysis vs HD vs PD."""
    W, H = 2200, 720
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    headers = ["Nutrient", "Pre-Dialysis CKD (Stages 3–4)", "Haemodialysis (HD)", "Peritoneal Dialysis (PD)"]
    col_x = [48, 420, 1000, 1580, 2152]
    rows = [
        ("Protein", "Restricted (preserve nephrons)", "Higher (~1.2 g/kg/day)", "Highest (~1.2–1.5 g/kg/day)"),
        ("Energy", "30–35 kcal/kg/day", "30–35 kcal/kg/day", "30–35 kcal (deduct dialysate)"),
        ("Fluid", "Unrestricted unless oedema", "Strict (urine + 500–1,000 mL)", "More liberal (depends on UF)"),
        ("Sodium", "Limit (< 2,000–2,300 mg/day)", "Limit (~2,000 mg/day)", "Moderate (2,000–3,000 mg/day)"),
        ("Potassium", "Restrict only if serum high", "Usually restricted (2–3 g/day)", "Often liberal / individualised"),
        ("Phosphorus", "Limit + binders if elevated", "Strict limit + binders", "Strict limit + binders"),
        ("Water-Soluble\nVitamins", "Standard dietary sources", "Supplement (lost in dialysis)", "Supplement (lost in dialysate)"),
    ]

    # Header row: solid black with crisp white text
    d.rectangle([col_x[0], 42, col_x[4], 124], fill=BLK, outline=BLK, width=4)
    for j, h in enumerate(headers):
        cx = (col_x[j] + col_x[j + 1]) // 2
        d.text((cx, 83), h, fill=WHITE, font=fnt(30, True), anchor="mm")

    row_h = 76
    for i, r in enumerate(rows):
        y0 = 124 + i * row_h
        y1 = y0 + row_h
        fill = ZEBRA if i % 2 == 1 else WHITE
        d.rectangle([col_x[0], y0, col_x[4], y1], fill=fill, outline=RULE, width=2)
        for j, val in enumerate(r):
            cx = (col_x[j] + col_x[j + 1]) // 2
            lines = val.split("\n")
            ly = (y0 + y1) // 2 - (16 if len(lines) == 2 else 0)
            for l in lines:
                d.text((cx, ly), l, fill=BLK if j == 0 else BODY, font=fnt(27, j == 0), anchor="mm")
                ly += 32

    # Crisp outer black border + bottom rule
    bot = 124 + len(rows) * row_h
    d.rectangle([col_x[0], 42, col_x[4], bot], outline=BLK, width=4)
    for x in col_x[1:-1]:
        d.line([(x, 124), (x, bot)], fill=RULE, width=2)

    d.text((W // 2, H - 30), "Always individualise renal prescriptions using current serum electrolytes, urine output, body weight, and dialysis schedule.",
           fill=MUTED, font=fnt(25, False), anchor="mm")
    save_2x(img, "fig5_2_hd_vs_pd")


if __name__ == "__main__":
    make_liver_progression()
    make_pancreatitis_pathway()
    make_bp_dash_chart()
    make_ckd_stages()
    make_hd_vs_pd()
