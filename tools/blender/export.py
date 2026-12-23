"""export.py <res> <outdir>: geometry + baked light -> house.json (gzip in base64) + one small image per part and layer"""
import sys, json, gzip, base64, os, pickle, struct
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from shapely.geometry import box as rect, Point
import house as H
from geo import *
res, out = int(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True)
D = pickle.load(open(f'atlas_{res}.pkl', 'rb')); B = {l: np.load(f'bake_{res}_{l}.npz') for l in ('day', 'lamp', 'open')}
SCALE = dict(day=1.15, open=1.15, lamp=6.0); PARTS = ['site', 'ground', 'first', 'second', 'roof', 'tree']
def lum(a): return a @ np.array([.2126, .7152, .0722], np.float32)
def enc(x, l): return np.sqrt(np.clip(x / SCALE[l], 0, 1))
PB = {l: np.load(f'bake_{res}_{l}_probes.npz') for l in ('day', 'lamp', 'open') if os.path.exists(f'bake_{res}_{l}_probes.npz')}
def heal(v, k):   # a probe that ended up inside something borrows from its neighbours
    r = D['parts'][k]['rest']; F = r['F']; v = v.copy(); bad = v <= 1e-4; n0 = int(bad.sum())
    for _ in range(12):
        if not bad.any(): break
        s = np.zeros(len(v)); c = np.zeros(len(v))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            for i, j in ((F[:, a], F[:, b]), (F[:, b], F[:, a])): g = ~bad[j]; np.add.at(s, i[g], v[j[g]]); np.add.at(c, i[g], 1)
        f = bad & (c > 0); v[f] = s[f] / c[f]; bad = bad & ~f
    return v, n0
def layer(l, k, s):
    n = k + s
    for f in ([PB[l]] if l in PB and s == '_vtx' else []) + [B[l]] + ([PB['day']] if 'day' in PB and s == '_vtx' else []) + [B['day']]:
        if n in f.files: return f[n]

try:
    import pyoidn
    def denoise(a):
        import denoise_lm; return denoise_lm.run(a)
except Exception as e: denoise = None

def mask_of(d, r):
    im = Image.new('L', (r, r), 0); dr = ImageDraw.Draw(im); uv = d['uv'] * r - .5
    for t in uv[d['F']]: dr.polygon([tuple(p) for p in t], fill=255, outline=255)
    return np.array(im) > 0
sizes = {}
def light_of(l, k):
    v, n0 = heal(lum(layer(l, k, '_vtx')), k)
    if l != 'lamp': print(f'{k}/{l}: {n0} of {len(v)} probes healed')
    return v if l != 'lamp' else np.minimum(v, 6)
def lightmap(k, l):
    d = D['parts'][k]['map']; a = layer(l, k, '_img').astype(np.float32); r = a.shape[0]; m = mask_of(d, r); g = lum(a); g = np.minimum(g, np.percentile(g[m], 99.7) * 1.6)
    idx = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); g = g[tuple(idx)]
    if denoise: g = denoise(g); g = np.where(m, g, g[tuple(idx)])
    e = enc(g, l); tgt = r
    if l == 'lamp' or l == 'open': tgt = min(r, 1024) if k != 'site' or l == 'open' else r // 2
    im = Image.fromarray((e * 255 + .5).astype(np.uint8), 'L')
    if tgt != r: im = im.resize((tgt, tgt), Image.LANCZOS)
    p = f'{out}/{k}-{l}.webp'; im.convert('RGB').save(p, quality=80 if l == 'day' else 74, method=6); sizes[os.path.basename(p)] = os.path.getsize(p)
    if l == 'day' and tgt > 1024: q = f'{out}/{k}-day-s.webp'; im.resize((1024, 1024), Image.LANCZOS).convert('RGB').save(q, quality=78, method=6); sizes[os.path.basename(q)] = os.path.getsize(q)
    elif l == 'day': import shutil; q = f'{out}/{k}-day-s.webp'; shutil.copy(p, q); sizes[os.path.basename(q)] = os.path.getsize(q)

blob = bytearray(); head = dict(parts={}, scale=SCALE)
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size), a.dtype.name]
def delta(a):       # per component differences compress far better
    a = a.astype(np.int64); d = np.diff(a, axis=0, prepend=np.zeros((1,) + a.shape[1:], np.int64)); return d
def zz16(d): return ((d + 32768) % 65536 - 32768).astype(np.int16)
def three(v): return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
def q16(v, lo, hi): return np.round((v - lo) / (hi - lo) * 65535).astype(np.int64)
def order(F, n):    # vertices in the order the triangles ask for them
    seen = np.full(n, -1); c = 0; o = []
    for i in F.ravel():
        if seen[i] < 0: seen[i] = c; c += 1; o.append(i)
    return np.array(o), seen[F]

