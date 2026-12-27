# python3 tools/look-photo.py <folder with the source pictures> <folder with map.raw and normal.raw> [layers] [--sheet=x.jpg]
# Makes art/land/<layer>.bin, the landscape's surfaces: photographs of real bark, needles, moss, rock and boards where there are any, the drawn ones where not.
# Every file holds one layer: the colour picture (rgb, height) and the relief picture (slope x, slope y, roughness, occlusion), each 1024 px with all its smaller
# sizes, in ASTC 6x6, which the Quest reads directly. look-land.js loads them. map.raw and normal.raw come from tools/look-bake.mjs. Sources and licences: art/land/SOURCES.md
# Needs numpy, pillow and astc-encoder-py.
import sys, os, numpy as np
from PIL import Image
import astc_encoder as astc
a = [x for x in sys.argv[1:] if x[0] != '-']; src, raw = a[0], a[1]; only = [int(x) for x in a[2].split(',')] if len(a) > 2 else range(14); sheet = next((x[8:] for x in sys.argv if x.startswith('--sheet=')), None)
S = 1024; out = os.path.join(os.path.dirname(__file__), '..', 'art', 'land'); os.makedirs(out, exist_ok=True)
old = np.fromfile(raw + '/map.raw', np.uint8).reshape(-1, S, S, 4); oldn = np.fromfile(raw + '/normal.raw', np.uint8).reshape(-1, S, S, 4)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
cl = lambda v: np.clip(v, 0, 1); lum = lambda c: c @ np.array([.2126, .7152, .0722], np.float32); sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(cl((v - a) / (b - a)))
fx = np.fft.fftfreq(S)[None, :]; fy = np.fft.fftfreq(S)[:, None]
def blur(v, r): # round, tiling, r in pixels
    g = np.exp(-2 * np.pi ** 2 * r * r * (fx ** 2 + fy ** 2)); f = lambda c: np.fft.ifft2(np.fft.fft2(c) * g).real.astype(np.float32); return f(v) if v.ndim == 2 else np.stack([f(v[..., i]) for i in range(v.shape[2])], 2)
def noise(seed, lo, hi, sx=1, sy=1): # tiling noise with features between hi and lo cycles a tile, 0..1
    r = np.random.default_rng(seed); q = np.hypot(fx * S / sx, fy * S / sy); k = np.where((q > 0), 1 / np.maximum(q, lo) * np.exp(-(q / hi) ** 2), 0); v = np.fft.ifft2(np.fft.fft2(r.standard_normal((S, S))) * k).real; v = (v - v.mean()) / v.std(); return cl(.5 + v * .2).astype(np.float32)
def slopes(n): z = np.maximum(n[..., 2], .2); return -n[..., 0] / z, -n[..., 1] / z # height change to the right and up the tile
def solve(p, q): # the height whose slopes these are
    P, Q = np.fft.fft2(p), np.fft.fft2(q); wx, wy = 2j * np.pi * fx, 2j * np.pi * fy; d = np.abs(wx) ** 2 + np.abs(wy) ** 2; d[0, 0] = 1; H = (np.conj(wx) * P + np.conj(wy) * Q) / d; H[0, 0] = 0; H *= 1 - np.exp(-(np.hypot(fx, fy) * S / 3) ** 2); return np.fft.ifft2(H).real.astype(np.float32)
def photo(name, turn=False, flip=False, dx=False): # colour (linear), slopes, height, roughness, occlusion; row 0 is the bottom of the picture
    f = lambda k, m='RGB': np.asarray(Image.open(next(os.path.join(src, x) for x in sorted(os.listdir(src)) if x.lower().startswith(f'{name}_{k}'.lower()))).convert(m).resize((S, S), Image.LANCZOS), np.float32)[::-1] / 255
    c, n = lin(f('diff')), f('nor') * 2 - 1; r, o = f('rough', 'L'), f('ao', 'L')
    if dx: n[..., 1] *= -1
    p, q = slopes(n)
    if flip: c, r, o, p, q = c[:, ::-1], r[:, ::-1], o[:, ::-1], -p[:, ::-1], q[:, ::-1]
    if turn: c, r, o, p, q = (np.rot90(v) for v in (c, r, o, p, q)); p, q = q, -p
    return dict(c=c.astype(np.float32), p=p, q=q, h=solve(p, q), r=r, o=o)
