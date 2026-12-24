"""hall.py <hall|plant> <width> <samples> <out.png>: the bright hall the crew works in, and a plant for its corner"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
from geo import Part, lathe, PLAIN
what, W, SPP, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; rad = math.radians
def coat(name, col, rough=.34, clear=.35):
    m, nt, out = nodes_mat(name); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough); b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Coat Weight'].default_value = clear; b.inputs['Coat Roughness'].default_value = .08; link(nt, b.outputs[0], out.inputs[0]); return m
def glow(name, col, e): m, nt, out = nodes_mat(name); s = node(nt, 'ShaderNodeEmission', _Strength=e); s.inputs[0].default_value = (*col, 1); link(nt, s.outputs[0], out.inputs[0]); return m
def spun(prof, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=72):
    p = Part('s'); lathe(p, 0, 0, 0, prof, (lin('#FFFFFF'), PLAIN), n); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj('s', V, N, F, C, [mat]); o.location = loc; o.rotation_euler = rot; return o
def quad(pts, mat): me = bpy.data.meshes.new('q'); me.from_pydata(pts, [], [tuple(range(len(pts)))]); me.materials.append(mat); o = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(o); return o
if what == 'hall':
    H = round(W * 1500 / 2040); sc = setup(W, H, SPP); sc.render.film_transparent = False; sc.cycles.adaptive_threshold = .03; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'
    quad([(-60, -30, 0), (60, -30, 0), (60, 60, 0), (-60, 60, 0)], coat('floor', '#E4E0F3', .20, .6)); white = coat('white', '#F4F2FB', .5, .2)
    for i, x in enumerate((-15.5, -10.2, -4.6, 1.8, 7.4, 13.2, 19)): r = (.95, 1.25, .9, 1.35, 1.0, 1.2, .9)[i]; spun([(0, 0), (r, 0), (r, 12), (0, 12)], white, (x, 15 + (i % 2) * 5, 0))
    quad([(-40, 32, 0), (40, 32, 0), (40, 32, 20), (-40, 32, 20)], coat('wall', '#DAD5F0', .8, 0))
    for i, (x, w, c, e) in enumerate(((-12.6, .5, (.62, .60, 1), 3.2), (-7.2, .28, (1, .93, .98), 4), (-1.5, .7, (.70, .66, 1), 2.6), (4.6, .3, (1, .95, 1), 4), (10.4, .55, (.60, .64, 1), 3), (16, .3, (1, .9, .95), 4))): quad([(x - w, 26, 0), (x + w, 26, 0), (x + w, 26, 14), (x - w, 26, 14)], glow(f's{i}', c, e))
    # wide steps in the floor, as pale as the floor itself
    for x, y, r in ((-7.2, 7.0, 3.4), (8.6, 8.2, 3.8), (.4, 12, 3.0)): spun([(0, 0), (r + .1, 0), (r + .06, .10), (r - .05, .15), (0, .15)], coat('step', '#EEEAFA', .22, .6), (x, y, 0), n=160)
    cam = camera(sc, 180, 17, 22, (0, 2.2, 1.0), 30); cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 19; cam.data.dof.aperture_fstop = .06
    bg = sky(sc); bg.inputs[0].default_value = (.90, .89, 1, 1); bg.inputs[1].default_value = .85; area(sc, 'key', (-9, -7, 13), (0, 4, 0), 6, 2100, (1, .97, .96)); area(sc, 'win', (15, 12, 9), (0, 4, 0), 6, 1500, (.80, .82, 1)); area(sc, 'glow', (0, 20, 7), (0, 5, 0), 8, 900, (1, .95, 1)); shoot(sc, OUT)
else:
    H = W; sc = setup(W, H, SPP); sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; g = np.random.default_rng(3); greens = [coat(f'g{i}', c, .32, .5) for i, c in enumerate(('#4E8F3A', '#6FAF45', '#3C7A35', '#86BF55'))]
    for k in range(17):
        a = k * 2.39996; up = .25 + .75 * k / 16; L = 1.35 + .35 * g.random(); w = .30 + .06 * g.random(); V, n, m = [], 26, 8
        for i in range(n + 1):
            t = i / n; wd = w * math.sin(math.pi * min(1, t * 1.02)) ** .72 * (1 - .25 * t); out_ = L * (t * math.cos(up * 1.1) + .12 * t * t); z = L * (t * math.sin(up * 1.35) - .55 * t * t * (1.15 - up)) + .25
            for j in range(m + 1): s = -1 + 2 * j / m; V.append((out_, wd * s, z + .10 * abs(s) * wd * 3))
        me = bpy.data.meshes.new('l'); me.from_pydata(V, [], [(i * (m + 1) + j, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1) for i in range(n) for j in range(m)]); me.materials.append(greens[k % 4]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o); o.rotation_euler = (0, 0, a); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .012
    camera(sc, 180, 24, 14, (0, 0, .55), 15.5); bg = sky(sc); bg.inputs[0].default_value = (.92, .92, 1, 1); bg.inputs[1].default_value = .8; area(sc, 'key', (-3, -3, 5), (0, 0, .5), 2, 260, (1, .98, .92)); area(sc, 'rim', (3, 3, 2), (0, 0, .5), 2, 160, (.85, .88, 1)); shoot(sc, OUT)
