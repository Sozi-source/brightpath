"""Generate crisp, tiny, compressed monochrome anatomical diagrams for DT III Topics 4 & 6
plus compress the generated respiratory tract illustration for fast BrightPath upload."""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import numpy as np

ART = Path(r"C:\Users\sozi\.gemini\antigravity-cli\brain\ca75e43f-f105-4959-a4f2-0d4bf803ddd5")
OUT = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\dt3")
OUT.mkdir(parents=True, exist_ok=True)

BLK = (17, 24, 39)
BODY = (55, 65, 81)
MUTED = (107, 114, 128)
RULE = (209, 213, 219)
G_EPI = (229, 231, 235)   # epidermis light gray
G_DER = (209, 213, 219)   # dermis mid gray
G_SUB = (243, 244, 246)   # subcutaneous soft stipple
G_BURN1 = (156, 163, 175)
G_BURN2 = (107, 114, 128)
G_BURN3 = (31, 41, 55)
WHITE = (255, 255, 255)

FONT_REG = r"C:\Windows\Fonts\segoeui.ttf"
FONT_BOLD = r"C:\Windows\Fonts\segoeuib.ttf"


def fnt(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)


def compress_respiratory() -> None:
    src = ART / "human_respiratory_tract_diagram_1798221967835.jpg"
    if not src.exists():
        return
    im = Image.open(src).convert("RGB")
    arr = np.array(im)
    mask = (arr[:, :, 0] < 248) | (arr[:, :, 1] < 248) | (arr[:, :, 2] < 248)
    ys, xs = np.where(mask)
    y0, y1 = max(0, ys.min() - 24), min(arr.shape[0], ys.max() + 24)
    x0, x1 = max(0, xs.min() - 24), min(arr.shape[1], xs.max() + 24)
    crop = im.crop((x0, y0, x1, y1))
    w, h = crop.size
    if w > 960:
        crop = crop.resize((960, int(h * 960 / w)), Image.Resampling.LANCZOS)
    dst = OUT / "fig1_0_respiratory_anatomy.jpg"
    crop.save(dst, "JPEG", quality=82, optimize=True)
    print(f"Saved: {dst.name} ({crop.size[0]}x{crop.size[1]}, {dst.stat().st_size/1024:.0f} KB)")


