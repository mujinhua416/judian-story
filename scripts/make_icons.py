from pathlib import Path
import math
import os
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / 'public'
INK = '#1e2d26'
CREAM = '#f4ead6'
GOLD = '#e9cf9d'
CORAL = '#dca278'

def _font(size):
    for candidate in ['C:/Windows/Fonts/simsun.ttc', 'C:/Windows/Fonts/STSONG.TTF', 'C:/Windows/Fonts/NotoSerifSC-VF.ttf', '/System/Library/Fonts/Songti.ttc', '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc']:
        if os.path.exists(candidate):
            try: return ImageFont.truetype(candidate, size)
            except Exception: pass
    return ImageFont.load_default()

def _star(draw, cx, cy, r_out, r_in, color):
    pts = []
    for i in range(8):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(-90 + i * 45)
        pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    draw.polygon(pts, fill=color)

def make_icon(size, maskable=False):
    s = 4
    n = size * s
    img = Image.new('RGB', (n, n), '#16231d')
    d = ImageDraw.Draw(img)
    k = n / 1024
    def sc(*v): return tuple(round(x * k) for x in v)
    # deep evergreen field with a warm light pooling from the upper right
    for i in range(70, 0, -1):
        alpha = int(10 + (1 - i / 70) * 24)
        r = int((330 + i * 9) * k)
        x = 690 * k; y = 260 * k
        overlay = Image.new('RGB', (n, n), (0, 0, 0))
        od = ImageDraw.Draw(overlay)
        od.ellipse((x - r, y - r, x + r, y + r), fill=(104, 90, 60))
        img = Image.blend(img, overlay, alpha / 255 / 6)
    d = ImageDraw.Draw(img)
    # inset hairlines
    d.rounded_rectangle(sc(72, 72, 952, 952), radius=round(230 * k), outline='#5b6250', width=round(4 * k))
    d.rounded_rectangle(sc(106, 106, 918, 918), radius=round(204 * k), outline='#3d493e', width=round(2 * k))
    # orbit ring + serif glyph seal
    d.ellipse(sc(190, 190, 834, 834), outline='#7b8069', width=round(3 * k))
    font = _font(round(470 * k))
    text = '句'
    box = d.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    d.text(((1024 * k - tw) / 2 - box[0], (1024 * k - th) / 2 - box[1] - 22 * k), text, font=font, fill=CREAM)
    # gold star + terracotta full-stop
    _star(d, 792 * k, 258 * k, 70 * k, 24 * k, GOLD)
    d.ellipse(sc(748, 742, 872, 866), fill=INK)
    d.ellipse(sc(764, 758, 856, 850), fill=INK, outline='#7b8069', width=round(3 * k))
    d.ellipse(sc(790, 784, 830, 824), fill=CORAL)
    # tiny publisher's dot lower left
    d.ellipse(sc(184, 760, 208, 784), fill='#8d927c')
    d.ellipse(sc(228, 760, 252, 784), fill='#5e6959')
    return img.resize((size, size), Image.Resampling.LANCZOS)

for size, name in [(192, 'icon-192.png'), (512, 'icon-512.png')]:
    make_icon(size).save(OUT / name)
make_icon(512, maskable=True).save(OUT / 'icon-maskable-512.png')
print('icons generated')
