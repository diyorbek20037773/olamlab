"""logo-original.png (oq fonli) dan sayt fayllarini yasaydi: python website/brand/make_logo.py  (Pillow, numpy, scipy)"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
PUB = HERE.parent / 'public'
im = np.asarray(Image.open(HERE / 'logo-original.png').convert('RGB')).astype(float)[:420]  # pastdagi kulrang chiziqsiz

# Oq fondan ajratish: chetlar yarim shaffof bo'ladi, qo'l ichidagi och joylar esa to'liq qoladi
lo = im.min(2)
soft = np.clip((228 - lo) / 200, 0, 1)
white = lo > 225
lab, n = nd.label(white)
size = nd.sum(white, lab, range(1, n + 1))
bg = np.isin(lab, 1 + np.flatnonzero(size > 5))
edge = nd.binary_dilation(bg, iterations=3)
a = np.where(bg, 0, np.where(edge, soft, 1))
parts, k = nd.label(a > 0)  # siqishdan qolgan mayda dog'lar
a[np.isin(parts, 1 + np.flatnonzero(nd.sum(a > 0, parts, range(1, k + 1)) < 60))] = 0
rgb = np.clip((im - 255 * (1 - a[..., None])) / np.maximum(a[..., None], .02), 0, 255)

ys, xs = np.nonzero(a > .05)
box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)


def image(color, crop):
    return Image.fromarray(np.dstack([color, a * 255]).round().astype('uint8'), 'RGBA').crop(crop)


def save(img, name, h):
    img.resize((round(img.width * h / img.height), h), Image.LANCZOS).save(PUB / name, quality=92, method=6)


# Qorong'i tema: "Olam" harflari (deyarli qora) oq bo'ladi, qolgan ranglar o'zgarmaydi
ink = np.zeros(a.shape, bool)
ink[140:285, 485:902] = True
ink &= rgb.max(2) < 110
dark = rgb.copy()
dark[nd.binary_dilation(ink, iterations=2) & (np.indices(a.shape)[1] >= 485) & (np.indices(a.shape)[1] < 902) & (np.indices(a.shape)[0] >= 146)] = (247, 249, 255)
save(image(rgb, box), 'logo-light.webp', 160)
save(image(dark, box), 'logo-dark.webp', 160)

# Brauzer yorlig'i: faqat qo'l va sayyora, oq yumaloq katakda
ring = nd.label(a > .05)[0]
keep = np.unique(ring[60:330, 60:480][a[60:330, 60:480] > .05])
mark = np.where(np.isin(ring, keep), a, 0)
yy, xx = np.nonzero(mark > .05)
m = Image.fromarray(np.dstack([rgb, mark * 255]).round().astype('uint8'), 'RGBA').crop((xx.min(), yy.min(), xx.max() + 1, yy.max() + 1))
print('logo', box, 'belgi', m.size)
for name, s, r in (('favicon.png', 96, 20), ('apple-touch-icon.png', 180, 0)):
    from PIL import ImageDraw
    big = Image.new('RGBA', (s * 4, s * 4))
    ImageDraw.Draw(big).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), r * 4, 'white')
    w = round(s * 4 * .92)
    t = m.resize((w, round(m.height * w / m.width)), Image.LANCZOS)
    big.alpha_composite(t, ((s * 4 - w) // 2, (s * 4 - t.height) // 2))
    big.resize((s, s), Image.LANCZOS).save(PUB / name, optimize=True)

# Laboratoriya alohida yig'iladi, unga ham nusxa kerak
for name in ('logo-dark.webp', 'favicon.png'):
    (HERE.parents[1] / 'public' / name).write_bytes((PUB / name).read_bytes())
