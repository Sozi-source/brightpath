"""Compose seamless full-bleed 6x9 (1200x1800) editorial front cover using
the optimized Kenyan Mother & Baby Kitchen illustration.
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np

ASSETS = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\BOOKS\_assets\child_feeding")
SRC = ASSETS / "Mother Feeding Baby in a Warm Kitchen.png"
OUT = ASSETS / "cover_front_6x9.png"

W, H = 1200, 1800
WALL_CREAM = (254, 249, 229)  # exact top/bottom cream tone sampled from image
FOREST = "#14532D"
DARK_INK = "#111827"
SLATE = "#374151"
GOLD = "#B45309"
WHITE = "#FFFFFF"

F_SERIF_B = r"C:\Windows\Fonts\georgiab.ttf"
F_SERIF_I = r"C:\Windows\Fonts\georgiai.ttf"
F_SANS_B = r"C:\Windows\Fonts\calibrib.ttf"
F_SANS = r"C:\Windows\Fonts\calibri.ttf"


def build_cover() -> None:
    # 1. Load source portrait (1024x1536), crop only the empty top padding (0..180)
    # and bottom blank apron (1315..1536), keeping full rich mother/baby kitchen scene cleanly
    with Image.open(SRC) as raw:
        rgb = raw.convert("RGB")
        # Keep from y=160 (above headscarf at ~280) down to y=1315 (table bottom edge)
        scene = rgb.crop((0, 160, rgb.width, 1315))
        scale_h = int(round(scene.height * (W / scene.width)))
        scene_resized = scene.resize((W, scale_h), Image.Resampling.LANCZOS)

    # Position scene cleanly between header zone (0..455) and footer band (1595..1800)
    band_top = 1595
    paste_y = band_top - scale_h  # aligns wooden table bottom flush against forest-green footer band!

    # Smoothly feather top 60px of scene_resized into WALL_CREAM so wall join is invisible
    sc_arr = np.array(scene_resized).astype(np.float32)
    feather_px = 64
    alpha = np.linspace(0.0, 1.0, feather_px)[:, None, None]
    wall = np.array(WALL_CREAM, dtype=np.float32)[None, None, :]
    sc_arr[:feather_px] = wall * (1.0 - alpha) + sc_arr[:feather_px] * alpha
    scene_feathered = Image.fromarray(sc_arr.astype(np.uint8), "RGB")

    img = Image.new("RGB", (W, H), WALL_CREAM)
    img.paste(scene_feathered, (0, paste_y))
    d = ImageDraw.Draw(img)

    # Top accent bar + gold trim
    d.rectangle([0, 0, W, 32], fill=FOREST)
    d.rectangle([0, 32, W, 40], fill=GOLD)

    # Eyebrow tag
    f_tag = ImageFont.truetype(F_SANS_B, 27)
    tag = "A PRACTICAL KENYAN PARENT HANDBOOK"
    d.text(((W - d.textlength(tag, font=f_tag)) / 2, 74), tag, font=f_tag, fill=FOREST)

    # Crisp Two-Line Display Title
    f_title = ImageFont.truetype(F_SERIF_B, 96)
    ty = 122
    for ln in ["Starting Solids Right"]:
        # Check fit; if single line too wide, split cleanly into 2 lines
        if d.textlength(ln, font=f_title) <= W - 120:
            d.text(((W - d.textlength(ln, font=f_title)) / 2, ty), ln, font=f_title, fill=DARK_INK)
            ty += 112
        else:
            for sub_ln in ["Starting", "Solids Right"]:
                d.text(((W - d.textlength(sub_ln, font=f_title)) / 2, ty), sub_ln, font=f_title, fill=DARK_INK)
                ty += 106

    # Short gold divider rule
    d.line([(W // 2 - 130, ty + 6), (W // 2 + 130, ty + 6)], fill=GOLD, width=5)

    # Crisp Subtitle cleanly centered above headscarf
    f_sub = ImageFont.truetype(F_SERIF_I, 36)
    sy = ty + 28
    for ln in ["Feeding Your Baby Healthy Local Foods", "from Six to Twenty-Four Months"]:
        d.text(((W - d.textlength(ln, font=f_sub)) / 2, sy), ln, font=f_sub, fill=SLATE)
        sy += 46

    # Bottom footer band aligned cleanly under wooden table edge
    d.rectangle([0, band_top, W, H], fill=FOREST)
    d.rectangle([0, band_top, W, band_top + 6], fill=GOLD)

    f_foot_b = ImageFont.truetype(F_SANS_B, 29)
    f_foot = ImageFont.truetype(F_SANS, 26)
    l1 = "Aligned to WHO (2023) & Kenya Ministry of Health Guidelines"
    l2 = "Portions  •  Enriched Porridge  •  Safe Foods  •  7-Day Local Menus"
    l3 = "By Wilfred Osozi  •  Clinical Nutritionist"
    d.text(((W - d.textlength(l1, font=f_foot_b)) / 2, band_top + 32), l1, font=f_foot_b, fill=WHITE)
    d.text(((W - d.textlength(l2, font=f_foot)) / 2, band_top + 80), l2, font=f_foot, fill="#E5E7EB")
    d.text(((W - d.textlength(l3, font=f_foot_b)) / 2, band_top + 136), l3, font=f_foot_b, fill="#FDE68A")

    # Save optimized crisp PNG (quantized or clean RGB compressed) + fast DOCX JPEG cache auto-runs on build
    img.save(str(OUT), "PNG", optimize=True)
    print(f"SAVED SEAMLESS COVER: {OUT} ({OUT.stat().st_size / 1024:.1f} KB), paste_y={paste_y}, header_end={sy}")


if __name__ == "__main__":
    build_cover()
