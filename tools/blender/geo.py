"""Small geometry kit: every primitive returns clean normals, a material per vertex and
the drafting edges an architect would draw for it."""
import math
import numpy as np
import mapbox_earcut as earcut
from shapely.geometry import Polygon, MultiPolygon

def lin(hexstr):
    h = hexstr.lstrip('#'); c = np.array([int(h[i:i+2], 16) / 255 for i in (0, 2, 4)])
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

# id drives the procedural surface in the web shader
PLAIN, TIMBER, CONCRETE, BOARD, FABRIC, METAL, LAMP, WATER, DECK, POCHE, SOIL, GREEN, GLASS, SCREEN = range(14)

class Part:
    """A piece of the model that moves as one (site, ground, first, second, roof)."""
    def __init__(self, name):
        self.name = name
        self.V, self.N, self.C, self.M, self.F, self.S, self.K, self.P = [], [], [], [], [], [], [], []
        self.nv = 0
        self.E = []              # drafting edges
    def add(self, V, N, F, mat, shell=False, lit=0):
        V = np.asarray(V, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3)
        F = np.asarray(F, int).reshape(-1, 3)
        if not len(F): return
        # keep winding consistent with the normals
        a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
        g = np.cross(b - a, c - a)
        ok = np.linalg.norm(g, axis=1) > 1e-10
        F, g = F[ok], g[ok]
        flip = np.einsum('ij,ij->i', g, N[F].mean(1)) < 0
        F[flip] = F[flip][:, ::-1]
        col, mid = mat
        self.V.append(V); self.N.append(N); self.F.append(F + self.nv)
        self.C.append(np.tile(col, (len(V), 1))); self.M.append(np.full(len(V), mid))
        self.S.append(np.full(len(V), 1 if shell else 0)); self.K.append(np.full(len(V), lit)); self.P.append(np.full(len(V), len(self.P)))
        self.nv += len(V)
    def edge(self, p, q): self.E.append((tuple(p), tuple(q)))
    def arrays(self):
        return (np.concatenate(self.V), np.concatenate(self.N), np.concatenate(self.C),
                np.concatenate(self.M), np.concatenate(self.S), np.concatenate(self.F), np.concatenate(self.K), np.concatenate(self.P))

def rotz(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])

class Xf:
    """rotation about z (plus optional tilt) followed by a translation"""
    def __init__(self, x=0, y=0, z=0, rot=0, tilt=None):
        self.R = rotz(math.radians(rot))
        if tilt:
            ax, ang = tilt; ang = math.radians(ang); c, s = math.cos(ang), math.sin(ang)
            T = np.array([[1, 0, 0], [0, c, -s], [0, s, c]]) if ax == 'x' else np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
            self.R = self.R @ T
        self.t = np.array([x, y, z], float)
    def p(self, V): return np.asarray(V, float) @ self.R.T + self.t
    def n(self, N): return np.asarray(N, float) @ self.R.T
    def at(self, x=0, y=0, z=0, rot=0, tilt=None):
        o = Xf(x, y, z, rot, tilt); r = Xf(); r.R = self.R @ o.R; r.t = self.R @ o.t + self.t; return r

I = Xf()

