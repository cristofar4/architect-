"""lamps2.py <names|all> <off|on|both> <width> <samples> <folder>
Six hanging lamps and the furniture they hang over, seen straight on against a wall that the page paints. 1 unit = 30 cm.
Lamps: frame 3 x 3 units, bottom of the lamp at 0.2 from the lower edge, cord leaves the frame at the top centre.
Furniture: frame 10.9 units wide, the same floor line in all three"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
from geo import Part, lathe, ball, tube, PLAIN
import hero_flowers as F
which, STATES, W, SPP, OUT = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; os.makedirs(OUT, exist_ok=True)
R90 = math.radians(90)


def wood(name, a='#C99A6A', b='#8E5E3A', axis='Z', scale=1.0, rough=.45):
    m, nt, out = nodes_mat(name); p = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough); p.inputs['Specular IOR Level'].default_value = .35
    tc = node(nt, 'ShaderNodeTexCoord'); mp = node(nt, 'ShaderNodeMapping'); k = {'X': (1.2, 9, 9), 'Z': (9, 9, 1.2)}[axis]; mp.inputs['Scale'].default_value = tuple(q * scale for q in k); link(nt, tc.outputs['Object'], mp.inputs[0])
    n = node(nt, 'ShaderNodeTexNoise', _Scale=1.6, _Detail=9., _Roughness=.62, _Distortion=1.1); link(nt, mp.outputs[0], n.inputs['Vector']); r = node(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .30; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (*lin(b), 1); r.color_ramp.elements[1].color = (*lin(a), 1); link(nt, n.outputs[0], r.inputs[0]); link(nt, r.outputs[0], p.inputs['Base Color'])
    bp = node(nt, 'ShaderNodeBump', _Strength=.12, _Distance=.01); link(nt, n.outputs[0], bp.inputs['Height']); link(nt, bp.outputs[0], p.inputs['Normal']); link(nt, p.outputs[0], out.inputs[0]); return m


def metal(name, col, rough=.22):
    m, nt, out = nodes_mat(name); p = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough, _Metallic=1.0); p.inputs['Base Color'].default_value = (*lin(col), 1); link(nt, p.outputs[0], out.inputs[0]); return m


def glass(name, body, edge, thin=.30, thick=.86):
    """tinted glass that lets the page's own wall show through: clear in the middle, darker towards its rim"""
    m, nt, out = nodes_mat(name); lw = node(nt, 'ShaderNodeLayerWeight', _Blend=.42); r = node(nt, 'ShaderNodeMapRange'); r.inputs[1].default_value = .05; r.inputs[2].default_value = .95; r.inputs[3].default_value = thin; r.inputs[4].default_value = thick; link(nt, lw.outputs['Facing'], r.inputs[0])
    d = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=.08); mc = node(nt, 'ShaderNodeMix', data_type='RGBA'); mc.inputs[6].default_value = (*lin(body), 1); mc.inputs[7].default_value = (*lin(edge), 1); link(nt, lw.outputs['Facing'], mc.inputs[0]); link(nt, mc.outputs[2], d.inputs['Base Color']); d.inputs['Coat Weight'].default_value = 1; d.inputs['Coat Roughness'].default_value = .03
    t = node(nt, 'ShaderNodeBsdfTransparent'); mx = node(nt, 'ShaderNodeMixShader'); link(nt, r.outputs[0], mx.inputs[0]); link(nt, t.outputs[0], mx.inputs[1]); link(nt, d.outputs[0], mx.inputs[2]); link(nt, mx.outputs[0], out.inputs[0]); return m


def paper(name, col, through=.5):
    m, nt, out = nodes_mat(name); a = node(nt, 'ShaderNodeBsdfDiffuse'); b = node(nt, 'ShaderNodeBsdfTranslucent'); a.inputs[0].default_value = b.inputs[0].default_value = (*lin(col), 1); mx = node(nt, 'ShaderNodeMixShader'); mx.inputs[0].default_value = through; link(nt, a.outputs[0], mx.inputs[1]); link(nt, b.outputs[0], mx.inputs[2]); link(nt, mx.outputs[0], out.inputs[0]); return m


