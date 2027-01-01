"""Compose a clean full-width 16:9 (1280x720) Marketplace display card thumbnail
from the cover artwork with a compact forest/gold bottom title band and no side text.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\BOOKS\_assets\child_feeding")
SCENE_SRC = ASSETS / "Mother Feeding Baby in a Warm Kitchen.png"
OUT = ASSETS / "thumbnail_16x9.jpg"

W, H = 1280, 720
CROP_TOP_Y = 475  # keeps mother's eyes/smile, spoon, and baby's full face unobstructed
BAR_TOP = 626
GOLD_H = 5
TOP_BAR_H = 8
TOP_GOLD_H = 4

FOREST = "#14532D"
GOLD = "#B45309"
TITLE_WHITE = "#FFFFFF"
SUB_GOLD = "#FDE68A"

F_SERIF_B = r"C:\Windows\Fonts\georgiab.ttf"
F_SERIF_I = r"C:\Windows\Fonts\georgiai.ttf"


def build_thumbnail() -> None:
    with Image.open(SCENE_SRC) as raw:
        rgb = raw.convert("RGB")
        rw, rh = rgb.size
        crop_h = int(round(rw * (H / W)))
        max_top = max(0, rh - crop_h)
        y0 = min(max(0, CROP_TOP_Y), max_top)
        img = rgb.crop((0, y0, rw, y0 + crop_h)).resize(
            (W, H), Image.Resampling.LANCZOS
        )

    d = ImageDraw.Draw(img)

    # Top hairline accent matching cover_front_6x9.png
    d.rectangle([0, 0, W, TOP_BAR_H], fill=FOREST)
    d.rectangle([0, TOP_BAR_H, W, TOP_BAR_H + TOP_GOLD_H], fill=GOLD)

    # Compact full-width forest footer band with centered title + subtitle
    d.rectangle([0, BAR_TOP, W, H], fill=FOREST)
    d.rectangle([0, BAR_TOP, W, BAR_TOP + GOLD_H], fill=GOLD)

    title = "Starting Solids Right"
    sub = "A Practical Kenyan Parent Handbook  ·  6–24 Months"
    f_title = ImageFont.truetype(F_SERIF_B, 46)
    f_sub = ImageFont.truetype(F_SERIF_I, 21)

    t_box = d.textbbox((0, 0), title, font=f_title)
    s_box = d.textbbox((0, 0), sub, font=f_sub)
    t_w, t_h = t_box[2] - t_box[0], t_box[3] - t_box[1]
    s_w, s_h = s_box[2] - s_box[0], s_box[3] - s_box[1]

    gap = 10
    content_top = BAR_TOP + GOLD_H
    bar_h = H - content_top
    start_y = content_top + (bar_h - (t_h + gap + s_h)) / 2

    d.text(((W - t_w) / 2 - t_box[0], start_y - t_box[1]), title, font=f_title, fill=TITLE_WHITE)
    d.text(((W - s_w) / 2 - s_box[0], start_y + t_h + gap - s_box[1]), sub, font=f_sub, fill=SUB_GOLD)

    img.save(str(OUT), "JPEG", quality=92, optimize=True)
    print(f"SAVED FULL-WIDTH 16:9 THUMBNAIL: {OUT} ({OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    build_thumbnail()
