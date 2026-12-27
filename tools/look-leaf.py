"""Makes art/leaf.webp, the photographed ferns, needles and leaves that js/look-tex.js lays over its drawn ones.

python3 tools/look-leaf.py <pictures> <bake> [--sheet=x.jpg]
pictures: a folder with Poly Haven's 2k <name>_diff_2k.jpg and <name>_alpha_2k.png (names in art/land/SOURCES.md). bake: the folder of tools/look-bake.mjs, for leaf.raw.
The picture is 1024 wide and 2048 high: the two layers of the leaf array one above the other, laid out as CELL in js/look-cell.js says. Stems are at the top of a cell.
Each cell is given the mean colour of the drawn one, so the forest keeps its light; empty cells keep the drawing.
"""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

SRC, BAKE = [a for a in sys.argv[1:] if not a.startswith('--')][:2]
SHEET = next((a[8:] for a in sys.argv if a.startswith('--sheet=')), None)
Z, K = 1024, 2  # K: cells are put together twice as large
R = random.Random(12)


def sprites(name, pick, least=4000):
    """The separate things in a picture, largest kept, by their number from top to bottom. Each stands on its stem: (image, x of the stem)."""
    a = np.dstack([np.array(Image.open(f'{SRC}/{name}_diff_2k.jpg').convert('RGB')), np.array(Image.open(f'{SRC}/{name}_alpha_2k.png').convert('I'), dtype=float).clip(0, None)])
    alpha = a[..., 3] / a[..., 3].max() * 255
    lab, n = nd.label(alpha > 110)
    size = nd.sum(alpha > 110, lab, range(1, n + 1))
    keep = [(i + 1, o) for i, o in enumerate(nd.find_objects(lab)) if size[i] > least]
    out = []
    for k in pick:
        i, o = keep[k]
        o = tuple(slice(max(0, s.start - 3), s.stop + 3) for s in o)
        mine = nd.binary_dilation(lab[o] == i, iterations=2)
        im = np.dstack([a[o][..., :3], alpha[o] * mine]).astype(np.uint8)
        im = im[np.any(im[..., 3] > 110, axis=1)]
        foot = np.nonzero((im[-max(4, len(im) // 40):, :, 3] > 110).any(0))[0]
        # Colour runs out under the empty parts, so no bright edge shows
        near = nd.distance_transform_edt(im[..., 3] < 110, return_distances=False, return_indices=True)
        im[..., :3] = im[..., :3][tuple(near)]
        out.append((Image.fromarray(im, 'RGBA'), float(foot.mean())))
    return out


class Cell:
    """Drawn with the stem at the foot of the picture and y up; units are 512 to a cell."""
    def __init__(self, size):
        self.s, self.k = size, size * K / 512
        self.im = Image.new('RGBA', (size * K, size * K), (60, 70, 34, 0))

    def put(self, sprite, x, y, a, length, wide=1.0, shade=1.0, flip=False):
        """a: where it grows, 0 straight up, clockwise in radians. length: in cell units."""
        im, foot = sprite
        if flip:
            im, foot = im.transpose(Image.FLIP_LEFT_RIGHT), im.width - foot
        q = length * self.k / im.height
        w, h = max(1, round(im.width * q * wide)), max(1, round(im.height * q))
        im, foot = im.resize((w, h), Image.LANCZOS), foot * q * wide
        if shade != 1:
            d = np.array(im).astype(float); d[..., :3] *= shade; im = Image.fromarray(d.clip(0, 255).astype(np.uint8), 'RGBA')
        side = int(2 * math.hypot(w, h)) + 4
        board = Image.new('RGBA', (side, side), (60, 70, 34, 0))
        board.paste(im, (round(side / 2 - foot), side // 2 - h))
        board = board.rotate(-math.degrees(a), Image.BICUBIC)
        at = (round(x * self.k - side / 2), round((512 - y) * self.k - side / 2))
        full = Image.new('RGBA', self.im.size, (60, 70, 34, 0)); full.paste(board, at)
        self.im = Image.alpha_composite(self.im, full)

    def stem(self, pts, w0, w1, col):
        d = ImageDraw.Draw(self.im)
        n = 24
        P = [bez(pts, i / n) for i in range(n + 1)]
        for i in range(n):
            w = (w0 + (w1 - w0) * i / n) * self.k
            c = tuple(int(v * R.uniform(.85, 1.15)) for v in col) + (255,)
            a, b = [(p[0] * self.k, (512 - p[1]) * self.k) for p in P[i:i + 2]]
            d.line([a, b], fill=c, width=max(1, round(w)))
            d.ellipse([b[0] - w / 2, b[1] - w / 2, b[0] + w / 2, b[1] + w / 2], fill=c)

    def done(self):
        return self.im.resize((self.s, self.s), Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM)


def bez(p, t):
    if len(p) == 2: return [p[0][i] * (1 - t) + p[1][i] * t for i in (0, 1)]
    return [p[0][i] * (1 - t) ** 2 + 2 * p[1][i] * t * (1 - t) + p[2][i] * t * t for i in (0, 1)]


BARK, GREEN = (62, 46, 32), (74, 72, 34)
fir = sprites('fir_tree_01_twig', [1, 2, 6, 7])
fern, clover = sprites('fern_02', [0, 1, 2, 3, 4]), sprites('shrub_sorrel_01', [0, 1, 4])
small, broad = sprites('shrub_04', [1, 2, 7, 8, 9]), sprites('shrub_01', [0, 5, 8, 9])
blade = sprites('grass_medium_02', [1, 3, 4, 5, 0, 1, 4, 2])


def frond():
    c = Cell(512); c.put(fern[0], 256, 4, 0, 502, 3.6); return c.done()


def spray(n, wide, lean, big, seed):
    """A flat branch: side twigs on both sides of a stem, long below and short at the tip."""
    R.seed(seed); c = Cell(512); mid = [(256, 0), (256 + 26 * math.sin(seed), 240), (256, 440)]; todo = []
    for i in range(n):
        for s in (-1, 1):
            t = .02 + (i + R.random() * .6) / n * .90
            todo.append((R.random(), t, s, (wide * (1 - t * .62) * R.uniform(.82, 1.12) + 50) * (.75 if t < .1 else 1)))
    for q, t, s, l in sorted(todo):
        x, y = bez(mid, t); c.put(R.choice(fir), x, y, s * (lean - t * .45 + R.uniform(-.14, .14)), l * big, 1, .78 + q * .38, R.random() < .5)
    c.stem(mid, 7, 3, BARK)
    for t in (.35, .6, .82): x, y = bez(mid, t); c.put(fir[1], x, y, R.uniform(-.25, .25), 130 * big, 1, 1.1)
    c.put(fir[0], *bez(mid, .93), 0, 95 * big + 20, 1, 1.15)
    return c.done()


def drape():
    R.seed(5); c = Cell(512); todo = []
    for i in range(24):
        x = 26 + (i + R.random()) / 24 * 460; todo.append((R.random(), x, (.40 + .60 * math.sin(x / 512 * math.pi)) * R.uniform(210, 430)))
    for q, x, l in sorted(todo): c.put(R.choice(fir), x, 2, R.uniform(-.28, .28), min(l, 490), .85, .72 + q * .42, R.random() < .5)
    return c.done()


def leafy(leaves, stems, spread, per, size, tall, col, seed, res=512):
    R.seed(seed); c = Cell(res); todo = []
    for i in range(stems):
        a = (i - (stems - 1) / 2) * spread + R.uniform(-.06, .06); l = tall * R.uniform(.72, 1.04) * (1 - abs(a) * .16)
        p = [(256 + R.uniform(-12, 12), 0), (256 + math.sin(a) * l * .25, l * .55), (256 + math.sin(a) * l, math.cos(a) * l)]
        c.stem(p, 5, 2, col); todo += [(R.random(), p, .16 + (k + R.random()) / per * .84, 1 if k % 2 else -1, a) for k in range(per)]
    for q, p, t, s, a in sorted(todo, key=lambda e: e[0]):
        x, y = bez(p, t); c.put(R.choice(leaves), x, y, a + s * (R.uniform(.4, 1.25) if t < .93 else .1), size * R.uniform(.72, 1.15), R.uniform(.7, 1), .68 + q * .5 + t * .1, R.random() < .5)
    return c.done()


def grass():
    R.seed(8); c = Cell(256)
    for i in range(120):
        x = 256 + R.uniform(-80, 80); b = R.choice(blade); c.put(b, x, 0, (x - 256) / 190 + R.uniform(-.34, .34), R.uniform(200, 480), .85, R.uniform(.7, 1.15), R.random() < .5)
    return c.done()


def sorrel():
    R.seed(3); c = Cell(256); at = [(256 + R.uniform(-175, 175), R.uniform(150, 420)) for _ in range(15)]
    for x, y in at: c.stem([(256 + (x - 256) * .25, 0), (x, y * .5), (x, y)], 5, 4, GREEN)
    for x, y in sorted(at, key=lambda p: p[1]):
        im, _ = R.choice(clover); l = R.uniform(135, 170); a = R.uniform(-.9, .9); c.put((im, im.width / 2), x - math.sin(a) * l / 2, y - math.cos(a) * l / 2, a, l, 1, R.uniform(.8, 1.12))
    return c.done()


out = Image.new('RGBA', (Z, Z * 2), (0, 0, 0, 0)); old = np.fromfile(f'{BAKE}/leaf.raw', np.uint8).reshape(2, Z, Z, 4)
todo = [  # layer, x, y, picture: x and y as in CELL, times 1024
    (0, 512, 0, frond()), (0, 512, 512, leafy(broad, 9, .25, 15, 70, 400, BARK, 2)), (0, 0, 0, grass()), (0, 256, 0, sorrel()), (0, 0, 256, leafy(small, 15, .115, 15, 72, 430, BARK, 4, 256)),
    (1, 0, 0, spray(11, 205, 1.05, 1, 1)), (1, 512, 0, spray(9, 172, .82, 1, 2)), (1, 0, 512, drape()), (1, 512, 512, spray(19, 215, 1.12, 1, 6))]
lin = lambda v: (np.asarray(v, float) / 255) ** 2.2
for lay, x, y, im in todo:
    n = im.width; d = np.array(im).astype(float); o = old[lay, y:y + n, x:x + n]; a, b = d[..., 3] > 128, o[..., 3] > 128
    want, have = lin(o[b][:, :3]).mean(0), lin(d[a][:, :3]).mean(0); g = want / have; g = g * .8 + (want.mean() / have.mean()) * .2
    d[..., :3] = 255 * (lin(d[..., :3]) * g).clip(0, 1) ** (1 / 2.2); print(lay, x, y, 'covers', round(float(a.mean()), 2), 'drawn', round(float(b.mean()), 2), 'gain', g.round(2))
    d[-3:, :, 3] = 0; d[:, :3, 3] = 0; d[:, -3:, 3] = 0
    out.paste(Image.fromarray(d.astype(np.uint8), 'RGBA'), (x, y + lay * Z))
out.save('art/leaf.webp', quality=86, alpha_quality=92, method=6)
if SHEET:
    s = Image.new('RGB', (Z * 2, Z * 2), (150, 140, 160)); s.paste(out, (0, 0), out)
    for k in (0, 1): p = Image.fromarray(old[k], 'RGBA'); s.paste(p, (Z, Z * k), p)
    s.save(SHEET, quality=88)