def cbox(part, x, y, z, w, d, h, mat, b=0.02, xf=I, bottom=False, top=None, shell=False, lines=False):
    """box centred on x,y sitting on z. Chamfered edges shade as soft fillets."""
    lit = 1 if max(w * d, w * h, d * h) > 1.15 else 0
    if max(w, d, h) < .5 and min(w, d, h) < .1 or b <= 0: return pbox(part, x, y, z, w, d, h, mat, xf, bottom, top, shell)
    hx, hy, hz = w / 2, d / 2, h / 2
    b = min(b, hx * .48, hy * .48, hz * .48)
    H = (hx, hy, hz); V, N = [], []; idx = {}
    for a in range(3):
        o = [i for i in range(3) if i != a]
        for s in (-1, 1):
            for su in (-1, 1):
                for sv in (-1, 1):
                    p = [0, 0, 0]; p[a] = s * H[a]; p[o[0]] = su * (H[o[0]] - b); p[o[1]] = sv * (H[o[1]] - b)
                    if not bottom and a != 2 and p[2] < 0: p[2] = -hz
                    n = [0, 0, 0]; n[a] = s
                    idx[(a, s, su, sv)] = len(V); V.append(p); N.append(n)
    F = []; T = []
    def quad(q, dst): dst += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    for a in range(3):
        for s in (-1, 1):
            if a == 2 and s == -1 and not bottom: continue
            q = [idx[(a, s, -1, -1)], idx[(a, s, 1, -1)], idx[(a, s, 1, 1)], idx[(a, s, -1, 1)]]
            quad(q, T if (a == 2 and s == 1 and top) else F)
    # chamfer strips
    for sx in (-1, 1):
        for sy in (-1, 1):   # vertical edges
            quad([idx[(0, sx, sy, -1)], idx[(0, sx, sy, 1)], idx[(1, sy, sx, 1)], idx[(1, sy, sx, -1)]], F)
        for sz in (-1, 1):   # x–z edges
            if sz == -1 and not bottom: continue
            quad([idx[(0, sx, -1, sz)], idx[(0, sx, 1, sz)], idx[(2, sz, sx, 1)], idx[(2, sz, sx, -1)]], F)
    for sy in (-1, 1):
        for sz in (-1, 1):
            if sz == -1 and not bottom: continue
            quad([idx[(1, sy, -1, sz)], idx[(1, sy, 1, sz)], idx[(2, sz, 1, sy)], idx[(2, sz, -1, sy)]], F)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                if sz == -1 and not bottom: continue
                F.append([idx[(0, sx, sy, sz)], idx[(1, sy, sx, sz)], idx[(2, sz, sx, sy)]])
    loc = xf.at(x, y, z + hz)
    V, N = loc.p(V), loc.n(N)
    part.add(V, N, F, mat, shell, lit)
    if T: part.add(V, N, T, top, shell, lit)
    if lines:
        c = loc.p([[sx * hx, sy * hy, sz * hz] for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for i in range(4):
            part.edge(c[i], c[(i + 1) % 4]); part.edge(c[i + 4], c[(i + 1) % 4 + 4]); part.edge(c[i], c[i + 4])

def pbox(part, x, y, z, w, d, h, mat, xf=I, bottom=False, top=None, shell=False):
    """plain box, five or six faces"""
    hx, hy = w / 2, d / 2; loc = xf.at(x, y, z)
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1), (2, 1)) + (((2, -1),) if bottom and h > .2 else ()):
        n = [0, 0, 0]; n[ax] = s
        if ax == 0: q = [(s * hx, -hy, 0), (s * hx, hy, 0), (s * hx, hy, h), (s * hx, -hy, h)]
        elif ax == 1: q = [(-hx, s * hy, 0), (hx, s * hy, 0), (hx, s * hy, h), (-hx, s * hy, h)]
        else: zz = h if s > 0 else 0; q = [(-hx, -hy, zz), (hx, -hy, zz), (hx, hy, zz), (-hx, hy, zz)]
        part.add(loc.p(q), loc.n([n] * 4), [[0, 1, 2], [0, 2, 3]], top if top and ax == 2 and s > 0 else mat, shell)

def lathe(part, x, y, z, prof, mat, segs=20, xf=I, hard=38, shell=False, a0=0, a1=360):
    """revolve a (radius, height) profile"""
    prof = np.array(prof, float); P = len(prof)
    seg_n = []
    for i in range(P - 1):
        dr, dz = prof[i + 1] - prof[i]; L = math.hypot(dr, dz) or 1
        seg_n.append((dz / L, -dr / L))
    full = abs(a1 - a0 - 360) < 1e-6
    ang = np.radians(np.linspace(a0, a1, segs + 1))
    cs, sn = np.cos(ang), np.sin(ang)
    V, N, F = [], [], []
    for i in range(P - 1):
        def nrm(j, k):
            if 0 <= k < P - 1:
                a, b = np.array(seg_n[j]), np.array(seg_n[k])
                if math.degrees(math.acos(np.clip(a @ b, -1, 1))) < hard:
                    m = a + b; return m / np.linalg.norm(m)
            return np.array(seg_n[j])
        n0, n1 = nrm(i, i - 1), nrm(i, i + 1); s = len(V)
        for k in range(segs + 1):
            for (r, h), n in ((prof[i], n0), (prof[i + 1], n1)):
                V.append((r * cs[k], r * sn[k], h)); N.append((n[0] * cs[k], n[0] * sn[k], n[1]))
        for k in range(segs):
            q = s + 2 * k; F += [[q, q + 2, q + 3], [q, q + 3, q + 1]]
    loc = xf.at(x, y, z); part.add(loc.p(V), loc.n(N), F, mat, shell)

