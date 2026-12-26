# python3 tools/look-sheet.py out.jpg columns a.jpg b.jpg ... : contact sheet; "before|after" pairs go side by side with columns=2
import sys
from PIL import Image, ImageDraw
out, cols, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
im = [Image.open(f).convert('RGB') for f in fs]; w, h = im[0].size
s = Image.new('RGB', (w * cols, h * ((len(im) + cols - 1) // cols)))
for i, m in enumerate(im):
    m = m.resize((w, h)); ImageDraw.Draw(m).text((8, 6), fs[i].split('/')[-1][:-4], fill=(255, 255, 0)); s.paste(m, (i % cols * w, i // cols * h))
s.save(out, quality=88)