for k in PARTS:
    d = D['parts'][k]; VV, NN, PP, SS, UV, LL, FF = [], [], [], [], [], [], []; nv = 0
    if 'map' in d:
        m = d['map']; n = len(m['V']); VV.append(m['V']); NN.append(m['N']); PP.append(m['pi']); SS.append(m['S']); UV.append(m['uv']); LL.append(np.tile([0, 0, 0, 255], (n, 1))); FF.append(m['F']); nv += n
    r = d['rest']; n = len(r['V']); L = np.stack([enc(light_of(l, k), l) for l in ('day', 'open', 'lamp')], 1); L[r['K'] == 2] = [enc(.12, 'day'), enc(.3, 'open'), enc(1.3, 'lamp')]
    VV.append(r['V']); NN.append(r['N']); PP.append(r['pi']); SS.append(r['S']); UV.append(np.zeros((n, 2))); LL.append(np.c_[np.round(L * 255), np.zeros(n)]); FF.append(r['F'] + nv)
    V, N, P, S, U, L, F = three(np.concatenate(VV)), three(np.concatenate(NN)), np.concatenate(PP), np.concatenate(SS), np.concatenate(UV), np.concatenate(LL).astype(np.int64), np.concatenate(FF)
    o, F = order(F, len(V)); V, N, P, S, U, L = V[o], N[o], P[o], S[o], U[o], L[o]; E = three(D['parts'][k]['edges'].reshape(-1, 3)).reshape(-1, 6)
    allv = np.concatenate([V, E.reshape(-1, 3)]) if len(E) else V; lo, hi = allv.min(0) - 1e-3, allv.max(0) + 1e-3
    h = dict(lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), nv=len(V), maps='map' in d)
    h['pos'] = put(zz16(delta(q16(V, lo, hi))).T.copy()); h['nor'] = put(np.round(N * 127).astype(np.int8).T.copy()); h['pal'] = put(P.astype(np.uint8)); h['shell'] = put(S.astype(np.uint8))
    h['uv'] = put(zz16(delta(np.round(U * 65535))).T.copy()); h['lit'] = put(L.astype(np.uint8).T.copy()); fi = F.ravel(); h['idx'] = put(zz16(np.diff(fi, prepend=0)))
    if len(E): e = np.concatenate([q16(E[:, :3], lo, hi), q16(E[:, 3:], lo, hi)], 1); h['line'] = put(zz16(delta(e)).T.copy())
    g = D['glass'].get(k + '_glass')
    if g is not None: h['gpos'] = put(q16(three(g['V']), lo, hi).clip(0, 65535).astype(np.uint16)); h['gnor'] = put(np.round(three(g['N']) * 127).astype(np.int8)); h['gidx'] = put(g['F'].astype(np.uint16).ravel())
    head['parts'][k] = h
L = D['leaves']; lp = three(L[:, :3]); lo, hi = lp.min(0) - .01, lp.max(0) + .01; o = np.argsort(L[:, 2]); L, lp = L[o], lp[o]
head['leaves'] = dict(lo=lo.tolist(), hi=hi.tolist(), n=len(L), pos=put(q16(lp, lo, hi).astype(np.uint16)), nor=put(np.round(three(L[:, 3:6]) * 127).astype(np.int8)), misc=put(np.stack([L[:, 6] / 6.2832 * 255, (L[:, 7] - .15) / .2 * 255, L[:, 8] * 255, np.clip(L[:, 9], 0, 1.2) / 1.2 * 255], 1).round().clip(0, 255).astype(np.uint8)))
head['pal'] = [[round(float(c), 4) for c in p] for p in D['pal']]

# rooms: true areas from the plan, one pin each
G = [H.carve(-7.6, -6.6, 7.6, 6.8, 5.5).buffer(-.25), H.carve(-8, -6.3, 8.2, 6.8, 5.9).buffer(-.2), H.carve(-8, -3.1, 2.7, 6.8, 6.7).buffer(-.24)]
S2 = H.carve(-8.4, -7, 8.6, 7.2, 5.35)
R = [('living', 'ground', G[0], rect(-9, -9, 9, .48), (-4.75, -3.55, 1.2)), ('hall', 'ground', G[0], rect(-9, .62, -1.42, 9), (-4.4, 2.75, 1.2)), ('kitchen', 'ground', G[0], rect(-1.28, 1, 9, 9), (2.6, 4.4, 1.7)),
     ('library', 'first', G[1], rect(-9, -9, 9, .43), (-5.0, -3.1, 1.3)), ('piano', 'first', G[1], rect(-9, .57, -1.67, 9), (-4.1, 3.0, 1.5)), ('studio', 'first', G[1], rect(-1.53, 1, 9, 9), (3.3, 4.75, 1.6)),
     ('bedroom', 'second', G[2], rect(-9, -9, 0, 1.28), (-6.0, -1.0, 1.2)), ('bath', 'second', G[2], rect(-9, 1.42, -4.82, 5.03), (-6.6, 3.2, 1.1)), ('child', 'second', G[2], rect(-1.48, 1, 9, 9), (.6, 5.0, 1.2)),
     ('terrace', 'second', S2, rect(2.72, -4, 9, 9), (5.6, 4.9, 1.4))]
head['rooms'] = {n: dict(part=p, area=round(g.intersection(b).area, 1), at=three(np.array([a[0], a[1], a[2] + dict(ground=0, first=3.1, second=6.2)[p]])).round(3).tolist()) for n, p, g, b, a in R}
head['floors'] = {n: round(g.area, 1) for n, g in zip(('ground', 'first', 'second'), G)}
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); raw = struct.pack('<I', len(j)) + j + bytes(blob)
json.dump({'gzip': base64.b64encode(gzip.compress(raw, 9, mtime=0)).decode()}, open(f'{out}/house.json', 'w'), separators=(',', ':')); print('house.json', len(raw) // 1024, 'KB raw ->', os.path.getsize(f'{out}/house.json') // 1024, 'KB')
for k in PARTS:
    if 'map' in D['parts'][k]:
        for l in ('day', 'open', 'lamp'):
            if k == 'roof' and l != 'day': continue
            lightmap(k, l)
print({k: f'{v // 1024}KB' for k, v in sizes.items()}, 'total', sum(sizes.values()) // 1024, 'KB'); print(json.dumps(head['rooms'])); print(head['floors'])
