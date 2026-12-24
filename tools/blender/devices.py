"""devices.py <name|all> <width> <samples> <folder>
The five things a house trades power with, seen from the same side and under the same sun as the 3D house in its power look. Transparent, with their own shadow"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
from geo import Part, lathe, PLAIN
which, W, SPP, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; os.makedirs(OUT, exist_ok=True)
SIZE = 7.4; TURN = math.radians(-12)
def build(name):
    sc = setup(W, W, SPP); sc.cycles.adaptive_threshold = .02
    pale, grey, dark, amber = gloss('pale', '#E9E5E2', .5), gloss('grey', '#B5ACA7', .55), gloss('dark', '#2E2927', .45), gloss('amber', '#FF9A2E', .4); objs = []
    def add(o): objs.append(o); return o
    def box(x0, x1, y0, y1, z0, z1, mat, bev=.05):
        c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); me = bpy.data.meshes.new('b'); me.from_pydata([(x - c[0], y - c[1], z - c[2]) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * 6)
        o = bpy.data.objects.new('b', me); sc.collection.objects.link(o); o.location = c; m = o.modifiers.new('b', 'BEVEL'); m.width = min(bev, .45 * min(x1 - x0, y1 - y0, z1 - z0)); m.segments = 4; m.harden_normals = True; return add(o)
    def spun(prof, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=64):
        p = Part('s'); lathe(p, 0, 0, 0, prof, (lin('#FFFFFF'), PLAIN), n); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj('s', V, N, F, C, [mat]); o.location = loc; o.rotation_euler = rot; return add(o)
    R90 = math.radians(90); base = lambda w, d: box(-w / 2, w / 2, -d / 2, d / 2, 0, .16, grey, .05)
    if name == 'battery':
        base(4.6, 2.0)
        for i in range(3):
            x = -1.95 + i * 1.35; box(x, x + 1.2, -.62, .62, .16, 2.55, pale, .09); box(x + .16, x + 1.04, -.67, -.60, 1.95, 2.25, dark, .03); [box(x + .2, x + 1.0, -.655, -.60, .45 + k * .2, .53 + k * .2, grey, .02) for k in range(6)]; box(x + .24, x + .24 + (.24 + .24 * (2 - i) / 2 + .1), -.685, -.62, 2.04, 2.16, amber, .02)
    elif name == 'pump':
        base(4.0, 2.2); box(-1.7, 1.7, -.7, .7, .16, 2.35, pale, .10); spun([(0, 0), (.88, 0), (.90, .03), (.90, .09), (.82, .12), (0, .04)], dark, (-.55, -.70, 1.26), (R90, 0, 0)); [spun([(r, 0), (r + .035, 0), (r + .035, .04), (r, .04)], grey, (-.55, -.80, 1.26), (R90, 0, 0)) for r in (.24, .42, .60, .78)]; spun([(0, 0), (.13, 0), (.12, .06), (0, .07)], grey, (-.55, -.80, 1.26), (R90, 0, 0)); [box(.65, 1.5, -.74, -.68, .55 + k * .19, .63 + k * .19, grey, .02) for k in range(8)]; box(1.12, 1.5, -.745, -.69, 2.10, 2.2, amber, .02)
    elif name == 'car':
        def prism(pts, rows, mat, bev=.10, ang=16):
            n = len(pts); V = [(x * kx, y * (ky if z > zc else 1), z) for y, kx, ky, zc in rows for x, z in pts]; m = len(rows); F = [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(m - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple((m - 1) * n + i for i in range(n))]
            me = bpy.data.meshes.new('car'); me.from_pydata(V, [], F); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * len(F)); o = add(bpy.data.objects.new('car', me)); sc.collection.objects.link(o)
            if bev: bv = o.modifiers.new('b', 'BEVEL'); bv.width = bev; bv.segments = 5; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(ang); bv.harden_normals = True
            return o
        prism([(-2.12, .34), (-2.26, .52), (-2.24, .92), (-1.92, 1.08), (-1.30, 1.50), (-.70, 1.66), (.20, 1.64), (.72, 1.44), (1.18, 1.10), (1.86, .98), (2.20, .80), (2.26, .50), (2.14, .34)], ((-1.0, .985, .80, 1.12), (-.90, 1, .80, 1.12), (.90, 1, .80, 1.12), (1.0, .985, .80, 1.12)), pale, .12, 22)
        yy = lambda z: 1.0 - .2 * min(1, max(0, (z - 1.10) / .36))
        def pane(V):
            me = bpy.data.meshes.new('w'); me.from_pydata(V, [], [tuple(range(len(V)))]); me.materials.append(dark); o = add(bpy.data.objects.new('w', me)); sc.collection.objects.link(o); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .012; m.offset = 0
        for s in (-1, 1): pane([(x, s * (yy(z) + .028), z) for x, z in ((-1.40, 1.19), (-1.08, 1.42), (-.64, 1.55), (.14, 1.53), (.56, 1.38), (.90, 1.19))])
        for (x0, z0), (x1, z1), (nx, nz) in (((.80, 1.41), (1.14, 1.155), (.593, .805)), ((-1.40, 1.45), (-1.82, 1.165), (-.562, .826))): k = .035; pane([(x0 + nx * k, -yy(z0) + .10, z0 + nz * k), (x0 + nx * k, yy(z0) - .10, z0 + nz * k), (x1 + nx * k, yy(z1) - .10, z1 + nz * k), (x1 + nx * k, -yy(z1) + .10, z1 + nz * k)])
        for s in (-1, 1):
            for x in (-1.42, 1.42): spun([(0, -.13), (.36, -.13), (.40, -.09), (.40, .09), (.36, .13), (0, .13)], dark, (x, s * .90, .40), (R90, 0, 0)); spun([(0, -.145), (.22, -.145), (.235, -.12), (.235, .12), (.22, .145), (0, .145)], grey, (x, s * .905, .40), (R90, 0, 0))
        box(2.16, 2.27, -.78, -.42, .72, .80, amber, .02); box(2.16, 2.27, .42, .78, .72, .80, amber, .02)
        box(-2.42, -2.30, -.7, .7, .70, .76, amber, .02); box(2.5, 2.85, .9, 1.25, 0, 2.0, pale, .08); box(2.56, 2.79, .86, .92, 1.45, 1.75, amber, .02); tubes('cable', [(2.62, .88, 1.2), (2.5, .6, .35), (2.0, .7, .25), (1.7, .92, .72)], [.04] * 4, dark); objs.append(bpy.data.objects['cable'])
    elif name == 'street':
        spun([(0, 0), (.42, 0), (.42, .12), (0, .14)], grey); spun([(.13, .1), (.10, 4.6), (0, 4.62)], pale); box(-1.35, 1.35, -.08, .08, 3.95, 4.11, pale, .03); box(-.95, .95, -.07, .07, 3.35, 3.49, pale, .03); box(-.38, .38, -.62, -.12, 2.35, 3.05, pale, .07); [spun([(0, 0), (.10, 0), (.06, .05), (.10, .10), (.06, .15), (.09, .20), (0, .26)], amber if k == 0 else grey, (x, 0, 4.11)) for k, x in enumerate((0, -1.15, 1.15))]; [spun([(0, 0), (.10, 0), (.06, .05), (.10, .10), (0, .18)], grey, (x, 0, 3.49)) for x in (-.8, .8)]
    elif name == 'tank':
        base(2.9, 2.4); spun([(0, .16), (.86, .16), (.92, .24), (.92, 2.75), (.80, 3.02), (.45, 3.18), (0, 3.22)], pale, (-.25, 0, 0)); [spun([(.93, z), (.945, z + .02), (.945, z + .07), (.93, z + .09)], grey, (-.25, 0, 0)) for z in (.75, 2.25)]; spun([(0, 0), (.21, 0), (.21, .05), (0, .06)], dark, (-.25, -.90, 1.6), (R90, 0, 0)); spun([(0, 0), (.10, 0), (.10, .06), (0, .07)], amber, (-.25, -.95, 1.6), (R90, 0, 0)); tubes('pipe', [(.55, -.2, 2.5), (1.05, -.2, 2.45), (1.12, -.2, 1.6), (1.12, -.2, .16)], [.07] * 4, grey); objs.append(bpy.data.objects['pipe'])
    grp = bpy.data.objects.new('g', None); sc.collection.objects.link(grp); grp.rotation_euler = (0, 0, TURN)
    for o in objs: o.parent = grp
    fl = bpy.data.meshes.new('f'); fl.from_pydata([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [], [(0, 1, 2, 3)]); fl.materials.append(gloss('fl', '#A89993', .9)); f = bpy.data.objects.new('f', fl); sc.collection.objects.link(f); f.is_shadow_catcher = True
    cam = camera(sc, 156, 38, 60, (0, 0, 1.1), 20); cam.data.type = 'ORTHO'; cam.data.ortho_scale = SIZE; bg = sky(sc); bg.inputs[0].default_value = (.92, .84, .80, 1); bg.inputs[1].default_value = .55; aim(sunlight(sc, 'sun', 2.2), 222, 40, 4.6, (1, .94, .87)); shoot(sc, f'{OUT}/{name}.png')
for n in (['battery', 'pump', 'car', 'street', 'tank'] if which == 'all' else which.split(',')): build(n)
