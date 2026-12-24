"""hero_render.py still <t> <w> <spp> <out.png> | sweep <n> <from> <to> <w> <spp> <dir> | film <from> <to> <w> <spp> <dir>
still: the model at one time of day (0 morning .. 1 night). sweep: the whole day in n pictures. film: the house lands on the table and the flowers open (88 pictures, 24 a second)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
import hero_flowers as HF
mode = sys.argv[1]; T0 = .05; NF = 88
def start(w, spp):
    sc = setup(w, round(w * 1776 / 1440 / 2) * 2, spp); sc.render.use_persistent_data = mode != 'film'; O = load(); R = rig(sc); cam = camera(sc); F = HF.plant(sc, petal()); Pn = people(gloss('white', '#F4F0EA', .6)); return sc, O, R, cam, F, Pn
if mode == 'still':
    t, w, spp, out = float(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; sc, O, R, cam, F, Pn = start(w, spp); sc.cycles.adaptive_threshold = .012; c = hour(R, t); shoot(sc, out + '.raw.png'); backdrop(out + '.raw.png', out, *c)
elif mode == 'sweep':
    n, a, b, w, spp, d = *map(int, sys.argv[2:7]), sys.argv[7]; os.makedirs(d, exist_ok=True); sc, O, R, cam, F, Pn = start(w, spp)
    for i in range(a, b):
        if os.path.exists(f'{d}/{i:02d}.png'): continue
        c = hour(R, T0 + (1 - T0) * i / (n - 1)); shoot(sc, f'{d}/raw.png'); backdrop(f'{d}/raw.png', f'{d}/{i:02d}.png', *c)
else:
    a, b, w, spp, d = *map(int, sys.argv[2:6]), sys.argv[6]; os.makedirs(d, exist_ok=True); sc, O, R, cam, F, Pn = start(w, spp); c = hour(R, T0); G = 26.0; cl = lambda x: max(0., min(1., x)); smooth = lambda x: cl(x) ** 2 * (3 - 2 * cl(x))
    def drop(t, land, h=3.0):
        """height above its place for a piece that lands at the given second, with one small bounce"""
        if t <= land: return min(h * 1.6, .5 * G * (land - t) ** 2)
        u = t - land; v = .62; return max(0., v * u - .5 * G * u * u) if u < 2 * v / G else 0.
    back = lambda x: 0. if x <= 0 else 1. if x >= 1 else 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2
    turn = {k: np.random.default_rng(i + 3).normal(0, .28) for i, k in enumerate(O)}; home = {k: o.location.copy() for k, o in O.items()}; land = {'ground': .46, 'stair': .74, 'first': .92, 'second': 1.30, 'tower': 1.60}
    for f in range(a, b):
        if os.path.exists(f'{d}/{f:03d}.png'): continue
        t = f / 24
        for k, L in land.items(): z = drop(t, L); O[k].location = home[k] + mathutils.Vector((0, 0, z)); O[k].rotation_euler = (0, 0, turn[k] * min(1, z / 3) ** 1.2 * .5); O[k].hide_render = z > 4.2
        for o, s, w0 in F: k = back((t - 1.42 - w0 * 1.25) / .62); o.scale = (s * k,) * 3; o.hide_render = k <= .001
        for i, o in enumerate(Pn): k = back((t - 2.62 - .11 * i) / .34); o.scale = (max(.001, k),) * 3; o.hide_render = k <= .001; o.location.z = [.56, 1.05, 2.07, 0, 0][i] + .16 * math.sin(math.pi * cl((t - 2.62 - .11 * i) / .3))
        e = 1 - (1 - cl(t / 3.3)) ** 3; place(cam, AZ + 15 * (1 - e), EL + 5 * (1 - e), DIST + 2.2 * (1 - e)); shoot(sc, f'{d}/raw.png'); backdrop(f'{d}/raw.png', f'{d}/{f:03d}.png', *c)
