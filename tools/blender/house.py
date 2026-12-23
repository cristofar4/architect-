"""The house that went around a tree.
x = east, y = north, z = up, metres. The tree stands at T; every curve in the building is a circle around it."""
import math, random
import numpy as np
from shapely.geometry import Polygon, box as rect, Point, LineString
from shapely.ops import unary_union
from shapely import affinity
import contourpy
from geo import *

T = np.array([3.2, -3.2])
DISC_C, DISC_R = (0.7, -0.9), 14.4
Z = [0.0, 3.1, 6.2, 9.3]         # finished floor levels, last one is the roof
SLAB = 0.3
rng = random.Random(7); nrng = np.random.default_rng(7)

M = {k: (lin(h), i) for k, (h, i) in dict(
    plaster=('#EEECF4', PLAIN), slab=('#F6F4FA', PLAIN), concrete=('#C6C2D3', CONCRETE), floor=('#E3DDE8', PLAIN),
    oak=('#E6C7A2', TIMBER), timber=('#DDB184', TIMBER), timberD=('#A97B56', TIMBER), black=('#231E33', PLAIN),
    steel=('#4A4463', METAL), white=('#FBFAFD', PLAIN), lilac=('#B9ADE8', FABRIC), violet=('#7A69CC', FABRIC),
    coral=('#FF6A45', FABRIC), char=('#3D3753', FABRIC), cream=('#F1E9EC', FABRIC), poche=('#4A3E8C', POCHE),
    water=('#463C93', WATER), soil=('#8D8198', SOIL), sage=('#93A894', GREEN), sageD=('#6F8A78', GREEN),
    brass=('#D8A654', METAL), lamp=('#FFE2B8', LAMP), deck=('#DFC09E', DECK), glass=('#8F80E0', GLASS), screen=('#2B2547', SCREEN),
    pebble=('#DAD6E4', PLAIN), solar=('#2A2458', SCREEN), bark=('#6B5560', TIMBER), pot=('#E9E4F0', PLAIN), potC=('#F0774F', PLAIN)).items()}