def cyl(part, x, y, z, r, h, mat, segs=18, b=0.015, r2=None, xf=I, **k):
    r2 = r if r2 is None else r2; b = min(b, h * .45, max(r2, 1e-3) * .6)
    lathe(part, x, y, z, [(r, 0), (r2, h - b), (r2 - b, h), (0, h)], mat, segs, xf, hard=60, **k)

def ball(part, x, y, z, r, mat, segs=14, rings=8, squash=1.0, xf=I, cut=-1.0):
    a = np.linspace(math.asin(cut) if cut > -1 else -math.pi / 2, math.pi / 2, rings + 1)
    lathe(part, x, y, z, [(r * math.cos(t), r * squash * math.sin(t)) for t in a], mat, segs, xf, hard=80)

def tube(part, pts, radii, mat, segs=7, cap=True):
    pts = np.array(pts, float); n = len(pts); V, N, F = [], [], []
    up = np.array([0.31, 0.12, 0.94])
    for i in range(n):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-9
        u = np.cross(t, up); u = u if np.linalg.norm(u) > 1e-3 else np.cross(t, [1, 0, 0]); u /= np.linalg.norm(u)
        v = np.cross(t, u)
        for k in range(segs + 1):
            a = 2 * math.pi * k / segs; d = math.cos(a) * u + math.sin(a) * v
            V.append(pts[i] + d * radii[i]); N.append(d)
    for i in range(n - 1):
        for k in range(segs):
            q = i * (segs + 1) + k; F += [[q, q + 1, q + segs + 2], [q, q + segs + 2, q + segs + 1]]
    part.add(V, N, F, mat)

def polys(g):
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    return [p for p in g.geoms if isinstance(p, Polygon) and p.area > 1e-4]

def tiles(g, s=4.6):
    """cut large or ring-shaped tops into compact pieces so they pack tightly in the light atlas"""
    from shapely.geometry import box as _b
    x0, y0, x1, y1 = g.bounds; out = []; nx, ny = max(1, round((x1 - x0) / s)), max(1, round((y1 - y0) / s))
    for i in range(nx):
        for j in range(ny):
            q = g.intersection(_b(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, x0 + (x1 - x0) * (i + 1) / nx, y0 + (y1 - y0) * (j + 1) / ny)); out += polys(q)
    return out
def _ring(coords, ccw=True):
    r = np.array(coords, float)[:, :2]
    if np.allclose(r[0], r[-1]): r = r[:-1]
    keep = np.linalg.norm(r - np.roll(r, 1, 0), axis=1) > 1e-4; r = r[keep]
    area = 0.5 * np.sum(r[:, 0] * np.roll(r[:, 1], -1) - np.roll(r[:, 0], -1) * r[:, 1])
    return r if (area > 0) == ccw else r[::-1]

def _inset(r, b):
    """move every vertex of a ring to its left by b (mitred)"""
    e = np.roll(r, -1, 0) - r; e /= np.linalg.norm(e, axis=1)[:, None]
    n1 = np.stack([-e[:, 1], e[:, 0]], 1); n0 = np.roll(n1, 1, 0)
    m = n0 + n1; L = np.einsum('ij,ij->i', m, m); m = m * (2 / np.maximum(L, 0.5))[:, None]
    return r + m * b