def glow(name, col, e):
    m, nt, out = nodes_mat(name); s = node(nt, 'ShaderNodeEmission', _Strength=e); s.inputs[0].default_value = (*col, 1); link(nt, s.outputs[0], out.inputs[0]); return m


def spun(prof, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=128, hard=38):
    p = Part('s'); lathe(p, 0, 0, 0, prof, (lin('#FFFFFF'), PLAIN), n, hard=hard); V, N, C, Mi, S, Fc, K, _ = p.arrays(); o = mesh_obj('s', V, N, Fc, C, [mat]); o.location = loc; o.rotation_euler = rot; return o


def box(sc, size, loc, mat, bev=.03, seg=6, rz=0):
    x, y, z = [q / 2 for q in size]; me = bpy.data.meshes.new('b'); me.from_pydata([(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * 6)
    o = bpy.data.objects.new('b', me); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (0, 0, rz); b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev, .48 * min(size)); b.segments = seg; b.harden_normals = True; return o


def arc(cx, cz, r, a0, a1, n=40): return [(cx + r * math.sin(math.radians(a0 + (a1 - a0) * i / n)), cz + r * math.cos(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


WARM = (1, .60, .28)


def cord(top, mat): spun([(0, 0), (.018, 0), (.018, 1.95 - top), (0, 1.95 - top)], mat, (0, 0, top), n=12)


def lamp(name, on):
    sc = setup(W, W, SPP); sc.cycles.film_transparent_glass = True; sc.cycles.transparent_max_bounces = 16; sc.cycles.max_bounces = 10; sc.cycles.transmission_bounces = 8; sc.cycles.adaptive_threshold = .015
    blk, brass, white = gloss('blk', '#17161A', .4), metal('brass', '#D9A24E', .24), gloss('white', '#F4F1EC', .42); lit = lambda e: glow('bulb', WARM, e if on else .0); g = np.random.default_rng(4); f = 1 if on else 0
    off_bulb = gloss('offb', '#FFF4E2', .25); B = lambda e: lit(e) if on else off_bulb
    if name == 'moss':
        con = concrete('con', '#DCD5CC', '#A79D93', 1.5, .55); o = [(.02, .98), (.16, .98), (.30, .95), (.50, .86), (.66, .70), (.78, .48), (.86, .22), (.90, -.02), (.91, -.16)]; i = [(.80, -.16), (.79, -.02), (.75, .20), (.67, .44), (.55, .62), (.40, .76), (.22, .84), (0, .86)]
        spun(i[::-1] + [(.85, -.19)] + o[::-1], con, n=160); spun([(0, 0), (.10, 0), (.10, .14), (.03, .17), (0, .17)], brass, (0, 0, .97)); cord(1.1, blk)
        pm = petal(); lib = [F.spider(g, pm, F.RED[k % 4], n=130, curl=.3) for k in range(4)] + [F.straw(g, pm, ('#6E0D14', '#C7281B', '#F2661E', '#FFC445'), ('#5B0A14', '#B31A1F', '#E2401E'), ('#D9481C', '#FFA62B', '#FFD25C'))]
        leaf = [F.lily(g, pm, ('#24401F', '#3F6B2E', '#6E9A3E', '#A9C25A'), n=6), F.fuzz(g, pm, ('#4B6A25', '#7E9A34', '#B9C957'))]; tufts = F.fuzz(g, pm, ('#E39A12', '#FFC72E', '#FFE27A'))
        def put(me, p, d, s): q = bpy.data.objects.new('f', me); sc.collection.objects.link(q); q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = mathutils.Vector(d).normalized().to_track_quat('Z', 'Y') @ mathutils.Quaternion((0, 0, 1), g.random() * 6.28); q.location = p; q.scale = (s,) * 3
        for k in range(26): a = k * 2.399; r = .72 * math.sqrt((k + .5) / 26); put(lib[[0, 3, 1, 3, 2, 0, 4][k % 7]], (r * math.cos(a), r * math.sin(a), -.20 - .34 * (1 - r) + .06 * g.normal()), (math.cos(a) * r * 1.1, math.sin(a) * r * 1.1, -.85), .25 + .10 * g.random())
        for k in range(15): a = k * 2.1 + .4; r = .55 + .28 * g.random(); put(leaf[k % 2], (r * math.cos(a), r * math.sin(a), -.24 - .1 * g.random()), (math.cos(a), math.sin(a), -.7), .26 + .08 * g.random())
        for k in range(9): a = k * .7; put(tufts, (.74 * math.cos(a), .74 * math.sin(a), -.15), (math.cos(a), math.sin(a), -.5), .17)
        for k in range(5): put(lib[k % 4], (.18 * g.normal(), -.05 + .18 * g.normal(), -.62 - .09 * k % .3), (0, -.2, -1), .22)
        bulb(sc, 'in', (0, 0, .28), 70 * f, WARM, .16); low = -.95
    elif name == 'smoke':
        gl = glass('smoke', '#16303A', '#0A171D', .34, .93); spun(arc(0, -.38, 1.12, 4, 90, 64) + arc(0, -.38, 1.10, 90, 4, 64), gl, n=160); spun([(0, 0), (.13, 0), (.13, .26), (.09, .32), (0, .32)], brass, (0, 0, .60)); spun([(0, -.02), (.07, -.02), (.07, .10), (0, .10)], blk, (0, 0, .92)); cord(1.0, blk)
        spun([(0, -.60), (.05, -.595), (.085, -.54), (.085, .50), (0, .50)], glass('tube', '#FFC27A', '#FFB05A', .20, .60) if not on else glass('tube', '#FFD9A0', '#FFC070', .25, .7), (0, 0, .12)); spun([(0, -.5), (.028, -.5), (.028, .42), (0, .42)], glow('fil', WARM, 60) if on else glow('fil', (1, .5, .18), 2.2), (0, 0, .12)); bulb(sc, 'in', (0, 0, -.05), 34 * f, WARM, .1); low = -.52
    elif name == 'block':
        w = wood('w', '#D2A274', '#9B6A43', 'Z', .9); yaw = math.radians(33); s = 1.16; t = .07
        box(sc, (s, s, .52), (0, 0, .56), white, .035, rz=yaw)
        for k in range(4): a = yaw + k * R90; box(sc, (s, t, 1.02), (math.sin(a) * (s - t) / 2, -math.cos(a) * (s - t) / 2, -.22), w, .012, rz=a)
        spun([(0, 0), (.05, 0), (.05, .08), (0, .09)], brass, (0, 0, .82)); cord(.9, blk); box(sc, (s - .2, s - .2, .02), (0, 0, -.40), B(5.5), .005, rz=yaw); bulb(sc, 'in', (0, 0, -.52), 30 * f, WARM, .3); low = -.73
    elif name == 'amber':
        gl = glass('amber', '#F2951E', '#8E3D07', .50, .97); spun(arc(0, 0, .86, 9, 172, 80) + arc(0, 0, .84, 172, 9, 80), gl, n=160); spun([(0, 0), (.20, -.03), (.22, .02), (.22, .16), (.12, .30), (.05, .33), (0, .33)], brass, (0, 0, .80)); cord(1.1, blk); spun(arc(0, 0, .20, 0, 180, 24)[::-1], B(22), (0, 0, .10)); spun([(0, 0), (.06, 0), (.06, .55), (0, .55)], brass, (0, 0, .26)); bulb(sc, 'in', (0, 0, .10), 26 * f, WARM, .2); low = -.86
    elif name == 'night':
        nav = gloss('nav', '#1B2136', .16); nav.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1; gold = metal('gold', '#F0B552', .34); spun(arc(0, 0, .90, 0, 128, 80), nav, n=160); spun(arc(0, 0, .87, 128, 0, 80), gold, n=160); spun([(.685, -.535), (.70, -.56), (.715, -.55), (.71, -.535)], gold, n=160); spun([(0, 0), (.11, 0), (.11, .07), (.05, .13), (0, .13)], gold, (0, 0, .88)); cord(1.0, blk); spun(arc(0, 0, .24, 0, 180, 24)[::-1], B(16), (0, 0, -.18)); bulb(sc, 'in', (0, 0, -.46), 40 * f, WARM, .22); low = -.56
    elif name == 'paper':
        pp = paper('pp', '#FFF7EC', .55); n = 15; pr = []
        for k in range(n * 10 + 1): a = 9 + 162 * k / (n * 10); r = .96 * (1 - .030 * abs(math.sin(math.pi * k / 10)) ** .7 * -1 - .030); pr.append((r * math.sin(math.radians(a)), .84 * r * math.cos(math.radians(a))))
        spun(pr[::-1], pp, n=128, hard=70); spun([(.10, .0), (.155, .0), (.155, .03), (.10, .03)], blk, (0, 0, .78)); cord(.60, blk); spun(arc(0, 0, .16, 0, 180, 24)[::-1], B(10), (0, 0, .06)); bulb(sc, 'in', (0, 0, .02), 62 * f, WARM, .22); low = -.80
    cam = camera(sc, 180, -7, 40, (0, 0, low + 1.3), 20); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 3.0
    bg = sky(sc); bg.inputs[0].default_value = (.62, .82, .90, 1); bg.inputs[1].default_value = .42 if not on else .15
    area(sc, 'key', (-4.2, -4.6, 4.4), (0, 0, 0), 2.4, 620 if not on else 150, (1, .97, .93)); area(sc, 'rim', (4.4, 1.6, 2.6), (0, 0, 0), 1.6, 300 if not on else 120, (.72, .92, 1)); area(sc, 'up', (.6, -3, -4.2), (0, 0, 0), 3, 90 if not on else 26, (1, .86, .70))
    shoot(sc, f'{OUT}/{name}-{"on" if on else "off"}.png')


def seats(name, on):
    """floor is z = 0. Surfaces: table 2.5 (75 cm), counter 3.0 (90 cm), side table 1.83 (55 cm). The lamp hangs at x = LX"""
    LX = -1.56; H = round(W * 660 / 2400); sc = setup(W, H, SPP); sc.cycles.adaptive_threshold = .02
    oak, red, blk, white, con = wood('oak', '#D8AD7E', '#A87A50', 'X', .5), gloss('red', '#B8432F', .5), gloss('blk', '#1B1A1D', .45), gloss('wh', '#F2EEE8', .5), concrete('con', '#D9D2C9', '#A79D93', .9, .4); g = np.random.default_rng(9)
    def chair(x, y, mat, turn=0.0, s=1.0):
        """a plain shell chair seen from behind, its back 85 cm high"""
        V, Fc = [], []; nu, nv = 25, 25
        for i in range(nu):
            for j in range(nv):
                u, v = -1 + 2 * i / (nu - 1), j / (nv - 1); w = .80 * s * (1 - .10 * v ** 2); k = abs(u) ** 5; top = 2.86 - .14 * k - .02 * u * u; z = 1.5 + (top - 1.5) * v; V.append((u * w, .20 * u * u * s - .16 * v - .06, z))
        Fc = [(i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1) for i in range(nu - 1) for j in range(nv - 1)]; me = bpy.data.meshes.new('c'); me.from_pydata(V, [], Fc); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * len(Fc)); o = bpy.data.objects.new('c', me); sc.collection.objects.link(o); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .09; m.offset = 0; b = o.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 4; b.limit_method = 'ANGLE'; q = o.modifiers.new('ss', 'SUBSURF'); q.levels = q.render_levels = 1; o.location = (x, y, 0); o.rotation_euler = (0, 0, turn)
        for sx in (-1, 1): tubes('leg', [(x + sx * .62, y + .1, 1.55), (x + sx * .68, y, .9), (x + sx * .74, y - .1, 0)], [.05, .045, .04], blk)
    def bowl(x, y, z, r, mat): spun([(0, .02), (.35 * r, .0), (.42 * r, .03), (.75 * r, .24 * r), (r, .62 * r), (.95 * r, .62 * r), (.70 * r, .30 * r), (.35 * r, .10 * r), (0, .09 * r)], mat, (x, y, z), n=96)
    def flowers(x, y, z, s, n):
        pm = petal(); lib = [F.spider(g, pm, F.RED[k % 4], n=120, curl=.3) for k in range(4)]
        for k in range(n): a = k * 2.4; r = s * .75 * math.sqrt((k + .5) / n); q = bpy.data.objects.new('f', lib[k % 4]); sc.collection.objects.link(q); q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = mathutils.Vector((math.cos(a) * r, math.sin(a) * r - .2, .7)).normalized().to_track_quat('Z', 'Y'); q.location = (x + r * math.cos(a), y + r * math.sin(a), z + .10 * (1 - r / s)); q.scale = (s * (.40 + .15 * g.random()),) * 3
    if name == 'table':
        T = 2.5; box(sc, (9.4, 3.0, .15), (-.55, .2, T - .075), oak, .04); [box(sc, (.2, .2, 2.35), (x, y, 1.17), oak, .03) for x in (-4.9, 3.8) for y in (-1.0, 1.4)]
        chair(-4.08, -1.75, red, .10); chair(1.35, -1.75, red, -.08); chair(4.08, -1.7, wood('ch', '#D9B892', '#A98560', 'Z', .6), -.16); chair(-1.2, 2.2, white, 3.1); chair(2.9, 2.2, blk, 3.2)
        bowl(LX + .1, .1, T, .62, con); flowers(LX + .1, .1, T + .34, .52, 17); spun([(0, 0), (.13, 0), (.15, .30), (.14, .30), (.12, .03), (0, .03)], white, (.5, -.3, T)); spun([(0, 0), (.50, 0), (.56, .04), (.5, .03), (0, .03)], white, (2.4, -.2, T)); surf, lh = T, T + 2.5
    elif name == 'counter':
        T = 3.0; box(sc, (13, 2.1, .22), (.0, .5, T - .11), con, .03); box(sc, (13, 1.7, 2.8), (0, .62, 1.38), gloss('d', '#2C2B30', .6), .01); [box(sc, (.13, .09, 2.72), (-6.4 + i * .235, -.27, 1.40), oak if i % 9 else blk, .02) for i in range(55)]
        for x, m in ((-3.9, red), (.95, red), (3.9, oak)): spun([(0, 0), (.50, 0), (.55, .05), (.55, .11), (.48, .16), (0, .14)], m, (x, -1.25, 2.12)); tubes('l', [(x - .3, -1.25, 2.1), (x - .46, -1.4, 0)], [.045, .04], blk); tubes('l', [(x + .3, -1.25, 2.1), (x + .46, -1.4, 0)], [.045, .04], blk); tubes('bk', [(x - .46, -1.62, 2.25), (x - .40, -1.76, 2.95), (x, -1.84, 3.04), (x + .40, -1.76, 2.95), (x + .46, -1.62, 2.25)], [.04, .05, .055, .05, .04], blk)
        bowl(LX - .25, .3, T, .55, white); lemon = gloss('lemon', '#FFA200', .5); [spun(arc(0, 0, .17, 0, 180, 20)[::-1], lemon, (LX - .25 + .22 * math.cos(k * 1.3), .3 + .2 * math.sin(k * 1.3), T + .33 + .07 * (k % 2)), n=32) for k in range(6)]
        spun([(0, 0), (.16, 0), (.18, .05), (.12, .35), (.14, .55), (.10, .72), (.12, .86), (0, .92)], oak, (LX + .85, .2, T), n=48); spun([(0, 0), (.36, 0), (.40, .08), (.36, .52), (.24, .64), (0, .68)], red, (2.35, .4, T), n=72); tubes('h', [(2.05, .4, T + .58), (2.1, .4, T + .98), (2.6, .4, T + .98), (2.65, .4, T + .58)], [.035] * 4, blk); box(sc, (1.2, .8, .07), (-4.7, .3, T + .035), oak, .02); surf, lh = T, T + 2.6
    else:
        T = 1.83; box(sc, (1.75, 1.5, .10), (LX, .2, T - .05), oak, .03); [box(sc, (.10, .10, 1.75), (LX + a * .78, .2 + b * .6, .87), oak, .02) for a in (-1, 1) for b in (-1, 1)]; box(sc, (1.6, 1.3, .06), (LX, .2, .9), oak, .02)
        box(sc, (6.4, .22, 2.35), (3.2, 1.3, 2.05), red, .16, 10); [box(sc, (.03, .02, 2.1), (.6 + i * .86, 1.17, 2.05), gloss('seam', '#8E3224', .7), .004) for i in range(7)]
        lin1, lin2 = gloss('lin1', '#F4F0EA', .9), gloss('lin2', '#D7E3E6', .9)
        def pillow(x, y, z, w, h, mat, tilt):
            me = bpy.data.meshes.new('p'); n = 22; V = []
            for sgn in (-1, 1):
                for i in range(n + 1):
                    for j in range(n + 1): u, v = -1 + 2 * i / n, -1 + 2 * j / n; e = max(0, (1 - u ** 4) * (1 - v ** 4)) ** .62; V.append((u * w * (1 - .05 * v * v), sgn * .30 * e, v * h * (1 - .06 * u * u)))
            q = (n + 1) ** 2; Fc = [((s * q) + i * (n + 1) + j, (s * q) + (i + 1) * (n + 1) + j, (s * q) + (i + 1) * (n + 1) + j + 1, (s * q) + i * (n + 1) + j + 1) for s in (0, 1) for i in range(n) for j in range(n)]; me.from_pydata(V, [], Fc); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * len(Fc)); o = bpy.data.objects.new('p', me); sc.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (math.radians(tilt), 0, 0)
        pillow(1.75, .75, 2.05, 1.12, .62, lin1, -14); pillow(4.35, .75, 2.05, 1.12, .62, lin1, -14); pillow(2.5, .25, 1.95, .72, .5, lin2, -18); box(sc, (6.2, 5.2, .9), (3.2, -1.9, 1.15), lin1, .30, 10); box(sc, (6.45, 3.8, .74), (3.2, -2.7, 1.30), lin2, .32, 10)
        [box(sc, (.95 - k * .08, .7, .11), (LX - .15 + .03 * k, .1, T + .055 + k * .11), m, .012, rz=.1 * k) for k, m in enumerate((gloss('b1', '#1F3F55', .7), gloss('b2', '#F5B92A', .7), white))]; spun([(0, 0), (.14, 0), (.16, .34), (.15, .34), (.13, .03), (0, .03)], glass('gl', '#DDEFF2', '#9FC3CC', .2, .7), (LX + .55, -.1, T)); surf, lh = T, T + 1.75
    cam = camera(sc, 180, 6, 60, (0, 0, 3.05), 20); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 10.9; cam.data.sensor_fit = 'HORIZONTAL'
    bg = sky(sc); bg.inputs[0].default_value = (.60, .80, .88, 1); bg.inputs[1].default_value = .55 if not on else .20
    area(sc, 'key', (-9, -9, 10), (0, 0, 2.5), 5, 3000 if not on else 420, (1, .97, .93)); area(sc, 'rim', (9, 4, 7), (0, 0, 2.5), 4, 900 if not on else 260, (.72, .92, 1))
    if on: bulb(sc, 'in', (LX, -.1, lh + .15), 520, WARM, .35)
    shoot(sc, f'{OUT}/{name}-{"on" if on else "off"}.png')


LAMPS, SEATS = ['moss', 'smoke', 'block', 'amber', 'night', 'paper'], ['table', 'counter', 'bed']
for n in (LAMPS + SEATS if which == 'all' else which.split(',')):
    for st in ((0, 1) if STATES == 'both' else (1,) if STATES == 'on' else (0,)): (lamp if n in LAMPS else seats)(n, st)