def like(c, k, level=1., hue=.35): # brightness of the drawn layer it replaces, so the light table still fits; hue: how far its colour goes there too
    t = lin(old[k][..., :3] / 255.).reshape(-1, 3).mean(0); m = c.reshape(-1, 3).mean(0); c = c * (lum(t) / lum(m) * level); m = c.reshape(-1, 3).mean(0); return c * (1 + (t * level / m - 1) * hue)
def height(h, k): o = old[k][..., 3] / 255.; h = (h - h.mean()) / h.std(); return cl(o.mean() + np.clip(h, -2.6, 2.6) * o.std() * 1.05)
def pick(P, good, size, seed, n=260): # a new tile sewn from the parts of a photograph where good is high
    r = np.random.default_rng(seed); G = blur(good.astype(np.float32), size * .45); ys, xs = np.where(G > np.quantile(G, .93)); keys = ['c', 'p', 'q', 'h', 'r', 'o']; V = {k: np.zeros_like(P[k]) for k in keys}; best = np.full((S, S), -9., np.float32); y, x = np.mgrid[-size:size, -size:size]; d = np.hypot(x, y) / size
    P = {**P, 'c': P['c'] / np.maximum(blur(P['c'], size * .3), .004) * P['c'][good > .7].mean(0)}; hp = P['h'] - blur(P['h'], size * .5); hp = hp / hp.std(); W = np.zeros((S, S), np.float32)
    for _ in range(n):
        i = r.integers(len(ys)); cy, cx, ty, tx = ys[i], xs[i], *r.integers(0, S, 2); a = np.ix_((cy + y[:, 0]) % S, (cx + x[0]) % S); b = np.ix_((ty + y[:, 0]) % S, (tx + x[0]) % S); w = 1.4 * (1 - d) + hp[a] * .07; w[d > 1] = -9; k = cl((w - best[b]) * 3.2 + .5) * (d < 1)
        for q in keys: V[q][b] += (P[q][a] - V[q][b]) * (k[..., None] if V[q].ndim == 3 else k)
        best[b] = np.maximum(best[b], w)
    V['c'] = V['c'] * (lum(V['c']).mean() / np.maximum(blur(lum(V['c']), 90), .01))[..., None] ** .6; V['h'] = solve(V['p'], V['q']); return V
