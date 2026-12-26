# python3 tools/look-sky.py <folder with the panoramas> : makes art/sky.bin, four photographed skies seen from straight below, in ASTC. js/look-sky.js reads it.
# Order: clear day, winter day, red evening, grey cloud. Sources and licences: art/land/SOURCES.md
import sys, os, numpy as np
from PIL import Image, ImageFilter; Image.MAX_IMAGE_PIXELS = None
import astc_encoder as astc
src = sys.argv[1]; S = 1024; cl = lambda v: np.clip(v, 0, 1); sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(cl((v - a) / (b - a)))
y, x = (np.mgrid[0:S, 0:S].astype(np.float32) + .5) / S * 2 - 1; x, y = x * 1.04, y * 1.04; r = np.hypot(x, y); el = np.pi / 2 - 2 * np.arctan(np.minimum(r, 1.04)); az = np.arctan2(x, y) # the edge of the circle is the horizon
def fill(c, m): # paints over the masked parts with what surrounds them, coarse first
    if min(m.shape) < 2: return c / np.maximum(m[..., None], 1e-6)
    h, w = m.shape; q = lambda v: (v[::2, ::2] + v[1::2, ::2] + v[::2, 1::2] + v[1::2, 1::2]) / 4; n = q(m); d = np.where(n[..., None] > 0, q(c) / np.maximum(n[..., None], 1e-6), 0); up = fill(d * np.minimum(n * 4, 1)[..., None], np.minimum(n * 4, 1)); up = np.pad(up, ((1, 1), (0, 0), (0, 0)), 'edge'); up = np.concatenate([up[:, -1:], up, up[:, :1]], 1); yy, xx = (np.arange(h) + .5) / 2 + .5, (np.arange(w) + .5) / 2 + .5; j, i = yy.astype(int), xx.astype(int); fy, fx = (yy - j)[:, None, None], (xx - i)[None, :, None]; big = (up[j][:, i] * (1 - fx) + up[j][:, i + 1] * fx) * (1 - fy) + (up[j + 1][:, i] * (1 - fx) + up[j + 1][:, i + 1] * fx) * fy
    return c * 1 + big * (1 - m[..., None])
def grow(m, k): im = Image.fromarray((np.hstack([m[:, -64:], m, m[:, :64]]) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k)); return np.asarray(im)[:, 64:-64] > 127
def pano(name, floor, W=4096): # floor: degrees over which nothing stands. Whatever is darker than the sky round it below that, and all under it, is painted over
    im = Image.open(f'{src}/{name}.jpg').convert('RGB').resize((W, W // 2), Image.LANCZOS).crop((0, 0, W, W // 4)); c = np.asarray(im, np.float32) / 255; H = W // 4; g = c @ np.array([.3, .6, .1], np.float32); wide = np.asarray(Image.fromarray((g * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(6)), np.float32) / 255; rough = np.abs(g - wide); deg = 90 - (np.arange(H) + .5) / H * 90
    thin = grow(wide - g > .018, 7) if floor > 20 else np.zeros_like(g, bool); bad = (rough > (.05 if floor > 20 else .07)) & (deg[:, None] < floor); bad = grow(bad, 15); bad = np.maximum.accumulate(bad, 0) | (deg[:, None] < 4); bad = grow(bad, 25); m = 1. - (bad | thin); c = fill(c * m[..., None], m)
    u = (az / (2 * np.pi) + .5) * W % W; v = np.clip((.5 - el / np.pi) * (W // 2), 0, H - 2); i, j = u.astype(int) % W, v.astype(int); a, b = (u - np.floor(u))[..., None], (v - j)[..., None]; k = (i + 1) % W
    return (c[j, i] * (1 - a) + c[j, k] * a) * (1 - b) + (c[j + 1, i] * (1 - a) + c[j + 1, k] * a) * b
def blur(v, s): im = Image.fromarray((cl(v) * 255).astype(np.uint8)); q = im.resize((S // s, S // s), Image.BOX).resize((S, S), Image.BICUBIC); return np.asarray(q, np.float32) / 255
def sun(c): # where the sun is in the picture, as an azimuth
    l = blur(c, 16).min(2) * (r < .96); j, i = np.unravel_index(np.argmax(l), l.shape); return float(az[j, i]), float(el[j, i]), (x - x[j, i]) ** 2 + (y - y[j, i]) ** 2
def nosun(c, d, size): # the disc is drawn by the game, so it is taken out here
    ring = c[(d > (size * .9) ** 2) & (d < (size * 1.3) ** 2)].mean(0); k = 1 - sm(size * .35, size, np.sqrt(d)); return c * (1 - k[..., None]) + np.minimum(c, ring) * k[..., None]
sky = []; A = []
for name, floor, size in (('abandoned_tank_farm_02', 34, .10), ('winter_lake_01', 7, .10), ('the_sky_is_on_fire', 30, 0)):
    c = pano(name, floor); a, e, d = sun(c); c = nosun(c, d, size) if size else c; sky.append(c); A.append(round(a, 3) if size else .95); print(name, 'sun', np.degrees([a, e]).round(), 'mean', c[r < .97].mean(0).round(2), 'horizon', c[(r > .85) & (r < .95)].mean(0).round(2))
w = sky[1]; g = (w @ np.array([.3, .6, .1], np.float32)); b = blur(np.dstack([g] * 3), 128)[..., 0]; g = cl(.5 + (g / np.maximum(b, .05) - 1) * 2.1); sky.append(np.dstack([g] * 3)) # cloud on its own, grey around .5
C = astc.ASTCContext(astc.ASTCConfig(astc.ASTCProfile.LDR, 6, 6, quality=85)); swz = astc.ASTCSwizzle.from_str('RGBA'); out = b''; R = np.random.default_rng(1)
for c in sky:
    v = np.dstack([c, np.ones((S, S))]).astype(np.float32)
    while True:
        out += C.compress(astc.ASTCImage(astc.ASTCType.U8, v.shape[1], v.shape[0], data=(cl(v + (R.random(v.shape) - .5) / 255) * 255 + .5).astype(np.uint8).tobytes()), swz)
        if v.shape[0] == 1: break
        v = (v[::2, ::2] + v[1::2, ::2] + v[::2, 1::2] + v[1::2, 1::2]) / 4
open(os.path.join(os.path.dirname(__file__), '..', 'art', 'sky.bin'), 'wb').write(out); print('sun azimuths', A, len(out)); Image.fromarray((cl(np.hstack(sky)) * 255).astype(np.uint8)).resize((2000, 500)).save('/tmp/view/skies.jpg')
