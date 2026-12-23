"""cast.py <out>: the big letters and Gable -> cast.json"""
import sys, json, gzip, base64, struct, os; sys.path.insert(0, '.')
import numpy as np, gable
from geo import *
from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon; from shapely.ops import unary_union
out = sys.argv[1]; FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/assets/fonts/anybody.woff2')
def outlines(text, wdth, wght):
    f = instantiateVariableFont(TTFont(FONT), dict(wdth=wdth, wght=wght)); gs = f.getGlyphSet(); cm = f.getBestCmap(); cap = f['OS/2'].sCapHeight; r = []
    for ch in text:
        g = cm[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[g].draw(pen); rings, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); on = []
                for i in range(len(pts) - 1): c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); on.append((c, e))
                for c, e in on:
                    s = cur[-1]; cur += [((1 - t) ** 2 * s[0] + 2 * t * (1 - t) * c[0] + t * t * e[0], (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * c[1] + t * t * e[1]) for t in np.linspace(0, 1, 7)[1:]]
            elif op == 'curveTo':
                s = cur[-1]; c1, c2, e = a; cur += [tuple((1 - t) ** 3 * s[k] + 3 * t * (1 - t) ** 2 * c1[k] + 3 * t * t * (1 - t) * c2[k] + t ** 3 * e[k] for k in (0, 1)) for t in np.linspace(0, 1, 9)[1:]]
            elif op in ('closePath', 'endPath'): rings.append(cur)
        g2 = None
        for q in rings:
            q = Polygon([p for i, p in enumerate(q) if p != q[i - 1]]).buffer(0); g2 = q if g2 is None else g2.symmetric_difference(q)
        r.append((ch, g2, f['hmtx'][g][0]))
    return r, cap
CAP, DEPTH = 10.0, 1.9; groups = {}
L, cap = outlines('STOREY', 100, 800); k = CAP / cap; from shapely import affinity
for i, (ch, g, adv) in enumerate(L):
    x0, y0, x1, y1 = g.bounds; g = affinity.scale(affinity.translate(g, -(x0 + x1) / 2, 0), k, k, origin=(0, 0)); p = Part(ch); extrude(p, g.simplify(.012), 0, DEPTH, (lin('#F6F3FA'), PLAIN), .16, lit=0, smooth=32, top=(lin('#F6F3FA'), PLAIN))
    V, N, C, Mi, S, F, K, _ = p.arrays(); groups[f'L{i}'] = (np.stack([V[:, 0], DEPTH / 2 - V[:, 2], V[:, 1]], 1), np.stack([N[:, 0], -N[:, 2], N[:, 1]], 1), C, Mi, F, dict(w=round(float((x1 - x0) * k), 3), adv=round(float(adv * k), 3)))
for n, p in gable.build().items(): V, N, C, Mi, S, F, K, _ = p.arrays(); groups[n] = (V, N, C, Mi, F, dict(at=[gable.JOINTS[n][0], gable.JOINTS[n][2], -gable.JOINTS[n][1]]))
blob = bytearray(); head = {}
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return [o, int(a.size), a.dtype.name]
for n, (V, N, C, Mi, F, ex) in groups.items():
    V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], 1); N = np.stack([N[:, 0], N[:, 2], -N[:, 1]], 1); lo, hi = V.min(0) - 1e-4, V.max(0) + 1e-4
    c = np.clip(np.c_[np.sqrt(np.clip(C[:, :3], 0, 1)), np.where(Mi == LAMP, 0, 1)] * 255, 0, 255).round().astype(np.uint8)
    head[n] = dict(lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), pos=put(np.round((V - lo) / (hi - lo) * 65535).astype(np.uint16)), nor=put(np.round(N * 127).astype(np.int8)), col=put(c), idx=put(F.astype(np.uint16).ravel()), **ex); print(n, len(V), len(F), ex)
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); json.dump({'gzip': base64.b64encode(gzip.compress(struct.pack('<I', len(j)) + j + bytes(blob), 9, mtime=0)).decode()}, open(f'{out}/cast.json', 'w'), separators=(',', ':')); print('cast.json', os.path.getsize(f'{out}/cast.json') // 1024, 'KB')
