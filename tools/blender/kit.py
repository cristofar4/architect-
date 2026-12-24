"""kit.py <can|tape> <width> <samples> <out.png>
The two tools that put a plan on the ground: a line-marking can and a tape measure. Same light and paint as the floating plot"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
from geo import Part, lathe, PLAIN
what, W, SPP, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; sc = setup(W, W, SPP); sc.cycles.adaptive_threshold = .02
NAVY, ORANGE, WHITE = '#1B2770', '#FF5A2C', '#F3F2F7'
def coat(name, col, rough=.32, clear=.5):
    m, nt, out = nodes_mat(name); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough); b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Coat Weight'].default_value = clear; b.inputs['Coat Roughness'].default_value = .12; link(nt, b.outputs[0], out.inputs[0]); return m
nav, ora, whi, met = coat('n', NAVY), coat('o', ORANGE), coat('w', WHITE), gloss('m', '#C9CEE6', .25)
def spun(prof, mat, n=96, loc=(0, 0, 0), rot=(0, 0, 0)):
    p = Part('s'); lathe(p, 0, 0, 0, prof, (lin('#FFFFFF'), PLAIN), n); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj('s', V, N, F, C, [mat]); o.location = loc; o.rotation_euler = rot; return o
def box(size, loc, mat, bev, seg=8):
    x, y, z = [q / 2 for q in size]; me = bpy.data.meshes.new('b'); me.from_pydata([(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * 6)
    o = bpy.data.objects.new('b', me); sc.collection.objects.link(o); o.location = loc; b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.harden_normals = True; return o
grp = bpy.data.objects.new('grp', None); sc.collection.objects.link(grp)
if what == 'can':
    r = .36; spun([(0, -.95), (r - .03, -.95), (r + .012, -.93), (r + .012, -.89), (r, -.87), (r, .62), (r + .012, .64), (r + .012, .68), (r - .02, .70), (r - .10, .80), (.17, .86), (0, .86)], whi)
    spun([(r + .004, -.52), (r + .004, .12)], nav); spun([(r + .006, .17), (r + .006, .23)], ora); spun([(0, .84), (.20, .84), (.205, .86), (.205, 1.12), (.19, 1.15), (.15, 1.17), (0, 1.17)], ora); spun([(0, 1.17), (.085, 1.17), (.085, 1.26), (.07, 1.28), (0, 1.28)], nav)
    box((.09, .22, .05), (0, -.16, 1.225), ora, .02)
    # the three leaning bars of the mark, wrapped round the band
    for k, (a0, a1) in enumerate(((-.34, .58), (-.50, .42), (-.66, .26))):
        z = .00 - k * .15; V, F = [], []; n = 24
        for i in range(n + 1): a = a0 + (a1 - a0) * i / n; V += [(math.sin(a) * (r + .010), -math.cos(a) * (r + .010), z), (math.sin(a - .16) * (r + .010), -math.cos(a - .16) * (r + .010), z - .105)]
        F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; me = bpy.data.meshes.new('m'); me.from_pydata(V, [], F); me.materials.append(whi); o = bpy.data.objects.new('m', me); sc.collection.objects.link(o)
    turn = (math.radians(14), math.radians(27), math.radians(-14))
else:
    box((1.30, .52, 1.26), (0, 0, 0), ora, .20, 10); box((1.10, .545, 1.06), (0, 0, 0), nav, .16, 10); spun([(0, 0), (.36, 0), (.38, .015), (.38, .045), (.35, .065), (.30, .05), (0, .05)], whi, loc=(0, -.262, .02), rot=(math.radians(90), 0, 0)); spun([(0, 0), (.13, 0), (.13, .02), (0, .03)], ora, loc=(0, -.312, .02), rot=(math.radians(90), 0, 0))
    box((.34, .50, .10), (.62, 0, -.60), nav, .035); box((1.15, .30, .014), (1.05, 0, -.545), whi, .005, 2); box((.03, .30, .16), (1.62, 0, -.59), met, .008, 2); [box((.012, .15 if i % 2 else .26, .004), (.80 + i * .085, -.02, -.537), nav, .001, 1) for i in range(10)]
    turn = (math.radians(8), math.radians(-24), math.radians(24))
for o in list(sc.collection.objects):
    if o is not grp and o.type in ('MESH', 'CURVE'): o.parent = grp
grp.rotation_euler = turn
cam = camera(sc, 180, 8, 12, (.18 if what == 'tape' else 0, 0, .05), 13.6); bg = sky(sc); bg.inputs[0].default_value = (.66, .72, 1, 1); bg.inputs[1].default_value = .55; aim(sunlight(sc, 'sun', 5), 232, 48, 4.4, (1, .955, .90)); area(sc, 'rim', (3, 3, 2.4), (0, 0, 0), 1.6, 160, (.75, .82, 1)); area(sc, 'soft', (-2.4, -4, 1), (0, 0, 0), 2.4, 60, (1, 1, 1))
shoot(sc, OUT)
