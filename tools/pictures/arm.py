"""Gable's drawing arm: 15 renders with their outlines -> two sheets, public/studio/hand-{l,m}.webp (pencil and hand, in front of his face) and
sleeve-{l,m}.webp (sleeve and the shadow of the arm, behind his chin), and their places into desk.json.
arm-NN.png: the arm and everything the paper is shaded by. all-NN.png: outline of the arm. top-NN.png: outline of pencil and hand where the sleeve does not hide them.
The paper's shading is compared with the other poses, so that only the arm's own shadow stays."""
import json, os, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B = RENDERS + 'gl3/'; O = PUBLIC + 'studio/'; ref = 1200; N = 15
yy, xx = np.mgrid[0:ref, 0:ref]; rr = np.hypot(xx - ref / 2 + .5, yy - ref / 2 + .5) / (ref / 2); lens = np.clip((.985 - rr) / .05, 0, 1); full = []
def place(a, cx, cy, fill=0.): h, w = min(a.shape[0], ref - cy), min(a.shape[1], ref - cx); P = np.full((ref, ref) + a.shape[2:], fill, np.float32); P[cy:cy + h, cx:cx + w] = a[:h, :w]; return P, h, w
load = lambda f: np.asarray(Image.open(B + f).convert('RGBA'), np.float32) / 255
for i in range(N):
    x0, y0, x1, y1 = json.load(open(f'{B}arm-{i:02d}.box')); cx, cy = round(x0 * ref), round(y0 * ref); a, m, t = load(f'arm-{i:02d}.png'), load(f'all-{i:02d}.png'), load(f'top-{i:02d}.png'); assert a.shape == m.shape == t.shape, (i, a.shape, m.shape)
    P, h, w = place(a[..., :3] * a[..., 3:], cx, cy); A, _, _ = place(a[..., 3], cx, cy, np.nan); M, _, _ = place(m[..., 3], cx, cy); K, _, _ = place(t[..., 3], cx, cy); inside = np.clip((.985 - rr) / .004, 0, 1); full.append((P, A, M * inside, np.minimum(K, M) * inside, (cx, cy, w, h)))
stack = np.stack([np.where((M > .004) | (rr > .985), np.nan, A) for P, A, M, K, _ in full]); base = np.nanmin(np.where(np.isnan(stack), 9, stack), 0); base[base > 1] = np.nan
hands, sleeves = [], []
for i, (P, A, M, K, (cx, cy, w, h)) in enumerate(full):
    core = nd.binary_erosion(M > .985, iterations=1); _, (iy, ix) = nd.distance_transform_edt(~core, return_indices=True); near = P[iy, ix]; col = np.where(core[..., None], P, near)
    # colour at the seam of hand and sleeve comes from its own side
    def side(mask): c = nd.binary_erosion(mask, iterations=2) & core; _, (jy, jx) = nd.distance_transform_edt(~c, return_indices=True); return np.where(c[..., None], P, P[jy, jx])
    top, cloth = side(K > .97), side((M - K) > .97)
    if i >= 10:                                                        # high on the sheet the end of the pencil is inside his head and black: give it the colour of the rest, only darker
        dark = (top.max(-1) < .10) & (K > .3); c = (K > .97) & ~nd.binary_dilation(dark, iterations=4); _, (jy, jx) = nd.distance_transform_edt(~c, return_indices=True); top = np.where(nd.binary_dilation(dark, iterations=3)[..., None], P[jy, jx] * .62, top)
    hole = M > .004; own = np.where(np.isnan(A) | np.isnan(base), 0, 1 - (1 - np.nan_to_num(A)) / np.maximum(1 - np.nan_to_num(base), .05)); own = np.where(hole | (np.nan_to_num(base) > .8), 0, own); own = np.clip(own - .035, 0, .6)
    wgt = nd.gaussian_filter((~hole).astype(np.float32), 7); own = np.where(hole, nd.gaussian_filter(own, 7) / np.maximum(wgt, .08), own); own = nd.grey_opening(own, size=(9, 9)); own = nd.gaussian_filter(own, 2.4)
    fr = np.zeros((ref, ref), np.float32); fr[cy + 6:cy + h - 6, cx + 6:cx + w - 6] = 1; own *= nd.gaussian_filter(fr, 14) * np.exp(-(nd.distance_transform_edt(M < .5) / 120) ** 2) * lens
    ch, cs = K * lens, np.clip(M - K, 0, 1) * lens; al = cs + (1 - cs) * own
    hands.append(np.dstack([top * ch[..., None], ch])); sleeves.append(np.dstack([cloth * cs[..., None], al])); print(i, 'hand', int((ch > .5).sum()), 'sleeve', int((cs > .5).sum()), 'shadow', round(float(own.max()), 2))

meta = json.load(open(O + 'desk.json')); pad = 4
def pack(name, cells, scales):
    got = []
    for c in cells: ys, xs = np.where(c[..., 3] > 4 / 255); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); got.append((c[b[1]:b[3], b[0]:b[2]], int(b[0]), int(b[1])))
    w = max(g[0].shape[1] for g in got) + 2 * pad; h = max(g[0].shape[0] for g in got) + 2 * pad; big = []
    for g, _, _ in got: c = np.zeros((h, w, 4), np.float32); c[pad:pad + g.shape[0], pad:pad + g.shape[1]] = g; big.append(c)
    meta[name] = dict(w=round(w / ref, 5), h=round(h / ref, 5), cols=5, rows=3, cells=[[round((x - pad) / ref, 5), round((y - pad) / ref, 5)] for _, x, y in got])
    for s, k, q in scales:
        cw, ch = round(w * k), round(h * k); S = Image.new('RGBA', (5 * cw, 3 * ch))
        for i, c in enumerate(big):
            p = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').resize((cw, ch), Image.LANCZOS), np.float32) / 255; out = np.dstack([np.clip(p[..., :3] / np.maximum(p[..., 3:], 1 / 255), 0, 1), p[..., 3]]); S.paste(Image.fromarray((out * 255).astype(np.uint8), 'RGBA'), ((i % 5) * cw, (i // 5) * ch))
        S.save(f'{O}{name}-{s}.webp', quality=q, alpha_quality=90, method=6); print(f'{name}-{s}.webp', S.size, os.path.getsize(f'{O}{name}-{s}.webp') // 1024, 'KB')
pack('hand', hands, (('l', .86, 82), ('m', .52, 78))); pack('sleeve', sleeves, (('l', .50, 80), ('m', .32, 76)))
json.dump(meta, open(O + 'desk.json', 'w'), separators=(',', ':'))
