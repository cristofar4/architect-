"""Dried flowers for the hero model: spider mums, strawflowers, cockscomb, coral twigs, loose petals. plant() returns [(object, size, moment it opens)]"""
import math, numpy as np, mathutils, bpy
from scene import mesh_obj, lin
TAU = 2 * math.pi; hx = lambda *c: np.array([lin(q) for q in c])
def ramp(cols, t):
    t = np.clip(np.asarray(t, float), 0, 1) * (len(cols) - 1); i = np.minimum(t.astype(int), len(cols) - 2); f = (t - i)[..., None]; return cols[i] * (1 - f) + cols[i + 1] * f
class M:
    def __init__(s): s.V, s.F, s.C, s.n = [], [], [], 0
    def grid(s, P, C):
        """P (a, b, 3) sheet of points, C (a, b, 3) its colours"""
        a, b = P.shape[:2]; i = np.arange(a * b).reshape(a, b) + s.n; q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4); s.F.append(np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])); s.V.append(P.reshape(-1, 3)); s.C.append(np.broadcast_to(C, P.shape).reshape(-1, 3)); s.n += a * b
    def done(s, name, mat):
        o = mesh_obj(name, np.concatenate(s.V), None, np.concatenate(s.F), np.clip(np.concatenate(s.C), 0, 1), [mat]); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); me = o.data; bpy.data.objects.remove(o); return me
def frame(d): d = d / np.linalg.norm(d); a = np.cross(d, [0, 0, 1.0] if abs(d[2]) < .9 else [1.0, 0, 0]); a /= np.linalg.norm(a); return d, a, np.cross(d, a)
def strands(m, rng, n, R, cols, spread=118, w=.035, curl=.35, seg=7, r0=.0, lo=.55):
    for i in range(n):
        k = (i + .5) / n; th = math.radians(spread) * math.sqrt(k) * (.94 + .12 * rng.random()); ph = i * 2.39996 + rng.normal(0, .12); d = np.array([math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)]); d, a, b = frame(d); L = R * (lo + (1 - lo) * rng.random() ** .6) * (.80 + .3 * k)
        t = np.linspace(0, 1, seg); c1, c2 = curl * rng.normal(0, .55), curl * (rng.random() - .15); up = np.array([0, 0, 1.0]); P = d * (r0 * R + L * t)[:, None] + a * (c1 * L * t ** 2)[:, None] + up * (c2 * L * t ** 2.2 * .8)[:, None]; roll = rng.random() * TAU; s = a * math.cos(roll) + b * math.sin(roll); u = np.cross(d, s)
        W = w * R * (.30 + .95 * np.sin(np.pi * np.clip(t, 0, 1) ** .62)) * (1 - .55 * t ** 3); fold = W * .5; sheet = np.stack([P - s * W[:, None] + u * fold[:, None], P, P + s * W[:, None] + u * fold[:, None]], 1); c = ramp(cols, t * (.86 + .28 * rng.random())) * (.86 + .28 * rng.random()); m.grid(sheet, c[:, None, :])