def extrude(part, g, z0, z1, mat, b=0.03, top=None, bottom=False, shell=False, lines=False, smooth=28, xf=I, visible=None, lit=1):
    top = top or mat; sl = lit if z1 - z0 > .5 else 0      # thin edges carry their light per vertex
    if visible is not None:
        for p in tiles(visible):
            rr = [_ring(p.exterior.coords, True)] + [_ring(h.coords, False) for h in p.interiors]; fl = np.concatenate(rr); en = np.cumsum([len(r) for r in rr]).astype(np.uint32)
            tr = earcut.triangulate_float64(fl, en).reshape(-1, 3); part.add(xf.p(np.c_[fl, np.full(len(fl), z1)]), xf.n(np.tile([0, 0, 1.0], (len(fl), 1))), tr, top, shell, lit)
    for p in polys(g):
        rings = [_ring(p.exterior.coords, True)] + [_ring(h.coords, False) for h in p.interiors]
        ins = [_inset(r, b) for r in rings]
        flat = np.concatenate(ins); ends = np.cumsum([len(r) for r in ins]).astype(np.uint32)
        if visible is None and lit == 1 and p.area > 30:
            q0 = Polygon(ins[0], ins[1:]).buffer(0)
            for t in tiles(q0):
                rr = [_ring(t.exterior.coords, True)] + [_ring(h.coords, False) for h in t.interiors]; fl = np.concatenate(rr); en = np.cumsum([len(r) for r in rr]).astype(np.uint32)
                tr = earcut.triangulate_float64(fl, en).reshape(-1, 3); part.add(xf.p(np.c_[fl, np.full(len(fl), z1)]), xf.n(np.tile([0, 0, 1.0], (len(fl), 1))), tr, top, shell, lit)
        elif visible is None:
            tri = earcut.triangulate_float64(flat, ends).reshape(-1, 3)
            V = np.c_[flat, np.full(len(flat), z1)]
            part.add(xf.p(V), xf.n(np.tile([0, 0, 1.0], (len(V), 1))), tri, top, shell, lit)
        if bottom:
            f0 = np.concatenate(rings); tb = earcut.triangulate_float64(f0, ends).reshape(-1, 3)
            Vb = np.c_[f0, np.full(len(f0), z0)]
            part.add(xf.p(Vb), xf.n(np.tile([0, 0, -1.0], (len(Vb), 1))), tb, mat, shell, 2)
        for r, q in zip(rings, ins):
            n = len(r); nx = np.roll(r, -1, 0); e = nx - r; e /= np.linalg.norm(e, axis=1)[:, None]
            fn = np.stack([e[:, 1], -e[:, 0]], 1)
            prev = np.roll(fn, 1, 0); dot = np.clip(np.einsum('ij,ij->i', fn, prev), -1, 1)
            soft = np.degrees(np.arccos(dot)) < smooth
            sm = fn + prev; sm /= np.maximum(np.linalg.norm(sm, axis=1), 1e-6)[:, None]
            V, N, F = [], [], []; run = 0.0
            for i in range(n):
                run += float(np.linalg.norm(nx[i] - r[i]))
                if run > 5.0 and V and sl == 1:      # long edges are cut so that they fit the light atlas
                    part.add(xf.p(V), xf.n(N), F, mat, shell, sl); V, N, F = [], [], []; run = 0.0
                j = (i + 1) % n; na = sm[i] if soft[i] else fn[i]; nb = sm[j] if soft[j] else fn[i]; s = len(V)
                V += [(*r[i], z0), (*r[j], z0), (*r[i], z1 - b), (*r[j], z1 - b), (*q[i], z1), (*q[j], z1)]
                N += [(*na, 0), (*nb, 0), (*na, 0), (*nb, 0), (0, 0, 1), (0, 0, 1)]
                F += [[s, s + 1, s + 3], [s, s + 3, s + 2], [s + 2, s + 3, s + 5], [s + 2, s + 5, s + 4]]
            part.add(xf.p(V), xf.n(N), F, mat, shell, sl)
            if lines:
                for i in range(n):
                    j = (i + 1) % n
                    a0, b0, a1, b1 = xf.p([(*r[i], z0), (*r[j], z0), (*r[i], z1), (*r[j], z1)])
                    part.edge(a1, b1); part.edge(a0, b0)
                    if not soft[i]: part.edge(a0, a1)

def sheet(part, pts2d, z0, z1, mat, closed=False):
    """vertical ribbon (glass) through a list of plan points"""
    p = np.array(pts2d, float); n = len(p); m = n if closed else n - 1
    V, N, F = [], [], []
    for i in range(m):
        a, b = p[i], p[(i + 1) % n]; d = b - a; L = np.linalg.norm(d)
        if L < 1e-6: continue
        nn = (d[1] / L, -d[0] / L, 0); s = len(V)
        V += [(*a, z0), (*b, z0), (*b, z1), (*a, z1)]; N += [nn] * 4; F += [[s, s + 1, s + 2], [s, s + 2, s + 3]]
    part.add(V, N, F, mat)