def pack(c, h, p, q, r, o, relief=1.): s = 1 / np.sqrt((p * relief) ** 2 + (q * relief) ** 2 + 1); return np.dstack([srgb(cl(c)), h]).astype(np.float32), np.dstack([-p * relief * s * .5 + .5, -q * relief * s * .5 + .5, cl(r), cl(o)]).astype(np.float32)
def rise(h, relief): return (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * relief * S / 512, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * relief * S / 512
grey = lambda c, k: c + (lum(c)[..., None] - c) * k
def layer(k):
    if k == 13: # shell sand, evened out so the tile does not show, with nothing drawn to compare it with
        P = photo('coast_sand_01'); c = P['c']; b = blur(c, 90); m = c.reshape(-1, 3).mean(0); c = grey(c * (m / b) ** .85, .1); c = c * (.30 / lum(c).mean()); h = P['h'] / P['h'].std(); return pack(c, cl(.5 + np.clip(h, -2.6, 2.6) * .15), P['p'], P['q'], .8 + P['r'] * .2, P['o'], 1.35)
    if k in (0, 9): # bark. The photograph has a pale and a mossy side; the game grows its own moss, so both are evened out
        P = photo('bark_brown_02', flip=k == 9); c = P['c']; m = blur(c, 60); c = c * (m.reshape(-1, 3).mean(0) / m) ** .8; c = grey(c, .35 if k == 9 else .1); f = 1 - .55 * (1 - sm(-1.4, .1, P['h'] / P['h'].std())); c = like(c, k, 1.0, .3) * f[..., None]; return pack(c, height(P['h'], k), P['p'], P['q'], P['r'], P['o'] ** 1.3, 1.25 if k == 0 else .9)
    if k == 2: # fallen needles
        P = photo('forrest_ground_03'); c = P['c']; b = blur(c, 40); c = b * np.maximum(c / b, .05) ** 1.7; return pack(like(c, k, 1.12, .3), height(P['h'], k), P['p'], P['q'], P['r'], P['o'], 1.5)
    if k == 7: # rock with lichen
        P = photo('mossy_rock'); c = grey(P['c'], .38); return pack(like(c, k, .95, .15), height(P['h'], k), P['p'], P['q'], P['r'], P['o'], 1.2)
    if k == 5: # boards
        P = photo('brown_planks_04', turn=True); P['p'] -= np.median(P['p']); P['q'] -= np.median(P['q']); return pack(like(grey(P['c'], .25), k, 1., .3), height(P['h'], k), P['p'], P['q'], P['r'], P['o'], 1.)
    A = photo('aerial_grass_rock'); C = A['c']; green = C[..., 1] - .5 * C[..., 0] - 1.2 * C[..., 2]; g = sm(np.quantile(green, .35), np.quantile(green, .8), blur(green, 5))
    if k == 1: V = pick(A, g, 130, 5); c = V['c'] * np.array([.86, 1.06, 1.1]); return pack(like(c, k, 1.05, .85), height(V['h'], k), V['p'], V['q'], .9 + V['r'] * .1, V['o'], 1.5)
    if k in (3, 12): # bare earth with small stones; mud is the same earth, wet and trodden smooth
        V = pick(A, 1 - g, 120, 9 + k); c = like(V['c'], k, 1., .45)
        if k == 12: return pack(c, height(V['h'], k), V['p'], V['q'], V['r'], V['o'], 1.7)
        w = old[3][..., 3] / 255.; hh = blur(w, 1.5) * .7 + height(V['h'], 3) * .3; p, q = rise(hh, 3.2); return pack(c * (.72 + .5 * blur(w, 4)[..., None]), hh, p + V['p'] * .5, q + V['q'] * .5, .40 + hh * .45, V['o'])
    if k == 4: # concrete: the drawn pits and chips, with the tone and grain of a real floor
        c = np.asarray(Image.open(src + '/concrete.webp').convert('RGB').resize((S, S), Image.LANCZOS), np.float32)[::-1] / 255; t = lum(lin(c)); t = t / blur(t, 60); o = lin(old[4][..., :3] / 255.); h = cl(old[4][..., 3] / 255. + (t - t.mean()) * .10); p, q = rise(h, 1.4); return pack(o * (t[..., None] ** .7), h, p, q, oldn[4][..., 2] / 255., oldn[4][..., 3] / 255.)
    if k == 8: # old walls: rough blocks laid in courses, each cut from another part of the photographed rock
        R = np.random.default_rng(31); M, K = photo('rock_05'), photo('mossy_rock'); wx, wy = (noise(3, 6, 60) - .5) * 26, (noise(4, 6, 60) - .5) * 22; yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); X, Y = (xx + wx) % S, (yy + wy) % S; rows = np.array([0, 118, 262, 370, 506, 640, 742, 890, S]); c = np.zeros((S, S, 3), np.float32); h = np.zeros((S, S), np.float32); p, q = h.copy(), h.copy(); ro = h.copy()
        for i in range(8):
            y0, y1 = rows[i], rows[i + 1]; cuts = [0]; 
            while cuts[-1] < S: cuts.append(cuts[-1] + int(R.uniform(1.15, 2.5) * (y1 - y0)))
            cuts = np.round(np.array(cuts) * S / cuts[-1]).astype(int); off = R.integers(0, S)
            for a, b in zip(cuts, cuts[1:]):
                u = (X - off - a) % S; m = (u < b - a) & (Y >= y0) & (Y < y1); ex = np.minimum(u, b - a - u)[m]; ey = np.minimum(Y - y0, y1 - Y)[m]; cr = R.uniform(16, 34); e = np.where((ex < cr) & (ey < cr), cr - np.hypot(cr - ex, cr - ey), np.minimum(ex, ey)); top = sm(5, 24, e); sh = R.integers(0, S, 2); Z = K if R.random() < .45 else M; iy, ix = np.where(m); iy, ix = (iy + sh[0]) % S, (ix + sh[1]) % S
                g = grey(Z['c'][iy, ix], .55); g = g / lum(Z['c']).mean() * R.uniform(.72, 1.22) * (np.array([1.04, 1, .93]) if R.random() < .6 else np.array([.98, 1, 1.03])); earth = np.array([.42, .36, .28]) * (.6 + .5 * lum(A['c'])[m] / lum(A['c']).mean())[:, None]; c[m] = earth + (g - earth) * sm(3, 9, e)[:, None]; zh = Z['h'][iy, ix] / Z['h'].std(); h[m] = top * (.62 + R.uniform(-.08, .1)) + .1 + zh * .05 * top; tilt = R.uniform(-.0006, .0006, 2); h[m] += tilt[0] * (u[m] - (b - a) / 2) + tilt[1] * (Y[m] - (y0 + y1) / 2); p[m], q[m] = Z['p'][iy, ix] * top, Z['q'][iy, ix] * top; ro[m] = .9
        h = cl(h); a, b = rise(blur(h, 1.2), 4.2); return pack(like(c, k, .92, .5), h, a + p * .5, b + q * .5, ro, 1 - .75 * cl(blur(h, 14) - h) * 1.6)
    if k == 6: # steel: the drawn plates and rivets, the rust with the colour and grain of photographed rock
        M = photo('rock_05'); o = lin(old[6][..., :3] / 255.); d = lum(M['c']); d = (d / blur(d, 50)) ** 1.5; rust = sm(.0, .06, o[..., 0] - o[..., 2]); o = o * d[..., None] ** (.35 + .65 * rust[..., None]); o = grey(o, .30) * (1 - .30 * rust[..., None]); n = oldn[6] / 255.; h = cl(old[6][..., 3] / 255. + (d - 1) * .08 * rust); p, q = rise(h, 2.2); return pack(o, h, p, q, n[..., 2], n[..., 3])
    return old[k] / 255., oldn[k] / 255.