def make_burn_depth() -> None:
    """Clean monochrome cross-section block comparing 1st, 2nd, and 3rd degree burn depths."""
    W, H = 2000, 760
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    # Layer y-bounds inside the skin block (x=420..1860)
    bx0, bx1 = 420, 1860
    y_top, y_epi, y_der, y_sub = 170, 270, 490, 640

    # Background normal skin layers
    d.rectangle([bx0, y_top, bx1, y_epi], fill=G_EPI)
    d.rectangle([bx0, y_epi, bx1, y_der], fill=G_DER)
    d.rectangle([bx0, y_der, bx1, y_sub], fill=G_SUB)

    # Burn damage zones across 3 columns
    z_w = (bx1 - bx0) // 3
    zones = [
        ("1st DEGREE", "Superficial\n(Epidermis only)", y_epi - 12, G_BURN1, "Red, painful, dry;\nheals 3–7 days"),
        ("2nd DEGREE", "Partial Thickness\n(Epidermis + Dermis)", y_der - 44, G_BURN2, "Blisters, moist, very\npainful; heals 2–3 wks"),
        ("3rd DEGREE", "Full Thickness\n(Through Subcutaneous)", y_sub, G_BURN3, "White/charred, painless;\nneeds grafting"),
    ]
    for i, (title, sub, depth_y, zcol, note) in enumerate(zones):
        x0 = bx0 + i * z_w
        x1 = x0 + z_w
        cx = (x0 + x1) // 2
        # Shaded burn injury pocket
        pad = 36
        d.rounded_rectangle([x0 + pad, y_top, x1 - pad, depth_y], radius=14, fill=zcol, outline=BLK, width=4)
        # Subtle blister ovals on 2nd degree
        if i == 1:
            for ox in (cx - 80, cx + 60):
                d.ellipse([ox - 46, y_top - 22, ox + 46, y_top + 22], fill=WHITE, outline=BLK, width=4)
        # Vertical separator between zones
        if i > 0:
            d.line([(x0, y_top), (x0, y_sub)], fill=BLK, width=3)
        # Header label above block
        d.text((cx, 72), title, fill=BLK, font=fnt(34, True), anchor="mm")
        d.text((cx, 118), sub.replace("\n", " · "), fill=MUTED, font=fnt(22, False), anchor="mm")
        # Footnote below block
        ny = 678
        for nl in note.split("\n"):
            d.text((cx, ny), nl, fill=BODY, font=fnt(24, False), anchor="mm")
            ny += 32

    # Crisp layer divider lines & outer frame
    d.line([(bx0, y_epi), (bx1, y_epi)], fill=BLK, width=3)
    d.line([(bx0, y_der), (bx1, y_der)], fill=BLK, width=3)
    d.rectangle([bx0, y_top, bx1, y_sub], outline=BLK, width=5)

    # Left layer labels with clean leader lines
    labels = [
        ((y_top + y_epi) // 2, "EPIDERMIS", "(Outer barrier)"),
        ((y_epi + y_der) // 2, "DERMIS", "(Nerves, vessels)"),
        ((y_der + y_sub) // 2, "SUBCUTANEOUS", "(Fat & fascia)"),
    ]
    for ly, ltitle, lsub in labels:
        d.text((370, ly - 14), ltitle, fill=BLK, font=fnt(28, True), anchor="rm")
        d.text((370, ly + 22), lsub, fill=MUTED, font=fnt(22, False), anchor="rm")
        d.line([(384, ly), (bx0 - 6, ly)], fill=BLK, width=3)
        d.ellipse([bx0 - 12, ly - 6, bx0, ly + 6], fill=BLK)

    out = img.resize((1000, 380), Image.Resampling.LANCZOS)
    dst = OUT / "fig4_0_burn_depth.png"
    out.save(dst, "PNG", optimize=True)
    print(f"Saved: {dst.name} ({out.width}x{out.height}, {dst.stat().st_size/1024:.0f} KB)")


def make_joint_anatomy() -> None:
    """Clean monochrome schematic cross-section of a healthy synovial joint."""
    W, H = 1800, 760
    img = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(img)

    cx = 900
    # Outer joint capsule
    d.rounded_rectangle([650, 210, 1150, 550], radius=110, fill=ZEBRA, outline=BLK, width=6)
    # Synovial membrane inner lining
    d.rounded_rectangle([690, 240, 1110, 520], radius=86, fill=WHITE, outline=MUTED, width=5)
    # Upper bone shaft + rounded condyle
    d.rounded_rectangle([800, 48, 1000, 290], radius=24, fill=G_SUB, outline=BLK, width=5)
    d.ellipse([720, 210, 1080, 370], fill=G_SUB, outline=BLK, width=5)
    # Clear joint shaft join
    d.rectangle([806, 200, 994, 280], fill=G_SUB)
    # Lower bone shaft + rounded tibial plateau
    d.rounded_rectangle([800, 470, 1000, 712], radius=24, fill=G_SUB, outline=BLK, width=5)
    d.ellipse([720, 390, 1080, 550], fill=G_SUB, outline=BLK, width=5)
    d.rectangle([806, 480, 994, 560], fill=G_SUB)
    # Articular cartilage caps (crisp gray bands protecting joint space)
    d.arc([728, 224, 1072, 362], start=10, end=170, fill=BODY, width=22)
    d.arc([728, 398, 1072, 536], start=190, end=350, fill=BODY, width=22)
    # Clean synovial fluid cavity gap label dot
    d.ellipse([cx - 6, 374, cx + 6, 386], fill=BLK)

    # Left leader lines
    left_lbls = [
        (165, 800, "Bone (Femur)", "Structural support"),
        (325, 760, "Articular Cartilage", "Smooth shock absorber"),
        (485, 715, "Synovial Membrane", "Secretes joint fluid"),
    ]
    for ly, tx, lt, ls in left_lbls:
        d.text((540, ly - 14), lt, fill=BLK, font=fnt(29, True), anchor="rm")
        d.text((540, ly + 22), ls, fill=MUTED, font=fnt(23, False), anchor="rm")
        d.line([(556, ly), (tx, ly)], fill=BLK, width=3)
        d.ellipse([tx - 7, ly - 7, tx + 7, ly + 7], fill=BLK)

    # Right leader lines
    right_lbls = [
        (255, 1130, "Joint Capsule", "Fibrous outer stability"),
        (380, cx + 6, "Synovial Fluid", "Lubricates & nourishes"),
        (595, 1000, "Bone (Tibia)", "Weight-bearing base"),
    ]
    for ly, tx, lt, ls in right_lbls:
        d.text((1260, ly - 14), lt, fill=BLK, font=fnt(29, True), anchor="lm")
        d.text((1260, ly + 22), ls, fill=MUTED, font=fnt(23, False), anchor="lm")
        d.line([(tx, ly), (1244, ly)], fill=BLK, width=3)
        d.ellipse([tx - 7, ly - 7, tx + 7, ly + 7], fill=BLK)

    out = img.resize((900, 380), Image.Resampling.LANCZOS)
    dst = OUT / "fig6_0_joint_anatomy.png"
    out.save(dst, "PNG", optimize=True)
    print(f"Saved: {dst.name} ({out.width}x{out.height}, {dst.stat().st_size/1024:.0f} KB)")


ZEBRA = (243, 244, 246)
if __name__ == "__main__":
    compress_respiratory()
    make_burn_depth()
    make_joint_anatomy()
