from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np

OUT_DIR = Path(r"C:\Users\sozi\Desktop\projects\brightpath\materials\POLISHED NOTES\_assets\icons")
SRC_REV = Path(r"C:\Users\sozi\.gemini\antigravity-cli\brain\ca75e43f-f105-4959-a4f2-0d4bf803ddd5\student_reading_icon_v2_1798218210102.jpg")

NAVY = (0x09, 0x2B, 0x68, 255)
GOLD = (0xB4, 0x53, 0x09, 255)
WHITE = (0xFF, 0xFF, 0xFF, 255)
BG_NAVY = (0xDB, 0xE7, 0xF5, 255)
BG_GOLD = (0xFE, 0xF0, 0xC7, 255)

# 1. Crop student_reading_icon_v2 tightly to badge + apply crisp rounded transparent mask
rev = Image.open(SRC_REV).convert("RGBA")
arr = np.array(rev)
# Find non-white badge bounding box
mask = (arr[:, :, 0] < 248) | (arr[:, :, 1] < 245) | (arr[:, :, 2] < 238)
ys, xs = np.where(mask)
y0, y1 = max(0, ys.min() - 2), min(arr.shape[0], ys.max() + 2)
x0, x1 = max(0, xs.min() - 2), min(arr.shape[1], xs.max() + 2)
rev_crop = rev.crop((x0, y0, x1, y1)).resize((256, 256), Image.Resampling.LANCZOS)
# Smooth rounded alpha mask matching our other badges
alpha = Image.new("L", (512, 512), 0)
ImageDraw.Draw(alpha).rounded_rectangle([16, 16, 496, 496], radius=104, fill=255)
alpha = alpha.resize((256, 256), Image.Resampling.LANCZOS)
rev_crop.putalpha(alpha)
rev_crop.save(OUT_DIR / "icon_review.png", "PNG")
print("Saved: icon_review.png (256x256 cropped AI illustration)")

# 2. Clean, unmistakable monoline Open Book + Angled Pen Writing (NO clunky fingers!)
SZ = 512
img = Image.new("RGBA", (SZ, SZ), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([16, 16, SZ - 16, SZ - 16], radius=104, fill=BG_NAVY)

# Crisp open book (white pages, bold Navy monoline)
lp = [(82, 212), (256, 238), (256, 408), (82, 382)]
rp = [(256, 238), (430, 212), (430, 382), (256, 408)]
d.polygon(lp, fill=WHITE)
d.polygon(rp, fill=WHITE)
d.line(lp + [lp[0]], fill=NAVY, width=22, joint="curve")
d.line(rp + [rp[0]], fill=NAVY, width=22, joint="curve")
# Thick center spine
d.line([(256, 238), (256, 408)], fill=NAVY, width=22)

# Clean ruled lines on left page
for y in (268, 308, 348):
    d.line([(120, y), (218, y + 14)], fill=NAVY, width=16)

# Gold active writing stroke on right page + completed bottom line
d.line([(294, 314), (334, 308)], fill=GOLD, width=18)
d.line([(294, 358), (392, 344)], fill=NAVY, width=16)

# Clean, bold angled pencil/pen floating sharply into right page
# Draw white halo behind pen so it pops cleanly off the book edge without tinting the white page
d.line([(332, 294), (424, 108)], fill=WHITE, width=76)
# Pen body
d.polygon([(334, 250), (402, 112), (446, 134), (378, 272)], fill=WHITE, outline=NAVY)
d.line([(334, 250), (402, 112), (446, 134), (378, 272), (334, 250)], fill=NAVY, width=18, joint="curve")
# Top gold cap band
d.line([(388, 144), (430, 166)], fill=GOLD, width=18)
# Crisp triangular nib touching page at (326, 306)
nib = [(326, 306), (334, 250), (378, 272)]
d.polygon(nib, fill=GOLD)
d.line(nib + [nib[0]], fill=NAVY, width=16, joint="curve")
# Rounded joints at pen top
d.ellipse([398, 100, 452, 154], fill=GOLD, outline=NAVY, width=16)

img.resize((256, 256), Image.Resampling.LANCZOS).save(OUT_DIR / "icon_practical.png", "PNG")
print("Saved: icon_practical.png (256x256 clean book+pen)")

# 3. Clean shield alert (no top notch!)
img3 = Image.new("RGBA", (SZ, SZ), (0, 0, 0, 0))
d3 = ImageDraw.Draw(img3)
d3.rounded_rectangle([16, 16, SZ - 16, SZ - 16], radius=104, fill=BG_GOLD)
pts = [(256, 86), (392, 142), (380, 292), (256, 424), (132, 292), (120, 142)]
d3.polygon(pts, fill=WHITE)
for a, b in zip(pts, pts[1:] + [pts[0]]):
    d3.line([a, b], fill=GOLD, width=28)
for pt in pts:
    d3.ellipse([pt[0]-14, pt[1]-14, pt[0]+14, pt[1]+14], fill=GOLD)
d3.rounded_rectangle([241, 174, 271, 292], radius=15, fill=NAVY)
d3.ellipse([238, 314, 274, 350], fill=NAVY)
img3.resize((256, 256), Image.Resampling.LANCZOS).save(OUT_DIR / "icon_alert.png", "PNG")
print("Saved: icon_alert.png (256x256 crisp shield)")