def chain(v, col): # every smaller size, halved from the one above; colours are averaged as light
    v = v.copy(); 
    if col: v[..., :3] = lin(v[..., :3])
    while True:
        w = v.copy()
        if col: w[..., :3] = srgb(w[..., :3])
        yield (cl(w) * 255 + .5).astype(np.uint8)
        if v.shape[0] == 1: return
        v = (v[::2, ::2] + v[1::2, ::2] + v[::2, 1::2] + v[1::2, 1::2]) / 4
enc = {p: astc.ASTCContext(astc.ASTCConfig(p, 6, 6, quality=70)) for p in (astc.ASTCProfile.LDR_SRGB, astc.ASTCProfile.LDR)}; swz = astc.ASTCSwizzle.from_str('RGBA')
def press(v, col): C = enc[astc.ASTCProfile.LDR_SRGB if col else astc.ASTCProfile.LDR]; return b''.join(C.compress(astc.ASTCImage(astc.ASTCType.U8, m.shape[1], m.shape[0], data=m.tobytes()), swz) for m in chain(v, col))
if __name__ == '__main__':
    made = []
    for k in only:
        m, n = layer(k); made += [m, n]; print(k, 'mean', (m.reshape(-1, 4).mean(0) * 255).round(), *(['was', old[k].reshape(-1, 4).mean(0).round()] if k < len(old) else []), flush=True)
        if '--dry' not in sys.argv: open(f'{out}/{k}.bin', 'wb').write(press(m, 1) + press(n, 0))
    if sheet: w = 420; im = Image.new('RGB', (w * 6, w * -(-len(made) // 6))); [im.paste(Image.fromarray((cl(v[::-1, :, :3]) * 255).astype(np.uint8)).resize((w, w)), (i % 6 * w, i // 6 * w)) for i, v in enumerate(made)]; im.save(sheet)
