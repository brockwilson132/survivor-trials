# python3 tools/look-shape.py <folder with the models> [--sheet=x.jpg] : makes art/land/14.bin (rocks) and 15.bin (crates, chests, barriers), the pictures of the scanned shapes in js/look-shape-data.js, in the same form as the other layers (tools/look-photo.py).
# Run tools/look-shape.mjs first: it writes cells.json, which says which part of which model's picture goes where. Afterwards run tools/look-average.mjs. Needs numpy, pillow and astc-encoder-py.
import sys, os, json, numpy as np
from PIL import Image
import astc_encoder as astc
src = sys.argv[1]; sheet = next((x[8:] for x in sys.argv if x.startswith('--sheet=')), None); S = 1024; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'art', 'land')
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
LEVEL = {'rock_moss_set_01': 1.25, 'rock_moss_set_02': 1.25, 'wooden_crate_02': .8, 'old_military_crate': .62, 'treasure_chest': 1.1, 'concrete_road_barrier_02': .42} # how bright each is drawn, to sit with the photographed ground
def picture(name, kind, box, n, mode='RGB'): # the finest file there is, cut to box (left, top, size) and shrunk to n pixels
    d = os.path.join(src, name); f = [os.path.join(p, x) for p, _, l in os.walk(d) for x in l if x.startswith(f'{name}_{kind}_') and x.endswith('.jpg')]
    if not f: return None
    im = Image.open(max(f, key=lambda p: Image.open(p).size[0])).convert(mode); w = im.size[0]; b = [round(v * w) for v in (box[0], box[1], box[0] + box[2], box[1] + box[2])]; return np.asarray(im.crop(b).resize((n, n), Image.LANCZOS), np.float32) / 255
enc = {p: astc.ASTCContext(astc.ASTCConfig(p, 6, 6, quality=70)) for p in (astc.ASTCProfile.LDR_SRGB, astc.ASTCProfile.LDR)}; swz = astc.ASTCSwizzle.from_str('RGBA')
def chain(v, col):
    while True:
        o = v.copy(); 
        if col: o[..., :3] = srgb(o[..., :3])
        yield (np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)
        if v.shape[0] == 1: return
        v = (v[::2, ::2] + v[1::2, ::2] + v[::2, 1::2] + v[1::2, 1::2]) / 4
def press(v, col): C = enc[astc.ASTCProfile.LDR_SRGB if col else astc.ASTCProfile.LDR]; return b''.join(C.compress(astc.ASTCImage(astc.ASTCType.U8, m.shape[1], m.shape[0], data=m.tobytes()), swz) for m in chain(v, col))
cells = json.load(open(os.path.join(src, 'cells.json'))); shots = []
for layer in sorted({c['layer'] for c in cells}):
    A = np.zeros((S, S, 4), np.float32); B = np.zeros((S, S, 4), np.float32); A[:] = (.1, .1, .09, .55); B[:] = (.5, .5, .85, 1)
    for c in (c for c in cells if c['layer'] == layer):
        x0, y0, x1, y1 = (round(v * S) for v in (c['at'][0], c['at'][1], c['at'][0] + c['at'][2], c['at'][1] + c['at'][2])); n = max(x1 - x0, y1 - y0); name = c['file']; col = lin(picture(name, 'diff', c['from'], n)) * LEVEL[name]; nor = picture(name, 'nor_gl', c['from'], n); arm = picture(name, 'arm', c['from'], n); rough = arm[..., 1] if arm is not None else picture(name, 'rough', c['from'], n, 'L'); l = srgb(col @ np.array([.2126, .7152, .0722], np.float32))
        g = (col @ np.array([.2126, .7152, .0722], np.float32))[..., None]; col = g + (col - g) * {'r': .75, 'w': .68, 't': .7, 'o': .85}.get(name[0], 1.) # greyer: rocks stand in six places, and the crates have weathered
        h, w = y1 - y0, x1 - x0; A[y0:y1, x0:x1, :3] = col[:h, :w]; A[y0:y1, x0:x1, 3] = np.clip(.55 + (l - l.mean()) * .9, .1, 1)[:h, :w]; B[y0:y1, x0:x1, 0] = nor[:h, :w, 0]; B[y0:y1, x0:x1, 1] = 1 - nor[:h, :w, 1]; B[y0:y1, x0:x1, 2] = rough[:h, :w]; B[y0:y1, x0:x1, 3] = arm[:h, :w, 0] if arm is not None else 1
    open(os.path.join(out, f'{layer}.bin'), 'wb').write(press(A, True) + press(B, False)); shots.append(np.hstack([srgb(A[..., :3]), B[..., :3]])); print(layer, 'written')
if sheet: Image.fromarray((np.clip(np.vstack(shots), 0, 1) * 255).astype(np.uint8)).resize((1024, 1024)).save(sheet)
