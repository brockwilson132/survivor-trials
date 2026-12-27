# Makes art/folk/*.bin, the pictures of the people in art/folk.bin: skin, relief and hair of each head, and the cloth of each body, in ASTC with all smaller sizes, which the headset reads directly.
#   python3 -I tools/folk-pictures.py <library>/Assets/Avatars <folder with astc_encoder>
# Needs numpy, pillow and astc-encoder-py. Sizes and order are read by js/folk-shade.js: change both together.
import sys, os, glob, json; sys.path.insert(0, sys.argv[2])
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
import astc_encoder as astc
LIB, HERE = sys.argv[1], os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../art/folk'); PEOPLE = json.load(open(os.path.join(HERE, 'folk-people.json')))
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 0) ** (1 / 2.4) - .055)
def find(name, what): d = [x for k in ('Adults', 'Professions') for x in glob.glob(f'{LIB}/{k}/{name}/Textures/*{what}*.tga') if 'wr' not in os.path.basename(x).split(what)[1]]; return Image.open(d[0]) if d else None
def press(im, block, color):
    """im: float array 0..1, linear if color, h w 4. Every size down to one block is averaged from the one before."""
    p = astc.ASTCProfile.LDR_SRGB if color else astc.ASTCProfile.LDR; c = astc.ASTCContext(astc.ASTCConfig(p, block, block, quality=80)); s = astc.ASTCSwizzle.from_str('RGBA'); out = []
    while True:
        v = im.copy(); v[..., :3] = srgb(v[..., :3]) if color else v[..., :3]; b = np.ascontiguousarray((np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)); out.append(c.compress(astc.ASTCImage(astc.ASTCType.U8, b.shape[1], b.shape[0], data=b.tobytes()), s))
        if im.shape[0] == 1: return b''.join(out)
        a = im[..., 3:]; w = a + 1e-4; q = np.concatenate([im[..., :3] * w, w], -1); h = im.shape[0] // 2; q = q.reshape(h, 2, h, 2, 4).mean((1, 3)); im = np.concatenate([q[..., :3] / q[..., 3:], q[..., 3:] - 1e-4], -1).astype(np.float32)
def shrink(im, size): return im if im.size[0] == size else im.resize((size, size), Image.BOX if im.size[0] % size == 0 else Image.LANCZOS)
def color(im, size): a = np.asarray(shrink(im.convert('RGBA'), size), np.float32) / 255; a = a.copy(); a[..., :3] = lin(a[..., :3]); return a
def spread(a):
    """The colors of locks run on under the see-through parts, so no dark rim shows."""
    c, w = a[..., :3] * a[..., 3:], a[..., 3:].copy(); s = c.copy(); W = w.copy(); r = 1
    while r < a.shape[0] // 4:
        for ax in (0, 1): s = s + np.roll(s, r, ax) + np.roll(s, -r, ax); W = W + np.roll(W, r, ax) + np.roll(W, -r, ax)
        k = 1 / np.maximum(W.max(), 1); s *= k; W *= k; m = w < .02; f = (W[..., :1] > 1e-6) & m; c = np.where(f, s / np.maximum(W, 1e-6), c); w = np.where(f, 1, w); r *= 2
    a = a.copy(); a[..., :3] = np.where(a[..., 3:] > .5, a[..., :3], c / np.maximum(w, 1e-6)); return a
