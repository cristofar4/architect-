"""Gable's head: 21 renders -> one sheet, public/studio/head-{l,m}.webp, and its place into desk.json.
The renders are black outside the lens. That black is taken away here, and every cell gets a clear margin so that no cell bleeds into its neighbour."""
import json, os, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B = RENDERS; O = PUBLIC + 'studio/'; ref = 1200; x0, y0 = 204, 72; pad = 4
hs = []
for i in range(21):
    a = np.asarray(Image.open(f'{B}gl/head-{i:02d}.png').convert('RGBA'), np.float32) / 255; h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot(xx + x0 - ref / 2 + .5, yy + y0 - ref / 2 + .5) / (ref / 2); al = a[..., 3] * np.clip((.975 - r) / .006, 0, 1); hs.append(np.dstack([a[..., :3] * al[..., None], al]))
box = None
for a in hs:
    ys, xs = np.where(a[..., 3] > 6 / 255); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
print('box', box); w, h = box[2] - box[0] + 2 * pad, box[3] - box[1] + 2 * pad; cells = []
for a in hs: c = np.zeros((h, w, 4), np.float32); c[pad:-pad, pad:-pad] = a[box[1]:box[3], box[0]:box[2]]; cells.append(c)
meta = json.load(open(O + 'desk.json')); meta['head'] = dict(x=round(float((x0 + box[0] - pad) / ref), 5), y=round(float((y0 + box[1] - pad) / ref), 5), w=round(float(w / ref), 5), h=round(float(h / ref), 5), cols=6, rows=4)
for s, k, q in (('l', .82, 80), ('m', .50, 76)):
    cw, ch = round(w * k), round(h * k); S = Image.new('RGBA', (6 * cw, 4 * ch))
    for i, c in enumerate(cells):                                      # resized with the colour already multiplied by the alpha, or the edges turn dark
        p = np.asarray(Image.fromarray((c * 255 + .5).astype(np.uint8), 'RGBA').resize((cw, ch), Image.LANCZOS), np.float32) / 255; out = np.dstack([np.clip(p[..., :3] / np.maximum(p[..., 3:], 1 / 255), 0, 1), p[..., 3]]); S.paste(Image.fromarray((out * 255).astype(np.uint8), 'RGBA'), ((i % 6) * cw, (i // 6) * ch))
    S.save(f'{O}head-{s}.webp', quality=q, alpha_quality=90, method=6); print(f'head-{s}.webp', S.size, os.path.getsize(f'{O}head-{s}.webp') // 1024, 'KB')
json.dump(meta, open(O + 'desk.json', 'w'), separators=(',', ':')); print(meta['head'])