def spider(rng, mat, cols, n=170, **k): m = M(); strands(m, rng, n, 1.0, hx(*cols), **k); strands(m, rng, n // 3, .55, hx(*cols[:2]) * .8, spread=70, w=.06); return m.done('spider', mat)
def straw(rng, mat, outer, inner, disc):
    m = M(); O, I, D = hx(*outer), hx(*inner), hx(*disc)
    for r, (n, L, el, w, r0) in enumerate([(30, 1.0, -4, .115, .20), (30, .95, 12, .11, .20), (28, .86, 26, .105, .19), (24, .72, 42, .10, .18), (22, .52, 58, .085, .17), (18, .36, 72, .07, .16)]):
        for i in range(n):
            ph = TAU * (i + .5 * (r % 2)) / n + rng.normal(0, .035); e = math.radians(el + rng.normal(0, 5)); ln = L * (.90 + .16 * rng.random()); t = np.linspace(0, 1, 8); e2 = e + math.radians(34 + 10 * rng.random()) * (t ** 1.4) * (1 if r > 1 else .35); rad = r0 + np.cumsum(np.cos(e2)) * ln * .8 / 8; z = np.cumsum(np.sin(e2)) * ln * .8 / 8; o = np.array([math.cos(ph), math.sin(ph), 0]); s = np.array([-math.sin(ph), math.cos(ph), 0]); W = w * np.minimum(1, .55 + 1.2 * t) * np.sqrt(np.clip(1 - t ** 3.4, 0, 1)); C = o * rad[:, None] + np.array([0, 0, 1.0]) * z[:, None]
            cup = np.array([0, 0, 1.0]) * (W * .42)[:, None]; m.grid(np.stack([C - s * W[:, None] + cup, C - s * W[:, None] * .5 + cup * .25, C, C + s * W[:, None] * .5 + cup * .25, C + s * W[:, None] + cup], 1), (ramp(O if r < 4 else I, t * (.92 + .16 * rng.random())) * (.88 + .24 * rng.random()))[:, None, :])
    strands(m, rng, 150, .22, D, spread=82, w=.10, curl=.1, seg=4, r0=.35, lo=.8); return m.done('straw', mat)
def crest(rng, mat, cols, turns=9, H=1.0, bend=1.6):
    m = M(); C = hx(*cols)
    for q in range(3):
        a, b = 1500, 22; s, v = np.meshgrid(np.linspace(-1, 1, a), np.linspace(0, 1, b), indexing='ij'); p = rng.random(4) * TAU; h = H * (1 - .35 * np.abs(s) ** 2.4) * (.9 + .16 * np.sin(s * 5 + p[0])); an = s * bend * .5; off = (q - 1) * .13
        ruff = (.05 + .15 * v ** 1.3) * np.sin(s * math.pi * turns + p[1] + .5 * np.sin(s * 11)) + .075 * v ** 1.8 * np.sin(s * math.pi * turns * 2.7 + p[2] + .7 * np.sin(s * 23)) + .028 * v ** 2.4 * np.sin(s * math.pi * turns * 6.1 + p[3]); r = .18 + h * v; P = np.stack([np.sin(an) * r * 1.05, off * (1 - v) + ruff + .05 * v * np.sin(s * 4), np.cos(an) * r - .18 + .035 * v ** 2 * np.sin(s * math.pi * turns * 4.3) + .02 * v ** 3 * np.sin(s * math.pi * turns * 9.7)], -1); k = np.clip(v * .8 + .25 * np.sin(s * math.pi * turns + p[1] + 1) * v, 0, 1); m.grid(P, ramp(C, k) * (.9 + .2 * rng.random()))
    return m.done('crest', mat)
def coral(rng, mat, cols, depth=6):
    m = M(); C = hx(*cols)
    def grow(p, d, r, k):
        L = .30 * (.80 ** k) * (.8 + .5 * rng.random()); d1 = d + rng.normal(0, .22, 3); d1 /= np.linalg.norm(d1); q = p + d1 * L; _, a, b = frame(d1); an = np.linspace(0, TAU, 7); ring = lambda c, rr: c + (a * np.cos(an)[:, None] + b * np.sin(an)[:, None]) * rr; e = r * .80; tip = k >= depth; rows = [ring(p, r), ring((p + q) / 2, (r + e) / 2 * (1 + .12 * rng.normal())), ring(q, e * (1.25 if tip else 1))] + ([ring(q + d1 * e * .8, e * .9), ring(q + d1 * e * 1.3, e * .05)] if tip else [])
        m.grid(np.stack(rows), (ramp(C, np.clip((k + np.linspace(0, 1, len(rows))) / (depth + .6), 0, 1)) * (.85 + .3 * rng.random()))[:, None, :])
        if not tip:
            for _i in range(3 if rng.random() < .42 else 2): v = d1 + rng.normal(0, .55, 3) + np.array([0, 0, .12]); grow(q, v / np.linalg.norm(v), e, k + 1)
    for i in range(4): v = np.array([rng.normal(0, .5), rng.normal(0, .5), .9]); grow(np.zeros(3), v / np.linalg.norm(v), .05, 0)
    return m.done('coral', mat)
def lily(rng, mat, cols, n=6, open_=.9):
    m = M(); C = hx(*cols)
    for i in range(n):
        ph = TAU * i / n + rng.normal(0, .15); o = np.array([math.cos(ph), math.sin(ph), 0]); s = np.array([-math.sin(ph), math.cos(ph), 0]); t = np.linspace(0, 1, 18); L = .85 + .3 * rng.random(); e = math.radians(62) - open_ * math.radians(74) * t ** 1.1 + .12 * np.sin(t * 9 + rng.random() * 6); rad = np.cumsum(np.cos(e)) * L / 18; z = np.cumsum(np.sin(e)) * L / 18; c = o * rad[:, None] + np.array([0, 0, 1.0]) * z[:, None]; W = .27 * np.sin(np.pi * np.clip(t * .93 + .05, 0, 1) ** .85) ** .8; u = np.linspace(-1, 1, 9); wave = .035 * np.sin(t[:, None] * 17 + u[None] * 3 + rng.random() * 6) * np.abs(u)[None] ** 1.5 * (t[:, None] ** .5)
        P = c[:, None] + s * (W[:, None] * u[None])[..., None] + np.array([0, 0, 1.0]) * ((W[:, None] * np.abs(u)[None] ** 1.8) * .5 + wave)[..., None]; m.grid(P, ramp(C, np.clip(t[:, None] + .12 * np.abs(u)[None], 0, 1)) * (.88 + .22 * rng.random()))
    strands(m, rng, 14, .42, hx('#FFB02E', '#FFD25A'), spread=34, w=.03, curl=.2, seg=5); return m.done('lily', mat)
def fuzz(rng, mat, cols, n=26):
    m = M(); C = hx(*cols); la, lo = np.meshgrid(np.linspace(0, math.pi, 9), np.linspace(0, TAU, 13), indexing='ij'); S = np.stack([np.sin(la) * np.cos(lo), np.sin(la) * np.sin(lo), np.cos(la)], -1)
    for i in range(n): d = rng.normal(0, 1, 3); d[2] = abs(d[2]) * .9 + .2; d /= np.linalg.norm(d); r = .12 * (.7 + .6 * rng.random()); m.grid(d * (.45 + .5 * rng.random()) + S * r * (1 + .10 * rng.normal(size=S.shape[:2]))[..., None], ramp(C, rng.random() * np.ones(S.shape[:2]) * .6 + .4 * (S[..., 2] * .5 + .5)))
    return m.done('fuzz', mat)
RED = [('#5E0A17', '#D11A22', '#FF5A24', '#FFB13B'), ('#7A0B1E', '#E3262A', '#FF4A2A', '#FF8A34'), ('#8C0F2F', '#D81E4A', '#F0436F', '#FF8B8B'), ('#A32A10', '#F2561D', '#FF8A1F', '#FFD257')]
def plant(sc, mat, seed=5):
    g = np.random.default_rng(seed); lib = {'sp': [spider(g, mat, RED[i % 4], n=150 + 20 * (i % 3), curl=.25 + .1 * (i % 3), w=.036 + .008 * (i % 2)) for i in range(8)], 'st': [straw(g, mat, ('#6E0D14', '#C7281B', '#F2661E', '#FFC445'), ('#5B0A14', '#B31A1F', '#E2401E'), ('#D9481C', '#FFA62B', '#FFD25C')), straw(g, mat, ('#4E0812', '#A3161E', '#DD3A1C', '#FFA437'), ('#4A0811', '#951521', '#C7281B'), ('#B32A1E', '#F0482A', '#FF8A3A'))], 'cr': [crest(g, mat, ('#3E0612', '#8E0E24', '#C8173A', '#E9446A')), crest(g, mat, ('#4A0710', '#A51220', '#D92730', '#FF6A4A'), turns=7)], 'co': [coral(g, mat, ('#9A1F12', '#E8461F', '#FF7A2A', '#FFC060')) for _ in range(3)], 'li': [lily(g, mat, ('#FFB23A', '#FF7A22', '#FF4E22', '#F23A28'), n=5 + i) for i in range(3)], 'fz': [fuzz(g, mat, ('#E39A12', '#FFC72E', '#FFE27A')), fuzz(g, mat, ('#7E8A2A', '#A9A736', '#D9C64A'))]}
    out = []
    def put(kind, i, p, d, s, when):
        o = bpy.data.objects.new(kind, lib[kind][i % len(lib[kind])]); sc.collection.objects.link(o); q = mathutils.Vector(d).normalized().to_track_quat('Z', 'Y') @ mathutils.Quaternion((0, 0, 1), g.random() * TAU); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q; o.location = p; o.scale = (s,) * 3; out.append((o, s, when))
    J = lambda s: g.normal(0, s, 3)
    # the climbing mass on the left wall: from the stone, over the terrace, to the second storey
    for i in range(40):
        u = i / 39; z = .84 + .98 * g.random() ** .9; y = .92 - (1.05 + .55 * (z > 1.05)) * g.random() * (1 - .2 * u); x = -1.10 - .13 * g.random() - .10 * math.sin(z * 2.2); s = .15 + .13 * g.random(); warm = np.clip((y + .5) * .8 + g.normal(0, .2), 0, 1); put('sp', int([2, 6, 1, 5, 0, 4, 3, 7][int(warm * 7.99)]), (x, y, z), (-1, -.35 + g.normal(0, .4), .15 + g.normal(0, .4)), s, .12 + .5 * (z - .5) / 1.4 + .1 * g.random())
    for i in range(5): put('co', i, (-1.10 - .1 * g.random(), .50 + .42 * g.random(), .42 + .55 * g.random()), (-1, -.4 + g.normal(0, .3), .1 + .4 * g.random()), .27 + .10 * g.random(), .1 + .1 * i / 5)
    # cockscomb running up the corner
    for i, (y, z, s) in enumerate([(-.62, 1.18, .40), (-.78, 1.42, .36), (-.70, .92, .33), (-.52, 1.66, .34), (-.86, 1.16, .28)]): put('cr', i, (-1.02 - .05 * (i % 2), y, z), (-.8, -.55, .55 - .25 * (i == 2)), s, .3 + .05 * i)
    # two strawflowers high on the left, yellow tufts around them
    put('st', 0, (-1.20, .72, 2.36), (-.95, -.62, .28), .36, .72); put('st', 1, (-1.24, .30, 1.92), (-.9, -.7, .1), .28, .66); put('st', 0, (-1.16, .02, 1.02), (-.9, -.7, .3), .19, .5); put('st', 1, (-.98, .84, 2.80), (-.7, -.5, .8), .20, .78)
    for i in range(9): put('sp', [3, 7, 0][i % 3], (-1.06 - .12 * g.random(), .25 + .7 * g.random(), 1.95 + .85 * g.random()), (-1, -.4, .5) + J(.3), .13 + .07 * g.random(), .6 + .2 * g.random())
    for p, s, w in [((-.80, -.30, 2.88), .17, .82), ((-.55, -.36, 2.88), .13, .84), ((-.95, .1, 2.90), .15, .8), ((.14, .5, 3.32), .17, .9), ((-1.0, .95, 1.25), .2, .6)]: put('fz', 0, p, (0, -.1, 1), s, w)
    for i in range(6): put('sp', [3, 7][i % 2], (.14 + g.normal(0, .06), .53 + g.normal(0, .08), 3.31), (g.normal(0, .4), g.normal(0, .4), 1), .12, .86 + .02 * i)
    # inside the openings
    for i in range(8): put('sp', [2, 6, 5][i % 3], (-.36 + 1.36 * g.random(), -.60 + .1 * g.random(), 1.27 + .06 * g.random()), (g.normal(0, .3), -.7, .8), .10 + .06 * g.random(), .55 + .2 * g.random())
    for i in range(5): put('sp', [2, 6][i % 2], (-1.0, .34 + g.normal(0, .1), 2.26 + .06 * g.random()), (-.9, -.2, .6), .10 + .03 * g.random(), .75)
    for i in range(3): put('cr', i, (-.62 + .22 * i, -.30, 2.12), (0, -.6, .8), .20 + .04 * i, .7 + .03 * i)
    # the right side: a dark red crest and a few small heads
    for p, d, s in [((1.30, -.40, 2.02), (.35, -.65, .7), .44), ((1.33, -.05, 1.72), (.8, -.5, .25), .36), ((1.10, -.74, 1.95), (.1, -.8, .6), .26)]: put('cr', 0, p, d, s, .62 + .1 * g.random())
    for i in range(7): put('sp', [1, 5, 2][i % 3], (.55 + .7 * g.random(), -.42 + .15 * g.random(), 2.10), (g.normal(0, .3), -.5, .9), .11 + .05 * g.random(), .7 + .15 * g.random())
    # on the stone: loose petals, small heads by the door and along the stair
    for i, (x, y, s) in enumerate([(-1.52, .45, .40), (-1.72, -.02, .36), (-1.48, -.42, .33), (-1.30, .85, .34), (-1.95, .5, .28), (-1.62, -.80, .24)]): put('li', i, (x, y, .03 + .02 * g.random()), (-.25 + g.normal(0, .25), -.25 + g.normal(0, .25), 1), s, .02 + .03 * i)
    for i in range(12): put('sp', [0, 1, 3, 4][i % 4], (-1.20 - .35 * g.random(), .9 - .55 * g.random(), .07 + .1 * g.random()), (-.6, -.3, .9) + J(.3), .13 + .08 * g.random(), .06 + .1 * g.random())
    for i in range(7): put('sp', [2, 1, 5][i % 3], (-.9 + 1.0 * g.random(), -1.34 - .08 * g.random(), .05), (0, -.4, 1) + J(.3), .08 + .05 * g.random(), .1 + .12 * g.random())
    for p, s in [((-1.2, -.60, .05), .16), ((.98, -1.02, .05), .15), ((-1.28, -.85, .04), .11)]: put('fz', 1, p, (0, 0, 1), s, .1)
    for i in range(4): put('sp', [1, 5][i % 2], (.95 + .15 * g.random(), -.98 - .1 * g.random(), .06), (.3, -.4, .9), .12, .16)
    return out
