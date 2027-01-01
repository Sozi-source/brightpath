"""Compose a crisp 16:9 (1280x720) Marketplace display card thumbnail showcasing
the full 6x9 front cover of Starting Solids Right on an editorial cream/forest card.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ASSETS = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\BOOKS\_assets\child_feeding")
COVER_SRC = ASSETS / "cover_front_6x9.png"
OUT = ASSETS / "thumbnail_16x9.jpg"

W, H = 1280, 720
CREAM = "#FEF9E5"
FOREST = "#14532D"
GOLD = "#B45309"
INK = "#111827"
SLATE = "#374151"

F_SERIF_B = r"C:\Windows\Fonts\georgiab.ttf"
F_SANS_B = r"C:\Windows\Fonts\calibrib.ttf"
F_SANS = r"C:\Windows\Fonts\calibri.ttf"


def build_thumbnail() -> None:
    img = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(img)

    # Right editorial dark forest panel backdrop
    d.rectangle([0, 0, W, 18], fill=FOREST)
    d.rectangle([0, 18, W, 24], fill=GOLD)
    d.rectangle([0, H - 14, W, H], fill=FOREST)

    # Load 6x9 cover and place full-height cleanly on the left with soft shadow
    with Image.open(COVER_SRC) as raw:
        cov = raw.convert("RGB")
        target_h = 612
        target_w = int(round(cov.width * (target_h / cov.height)))
        cov_resized = cov.resize((target_w, target_h), Image.Resampling.LANCZOS)

    cx, cy = 84, 54
    shadow = Image.new("RGBA", (target_w + 32, target_h + 32), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.rectangle([16, 16, 16 + target_w, 16 + target_h], fill=(17, 24, 39, 75))
    shadow = shadow.filter(ImageFilter.GaussianBlur(10))

    rgba = img.convert("RGBA")
    rgba.paste(shadow, (cx - 12, cy - 8), shadow)
    img = rgba.convert("RGB")
    img.paste(cov_resized, (cx, cy))
    d = ImageDraw.Draw(img)
    d.rectangle([cx, cy, cx + target_w, cy + target_h], outline="#D1D5DB", width=2)

    # Right column crisp typography (no clutter, high contrast)
    rx = cx + target_w + 68
    d.text((rx, 108), "KENYAN PARENT HANDBOOK", font=ImageFont.truetype(F_SANS_B, 24), fill=FOREST)
    d.text((rx, 154), "Starting Solids", font=ImageFont.truetype(F_SERIF_B, 66), fill=INK)
    d.text((rx, 228), "Right", font=ImageFont.truetype(F_SERIF_B, 66), fill=INK)
    d.line([(rx, 316), (rx + 140, 316)], fill=GOLD, width=5)

    d.text((rx, 344), "Feeding Babies 6–24 Months with", font=ImageFont.truetype(F_SANS, 30), fill=SLATE)
    d.text((rx, 384), "Everyday Local Kenyan Foods", font=ImageFont.truetype(F_SANS, 30), fill=SLATE)

    bullets = [
        "•  Thick Uji Spoon Test & Enriched Bowls",
        "•  250 mL Cup Portions & Safe Textures",
        "•  7-Day Kenyan Menu & 8 Quick Recipes",
        "•  WHO (2023) & Kenya MoH Aligned",
    ]
    by = 456
    f_b = ImageFont.truetype(F_SANS_B, 25)
    for b in bullets:
        d.text((rx, by), b, font=f_b, fill=FOREST)
        by += 40

    img.save(str(OUT), "JPEG", quality=92, optimize=True)
    print(f"SAVED 16:9 THUMBNAIL: {OUT} ({OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    build_thumbnail()