def circ(r, c=T, n=192): return Point(*c).buffer(r, quad_segs=n // 4)
def pol(r, deg, c=T): return (c[0] + r * math.cos(math.radians(deg)), c[1] + r * math.sin(math.radians(deg)))
def carve(x0, y0, x1, y1, r):
    """a rectangle with the tree's circle taken out of its south-east corner"""
    g = rect(x0, y0, x1, y1).difference(circ(r)).difference(rect(T[0], y0 - 5, x1 + 5, T[1]))
    return max(polys(g), key=lambda p: p.area)
def sector(r0, r1, a0, a1, n=None):
    n = n or max(2, int(abs(a1 - a0) / 3)); A = np.linspace(a0, a1, n + 1)
    return Polygon([pol(r1, a) for a in A] + [pol(r0, a) for a in A[::-1]])
def arc_span(poly, r, step=0.25):
    """angles (deg) for which the circle of radius r is on the boundary of poly"""
    A = np.arange(-20, 300, step); on = [a for a in A if poly.boundary.distance(Point(*pol(r, a))) < 0.02 and rect(-30, -30, 30, 30).contains(Point(*pol(r, a)))]
    return min(on), max(on)

# ───────────────────────────── furniture ─────────────────────────────
LAMPS = []   # (part, position, watts)
def chair(p, x, y, z, rot, seat=None, leg=None):
    f = Xf(x, y, z, rot); seat = seat or M['oak']; leg = leg or M['black']
    cbox(p, 0, 0, .43, .46, .46, .05, seat, .02, f, bottom=True); cbox(p, 0, .2, .52, .44, .05, .36, seat, .02, f, bottom=True)
    for sx in (-1, 1):
        for sy in (-1, 1): cbox(p, sx * .19, sy * .19, 0, .035, .035, .44, leg, .004, f)
def stool(p, x, y, z):
    cyl(p, x, y, z + .62, .19, .06, M['oak'], 14)
    for a in range(4): cbox(p, x + .13 * math.cos(a * math.pi / 2 + .78), y + .13 * math.sin(a * math.pi / 2 + .78), z, .03, .03, .63, M['black'], .004)
def armchair(p, x, y, z, rot, m=None):
    f = Xf(x, y, z, rot); m = m or M['coral']
    cbox(p, 0, -.02, .12, .84, .8, .28, m, .07, f, bottom=True); cbox(p, 0, .34, .3, .84, .18, .5, m, .07, f, bottom=True)
    for s in (-1, 1): cbox(p, s * .37, -.02, .3, .14, .74, .26, m, .05, f, bottom=True)
    for sx in (-1, 1):
        for sy in (-1, 1): cbox(p, sx * .34, sy * .3, 0, .04, .04, .14, M['black'], .004, f)
def sofa(p, x, y, z, rot, w=2.8, m=None, L=0):
    f = Xf(x, y, z, rot); m = m or M['cream']
    cbox(p, 0, 0, .1, w, .95, .3, m, .06, f, bottom=True); cbox(p, 0, .38, .36, w, .22, .46, m, .07, f, bottom=True)
    n = max(2, round(w / .95)); cw = (w - .36) / n
    for i in range(n): cbox(p, -w / 2 + .18 + cw * (i + .5), -.1, .38, cw - .03, .7, .16, m, .05, f, bottom=True)
    for s in (-1, 1): cbox(p, s * (w / 2 - .09), 0, .36, .18, .95, .24, m, .06, f, bottom=True)
    cbox(p, -w / 2 + .5, .1, .54, .44, .16, .36, M['coral'], .06, f.at(0, 0, 0, 0), bottom=True); cbox(p, w / 2 - .52, .1, .54, .42, .16, .34, M['violet'], .06, f, bottom=True)
    if L:
        cbox(p, L * (w / 2 - .47), -1.0, .1, .94, 1.15, .3, m, .06, f, bottom=True); cbox(p, L * (w / 2 - .47), -.98, .38, .9, 1.05, .16, m, .05, f, bottom=True)
def rug(p, x, y, z, w, d, m, rot=0, r=.18):
    extrude(p, affinity.rotate(rect(x - w / 2 + r, y - d / 2 + r, x + w / 2 - r, y + d / 2 - r).buffer(r, quad_segs=4), rot), z, z + .035, m, .012)
def rrug(p, x, y, z, r, m): cyl(p, x, y, z, r, .035, m, 36, .012)
def tripod(p, x, y, z, h=1.62, r=.27):
    LAMPS.append((p.name, (x, y, z + h - .2), 1.0))
    for a in (90, 210, 330):
        t = math.radians(a); tube(p, [(x + .34 * math.cos(t), y + .34 * math.sin(t), z), (x + .05 * math.cos(t), y + .05 * math.sin(t), z + h - .38)], [.018, .018], M['steel'], 5)
    lathe(p, x, y, z + h - .42, [(0, 0), (r, 0), (r, .42), (0, .42)], M['lamp'], 18, hard=30)
def tablelamp(p, x, y, z, r=.13):
    LAMPS.append((p.name, (x, y, z + .29), .42))
    cyl(p, x, y, z, .07, .02, M['brass'], 10); cyl(p, x, y, z + .02, .015, .2, M['brass'], 6)
    lathe(p, x, y, z + .2, [(0, 0), (r, 0), (r * .72, .17), (0, .17)], M['lamp'], 14, hard=30)
def desklamp(p, x, y, z, rot=0):
    f = Xf(x, y, z, rot); LAMPS.append((p.name, tuple(f.p([(0, -.18, .38)])[0]), .45)); cyl(p, 0, 0, 0, .09, .025, M['black'], 12, xf=f)
    a = f.p([(0, 0, .02), (0, .12, .36), (0, -.16, .52)]); tube(p, a, [.014] * 3, M['black'], 5)
    lathe(p, 0, -.18, .42, [(.12, 0), (.045, .11), (0, .12)], M['black'], 12, f); lathe(p, 0, -.18, .415, [(0, 0), (.112, .006)], M['lamp'], 12, f, hard=10)
def bush(p, x, y, z, r, m=None):
    m = m or M['sage']
    for i in range(3 if r > .3 else 2):
        a = rng.random() * 6.28; k = r * (.62 + .3 * rng.random())
        ball(p, x + math.cos(a) * r * .42, y + math.sin(a) * r * .42, z + k * .5, k, m, 9, 4, .86, cut=-.6)
def plant(p, x, y, z, h=1.1, m=None, pot=None):
    lathe(p, x, y, z, [(.0, 0), (.15, 0), (.2, .34), (.17, .34), (.16, .29), (0, .29)], pot or M['pot'], 14, hard=30)
    n = 9
    for i in range(n):
        a = 6.283 * i / n + rng.random() * .5; lean = .16 + .3 * rng.random(); L = h * (.55 + .45 * rng.random())
        b = np.array([x, y, z + .28]); d = np.array([math.cos(a), math.sin(a), 0]); s = np.array([-math.sin(a), math.cos(a), 0]); V, N, F = [], [], []
        for k in range(5):
            t = k / 4; c = b + d * lean * (t ** 1.7) * 1.4 + np.array([0, 0, L * (t - .28 * t * t * lean * 3)]); w = .085 * math.sin(math.pi * min(1, .16 + t * .86)) + .006
            V += [c - s * w, c + s * w]; N += [(d * .5 + [0, 0, .85])] * 2
        for k in range(4): q = 2 * k; F += [[q, q + 1, q + 3], [q, q + 3, q + 2]]
        N = np.array(N); N /= np.linalg.norm(N, axis=1)[:, None]; p.add(V, N, F, m or M['sageD']); p.add(np.array(V), -N, F, m or M['sageD'])
def shelf(p, x, y, z, w, h, d, rot, rows=4, m=None, books=.8):
    f = Xf(x, y, z, rot); m = m or M['oak']; t = .035
    cbox(p, 0, d / 2 - .01, 0, w, .02, h, m, .003, f); bays = max(1, round(w / .9))
    for i in range(bays + 1): cbox(p, -w / 2 + w * i / bays, 0, 0, t, d, h, m, .005, f)
    for r in range(rows + 1): cbox(p, 0, 0, (h - t) * r / rows, w, d, t, m, .005, f, bottom=True)
    cols = [M['violet'], M['lilac'], M['coral'], M['cream'], M['char'], M['white'], M['lilac'], M['white']]
    for r in range(rows):
        z0 = (h - t) * r / rows + t; ch = (h - t) / rows - t
        for i in range(bays):
            c = -w / 2 + w * i / bays + .06; e = -w / 2 + w * (i + 1) / bays - .05
            while c < e - .05:
                if rng.random() > books: c += .1 + .2 * rng.random(); continue
                bw = .05 + .08 * rng.random(); bw = min(bw, e - c); bh = ch * (.58 + .32 * rng.random())
                cbox(p, c + bw / 2, .02, z0, bw - .006, d * .66, bh, rng.choice(cols), .004, f); c += bw
def bed(p, x, y, z, rot, w=1.7, cover=None):
    f = Xf(x, y, z, rot); cbox(p, 0, 0, .06, w + .14, 2.16, .22, M['oak'], .02, f, bottom=True); cbox(p, 0, 1.1, .06, w + .3, .08, .95, M['oak'], .02, f)
    cbox(p, 0, 0, .28, w, 2.02, .24, M['white'], .07, f, bottom=True); cbox(p, 0, -.32, .36, w + .06, 1.42, .2, cover or M['lilac'], .07, f, bottom=True)
    cbox(p, 0, -.72, .54, w + .08, .5, .05, M['coral'], .02, f, bottom=True)
    n = 2 if w > 1.3 else 1
    for i in range(n): cbox(p, (i - (n - 1) / 2) * .8, .74, .5, .68, .42, .15, M['white'], .065, f, bottom=True)
def figure(p, x, y, z, h=1.68, m=None):
    m = m or M['white']; k = h / 1.68
    lathe(p, x, y, z, [(0, 0), (.17 * k, 0), (.2 * k, .06 * k), (.19 * k, .7 * k), (.215 * k, 1.12 * k), (.13 * k, 1.36 * k), (0, 1.4 * k)], m, 12, hard=50); ball(p, x, y, z + 1.55 * k, .13 * k, m, 12, 7)
def balustrade(p, g, r, a0, a1, z, h=.98):
    A = np.linspace(a0, a1, max(2, int(abs(a1 - a0) / 3.2)) + 1); pts = [pol(r, a) for a in A]
    sheet(g, pts, z + .04, z + h, M['glass']); tube(p, [(*q, z + h) for q in pts], [.024] * len(pts), M['brass'], 6)
    for a in A[::3]: q = pol(r, a); cbox(p, q[0], q[1], z, .035, .035, h, M['brass'], .004, Xf())
def rail(p, g, a, b, z, h=.98):
    sheet(g, [a, b], z + .04, z + h, M['glass']); tube(p, [(*a, z + h), (*b, z + h)], [.024] * 2, M['brass'], 6)
    n = max(1, round(math.dist(a, b) / 1.4))
    for i in range(n + 1): q = np.array(a) + (np.array(b) - np.array(a)) * i / n; cbox(p, q[0], q[1], z, .035, .035, h, M['brass'], .004)

# ───────────────────────────── walls ─────────────────────────────
def wall(p, g, a, b, z, h, t, mat, openings=(), mull=None, face=None, glass=True, lines=True):
    """straight wall from a to b with openings (start, end, sill, head) measured along it; solid parts carry the dark cut-plane cap"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); ang = math.degrees(math.atan2(*(b - a)[::-1])); f = Xf(a[0], a[1], z, ang); s = 0.0
    def seg(s0, s1, z0, z1, cap):
        if s1 - s0 > .01 and z1 - z0 > .01: cbox(p, (s0 + s1) / 2, 0, z0, s1 - s0, t, z1 - z0, mat, .012, f, bottom=z0 > .01, top=M['poche'] if cap else None, shell=True, lines=lines)
    for o in sorted(openings):
        s0, s1, sill, head = o[:4]
        seg(s, s0, 0, h, True); seg(s0, s1, 0, sill, False); seg(s0, s1, head, h, True); s = s1
        if glass and (len(o) < 5 or o[4]):
            q0, q1 = f.p([(s0, 0, 0), (s1, 0, 0)]); sheet(g, [q0[:2], q1[:2]], z + sill, z + head, M['glass'])
            n = max(1, round((s1 - s0) / (mull or 1.3)))
            for i in range(n + 1): cbox(p, s0 + (s1 - s0) * i / n, 0, sill, .055, .09, head - sill, M['black'], .006, f, shell=True)
            for zz in (sill, head - .05): cbox(p, (s0 + s1) / 2, 0, zz, s1 - s0, .09, .05, M['black'], .006, f, bottom=True, shell=True)
    seg(s, L, 0, h, True)
def curtain(p, g, r, a0, a1, z, h, step=8):
    """curved glass around the tree"""
    n = max(2, round(abs(a1 - a0) / step)); A = np.linspace(a0, a1, n + 1); fine = np.linspace(a0, a1, n * 3 + 1)
    sheet(g, [pol(r, a) for a in fine], z, z + h, M['glass'])
    for a in A: q = pol(r, a); cbox(p, 0, 0, 0, .1, .055, h, M['black'], .006, Xf(q[0], q[1], z, a), shell=True)
    for zz in (0, h - .06): extrude(p, sector(r - .05, r + .05, a0, a1, n * 3), z + zz, z + zz + .06, M['black'], .006, shell=True)
def stair(p, x0, x1, y, w, z, rise, m=None):
    n = 16; dx = (x1 - x0) / n
    for i in range(n): cbox(p, x0 + dx * (i + .5), y, z + rise * (i + 1) / n - .07, abs(dx) + .05, w, .07, m or M['oak'], .012, bottom=True, lines=i % 2 == 0)
    for s in (-1, 1): tube(p, [(x0, y + s * (w / 2 - .04), z + .02), (x1, y + s * (w / 2 - .04), z + rise - .1)], [.05, .05], M['black'], 4)
    tube(p, [(x0, y - w / 2 + .03, z + .9), (x1, y - w / 2 + .03, z + rise + .85)], [.02, .02], M['brass'], 6)

# ───────────────────────────── site ─────────────────────────────
def build_site():
    p, g = Part('site'), Part('site_glass')
    disc = circ(DISC_R, DISC_C, 200); X = np.linspace(-15, 17, 201); Y = np.linspace(-17, 15, 201); XX, YY = np.meshgrid(X, Y)
    d = (-(XX - DISC_C[0]) * .6 + (YY - DISC_C[1]) * .8)
    H = .62 + .30 * d + 1.15 * np.sin(.27 * XX + 1.1) * np.cos(.23 * YY - .5) + .55 * np.sin(.47 * XX - .36 * YY) + .25 * np.sin(.9 * XX + .4) * np.sin(.8 * YY)
    house = rect(-8.4, -7.4, 8.6, 7.2).difference(rect(T[0] + 2.4, -9, 12, T[1])); flat = unary_union([house.buffer(.75, quad_segs=6), circ(9.15)]).buffer(.6, quad_segs=6).buffer(-.6, quad_segs=6)
    step, gap, k0, k1 = .24, .56, -6, 9; cg = contourpy.contour_generator(XX, YY, H, fill_type='OuterOffset')
    def above(level):
        geoms = []; pts, offs = cg.filled(level, 1e9)
        for q, o in zip(pts, offs): geoms.append(Polygon(q[o[0]:o[1]], [q[o[i]:o[i + 1]] for i in range(1, len(o) - 1)]).buffer(0))
        return unary_union(geoms) if geoms else Polygon()
    pool = sector(6.35, 8.35, -101, 12, 40); ground = carve(-7.6, -6.6, 7.6, 6.8, 5.5); deckR = circ(6.06)
    regs = {}
    for k in range(k0, k1):
        if k == k0: reg = disc
        elif k <= 0: reg = unary_union([above(k * gap + .5), flat]).buffer(.4, quad_segs=5).buffer(-.4, quad_segs=5)
        else: reg = above(k * gap + .5).difference(flat.buffer(.1 + .2 * k, quad_segs=6)).buffer(-.3, quad_segs=5).buffer(.3, quad_segs=5)
        reg = reg.intersection(circ(DISC_R - (k - k0) * .035, DISC_C, 200)).simplify(.022)
        reg = unary_union([q for q in polys(reg) if q.area > .5]) if not reg.is_empty else reg
        if -5 < k <= 0: reg = reg.difference(pool.buffer(.08))
        regs[k] = reg
    base = ['#BEB9CF', '#C5C1D5', '#CBC8DA', '#D1CEDE', '#D6D4E2', '#DBD9E6', '#E0DEE9', '#E3E1EC', '#E6E4EE', '#E9E7F0', '#EBE9F2', '#EDEBF3', '#EFEDF5', '#F1EFF6', '#F2F1F7']
    for k in range(k0, k1):
        reg = regs[k]
        if reg.is_empty: continue
        up = regs.get(k + 1); z1 = k * step; vis = reg if up is None or up.is_empty else reg.difference(up.buffer(-.12))
        if k == 0: vis = vis.difference(ground.buffer(-.12)).difference(deckR.buffer(-.1))
        extrude(p, reg, z1 - step, z1, (lin(base[min(14, k - k0)]), BOARD), .025, smooth=34, visible=vis)
        for q in polys(reg):
            if q.area > 2:
                for ring in [q.exterior] + list(q.interiors):
                    c = np.array(ring.simplify(.06).coords)
                    for i in range(len(c) - 1): p.edge((*c[i], z1), (*c[i + 1], z1))
    def surf(q):
        s = [k for k in range(k0, k1) if not regs[k].is_empty and regs[k].contains(Point(*q))]; return (max(s) if s else k0) * step
    zb = (k0 - 1) * step
    lathe(p, *DISC_C, zb - .55, [(DISC_R + .02, 0), (DISC_R + .1, .06), (DISC_R + .1, .47), (DISC_R + .04, .55), (DISC_R - .3, .55)], M['white'], 128, hard=60)
    extrude(p, pool.buffer(.05), -1.2, -.16, M['water'], .005, lit=0)
    extrude(p, sector(6.05, 8.65, -103.6, 14.6, 44).difference(pool), -.3, .07, M['slab'], .02, lines=True)
    extrude(p, deckR.difference(circ(1.75)).difference(ground.buffer(.02)).difference(sector(6.0, 7, -103.6, 14.6, 40)), -.1, .06, M['deck'], .012)
    lathe(p, T[0], T[1], 0, [(1.7, 0), (1.7, .4), (1.88, .4), (1.88, .48), (1.86, .5), (1.42, .5), (1.4, .46), (1.4, .1)], M['oak'], 48, hard=30)
    cyl(p, T[0], T[1], 0, 1.41, .3, M['soil'], 32)
    for i in range(20):
        a = rng.random() * 6.283; r = .45 + .82 * math.sqrt(rng.random()); ball(p, T[0] + r * math.cos(a), T[1] + r * math.sin(a), .33, .05 + .06 * rng.random(), M['pebble'], 7, 3, .7, cut=-.4)
    for a in (20, 95, 160, 250, 310): bush(p, *pol(1.0, a), .3, .2, M['sage'])
    for i in range(6):
        q = pol(9.4 + i * .86, -112 - i * 1.2)
        if math.hypot(q[0] - DISC_C[0], q[1] - DISC_C[1]) < DISC_R - .5: cyl(p, q[0], q[1], surf(q) - .1, .37, .15, M['slab'], 18, .02)
    for a in (-60, -49, -38): q = pol(9.0 + .55, a); lounger(p, Xf(q[0], q[1], surf(q), a - 90))
    placed = []
    for i in range(900):
        a = rng.random() * 6.283; r = DISC_R * math.sqrt(rng.random()) * .955; q = np.array([DISC_C[0] + r * math.cos(a), DISC_C[1] + r * math.sin(a)])
        if flat.buffer(.5).contains(Point(*q)) or math.hypot(q[0] - DISC_C[0], q[1] - DISC_C[1]) > DISC_R - .7: continue
        if any(np.linalg.norm(q - o) < 1.25 for o in placed) or (-125 < math.degrees(math.atan2(q[1] - T[1], q[0] - T[0])) < -104): continue
        placed.append(q); zt = surf(q); near = q[1] < -7 and q[0] > -4
        if len(placed) % 3 == 1 and not near: ghost_tree(p, q[0], q[1], zt, 2.3 + rng.random() * 1.7)
        else: bush(p, q[0], q[1], zt, .24 + .24 * rng.random(), M[rng.choice(['sage', 'lilac', 'lilac', 'sageD'])])
        if len(placed) > 38: break
    return p, g

def lounger(p, f):
    cbox(p, 0, -.25, .2, .62, 1.35, .09, M['cream'], .035, f, bottom=True); cbox(p, 0, .62, .25, .62, .78, .09, M['cream'], .035, f.at(0, 0, 0, 0).at(0, .0, .0, 0, ('x', 0)), bottom=True)
    for s in (-1, 1):
        cbox(p, s * .27, .05, .13, .05, 1.95, .06, M['oak'], .01, f, bottom=True)
        for y in (-.8, .85): cbox(p, s * .27, y, 0, .05, .05, .15, M['oak'], .005, f)
def ghost_tree(p, x, y, z, h):
    """pale model trees: a wire stem and a paper cloud"""
    tube(p, [(x, y, z), (x + .04, y, z + h * .6)], [.05, .035], M['white'], 6); r = h * .27
    for dx, dy, dz, k in ((0, 0, .72, 1), (.5, .2, .56, .7), (-.45, .3, .6, .72), (.05, -.5, .62, .66)): ball(p, x + dx * r, y + dy * r, z + h * dz, r * k, M['white'], 10, 6, .92)

# ───────────────────────────── ground: mornings ─────────────────────────────
def build_ground():
    p, g = Part('ground'), Part('ground_glass'); z = Z[0]; h = Z[1] - SLAB - z; R = 5.5
    G = carve(-7.6, -6.6, 7.6, 6.8, R); a0, a1 = arc_span(G, R)
    extrude(p, G, z - .1, z + .02, M['oak'], .01, lines=True); xs = pol(R, a1)[0]; ye = pol(R, a0)[1]
    t = .28
    wall(p, g, (-7.6 + t / 2, 6.8), (-7.6 + t / 2, -6.6), z, h, t, M['plaster'], [(1.0, 2.0, .02, 2.2, True), (7.2, 12.4, .5, 2.35)])
    wall(p, g, (-7.6 + t, 6.8 - t / 2), (7.6, 6.8 - t / 2), z, h, t, M['plaster'], [(6.3, 11.4, 1.12, 1.75), (1.2, 4.6, 1.7, 2.35)])
    wall(p, g, (-7.6 + t, -6.6 + .1), (xs, -6.6 + .1), z, h, .16, M['plaster'], [(.05, xs + 7.6 - t - .05, .02, h - .02)], mull=1.45)
    wall(p, g, (7.6 - .1, ye), (7.6 - .1, 6.8 - t), z, h, .16, M['plaster'], [(.05, 6.8 - t - ye - .4, .02, h - .02)], mull=1.45)
    curtain(p, g, R + .02, a0, a1, z, h)
    # partitions stop short of the glass: you always walk around the tree
    wall(p, g, (-7.32, .55), (-2.35, .55), z, h, .14, M['plaster'], [(3.55, 4.5, 0, 2.15, False)])
    wall(p, g, (-1.35, 6.52), (-1.35, 3.0), z, h, .14, M['plaster'], [(2.4, 3.3, 0, 2.15, False)])
    # living room: evenings, west light
    rug(p, -4.75, -3.55, z + .02, 3.9, 3.3, M['lilac']); sofa(p, -6.55, -3.5, z, 90, 3.3, M['cream'], L=-1); cyl(p, -4.55, -3.3, z + .05, .62, .34, M['oak'], 28, .03); cyl(p, -3.98, -4.2, z + .05, .36, .46, M['black'], 24, .02)
    armchair(p, -3.05, -4.9, z, -120, M['coral']); armchair(p, -3.3, -1.75, z, -52, M['violet']); tripod(p, -6.8, -5.85, z); plant(p, -6.95, -.05 - .45, z, 1.5); shelf(p, -4.6, .33, z, 2.7, 2.1, .3, 0, 4)
    tablelamp(p, -4.4, -3.15, z + .39, .11); plant(p, -1.75, -6.1, z, 1.2, pot=M['potC'])
    # hall and stair
    stair(p, -6.7, -2.2, 6.05, .95, z, Z[1] - z); rrug(p, -4.4, 2.75, z + .02, 1.05, M['coral']); cbox(p, -5.9, .85, z, 1.7, .42, .44, M['oak'], .02); cbox(p, -5.9, .85, z + .44, 1.7, .42, .07, M['violet'], .03)
    plant(p, -2.0, 4.6, z, 1.3); cbox(p, -7.1, 3.0, z, .38, 1.5, .8, M['oak'], .02); tablelamp(p, -7.1, 3.4, z + .8)
    # kitchen: seven in the morning, east light
    for i in range(9): cbox(p, -.95 + .7 * i, 6.2, z, .69, .62, .88, M['white'], .012)
    cbox(p, 1.85, 6.19, z + .88, 6.3, .66, .05, M['black'], .012); 
    for i in range(3): cbox(p, 5.35 + .68 * i, 6.18, z, .67, .66, 2.3, M['oak'], .012)
    cbox(p, 1.0, 6.36, z + 1.95, 3.6, .3, .06, M['oak'], .01, bottom=True)
    for i in range(9): cyl(p, -.55 + i * .37, 6.36, z + 2.01, .07 + .03 * rng.random(), .12 + .12 * rng.random(), M[rng.choice(['white', 'coral', 'lilac', 'white'])], 10)
    cbox(p, 3.3, 6.2, z + .93, .7, .5, .012, M['screen'], .004); cbox(p, .1, 6.2, z + .9, .6, .42, .04, M['steel'], .01)
    cbox(p, 1.9, 4.35, z, 3.0, .92, .86, M['plaster'], .015); cbox(p, 1.9, 4.3, z + .86, 3.14, 1.08, .06, M['white'], .015, bottom=True)
    for i in range(4): stool(p, .75 + .77 * i, 3.52, z)
    cyl(p, 1.2, 4.4, z + .92, .17, .07, M['coral'], 16); tablelamp(p, 3.05, 4.4, z + .92, .12)
    cyl(p, 5.75, 3.25, z + .7, .82, .05, M['oak'], 36, .015); lathe(p, 5.75, 3.25, z, [(.36, 0), (.06, .1), (.06, .6), (.3, .7)], M['black'], 18, hard=40)
    for a in range(5): q = (5.75 + 1.05 * math.cos(math.radians(a * 72 + 10)), 3.25 + 1.05 * math.sin(math.radians(a * 72 + 10))); chair(p, *q, z, a * 72 + 10 - 90, M['lilac'] if a % 2 else M['white'])
    lathe(p, 5.75, 3.25, z + .75, [(0, 0), (.07, 0), (.1, .12), (.05, .2), (0, .2)], M['white'], 12); bush(p, 5.75, 3.25, z + .95, .16, M['coral'])
    plant(p, 7.05, .95, z, 1.4); tripod(p, 7.0, 5.2, z, 1.55)
    return p, g

# ───────────────────────────── first: the working day ─────────────────────────────
def build_first():
    p, g = Part('first'), Part('first_glass'); z = Z[1]; h = Z[2] - SLAB - z; Rs, R = 4.55, 5.9
    S = carve(-8.4, -7.4, 8.6, 7.2, Rs); hole = rect(-6.75, 5.5, -2.4, 6.62); G = carve(-8.0, -6.3, 8.2, 6.8, R); a0, a1 = arc_span(G, R)
    extrude(p, S.difference(hole), z - SLAB, z, M['slab'], .035, bottom=True, shell=True, lines=True); extrude(p, G.difference(hole), z - .005, z + .02, M['oak'], .006)
    xs = pol(R, a1)[0]; ye = pol(R, a0)[1]; t = .22
    wall(p, g, (-8 + t / 2, 6.8), (-8 + t / 2, -6.3), z, h, t, M['timber'], [(8.6, 11.9, .9, 2.1)])
    wall(p, g, (-8 + t, 6.8 - t / 2), (8.2, 6.8 - t / 2), z, h, t, M['timber'], [(7.2, 10.6, .95, 2.3), (11.4, 14.8, .95, 2.3)])
    wall(p, g, (-8 + t, -6.3 + .08), (xs, -6.3 + .08), z, h, .14, M['timber'], [(.05, xs + 8 - t - .05, .02, h - .02)], mull=1.5)
    wall(p, g, (8.2 - .08, ye), (8.2 - .08, 6.8 - t), z, h, .14, M['timber'], [(.05, 6.8 - t - ye - .05, .02, h - .02)], mull=1.5)
    curtain(p, g, R + .02, a0, a1, z, h)
    # timber fins: outside faces, and in front of the curved glass
    for i in range(64): cbox(p, -8.06, -6.2 + i * .205, z + .02, .1, .07, h - .04, M['timber'], .01, shell=True)
    for i in range(78): cbox(p, -7.9 + i * .208, 6.86, z + .02, .07, .1, h - .04, M['timber'], .01, shell=True)
    A = np.arange(a0 + 1, a1 - 1, 3.1)
    for i, a in enumerate(A):
        if 118 < a < 156: continue
        q = pol(R - .3, a); cbox(p, 0, 0, 0, .22, .055, h, M['timber'], .01, Xf(q[0], q[1], z, a), shell=True, lines=i % 3 == 0)
    b0, b1 = arc_span(S, Rs); balustrade(p, g, Rs + .1, b0 + .6, b1 - .6, z)
    q0, q1 = pol(Rs + .1, b1 - .6), pol(Rs + .1, b0 + .6); rail(p, g, (-8.3, -7.3), (q0[0], -7.3), z); rail(p, g, (8.5, q1[1]), (8.5, 7.1), z); rail(p, g, (-8.3, -7.3), (-8.3, -6.3), z)
    wall(p, g, (-7.78, .5), (-2.7, .5), z, h, .14, M['plaster'], [(3.7, 4.65, 0, 2.15, False)])
    wall(p, g, (-1.6, 6.58), (-1.6, 3.4), z, h, .14, M['plaster'], [(2.1, 3.05, 0, 2.15, False)])
    # studio: north light, ten to four
    cbox(p, 3.3, 4.75, z + .74, 4.2, 1.35, .06, M['oak'], .015, bottom=True)
    for x in (1.6, 5.0): cbox(p, x, 4.75, z, .08, 1.1, .74, M['black'], .01); 
    mini_house(p, 3.15, 4.78, z + .8, .075); cbox(p, 4.65, 4.9, z + .8, .84, .6, .012, M['white'], .003, Xf(0, 0, 0, 0)); cbox(p, 4.72, 4.86, z + .812, .5, .012, .012, M['coral'], .003); cyl(p, 1.75, 5.0, z + .8, .055, .13, M['black'], 10)
    for i, x in enumerate((1.9, 3.3, 4.7)): chair(p, x, 3.72, z, 180, M['white'] if i != 1 else M['coral']); 
    for x in (.35, 6.5):
        cbox(p, x, 6.15, z + .74, 1.7, .72, .05, M['white'], .012, bottom=True)
        for s in (-1, 1): cbox(p, x + s * .78, 6.15, z, .05, .66, .74, M['black'], .008)
        desklamp(p, x + .6, 6.3, z + .79, 30); cbox(p, x - .1, 6.08, z + .79, .62, .44, .012, M['lilac'], .003); chair(p, x, 5.45, z, 180, M['violet'])
    shelf(p, -1.38, 4.6, z, 2.0, 2.2, .3, -90, 5); tripod(p, 7.35, 3.1, z, 1.7); plant(p, 7.5, 5.9 - .3, z, 1.6, pot=M['potC'])
    # library: the long afternoon
    shelf(p, -7.55, -1.35, z, 3.4, 2.5, .34, 90, 6); shelf(p, -5.6, .27, z, 3.6, 2.5, .3, 0, 6); rrug(p, -5.0, -3.1, z + .02, 1.75, M['violet'])
    armchair(p, -6.1, -3.0, z, 78, M['coral']); armchair(p, -4.6, -1.75, z, -18, M['cream']); cyl(p, -4.85, -3.25, z + .05, .42, .4, M['oak'], 24, .03); tripod(p, -6.4, -1.75, z, 1.6)
    cbox(p, -6.7, -5.5, z + .04, 2.0, .95, .34, M['cream'], .07, bottom=True); cbox(p, -7.5, -5.5, z + .36, .4, .8, .2, M['coral'], .08, bottom=True); plant(p, -3.5, -5.6, z, 1.3)
    # stair and a piano where the two wings meet
    stair(p, -6.7, -2.2, 6.05, .95, z, Z[2] - z); piano(p, -4.1, 3.0, z, 38); cbox(p, -7.35, 2.2, z, .5, 2.2, 2.4, M['white'], .015)
    for x, y in ((-7.7, -7.0), (-6.6, -7.0), (-5.5, -7.0)): plantbox(p, x, y, z, .95, .36)
    return p, g

def mini_house(p, x, y, z, s):
    """the model of the model"""
    cyl(p, x, y, z, 14 * s * .62, .02, M['white'], 40, .004)
    for (x0, y0, x1, y1, r, zz, hh, m) in ((-7.6, -6.6, 7.6, 6.8, 5.5, 0, 3, 'white'), (-8.4, -7.4, 8.6, 7.2, 4.5, 3, 3, 'oak'), (-8, -3, 2.6, 6.8, 6.6, 6, 3, 'white')):
        gg = affinity.scale(affinity.translate(carve(x0, y0, x1, y1, r), 0, 0), s, s, origin=(0, 0)); extrude(p, affinity.translate(gg, x, y), z + .02 + zz * s, z + .02 + (zz + hh) * s - .012, M[m], .004)
    ball(p, x + T[0] * s, y + T[1] * s, z + 7.4 * s, 2.7 * s, M['coral'], 14, 8); cyl(p, x + T[0] * s, y + T[1] * s, z, .012, 5 * s, M['black'], 6)
def piano(p, x, y, z, rot):
    f = Xf(x, y, z, rot); pts = [(-.75, -.75), (.75, -.75), (.75, .1)] + [(.75 - .55 * math.sin(t) ** 1.0 * 1.0, .1 + 1.15 * (t / 1.5708)) for t in np.linspace(.1, 1.45, 9)] + [(-.3, 1.32), (-.62, 1.2), (-.75, .9)]
    g = Polygon(pts).buffer(0); extrude(p, g, .68, .98, M['black'], .025, bottom=True, xf=f, lines=True)
    cbox(p, 0, -.86, .66, 1.42, .24, .09, M['white'], .01, f, bottom=True); extrude(p, affinity.scale(g, .96, .96), .99, 1.02, M['black'], .01, xf=Xf(x, y, z + .0, rot))
    for a, b in ((-.62, -.62), (.62, -.62), (-.4, 1.0)): cbox(p, a, b, 0, .08, .08, .68, M['black'], .012, f)
    cbox(p, 0, -1.42, .42, .85, .36, .1, M['coral'], .035, f, bottom=True)
    for s in (-1, 1): cbox(p, s * .36, -1.42, 0, .05, .3, .43, M['black'], .006, f)
def plantbox(p, x, y, z, w, d, m=None):
    cbox(p, x, y, z, w, d, .42, m or M['plaster'], .02); n = max(2, int(max(w, d) / .34))
    for i in range(n): t = (i + .5) / n - .5; bush(p, x + (t * (w - .1) if w >= d else 0), y + (t * (d - .1) if d > w else 0), z + .4, .2, M[rng.choice(['sage', 'sageD', 'lilac'])])

# ───────────────────────────── second: nights ─────────────────────────────
def build_second():
    p, g = Part('second'), Part('second_glass'); z = Z[2]; h = Z[3] - SLAB - z; Rs, R = 5.35, 6.7
    S = carve(-8.4, -7.0, 8.6, 7.2, Rs); hole = rect(-6.75, 5.5, -2.4, 6.62); G = carve(-8.0, -3.1, 2.7, 6.8, R); a0, a1 = arc_span(G, R)
    extrude(p, S.difference(hole), z - SLAB, z, M['slab'], .035, bottom=True, shell=True, lines=True); extrude(p, G.difference(hole), z - .005, z + .02, M['oak'], .006); t = .26
    xs = pol(R, a1)[0]; ye = pol(R, a0)[1]
    deckS = S.intersection(rect(-8.1, -6.7, 9, -3.12)).buffer(-.02); deckE = S.intersection(rect(2.72, -4, 8.3, 6.9)).buffer(-.02)
    for dd in (deckS, deckE): extrude(p, dd, z, z + .04, M['deck'], .01)
    wall(p, g, (-8 + t / 2, 6.8), (-8 + t / 2, -3.1), z, h, t, M['plaster'], [(2.4, 3.6, 1.2, 2.2), (6.2, 8.8, .5, 2.2)])
    wall(p, g, (-8 + t, 6.8 - t / 2), (2.7, 6.8 - t / 2), z, h, t, M['plaster'], [(7.6, 9.6, .8, 2.2), (1.0, 4.4, 1.6, 2.2)])
    wall(p, g, (-8 + t, -3.1 + .1), (xs, -3.1 + .1), z, h, .2, M['plaster'], [(.5, xs + 8 - t - .5, .02, h - .25)], mull=1.35)
    wall(p, g, (2.7 - .1, ye), (2.7 - .1, 6.8 - t), z, h, .2, M['plaster'], [(.5, 6.8 - t - ye - .5, .02, h - .25)], mull=1.35)
    curtain(p, g, R + .02, a0, a1, z, h, 7)
    b0, b1 = arc_span(S, Rs); balustrade(p, g, Rs + .1, b0 + .6, b1 - .6, z); q0, q1 = pol(Rs + .1, b1 - .6), pol(Rs + .1, b0 + .6)
    rail(p, g, (-8.3, -6.9), (q0[0], -6.9), z); rail(p, g, (-8.3, -6.9), (-8.3, -3.2), z); rail(p, g, (8.5, q1[1]), (8.5, 7.1), z); rail(p, g, (2.8, 7.1), (8.5, 7.1), z)
    wall(p, g, (-7.74, 1.35), (-4.3, 1.35), z, h, .14, M['plaster'], [(2.35, 3.2, 0, 2.15, False)]); wall(p, g, (-4.75, 5.1), (-4.75, 2.2), z, h, .14, M['plaster'], [(1.7, 2.55, 0, 2.15, False)])
    wall(p, g, (-7.74, 5.1), (-4.75, 5.1), z, h, .14, M['plaster']); wall(p, g, (-1.55, 6.54), (-1.55, 4.1), z, h, .14, M['plaster'], [(1.4, 2.25, 0, 2.15, False)])
    # main bedroom
    rug(p, -5.95, -1.2, z + .02, 3.0, 2.9, M['lilac']); bed(p, -6.35, -.95, z, 90, 1.8, M['violet'])
    for y in (-2.25, .35): cbox(p, -7.4, y, z, .44, .46, .46, M['oak'], .02); tablelamp(p, -7.4, y, z + .46)
    armchair(p, -4.35, -2.2, z, -128, M['cream']); cbox(p, -6.3, 1.0, z, 2.2, .5, 2.2, M['white'], .012); plant(p, -4.1, .75 - .5, z, 1.2)
    # bath
    bath(p, -6.85, 3.15, z); cbox(p, -5.05, 4.2, z + .5, .42, 1.3, .32, M['oak'], .015, bottom=True); cyl(p, -5.05, 4.2, z + .82, .18, .1, M['white'], 18); rrug(p, -5.85, 2.6, z + .02, .5, M['cream']); plant(p, -7.4, 4.65, z, .9)
    cyl(p, -7.35, 1.95, z, .18, .42, M['oak'], 14)
    stair_top(p, z)
    # the child's room
    rrug(p, .65, 4.95, z + .02, 1.0, M['coral']); bed(p, -.75, 5.35, z, 0, 1.0, M['coral']); cbox(p, 1.6, 6.15, z + .62, 1.5, .55, .05, M['oak'], .012, bottom=True)
    for s in (-1, 1): cbox(p, 1.6 + s * .7, 6.15, z, .05, .5, .62, M['oak'], .008)
    desklamp(p, 2.1, 6.25, z + .67, 20); chair(p, 1.6, 5.65, z, 180, M['violet']); toy_house(p, .85, 4.75, z + .055); tablelamp(p, .05, 6.25, z + .4); cbox(p, .05, 6.25, z, .4, .4, .4, M['oak'], .02)
    for i, (x, y, m) in enumerate(((.2, 4.5, 'violet'), (.42, 4.35, 'white'), (.3, 4.42, 'coral'))): cbox(p, x, y, z + .055 + (.14 if i == 2 else 0), .14, .14, .14, M[m], .015)
    # terraces
    for x in (-6.9, -5.7): lounger(p, Xf(x, -5.0, z + .04, 180))
    plantbox(p, -8.0, -4.9, z + .04, .42, 2.6); parasol(p, -6.3, -4.35, z + .04); 
    cbox(p, 5.3, 5.3, z + .74, 3.0, .95, .06, M['oak'], .015, bottom=True)
    for x in (4.2, 6.4): cbox(p, x, 5.3, z + .04, .08, .8, .7, M['black'], .01)
    for s in (-1, 1): cbox(p, 5.3, 5.3 + s * .82, z + .44, 2.7, .34, .05, M['oak'], .012, bottom=True); [cbox(p, 5.3 + q * 1.15, 5.3 + s * .82, z + .04, .06, .28, .4, M['black'], .006) for q in (-1, 1)]
    for i in range(3): tablelamp(p, 4.45 + i * .85, 5.3, z + .8, .09)
    for x in (3.6, 4.8, 6.0, 7.2): plantbox(p, x, 6.75, z + .04, 1.05, .4)
    plantbox(p, 8.15, 5.4, z + .04, .4, 2.2); telescope(p, 7.5, 3.1, z + .04)
    return p, g
def bath(p, x, y, z):
    pts = lambda k: affinity.scale(Point(x, y).buffer(1, quad_segs=10), .44 * k, .86 * k); extrude(p, pts(1).difference(pts(.82)), z, z + .56, M['white'], .03); extrude(p, pts(.84), z, z + .34, M['water'], .01)
def stair_top(p, z):
    for a, b in (((-6.75, 5.46), (-2.4, 5.46)), ((-6.75, 5.46), (-6.75, 6.5))): tube(p, [(*a, z + .95), (*b, z + .95)], [.02, .02], M['brass'], 6); [cbox(p, *(np.array(a) + (np.array(b) - np.array(a)) * i / 4), z, .03, .03, .95, M['brass'], .004) for i in range(5)]
def toy_house(p, x, y, z):
    cbox(p, x, y, z, .42, .36, .3, M['white'], .015); V = np.array([(-.25, -.22, 0), (.25, -.22, 0), (.25, .22, 0), (-.25, .22, 0), (-.25, 0, .24), (.25, 0, .24)]) + [x, y, z + .3]
    n1, n2 = np.array([0, -.74, .67]), np.array([0, .74, .67]); p.add(V[[0, 1, 5, 4]], [n1] * 4, [[0, 1, 2], [0, 2, 3]], M['coral']); p.add(V[[3, 2, 5, 4]], [n2] * 4, [[0, 1, 2], [0, 2, 3]], M['coral'])
    p.add(V[[0, 3, 4]], [(-1, 0, 0)] * 3, [[0, 1, 2]], M['white']); p.add(V[[1, 2, 5]], [(1, 0, 0)] * 3, [[0, 1, 2]], M['white'])
def parasol(p, x, y, z):
    cyl(p, x, y, z, .26, .08, M['white'], 18); cyl(p, x, y, z + .08, .025, 2.3, M['oak'], 8); lathe(p, x, y, z + 2.05, [(1.35, 0), (0, .42)], M['coral'], 8, hard=5); lathe(p, x, y, z + 2.04, [(0, .4), (1.35, 0)], M['cream'], 8, hard=5)
def telescope(p, x, y, z):
    for a in (90, 210, 330): t = math.radians(a); tube(p, [(x + .32 * math.cos(t), y + .32 * math.sin(t), z), (x, y, z + 1.05)], [.018, .018], M['black'], 5)
    d = np.array([.5, -.45, .62]); d /= np.linalg.norm(d); c = np.array([x, y, z + 1.12]); tube(p, [c - d * .42, c + d * .15, c + d * .16, c + d * .55], [.05, .05, .075, .08], M['white'], 12); tube(p, [c + d * .55, c + d * .6], [.09, .09], M['coral'], 12)

# ───────────────────────────── roof ─────────────────────────────
def build_roof():
    p, g = Part('roof'), Part('roof_glass'); z = Z[3]; S = carve(-8.55, -3.75, 3.35, 7.35, 6.05)
    sk = [rect(-6.6, 2.7, -5.4, 4.3), rect(-3.4, 5.0, -1.9, 6.2)]; SS = S
    for q in sk: SS = SS.difference(q)
    extrude(p, SS, z - SLAB, z, M['slab'], .035, bottom=True, shell=True, lines=True)
    rim = S.buffer(-.02, join_style=2).difference(S.buffer(-.2, join_style=2)); extrude(p, rim, z - .01, z + .16, M['slab'], .02, shell=True)
    for q in sk:
        x0, y0, x1, y1 = q.bounds; extrude(p, q.buffer(.1, join_style=2).difference(q), z - .02, z + .26, M['black'], .012, shell=True); g.add([(x0, y0, z + .2), (x1, y0, z + .2), (x1, y1, z + .2), (x0, y1, z + .2)], [(0, 0, 1)] * 4, [[0, 1, 2], [0, 2, 3]], M['glass'])
    for i in range(2):
        for j in range(4):
            f = Xf(-7.35 + 1.24 * i, -2.55 + 1.25 * j, z + .16, 0, ('x', 16)); cbox(p, 0, 0, .12, 1.14, 1.1, .05, M['solar'], .008, f, bottom=True); cbox(p, 0, 0, .165, 1.02, .015, .012, M['lilac'], .002, f); cbox(p, 0, 0, .165, .015, 1.0, .012, M['lilac'], .002, f)
    cbox(p, -.7, 5.6, z, .6, .6, 1.15, M['plaster'], .02, lines=True); cbox(p, -.7, 5.6, z + 1.15, .74, .74, .08, M['black'], .015, bottom=True)
    for x, y in ((1.3, 6.4), (2.4, 6.4)): plantbox(p, x, y, z, .95, .42)
    return p, g

# ───────────────────────────── the tree ─────────────────────────────
def build_tree(seed=11, n_attr=620, leaves=2400):
    r = np.random.default_rng(seed); p = Part('tree'); base = np.array([*T, .2]); C = np.array([T[0] + .15, T[1] + .1, 7.7]); Rh, Rv = 3.55, 2.75
    pts = []
    while len(pts) < n_attr:
        q = r.uniform(-1, 1, 3); L = np.linalg.norm(q)
        if L > 1 or (q[2] < -.55): continue
        if L < .45 and r.random() < .7: continue
        lump = 1 + .16 * math.sin(3.1 * q[0] + 1.7) * math.cos(2.7 * q[1] - .6); pts.append(C + q * [Rh * lump, Rh * lump, Rv])
    A = np.array(pts); nodes = [base]; par = [-1]
    lean = np.array([.05, .03, 1.0]); lean /= np.linalg.norm(lean)
    for i in range(16): nodes.append(nodes[-1] + lean * .26 + np.array([.05 * math.sin(i * .8), .045 * math.cos(i * .6 + 1), 0])); par.append(len(nodes) - 2)
    alive = np.ones(len(A), bool); D, KILL, INF = .24, .55, 5.5
    for it in range(140):
        N = np.array(nodes); a = A[alive]
        if not len(a): break
        d = np.linalg.norm(a[:, None] - N[None, 9:], axis=2); k = d.argmin(1) + 9; m = d.min(1); grow = {}
        for q, kk, mm in zip(a, k, m):
            if mm < INF: v = q - N[kk]; grow.setdefault(kk, []).append(v / np.linalg.norm(v))
        if not grow: break
        for kk, vs in grow.items():
            v = np.mean(vs, 0) + r.normal(0, .06, 3); v /= np.linalg.norm(v) + 1e-9; q = N[kk] + v * D
            if min(np.linalg.norm(np.array(nodes[-60:]) - q, axis=1)) > D * .3: nodes.append(q); par.append(kk)
        N = np.array(nodes); alive &= np.linalg.norm(A[:, None] - N[None], axis=2).min(1) > KILL
    N = np.array(nodes); kids = [[] for _ in N]
    for i, q in enumerate(par):
        if q >= 0: kids[q].append(i)
    rad = np.zeros(len(N))
    for i in range(len(N) - 1, -1, -1): rad[i] = .016 if not kids[i] else sum(rad[k] ** 2.35 for k in kids[i]) ** (1 / 2.35)
    rad *= .24 / rad[0]; rad = np.maximum(rad, .014)
    # one tube per chain so that branches stay continuous
    def chain(i, start):
        path = [start, i] if start is not None else [i]
        while kids[i]:
            ks = sorted(kids[i], key=lambda k: -rad[k]); [chain(k, i) for k in ks[1:]]; i = ks[0]; path.append(i)
        if len(path) > 1:
            P = N[path]; R = rad[path].copy(); R[0] = min(R[0], R[1] * 1.15) if start is not None else R[0] * 1.35
            if len(P) > 4: P = np.concatenate([P[:1], (P[:-2] + 2 * P[1:-1] + P[2:]) / 4, P[-1:]])
            tube(p, P, R, M['bark'], 9 if R[0] > .1 else 5 if R[0] > .03 else 4)
    import sys; sys.setrecursionlimit(5000); chain(0, None)
    tips = np.array([i for i in range(len(N)) if rad[i] < .034]); L = []
    for i in range(leaves):
        c = N[r.choice(tips)] + r.normal(0, .17, 3); out = c - C; out /= np.linalg.norm(out); nn = out * .55 + r.normal(0, .55, 3) + [0, 0, .5]; nn /= np.linalg.norm(nn)
        L.append((*c, *nn, r.uniform(0, 6.283), r.uniform(.17, .31), r.random(), np.linalg.norm((c - C) / [Rh, Rh, Rv])))
    return p, np.array(L)

def build_all():
    out = {}
    for f in (build_site, build_ground, build_first, build_second, build_roof): a, b = f(); out[a.name] = a; out[b.name] = b
    t, L = build_tree(); out['tree'] = t; return out, L

if __name__ == '__main__':
    import time; t = time.time(); P, L = build_all(); tot = 0
    for k, v in P.items():
        if v.F: a = v.arrays(); lm = (a[6][a[5][:, 0]] == 1).sum(); tot += len(a[5]); print(f'{k:14s} verts {len(a[0]):7d} tris {len(a[5]):7d} map {lm:6d} edges {len(v.E):5d}  z {a[0][:,2].min():.2f}..{a[0][:,2].max():.2f}')
    print('total tris', tot, 'leaves', len(L), 'build s', round(time.time() - t, 1))