def relief(im, size): a = np.asarray(shrink(im.convert('RGB'), size), np.float32) / 255; return np.concatenate([a, np.ones_like(a[..., :1])], -1)
# What is written on the paramedics' clothes, in parts of the picture: left, top, right, bottom. It is woven over from both sides.
SIGNS = [(.392, .280, .600, .335), (.548, .484, .598, .545), (.829, .511, .878, .571)]
def weave(a):
    n = a.shape[0]
    for l, t, r, b in SIGNS:
        l, t, r, b = (int(v * n) for v in (l, t, r, b))
        if r - l > .15 * n: a[t:b, l:r] = a[2 * t - b:t, l:r][::-1]; continue # the wide one: the cloth beside it, mirrored
        k = np.linspace(0, 1, r - l)[None, :, None]; w = r - l; L, R = a[t:b, l - w // 3:l], a[t:b, r:r + w // 3]; q = L.shape[1]; ix = np.arange(w) % (2 * q); ix = np.where(ix < q, q - 1 - ix, ix - q); iy = np.arange(w)[::-1] % (2 * R.shape[1]); iy = np.where(iy < R.shape[1], iy, 2 * R.shape[1] - 1 - iy)
        a[t:b, l:r] = L[:, ix] * (1 - k) + R[:, iy] * k
    return a
def cloth(im, size):
    """Shade, reflecting band, dark cloth: the arena gives the colors. Hands and boots stay a photograph."""
    a = weave(np.asarray(im.convert('RGB').resize((2048, 2048)), np.float32).copy() / 255); y, x = np.mgrid[0:2048, 0:2048] / 2048; l = lin(a); mx, mn = a.max(-1), a.min(-1); blue = np.clip((a[..., 2] - a[..., 0]) / np.maximum(mx, .05) * 2.2 - .35, 0, 1); lum = l @ np.array([.3, .59, .11]); band = (1 - blue) * np.clip((mx - .27) / .08, 0, 1); dark = (1 - blue) * (1 - band)
    shade = blue * l[..., 2] / .52 + band * lum / .62 + dark * lum / .020; o = np.stack([np.clip(shade / 2, 0, 1), lin(band), lin(dark), np.ones_like(lum)], -1)
    keep = (y > .80) & ((x < .26) | (x > .74)) & (a[..., 0] > a[..., 2] * 1.12); o[keep, :3] = l[keep]; g = 2048 // size; return o.reshape(size, g, size, g, 4).mean((1, 3)).astype(np.float32)
def head(job):
    id, name = job; f = open(f'{OUT}/{id}.bin', 'wb'); c = color(find(name, 'head_color'), 1024); f.write(press(c, 8, True)); f.write(press(relief(find(name, 'head_normal'), 512), 8, False)); h = find(name, 'opacity_color')
    if h: f.write(press(spread(color(h, 512)), 6, True))
    q = c[int(.30 * 1024):int(.42 * 1024), int(.40 * 1024):int(.60 * 1024), :3].reshape(-1, 3); return id, [round(float(v), 4) for v in np.median(q, 0)], os.path.getsize(f.name) if not f.close() else 0
def body(job):
    id, name, uni = job; im = find(name, 'body_color'); c = cloth(im, 1024) if uni else color(im, 1024); n = relief(find(name, 'body_normal'), 1024); n = weave(n.copy()) if uni else n; h = c[int(.86 * 1024):int(.92 * 1024), int(.06 * 1024):int(.20 * 1024), :3].reshape(-1, 3)
    with open(f'{OUT}/body-{id}.bin', 'wb') as f: f.write(press(c, 6, True)); f.write(press(n, 6, False))
    return id, [round(float(v), 4) for v in np.median(h, 0)], os.path.getsize(f.name)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); only = sys.argv[3:]; info = os.path.join(OUT, 'people.json'); d = json.load(open(info)) if os.path.exists(info) else {'heads': {}, 'bodies': {}}; ok = lambda i: not only or i in only
    with ProcessPoolExecutor(4) as P:
        for id, m, s in P.map(head, [j for j in PEOPLE['heads'].items() if ok(j[0])]): d['heads'][id] = {'mean': m}; print(id, m, s)
        for id, m, s in P.map(body, [j for j in [(i, n, True) for i, n in PEOPLE['uniforms'].items()] + [(i, PEOPLE['heads'][i], False) for i in PEOPLE['whole']] if ok(j[0])]): d['bodies'][id] = {'hand': m}; print(id, m, s)
    json.dump(d, open(info, 'w'), indent=1)
