"""island.py <all|bare|people> <width> <samples> <out folder>
The plot: a slab of rock with a full-size floor plan painted on it like a sports court, a few real things already standing in the rooms.
all: one picture for a look. bare: the slab without people. people: every little person on their own, body and shadow apart, so the page can walk them about.
The camera is parallel, so plan metres map straight to pixels: written to island.json"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
from PIL import Image, ImageDraw
from geo import Part, lathe, ball, tube, PLAIN
mode, W, SPP, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; os.makedirs(OUT, exist_ok=True)
LX, LY = 14.0, 10.6; NAVY, ORANGE, WHITE, SLAB = '#1B2770', '#FF5A2C', '#F3F2F7', '#96A3D2'
ASP = .80; SCALE = 19.4; AZC, ELC = 222, 33
H = round(W * ASP / 2) * 2; sc = setup(W, H, SPP); sc.cycles.adaptive_threshold = .02

# ---- the painted plan ----
def painted():
    P = 260; w, h = int(LX * P), int(LY * P); rng = np.random.default_rng(4); im = Image.new('RGB', (w, h), SLAB); d = ImageDraw.Draw(im)
    X = lambda x: (x + LX / 2) * P; Y = lambda y: (LY / 2 - y) * P
    def room(x0, y0, x1, y1, c): d.rectangle([X(x0), Y(y1), X(x1), Y(y0)], fill=c)
    def ln(*p, t=.11, c='#FFFFFF'):
        for (a, b), (e, f) in zip(p, p[1:]): d.line([X(a), Y(b), X(e), Y(f)], fill=c, width=int(t * P)); r = t * P / 2; [d.ellipse([X(q) - r, Y(s) - r, X(q) + r, Y(s) + r], fill=c) for q, s in ((a, b), (e, f))]
    def arc(cx, cy, r, a0, a1, t=.06): d.arc([X(cx - r), Y(cy + r), X(cx + r), Y(cy - r)], a0, a1, fill='#FFFFFF', width=int(t * P))
    room(0, -4.3, 3.1, -.6, ORANGE); room(-2.2, 1.2, .2, 4.3, ORANGE)
    # outer walls with gaps for doors and windows
    ln((-6, -4.3), (-6, 4.3), (6, 4.3), (6, -.6)); ln((-6, -4.3), (-3.6, -4.3)); ln((-2.4, -4.3), (6, -4.3), (6, -.6))
    ln((0, -4.3), (0, -2.4)); ln((0, -1.3), (0, -.6), (3.1, -.6)); ln((3.1, -4.3), (3.1, -.6)); ln((4.3, -.6), (6, -.6)); ln((-6, 1.2), (-3.5, 1.2)); ln((-2.5, 1.2), (-1.4, 1.2)); ln((-.5, 1.2), (.2, 1.2), (.2, 4.3)); ln((-2.2, 1.2), (-2.2, 4.3)); ln((.2, 1.2), (1.6, 1.2)); ln((2.7, 1.2), (6, 1.2))
    # door swings
    arc(-3.6, -4.3, 1.2, 270, 360); ln((-3.6, -4.3), (-3.6, -3.1), t=.06); arc(-3.5, 1.2, 1.0, 270, 360); ln((-3.5, 1.2), (-3.5, 2.2), t=.06); arc(-1.4, 1.2, .9, 270, 360); ln((-1.4, 1.2), (-1.4, 2.1), t=.06); arc(1.6, 1.2, 1.1, 270, 360); ln((1.6, 1.2), (1.6, 2.3), t=.06); arc(0, -2.4, 1.1, 180, 270); arc(4.3, -.6, 1.2, 90, 180)
    # deck, stair, furniture in thin lines
    for k in range(1, 12): ln((3.1 + k * .242, -4.3), (3.1 + k * .242, -.6), t=.028)
    for k in range(9): ln((3.0 + k * .3, -.45), (3.0 + k * .3, .55), t=.035)
    ln((3.0, .05), (5.4, .05), (5.2, .18), t=.035); ln((5.4, .05), (5.2, -.08), t=.035)
    ln((-5.7, -.2), (-5.7, -2.6), (-4.5, -2.6), (-4.5, -.2), (-5.7, -.2), t=.055); arc(-2.7, -1.5, .85, 0, 360, .045)
    ln((-5.7, 1.6), (-5.7, 3.9), (-3.4, 3.9), (-3.4, 1.6), (-5.7, 1.6), t=.055); ln((3.2, 1.7), (3.2, 3.9), (5.6, 3.9), (5.6, 1.7), (3.2, 1.7), t=.055)
    ln((.35, -4.0), (2.75, -4.0), (2.75, -3.35), (.35, -3.35), (.35, -4.0), t=.055); arc(1.55, -3.67, .2, 0, 360, .04)
    # measured lines along two sides
    ln((-6, -4.85), (6, -4.85), t=.03); [ln((x, -4.98), (x, -4.72), t=.03) for x in (-6, -3, 0, 3.1, 6)]; ln((6.5, -4.3), (6.5, 4.3), t=.03); [ln((6.37, y), (6.63, y), t=.03) for y in (-4.3, -.6, 1.2, 4.3)]
    # wear: broad brushed streaks and scuffs
    a = np.asarray(im, np.float32); n = np.asarray(Image.fromarray((rng.random((40, 70)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255; s = np.asarray(Image.fromarray((rng.random((900, 12)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC).rotate(24, expand=False, fillcolor=128), np.float32) / 255; f = rng.random((h // 3, w // 3)); f = np.asarray(Image.fromarray((f * 255).astype(np.uint8)).resize((w, h), Image.BILINEAR), np.float32) / 255
    a *= (.90 + .17 * n + .10 * (s - .5) + .05 * (f - .5))[..., None]; ed = np.minimum.reduce([np.broadcast_to(np.arange(w)[None], (h, w)), np.broadcast_to(np.arange(w)[None, ::-1], (h, w)), np.broadcast_to(np.arange(h)[:, None], (h, w)), np.broadcast_to(np.arange(h)[::-1, None], (h, w))]) / P; a *= (.70 + .30 * np.clip(ed / (.5 + .5 * n), 0, 1))[..., None]
    p = f'{OUT}/plan.png'; Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(p); return p
def pic_mat(path):
    m, nt, out = nodes_mat('plan'); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=.62); t = node(nt, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(os.path.abspath(path)); link(nt, t.outputs[0], b.inputs['Base Color']); n = node(nt, 'ShaderNodeTexNoise', _Scale=9., _Detail=6.); bp = node(nt, 'ShaderNodeBump', _Strength=.12, _Distance=.02); link(nt, n.outputs[0], bp.inputs['Height']); link(nt, bp.outputs[0], b.inputs['Normal']); link(nt, b.outputs[0], out.inputs[0]); return m
def obj(name, V, F, mat, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.materials.append(mat); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o
def box(x0, x1, y0, y1, z0, z1, mat, bev=.02, rot=0, at=None):
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2; V = [(x - cx, y - cy, z - cz) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    o = obj('box', V, F, mat, True); o.location = (cx, cy, cz); o.rotation_euler = (0, 0, rot)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, .45 * min(x1 - x0, y1 - y0, z1 - z0)); b.segments = 4; b.harden_normals = True
    return o
def spun(x, y, z, prof, mat, n=48):
    p = Part('spun'); lathe(p, 0, 0, 0, prof, (lin('#FFFFFF'), PLAIN), n); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj('spun', V, N, F, C, [mat]); o.location = (x, y, z); return o

def noise2(x, y, s, seed):
    r = np.random.default_rng(seed).random((64, 64)); u, v = x * s % 64, y * s % 64; i, j = u.astype(int), v.astype(int); f, g = u - i, v - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); i2, j2 = (i + 1) % 64, (j + 1) % 64
    return (r[i, j] * (1 - f) + r[i2, j] * f) * (1 - g) + (r[i, j2] * (1 - f) + r[i2, j2] * f) * g
def cells(x, y, s, seed):
    """distance to the nearest of jittered points: gives broken, faceted rock"""
    r = np.random.default_rng(seed).random((64, 64, 3)); u, v = x * s, y * s; best = np.full(x.shape, 9.); lift = np.zeros(x.shape); iu, iv = np.floor(u).astype(int), np.floor(v).astype(int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1): q = r[(iu + a) % 64, (iv + b) % 64]; dd = np.hypot(iu + a + q[..., 0] - u, iv + b + q[..., 1] - v); m = dd < best; best = np.where(m, dd, best); lift = np.where(m, q[..., 2], lift)
    return best, lift
def rock(mat):
    n, m = 560, 430; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, m), indexing='ij'); e = np.minimum(1 - np.abs(u), 1 - np.abs(v)) * 5.0; X, Y = u * LX / 2, v * LY / 2
    d1, l1 = cells(X + 40, Y + 40, .62, 3); d2, l2 = cells(X + 40, Y + 40, 1.7, 5); d3, l3 = cells(X + 40, Y + 40, 4.4, 8); big = noise2(X + 20, Y + 20, .30, 2)
    core = 1 - np.exp(-e * 4.6); depth = core * (.80 + 1.5 * big * (1 - np.exp(-e * 1.0)) + 1.15 * l1 * (1 - d1 * .75) + .55 * l2 * (1 - d2 * .5) + .20 * l3) + .16 * l2 * np.clip(e * 12, 0, 1); z = -.30 - depth
    push = .30 * (l2 - .5) * (1 - d2) + .16 * (noise2(X, Y, 1.3, 9) - .5); k = 1 - np.clip(.05 - e, 0, .05) * .0; V = np.stack([X * k + push * np.clip(e * 3, 0, 1), Y * k + push * np.clip(e * 3, 0, 1), z], -1).reshape(-1, 3); I = np.arange(n * m).reshape(n, m); F = np.stack([I[:-1, :-1], I[:-1, 1:], I[1:, 1:], I[1:, :-1]], -1).reshape(-1, 4); return obj('rock', V, F, mat, False)
def slab(top, side):
    """the painted top and a rim with a chipped lower edge"""
    a, b = LX / 2, LY / 2; o = obj('top', [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [(0, 1, 2, 3)], top); uv = o.data.uv_layers.new(name='uv'); [setattr(uv.data[i], 'uv', q) for i, q in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)])]
    P = []; N = 420
    for (x0, y0), (x1, y1) in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))): P += [(x0 + (x1 - x0) * i / N, y0 + (y1 - y0) * i / N) for i in range(N)]
    P = np.array(P); q = np.arange(len(P)); s = q / 6.; chip = .10 * noise2(s, s * 0 + 3.3, .9, 6) + .13 * np.clip(noise2(s, s * 0 + 7.7, .23, 7) - .55, 0, 1) * 3; out = .035 * (noise2(s, s * 0 + 1.1, 1.7, 8) - .5)
    rows = [(0, 0 * chip), (-.02, 0 * chip + .015), (-.16, out + .02), (-.24 - chip, out + .01), (-.42 - chip, -.10 + out)]; V = []; r = P / np.maximum(np.abs(P[:, :1]) / a, np.abs(P[:, 1:]) / b); nrm = np.where(np.abs(np.abs(P[:, :1]) - a) < 1e-6, np.sign(P[:, :1]) * [[1, 0]], np.sign(P[:, 1:]) * [[0, 1]])
    for z, o_ in rows: V.append(np.concatenate([P + nrm * np.broadcast_to(o_, len(P))[:, None], np.broadcast_to(z, len(P))[:, None]], 1))
    V = np.concatenate(V); n = len(P); F = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(len(rows) - 1) for i in range(n)]; obj('rim', V, F, side, False)

# ---- what already stands on it ----
def things():
    nav, ora, whi, lin_ = gloss('navy', NAVY, .32), gloss('orange', ORANGE, .45), gloss('whit', WHITE, .5), gloss('linen', '#E9EAF4', .85); gold = gloss('sun', '#FFC24A', .5)
    # front door: frame like a goal, orange leaf standing open
    for x in (-3.66, -2.40): box(x, x + .10, -4.38, -4.22, 0, 2.62, nav)
    box(-3.66, -2.30, -4.38, -4.22, 2.52, 2.64, nav); box(-3.62, -3.56, -4.30, -3.16, .03, 2.50, ora, .015); spun(-3.48, -3.34, 1.12, [(0, -.045), (.045, -.02), (.045, .02), (0, .045)], gold, 20)
    # arc lamp over the sofa: the hoop of this court
    spun(-5.35, -.75, 0, [(0, 0), (.34, 0), (.36, .03), (.34, .10), (0, .10)], nav); tubes('arm', [(-5.35, -.75, .06), (-5.30, -.80, 1.9), (-4.55, -1.10, 3.25), (-3.30, -1.45, 3.15), (-2.72, -1.55, 2.42)], [.045, .042, .038, .034, .03], nav)
    spun(-2.70, -1.56, 1.98, [(.50, 0), (.47, .16), (.36, .33), (.18, .43), (.05, .47), (0, .47), (.04, .45), (.17, .41), (.34, .31), (.45, .15), (.485, 0)], ora); spun(-2.70, -1.56, 2.04, [(0, -.12), (.09, -.08), (.12, 0), (.09, .08), (0, .12)], gold, 24)
    # sofa, rug table
    for x0, x1, y0, y1, z0, z1, b in ((-5.62, -4.52, -2.75, -1.05, .14, .44, .09), (-5.72, -5.40, -2.80, -1.00, .14, .86, .11), (-5.62, -4.52, -3.02, -2.74, .14, .62, .10), (-5.62, -4.52, -1.06, -.78, .14, .62, .10)): box(x0, x1, y0, y1, z0, z1, ora, b)
    for y in (-2.30, -1.48): box(-5.42, -4.56, y - .39, y + .39, .42, .58, ora, .07)
    spun(-2.70, -1.55, 0, [(0, 0), (.30, 0), (.30, .03), (.05, .06), (.05, .38), (.62, .40), (.62, .45), (0, .45)], whi)
    # bed, bath, kitchen island, stair, bookcase
    box(-5.65, -3.45, 1.75, 3.85, .10, .34, nav, .03); box(-5.62, -3.52, 1.80, 3.80, .32, .60, lin_, .10); box(-5.68, -5.55, 1.65, 3.95, .1, 1.05, nav, .03); [box(-5.50, -5.02, y - .38, y + .38, .58, .76, whi, .08) for y in (2.30, 3.32)]; box(-4.40, -3.49, 1.77, 3.83, .56, .655, ora, .045)
    p = Part('tub'); lathe(p, 0, 0, 0, [(0, .02), (.44, .02), (.55, .10), (.60, .56), (.64, .60), (.60, .62), (.54, .56), (.48, .16), (.36, .12), (0, .12)], (lin('#FFFFFF'), PLAIN), 64); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj('tub', V, N, F, C, [whi]); o.location = (-1.35, 3.45, 0); o.scale = (1.18, .86, 1); tubes('tap', [(-.40, 3.45, 0), (-.40, 3.45, .92), (-.62, 3.45, 1.02), (-.78, 3.45, .90)], [.026] * 4, nav)
    box(.9, 2.3, -2.55, -1.75, 0, .90, whi, .02); box(.82, 2.38, -2.63, -1.67, .90, .97, nav, .015); [spun(x, -1.30, 0, [(0, 0), (.17, 0), (.17, .02), (.025, .04), (.025, .60), (.19, .62), (.20, .68), (0, .70)], ora if i == 1 else nav, 32) for i, x in enumerate((1.05, 1.6, 2.15))]
    for k in range(8): box(3.0 + k * .3, 3.3 + k * .3, -.45, .55, 0 if k < 1 else .19 * k - .02, .19 * (k + 1), nav, .012)
    box(5.66, 5.94, 1.7, 3.9, 0, 2.05, nav, .02); [box(5.60, 5.68, 1.82 + (i % 3) * .70, 2.42 + (i % 3) * .70, .16 + (i // 3) * .62, .66 + (i // 3) * .62, whi if (i * 5) % 4 else ora, .01) for i in range(9)]
    box(3.35, 4.95, 2.45, 3.25, .70, .76, whi, .02); [box(x, x + .06, y, y + .06, 0, .71, nav, .01) for x in (3.42, 4.82) for y in (2.52, 3.12)]; box(3.95, 4.40, 1.80, 2.22, .42, .48, ora, .02); box(3.95, 4.40, 1.78, 1.83, .48, .92, ora, .02); [box(x, x + .04, y, y + .04, 0, .43, nav, 0) for x in (3.97, 4.34) for y in (1.82, 2.16)]
    # tree in a pot on the deck
    spun(4.75, -3.0, 0, [(0, 0), (.40, 0), (.50, .56), (.52, .60), (.46, .60), (.42, .52), (0, .52)], ora); tubes('trunk', [(4.75, -3.0, .4), (4.70, -2.96, 1.2), (4.80, -3.04, 2.0)], [.055, .045, .03], nav)
    leaf = gloss('leaf', '#5C74D8', .7); rng = np.random.default_rng(2); V, F = [], []
    for i in range(1500):
        c = rng.normal(0, 1, 3); c /= np.linalg.norm(c); r = .95 * rng.random() ** .33; q = np.array([4.78, -3.02, 2.35]) + c * r * [1, 1, .9]; a = rng.normal(0, 1, 3); a /= np.linalg.norm(a); b = np.cross(a, c); b /= np.linalg.norm(b) + 1e-6; s = .10 + .06 * rng.random(); k = len(V); V += [q - a * s, q + b * s * .45, q + a * s, q - b * s * .45]; F.append((k, k + 1, k + 2, k + 3))
    obj('leaves', V, F, leaf)

cam = camera(sc, AZC, ELC, 60, (0, 0, 0), 20); cam.data.type = 'ORTHO'; cam.data.ortho_scale = SCALE; cam.data.sensor_fit = 'HORIZONTAL'; place(cam, AZC, ELC, 60, (0, 0, -.35))
bg = sky(sc); bg.inputs[0].default_value = (.62, .70, 1, 1); bg.inputs[1].default_value = .62; sun = sunlight(sc, 'sun', .9); aim(sun, 338, 47, 5.2, (1, .955, .90)); aim(sunlight(sc, 'low', 9), 188, 9, 1.25, (.72, .80, 1))
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as W2C
at = lambda x, y, z=0: (lambda q: (q.x, 1 - q.y))(W2C(sc, cam, mathutils.Vector((x, y, z)))); o0, ax, ay, az = at(0, 0), at(1, 0), at(0, 1), at(0, 0, 1)
json.dump({'w': W, 'h': H, 'o': o0, 'x': [ax[0] - o0[0], ax[1] - o0[1]], 'y': [ay[0] - o0[0], ay[1] - o0[1]], 'z': [az[0] - o0[0], az[1] - o0[1]], 'size': [LX, LY]}, open(f'{OUT}/island.json', 'w'))
CAST = [   # turn, height, top, trousers, stride, arms [elbow, hand] for the left and the right side, hat, roll of drawings
    (.55, 1.72, WHITE, NAVY, .20, [((-.30, .10, 1.12), (-.24, -.06, .90)), ((.30, -.12, 1.14), (.22, -.34, 1.06))], None, False),
    (-.95, 1.80, ORANGE, NAVY, .0, [((-.29, .02, 1.10), (-.24, -.06, .84)), ((.31, -.04, 1.14), (.16, -.24, 1.16))], None, True),
    (.95, 1.78, NAVY, WHITE, .06, [((-.29, .06, 1.10), (-.23, .02, .85)), ((.36, -.14, 1.30), (.52, -.40, 1.44))], '#FFC24A', False),
    (-.35, 1.74, WHITE, ORANGE, .16, [((-.30, -.12, 1.12), (-.26, -.30, .98)), ((.30, .12, 1.12), (.25, .10, .88))], ORANGE, False),
    (.25, 1.18, ORANGE, WHITE, .14, [((-.33, -.06, 1.24), (-.44, -.12, 1.52)), ((.30, .08, 1.10), (.27, .02, .86))], None, False)]
def person(i, pos, turn, h, top, legs, stride, arms, hat, roll):
    """a figure from the model box, all rounded, mid-step"""
    s = h / 1.78; w = (lin('#FFFFFF'), PLAIN); out = []
    def part(col, draw):
        p = Part(f'a{i}'); draw(p); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj(f'a{i}', V, N, F, C, [gloss(f't{i}{col}', col, .5)]); o.location = (*pos, 0); o.rotation_euler = (0, 0, turn); out.append(o)
    S_ = lambda *q: tuple(v * s for v in q)
    def torso(p):
        lathe(p, 0, 0, 0, [(r * s, z * s) for r, z in ((0, .80), (.12, .81), (.155, .88), (.150, .98), (.138, 1.08), (.165, 1.24), (.182, 1.35), (.160, 1.44), (.09, 1.49), (.056, 1.53), (0, 1.54))], w, 28)
        for k, (e, q) in zip((-1, 1), arms): sh = S_(k * .165, 0, 1.375); tube(p, [sh, S_(*e)], [.064 * s, .052 * s], w, 16); tube(p, [S_(*e), S_(*q)], [.052 * s, .042 * s], w, 16); ball(p, *sh, .066 * s, w, 18, 12); ball(p, *S_(*e), .0525 * s, w, 16, 10); ball(p, *S_(*q), .050 * s, w, 16, 10)
    def lower(p):
        for k in (-1, 1): st = k * stride; kn = S_(k * .088, -st * .62 - .02, .47); tube(p, [S_(k * .078, 0, .90), kn], [.092 * s, .071 * s], w, 16); tube(p, [kn, S_(k * .088, -st * (1.0 if st > 0 else 1.25), .05)], [.071 * s, .054 * s], w, 16); ball(p, *kn, .0715 * s, w, 18, 12); ball(p, k * .088 * s, (-st * (1.0 if st > 0 else 1.25) - .045) * s, .045 * s, .075 * s, w, 14, 8)
    part(top, torso); part(legs, lower); part('#F0DCCB' if top == WHITE else WHITE, lambda p: ball(p, 0, -.012 * s, 1.645 * s, .122 * s, w, 24, 16))
    if hat: part(hat, lambda p: lathe(p, 0, -.012 * s, 1.665 * s, [(r * s, z * s) for r, z in ((.152, -.004), (.154, .010), (.136, .020), (.133, .075), (.103, .122), (.05, .146), (0, .150))], w, 32))
    if roll: part(WHITE, lambda p: tube(p, [S_(.05, -.29, 1.05), S_(.33, -.23, 1.36)], [.036 * s, .036 * s], w, 14))
    return out
if mode != 'people':
    slab(pic_mat(painted()), concrete('side', '#5D6BA8', '#39457F', .35, .6)); rock(concrete('rock', '#5564A8', '#1A2354', .30, .9)); things()
SPOTS = [(-.9, -4.85), (3.85, -1.75), (2.55, 2.35), (-.55, 1.95), (-2.85, 3.6)]
if mode in ('all', 'cast'): [person(i, SPOTS[i], *c) for i, c in enumerate(CAST)]
if mode in ('all', 'bare'): shoot(sc, f'{OUT}/{mode}.png')

if mode == 'people':
    # each one alone at the middle of the plan: first the body, then only the shadow it throws
    fl = obj('floor', [(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)], gloss('fl', SLAB, .7)); fl.is_shadow_catcher = True; r = sc.render; r.use_border = r.use_crop_to_border = True; o = at(0, 0)
    bx = (o[0] - .045, o[0] + .105, o[1] - .125, o[1] + .055); r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = bx[0], bx[1], 1 - bx[3], 1 - bx[2]; meta = json.load(open(f'{OUT}/island.json')); meta['cut'] = bx; json.dump(meta, open(f'{OUT}/island.json', 'w'))
    for i, c in enumerate(CAST):
        a = person(i, (0, 0), *c); fl.hide_render = True; shoot(sc, f'{OUT}/p{i}.png'); fl.hide_render = False
        for o in a: o.visible_camera = False
        shoot(sc, f'{OUT}/s{i}.png')
        for o in a: o.hide_render = True
