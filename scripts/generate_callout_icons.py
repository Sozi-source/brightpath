"""Generate crisp, minimal, 4x-supersampled (512->128 px) educational UI icons
matching the BrightPath Navy (#092B68) & Academic Gold (#B45309) palette.

Icons:
- icon_practical.png : Hand holding a pen writing in an open book (Navy + Gold nib)
- icon_review.png    : Student reading an open book (Gold + Navy bookmark/spine)
- icon_objectives.png: Target / bullseye with arrow (Navy + Gold bullseye)
- icon_alert.png     : Shield alert with exclamation mark (Gold + Navy dot)
"""

from __future__ import annotations

from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\icons")
OUT_DIR.mkdir(parents=True, exist_ok=True)

NAVY = (0x09, 0x2B, 0x68, 255)
GOLD = (0xB4, 0x53, 0x09, 255)
WHITE = (0xFF, 0xFF, 0xFF, 255)
BG_NAVY = (0xDB, 0xE7, 0xF5, 255)
BG_GOLD = (0xFE, 0xF0, 0xC7, 255)

SZ = 512
FINAL = 128


def new_canvas(bg_color):
    img = Image.new("RGBA", (SZ, SZ), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([16, 16, SZ - 16, SZ - 16], radius=104, fill=bg_color)
    return img, d


def save_icon(img: Image.Image, name: str) -> None:
    out = img.resize((FINAL, FINAL), Image.Resampling.LANCZOS)
    p = OUT_DIR / f"{name}.png"
    out.save(p, "PNG")
    print(f"Saved: {p} ({FINAL}x{FINAL})")


def make_practical_writing() -> None:
    """Open book with lines + angled pen/pencil writing on the right page (clean flat vector)."""
    img, d = new_canvas(BG_NAVY)

    # Open book pages (crisp white fill with thick navy outline)
    left_page = [(82, 232), (252, 252), (252, 412), (82, 392)]
    right_page = [(260, 252), (430, 232), (430, 392), (260, 412)]
    d.polygon(left_page, fill=WHITE, outline=NAVY)
    d.line(left_page + [left_page[0]], fill=NAVY, width=18, joint="curve")
    d.polygon(right_page, fill=WHITE, outline=NAVY)
    d.line(right_page + [right_page[0]], fill=NAVY, width=18, joint="curve")

    # Center spine cap
    d.line([(256, 250), (256, 414)], fill=NAVY, width=18)

    # Subtle ruled lines on left page
    for y_off in (278, 314, 350):
        d.line([(114, y_off), (222, y_off + 12)], fill=NAVY, width=12)

    # Subtle lines on right page (bottom lines already written)
    d.line([(288, 360), (398, 348)], fill=NAVY, width=12)
    # Active gold writing stroke beneath pen nib
    d.line([(288, 322), (324, 318)], fill=GOLD, width=14)

    # Stylized angled pen/hand holding pen from top-right down to (324, 314)
    # Pen shaft (bold navy rounded bar with white separator)
    d.polygon([(318, 286), (396, 108), (434, 126), (356, 304)], fill=WHITE)
    d.polygon([(324, 282), (396, 118), (424, 132), (352, 296)], fill=NAVY)
    # Gold collar ring near nib
    d.line([(334, 260), (362, 274)], fill=GOLD, width=16)
    # Eraser/end cap (gold)
    d.ellipse([392, 98, 434, 140], fill=GOLD, outline=NAVY, width=12)
    # Nib cone touching page at (318, 318)
    d.polygon([(318, 320), (324, 282), (352, 296)], fill=GOLD, outline=NAVY)
    d.line([(318, 320), (324, 282), (352, 296), (318, 320)], fill=NAVY, width=12, joint="curve")

    # Minimal rounded stylized hand/fingers gripping the pen barrel
    d.ellipse([288, 178, 378, 246], fill=BG_NAVY, outline=NAVY, width=16)
    # Subtle cuff/thumb curve at right
    d.arc([340, 146, 468, 250], start=30, end=170, fill=NAVY, width=16)
    # Finger knuckles holding pen cleanly
    d.rounded_rectangle([302, 194, 386, 224], radius=16, fill=WHITE, outline=NAVY, width=14)
    d.rounded_rectangle([310, 220, 380, 248], radius=14, fill=WHITE, outline=NAVY, width=14)

    save_icon(img, "icon_practical")


def make_review_reading() -> None:
    """Minimalist student head-and-shoulders reading an open book (Gold + Navy accent)."""
    img, d = new_canvas(BG_GOLD)

    # Head (clean circle, crisp white fill, thick gold-brown outline)
    d.ellipse([190, 96, 322, 228], fill=WHITE, outline=GOLD, width=20)
    # Subtle navy hair/cap arc across top of head
    d.arc([190, 96, 322, 228], start=198, end=342, fill=NAVY, width=22)

    # Shoulders arc behind the open book
    d.pieslice([116, 240, 396, 496], start=180, end=360, fill=WHITE, outline=GOLD, width=20)

    # Large open book held up across chest (prominent & unmistakable!)
    left_p = [(84, 272), (250, 298), (250, 424), (84, 398)]
    right_p = [(262, 298), (428, 272), (428, 398), (262, 424)]
    d.polygon(left_p, fill=WHITE, outline=GOLD)
    d.line(left_p + [left_p[0]], fill=GOLD, width=20, joint="curve")
    d.polygon(right_p, fill=WHITE, outline=GOLD)
    d.line(right_p + [right_p[0]], fill=GOLD, width=20, joint="curve")
    # Center spine accent in Navy
    d.line([(256, 296), (256, 426)], fill=NAVY, width=22)

    # Text lines inside open book
    for y in (324, 358):
        d.line([(120, y), (218, y + 14)], fill=GOLD, width=12)
        d.line([(294, y + 14), (392, y)], fill=GOLD, width=12)

    # Hands gripping the outer edges of the book
    d.ellipse([68, 326, 118, 376], fill=WHITE, outline=GOLD, width=16)
    d.ellipse([394, 326, 444, 376], fill=WHITE, outline=GOLD, width=16)

    # Subtle small Navy question-mark badge top-right of head (signals "Review Questions")
    d.ellipse([348, 72, 444, 168], fill=NAVY)
    d.arc([374, 90, 418, 126], start=195, end=35, fill=WHITE, width=11)
    d.line([(412, 112), (396, 124), (396, 132)], fill=WHITE, width=10, joint="curve")
    d.ellipse([389, 141, 403, 155], fill=WHITE)

    save_icon(img, "icon_review")


def make_objectives() -> None:
    """Crisp target / bullseye (Navy + subtle Gold center dot)."""
    img, d = new_canvas(BG_NAVY)
    d.ellipse([96, 96, 416, 416], fill=WHITE, outline=NAVY, width=24)
    d.ellipse([162, 162, 350, 350], outline=NAVY, width=22)
    d.ellipse([222, 222, 290, 290], fill=GOLD)
    d.line([(412, 100), (272, 240)], fill=NAVY, width=22)
    d.polygon([(422, 90), (370, 90), (422, 142)], fill=NAVY)
    save_icon(img, "icon_objectives")


def make_alert() -> None:
    """Shield with exclamation mark (Gold + Navy exclamation)."""
    img, d = new_canvas(BG_GOLD)
    pts = [(256, 86), (392, 142), (380, 292), (256, 426), (132, 292), (120, 142)]
    d.polygon(pts, fill=WHITE)
    d.line(pts + [pts[0]], fill=GOLD, width=26, joint="curve")
    d.line([(256, 178), (256, 292)], fill=NAVY, width=30)
    d.ellipse([238, 316, 274, 352], fill=NAVY)
    save_icon(img, "icon_alert")


if __name__ == "__main__":
    make_practical_writing()
    make_review_reading()
    make_objectives()
    make_alert()
