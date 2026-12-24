"""mascot.py: Gable, a small house that draws houses, and his crew. Vinyl toys with a gabled head.
lens <plate|head|blink|arm|test> <size> <samples> <folder> [first last]   his desk through a fisheye, in layers the page puts together
crew <names|all> <size> <samples> <frames> <folder> [only frame]          the crew, one short loop each, transparent"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
from geo import Part, lathe, PLAIN
import bmesh, json
V3 = mathutils.Vector; rad = math.radians; MARKS = []


def coat(name, col, rough=.34, clear=.35, sss=0.0):
    m, nt, out = nodes_mat(name); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough); b.inputs['Base Color'].default_value = (*lin(col), 1); b.inputs['Coat Weight'].default_value = clear; b.inputs['Coat Roughness'].default_value = .12
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.10, .06, .04); b.inputs['Subsurface Scale'].default_value = .5
    link(nt, b.outputs[0], out.inputs[0]); return m
def metal(name, col, rough=.22): m = coat(name, col, rough, 0); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1; return m
def glow(name, col, e): m, nt, out = nodes_mat(name); s = node(nt, 'ShaderNodeEmission', _Strength=e); s.inputs[0].default_value = (*col, 1); link(nt, s.outputs[0], out.inputs[0]); return m
def grain(name, a, b, axis='X', scale=1.0, rough=.36):
    m, nt, out = nodes_mat(name); p = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough); p.inputs['Coat Weight'].default_value = .3; tc = node(nt, 'ShaderNodeTexCoord'); mp = node(nt, 'ShaderNodeMapping'); k = {'X': (.9, 9, 9), 'Z': (9, 9, .9)}[axis]; mp.inputs['Scale'].default_value = tuple(q * scale for q in k); link(nt, tc.outputs['Object'], mp.inputs[0])
    n = node(nt, 'ShaderNodeTexNoise', _Scale=1.6, _Detail=9., _Roughness=.62, _Distortion=1.1); link(nt, mp.outputs[0], n.inputs['Vector']); r = node(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70; r.color_ramp.elements[0].color = (*lin(b), 1); r.color_ramp.elements[1].color = (*lin(a), 1); link(nt, n.outputs[0], r.inputs[0]); link(nt, r.outputs[0], p.inputs['Base Color']); link(nt, p.outputs[0], out.inputs[0]); return m


COL = lambda: bpy.context.scene.collection.objects
def spun(prof, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=72, hard=38, up=None):
    p = Part('s'); lathe(p, 0, 0, 0, prof, (lin('#FFFFFF'), PLAIN), n, hard=hard); V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj('s', V, N, F, C, [mat]); o.location = loc; o.rotation_euler = rot; o.parent = up; return o
def prism(pts, y0, y1, mat, bev=.03, seg=6, up=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """outline in x and z, pushed from y0 to y1, all edges rounded"""
    n = len(pts); me = bpy.data.meshes.new('p'); me.from_pydata([(x, y, z) for y in (y0, y1) for x, z in pts], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [((i + 1) % n, i, n + i, n + (i + 1) % n) for i in range(n)]); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('p', me); COL().link(o); o.location = loc; o.rotation_euler = rot; o.parent = up; b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = rad(20); b.harden_normals = True; return o
def box(size, loc, mat, bev=.03, seg=5, rot=(0, 0, 0), up=None):
    x, y, z = [q / 2 for q in size]; o = prism([(-x, -z), (x, -z), (x, z), (-x, z)], -y, y, mat, min(bev, .48 * min(size)), seg, up, loc, rot); return o
def orb(loc, scale, mat, up=None, rot=(0, 0, 0)):
    me = bpy.data.meshes.new('o'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=1); bm.to_mesh(me); bm.free(); me.materials.append(mat); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('o', me); COL().link(o); o.location = loc; o.scale = scale if hasattr(scale, '__len__') else (scale,) * 3; o.rotation_euler = rot; o.parent = up; return o
def blob(balls, mat, up=None, voxel=.014, soft=10):
    """round shapes melted into one, like a mitten"""
    me = bpy.data.meshes.new('m'); bm = bmesh.new()
    for x, y, z, r in balls: q = bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=18, radius=r); bmesh.ops.translate(bm, verts=q['verts'], vec=(x, y, z))
    bm.to_mesh(me); bm.free(); me.materials.append(mat); o = bpy.data.objects.new('m', me); COL().link(o); o.parent = up; a = o.modifiers.new('r', 'REMESH'); a.mode = 'VOXEL'; a.voxel_size = voxel; a.use_smooth_shade = True; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .5; s.iterations = soft; return o
def pipe(pts, r, mat, up=None): o = tubes('t', pts, r if hasattr(r, '__len__') else [r] * len(pts), mat); o.data.use_fill_caps = True; o.parent = up; return o
def empty(loc=(0, 0, 0), rot=(0, 0, 0), up=None, s=1.0): o = bpy.data.objects.new('g', None); COL().link(o); o.location = loc; o.rotation_euler = rot; o.scale = (s,) * 3; o.parent = up; return o
def family(o): return [o] + [k for c in o.children for k in family(c)]


HOUSE = lambda w, hw, hr: [(-w, 0), (w, 0), (w, hw), (0, hr), (-w, hw)]
def roof(up, w, hw, hr, d, mat, th=.10, over=.14, bev=.045):
    a = math.atan2(hr - hw, w); L = math.hypot(w, hr - hw) + over + th * .5
    for s in (1, -1): box((L, d, th), (s * (math.cos(a) * (L / 2 - th * .5) + math.sin(a) * th * .42), 0, hr - math.sin(a) * (L / 2 - th * .5) + math.cos(a) * th * .42), mat, bev, 6, (0, s * a, 0), up)
def arch(w, h, n=14): r = w / 2; return [(-r, 0), (r, 0)] + [(r * math.cos(math.pi * i / n), h - r + r * math.sin(math.pi * i / n)) for i in range(n + 1)]


# ---------------------------------------------------------------- Gable himself
def gable_head(up, M, closed=False, phones=True, open_=True):
    w, hw, hr, d = .50, .62, 1.06, .42; prism(HOUSE(w, hw, hr), -d, d, M['skin'], .13, 12, up); roof(up, w, hw, hr + .02, d * 2 + .13, M['roof'])
    box((.17, .17, .34), (.24, .20, 1.06), M['skin'], .03, 4, up=up); box((.22, .22, .06), (.24, .20, 1.24), M['dark'], .025, 4, up=up)
    f = -d - .005
    if closed:
        for s in (1, -1): pipe([(s * .205 - .075, f - .004, .365), (s * .205 - .04, f - .012, .405), (s * .205, f - .014, .42), (s * .205 + .04, f - .012, .405), (s * .205 + .075, f - .004, .365)], .0155, M['eye'], up)
    elif open_:
        for s in (1, -1): orb((s * .205, f, .385), (.060, .030, .080), M['eye'], up)
    for s in (1, -1): pipe([(s * .135, f + .004, .555), (s * .20, f - .004, .592), (s * .275, f + .006, .562)], [.010, .014, .010], M['eye'], up)
    prism(arch(.20, .235), -.035, .035, M['nose'], .022, 6, up, (0, f - .01, .055)); orb((.052, f - .056, .155), .016, M['brass'], up)
    if phones:
        band = [(-.635, 0, .42), (-.70, 0, .72), (-.56, 0, 1.10), (0, 0, 1.37), (.56, 0, 1.10), (.70, 0, .72), (.635, 0, .42)]
        pipe(band, .058, M['phone'], up); pipe([(x * 1.012, -.052, z * 1.008) for x, y, z in band], .014, M['brass'], up); pipe([(x * .93, 0, z * .955) for x, y, z in band[1:-1]], [.03, .05, .05, .05, .03], M['phone'], up)
        for s in (1, -1):
            r = (0, rad(90) * s, 0); spun([(0, 0), (.20, 0), (.265, .035), (.27, .08), (.235, .115), (0, .115)], M['pad'], (s * .505, 0, .385), r, up=up); spun([(0, 0), (.235, 0), (.25, .012), (.25, .055), (.235, .065), (0, .065)], M['silver'], (s * .62, 0, .385), r, up=up); spun([(0, 0), (.225, 0), (.225, .03), (0, .03)], M['phone'], (s * .685, 0, .385), r, up=up); spun([(0, 0), (.24, 0), (.245, .02), (.21, .075), (.16, .09), (.15, .08), (0, .08)], M['silver'], (s * .712, 0, .385), r, up=up)


def paints(): return dict(skin=coat('skin', '#F3EFE9', .40, .22, .16), roof=coat('roof', '#FF5A34', .34, .4), dark=coat('dark', '#1A1817', .4), eye=coat('eye', '#050506', .08, 1), nose=coat('nose', '#0B0A0B', .14, 1), brass=metal('brass', '#E8B24C', .2), silver=metal('silver', '#C9C9CE', .28), phone=coat('phone', '#141315', .38, .2), pad=coat('pad', '#0E0D0E', .6, .1), coat=coat('jumper', '#2B3A86', .85, 0), scarf=coat('scarf', '#FF5A34', .8, 0), yellow=coat('yel', '#FFB516', .3, .5), wood=coat('wd', '#E7BC87', .6, 0), lead=coat('lead', '#17161A', .4), pink=coat('pink', '#F0647E', .7, 0))


def pencil(tip, way, M, up=None, L=1.02):
    q = V3(way).normalized().to_track_quat('Z', 'Y').to_euler(); g = empty(tip, q, up)
    spun([(0, 0), (.0085, .028)], M['lead'], up=g, n=18); spun([(.0085, .028), (.037, .125)], M['wood'], up=g, n=18); spun([(.0372, .118), (.0372, L), (0, L)], M['yellow'], up=g, n=6, hard=25); spun([(0, L), (.041, L), (.041, L + .02), (.038, L + .03), (.041, L + .04), (.041, L + .055), (.038, L + .065), (.041, L + .075), (.041, L + .095), (0, L + .095)], M['silver'], up=g, n=36); spun([(0, L + .09), (.036, L + .09), (.036, L + .16), (.026, L + .185), (0, L + .19)], M['pink'], up=g, n=36); return g


# ---------------------------------------------------------------- his desk, through the lens
DESK, CAM, LOOK, FOV_ = -.28, V3((.03, -1.24, .50)), V3((.0, -.42, .235)), 168
SHEET = dict(c=(.07, -.93), rot=-4.0, w=1.80, h=1.14, z=DESK + .010)
def on_sheet(u, v): a = rad(SHEET['rot']); return V3((SHEET['c'][0] + u * math.cos(a) - v * math.sin(a), SHEET['c'][1] + u * math.sin(a) + v * math.cos(a), SHEET['z']))
YAWS = [-30 + 3 * i for i in range(21)]; TIPS = [(-.62 + .31 * i, -.40 + .40 * j) for j in range(3) for i in range(5)]


def sheet_picture(path):
    from PIL import Image, ImageDraw
    W, H = 2520, 1596; im = Image.new('RGB', (W, H), (250, 248, 243)); d = ImageDraw.Draw(im); m = 70
    for k, x in enumerate(range(m, W - m + 1, 34)): d.line([(x, m), (x, H - m)], fill=(214, 224, 236) if k % 5 else (190, 206, 226), width=2 if k % 5 else 3)
    for k, y in enumerate(range(m, H - m + 1, 34)): d.line([(m, y), (W - m, y)], fill=(214, 224, 236) if k % 5 else (190, 206, 226), width=2 if k % 5 else 3)
    d.rectangle([m, m, W - m, H - m], outline=(60, 70, 110), width=6); x0, y0 = W - m - 560, H - m - 190; d.rectangle([x0, y0, W - m, H - m], fill=(250, 248, 243), outline=(60, 70, 110), width=5); d.line([(x0 + 180, y0), (x0 + 180, H - m)], fill=(60, 70, 110), width=4)
    for i in range(3): d.polygon([(x0 + 62 - i * 14, y0 + 50 + i * 38), (x0 + 142 - i * 14, y0 + 50 + i * 38), (x0 + 128 - i * 14, y0 + 74 + i * 38), (x0 + 48 - i * 14, y0 + 74 + i * 38)], fill=(60, 70, 110))
    for i, l in enumerate((300, 220, 260)): d.line([(x0 + 215, y0 + 48 + i * 46), (x0 + 215 + l, y0 + 48 + i * 46)], fill=(120, 130, 165), width=8)
    im.save(path)


def desk(M, tip=(-.02, -.02), closed=False, yaw=0, open_=True):
    G = {}; warm, wall = '#E8C39A', coat('wall', '#E2B384', .9, 0)
    # the room
    R = G['room'] = empty(); box((5, .1, 5), (0, 2.05, .9), wall, .01, 1, up=R); box((.1, 7, 5), (-2.35, 0, .9), wall, .01, 1, up=R); box((.1, 7, 5), (2.35, 0, .9), wall, .01, 1, up=R); box((5, 7, .1), (0, 0, 2.2), coat('ceil', '#F1D6B4', .9, 0), .01, 1, up=R); box((5, 7, .1), (0, 0, -1.75), coat('floor', '#7A4A2A', .6), .01, 1, up=R)
    V, nx = [], 420                                    # the curtain runs along the left wall and round the corner
    for i in range(nx + 1):
        q = 3.6 * i / nx; w = .07 * math.sin(i * .30) + .025 * math.sin(i * .13 + 1); x, y = (-2.16 + w, -.55 + q) if q < 2.3 else (-2.16 + (q - 2.3), 1.78 + w); V += [(x, y, -1.7), (x, y, 1.98)]
    me = bpy.data.meshes.new('cur'); me.from_pydata(V, [], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(nx)]); me.materials.append(coat('cloth', '#EED9BA', .95, 0)); me.polygons.foreach_set('use_smooth', [True] * nx); c = bpy.data.objects.new('cur', me); COL().link(c); c.parent = R; c.modifiers.new('s', 'SOLIDIFY').thickness = .01; pipe([(-2.16, -.6, 2.02), (-2.14, 1.6, 2.02), (-2.0, 1.78, 2.02), (-.75, 1.78, 2.02)], .028, M['brass'], R)
    frame = grain('frame', '#8A5A35', '#5B3719', 'Z'); night = coat('pane', '#26327A', .08, 1); box((1.2, .04, 1.3), (1.60, 1.97, 1.12), night, .01, 1, up=R); [box((.075, .11, 1.42), (x, 1.93, 1.12), frame, .015, 3, up=R) for x in (.98, 1.60, 2.22)]; [box((1.32, .11, .075), (1.60, 1.93, z), frame, .015, 3, up=R) for z in (.45, 1.12, 1.80)]
    orb((1.86, 1.92, 1.48), .10, glow('moon', (1, .93, .74), 3.2), R); [orb((x, 1.945, z), .011, glow('star', (1, .95, .85), 5), R) for x, z in ((1.2, 1.62), (1.38, 1.4), (2.08, 1.3), (1.75, .75), (2.05, .9), (1.2, .85), (1.42, .65))]
    box((2.1, .62, .05), (1.22, 1.55, .10), grain('shelf', '#C4763F', '#8A4722'), .015, 3, up=R); box((2.05, .58, 1.6), (1.22, 1.58, -.74), grain('cab', '#96502B', '#663116'), .015, 3, up=R); box((.62, .5, .05), (-2.0, .35, -.05), grain('shelf2', '#C4763F', '#8A4722'), .015, 3, up=R)
    cols = ['#FF5A34', '#F4F0EA', '#28B7B0', '#FFC02E', '#7C6CF0', '#F2A0B4']
    for i, (x, y, z, s, a) in enumerate(((.66, 1.42, .125, .36, .35), (1.02, 1.55, .125, .28, -.35), (1.42, 1.40, .125, .42, -.25), (1.86, 1.52, .125, .33, -.75), (2.08, 1.28, .125, .26, -.9))):
        g = empty((x, y, z), (0, 0, a), R, s); prism(HOUSE(.42, .55, .95), -.34, .34, coat(f'h{i}', cols[i % 6], .5), .06, 5, g); roof(g, .42, .55, .97, .84, coat(f'r{i}', cols[(i + 3) % 6], .5), .08, .10, .03); prism(arch(.16, .26), -.02, .02, M['dark'], .008, 3, g, (0, -.35, .02)); [box((.13, .03, .13), (k * .2, -.345, .42), glow('w', (1, .68, .3), 2.2), .01, 2, up=g) for k in (-1, 1)]
    box((.50, 1.75, .05), (2.08, .40, .30), grain('shelf3', '#C4763F', '#8A4722', 'X'), .012, 3, up=R)
    for i, (y, sz, a, c1, c2) in enumerate(((-.22, .40, -76, 3, 0), (.16, .33, -96, 1, 2), (.55, .44, -82, 0, 1), (1.0, .36, -100, 4, 3))):
        g = empty((2.06, y, .325), (0, 0, rad(a)), R, sz); prism(HOUSE(.42, .55, .95), -.30, .30, coat(f'k{i}', cols[c1], .5), .06, 5, g); roof(g, .42, .55, .97, .76, coat(f'q{i}', cols[c2], .5), .08, .10, .03); prism(arch(.16, .26), -.02, .02, M['dark'], .008, 3, g, (0, -.31, .02)); [box((.13, .03, .13), (k * .2, -.305, .42), glow('w', (1, .68, .3), 2.2), .01, 2, up=g) for k in (-1, 1)]
    pf = empty((2.28, .30, 1.32), (0, 0, rad(-90)), R); box((.58, .05, .74), (0, 0, 0), M['dark'], .015, 2, up=pf); box((.50, .06, .66), (0, -.005, 0), coat('pic', '#F7F1E6', .7), .004, 1, up=pf); prism(HOUSE(.15, .2, .36), -.01, .01, M['roof'], .004, 1, pf, (0, -.04, -.2))
    spun([(0, 0), (.16, 0), (.17, .02), (0, .03)], glow('lampa', (1, .88, .68), 16), (1.05, .55, 2.12), up=R)
    # the desk and what lies on it
    D = G['desk'] = empty(); box((5.4, 2.7, .14), (0, -.42, DESK - .07), grain('desk', '#E08A45', '#A8561F', 'X', .55, .26), .05, 5, up=D)
    st = coat('sheetb', '#EFE9DD', .85, 0); box((1.8, 1.14, .003), (-.02, -.96, DESK + .002), st, .001, 1, (0, 0, rad(5)), D); box((1.2, .9, .003), (-1.02, -.42, DESK - .0008), st, .001, 1, (0, 0, rad(24)), D)
    mk = empty((-1.12, -.88, DESK + .062), (0, rad(90), rad(24)), D); spun([(0, -.3), (.058, -.3), (.060, -.28), (.060, .16), (0, .16)], coat('mk', '#F7F6F2', .3, .6), up=mk); spun([(0, .15), (.063, .15), (.063, .33), (.052, .35), (0, .35)], coat('lime', '#C4E21B', .3, .6), up=mk)
    tp = empty((1.08, -.86, DESK + .135), (0, 0, rad(-18)), D); box((.42, .30, .27), (0, 0, 0), M['yellow'], .06, 6, up=tp); box((.34, .315, .19), (0, 0, 0), M['dark'], .045, 5, up=tp); spun([(0, 0), (.075, 0), (.08, .012), (.07, .03), (0, .03)], M['yellow'], (0, -.158, .0), (rad(90), 0, 0), up=tp); orb((.13, 0, .137), (.045, .06, .02), coat('red', '#E8342A', .3, .6), tp); [orb((-.12 + k * .09, 0, .137), (.028, .05, .012), M['silver'], tp) for k in range(2)]; box((.62, .19, .006), (-.42, 0, -.118), coat('blade', '#FFD84A', .4), .002, 1, up=tp); [box((.006, .10 if k % 5 else .17, .003), (-.70 + k * .055, .01, -.114), M['dark'], .0008, 1, up=tp) for k in range(10)]
    nb = empty((1.10, -.18, DESK), (0, 0, rad(12)), D); box((.66, .46, .07), (0, 0, .037), coat('nb', '#1F2A4F', .6), .015, 3, up=nb); box((.62, .43, .045), (.012, 0, .037), st, .004, 1, up=nb); box((.60, .42, .05), (-.02, .02, .098), coat('nb2', '#28B7B0', .6), .012, 3, (0, 0, .12), nb)
    mg = empty((-1.12, -.14, DESK), (0, 0, 0), D); spun([(0, 0), (.115, 0), (.13, .02), (.135, .27), (.125, .28), (.115, .26), (.11, .04), (0, .035)], coat('mug', '#FF5A34', .3, .6), up=mg); pipe([(-.12, 0, .22), (-.20, 0, .21), (-.20, 0, .08), (-.12, 0, .07)], .02, coat('mugh', '#FF5A34', .3, .6), mg)
    P = G['sheet'] = empty((SHEET['c'][0], SHEET['c'][1], SHEET['z'] - .003), (0, 0, rad(SHEET['rot']))); w, h = SHEET['w'] / 2, SHEET['h'] / 2; me = bpy.data.meshes.new('sheet'); nu = 40; V, F, UV = [], [], []
    for i in range(nu + 1):
        for j in range(2): x = -w + 2 * w * i / nu; V.append((x, -h if not j else h, 0))
    F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(nu)]; me.from_pydata(V, [], F); uv = me.uv_layers.new(name='u'); [setattr(uv.data[k], 'uv', ((V[me.loops[k].vertex_index][0] + w) / 2 / w, (V[me.loops[k].vertex_index][1] + h) / 2 / h)) for k in range(len(me.loops))]
    pth = f'{HERE}/sheet.png'; sheet_picture(pth); m, nt, out = nodes_mat('paper'); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=.9); im = node(nt, 'ShaderNodeTexImage'); im.image = bpy.data.images.load(pth); link(nt, im.outputs[0], b.inputs['Base Color']); b.inputs['Specular IOR Level'].default_value = .2; link(nt, b.outputs[0], out.inputs[0]); me.materials.append(m); o = bpy.data.objects.new('sheet', me); COL().link(o); o.parent = P; G['paper'] = o
    # himself
    B = G['body'] = empty((0, 0, 0)); spun([(0, -.75), (.40, -.75), (.41, -.45), (.36, -.18), (.26, -.05), (.14, .0), (0, .0)], M['coat'], (0, .02, 0), up=B); spun([(.12, -.02), (.20, -.045), (.245, 0), (.21, .05), (.12, .05)], M['scarf'], (0, .0, -.035), up=B); box((.13, .05, .30), (-.10, -.27, -.18), M['scarf'], .025, 4, (rad(8), 0, rad(8)), B)
    pipe([(.34, -.02, -.13), (.50, -.28, -.20), (.47, -.55, DESK + .11)], [.105, .10, .085], M['coat'], B); mt = blob([(.44, -.66, DESK + .10, .115), (.38, -.755, DESK + .065, .052), (.455, -.775, DESK + .062, .054), (.53, -.745, DESK + .062, .050), (.335, -.665, DESK + .075, .052)], M['skin'], B)
    H = G['head'] = empty((0, 0, .0), (rad(4), 0, 0)); H.rotation_euler = mathutils.Euler((rad(5), rad(yaw * .08), rad(yaw)), 'XYZ'); gable_head(H, M, closed, open_=open_)
    # the drawing hand
    A = G['arm'] = empty(); t = on_sheet(*tip); low = max(0, -tip[1]); way = V3((-.50 - .14 * tip[0], .20 + .875 * low, .70 - .5 * low)).normalized(); pencil(t, way, M, A); q = t + way * .36; s = V3((-.35, -.02, -.12)); el = (s + q) / 2 + V3((-.16, .06, -.02)); wr = q + (el - q).normalized() * .10; pipe([s, el, wr], [.105, .10, .085], M['coat'], A); MARKS[:] = [t, t + way * .55, t + way * 1.12, q, el, s]
    side = way.cross(V3((0, 0, 1))).normalized(); fw = side.cross(way).normalized(); pt = lambda a, b, c: tuple(q + side * a + fw * b + way * c); blob([(*pt(0, .045, .02), .118), (*pt(.055, -.050, -.085), .052), (*pt(-.02, -.068, -.075), .054), (*pt(-.075, -.045, -.045), .050), (*pt(.085, .0, -.02), .056)], M['skin'], A); return G


def project(P):
    f = (LOOK - CAM).normalized(); r = f.cross(V3((0, 0, 1))).normalized(); u = r.cross(f); d = (V3(P) - CAM).normalized(); th = math.acos(max(-1, min(1, d.dot(f)))); x, y = d.dot(r), d.dot(u); h = math.hypot(x, y) or 1; k = th / rad(FOV_); return .5 + k * x / h, .5 - k * y / h


def lens(part, size, spp, out, a=0, b=99):
    os.makedirs(out, exist_ok=True); sc = setup(size, size, spp); M = paints(); sc.cycles.adaptive_threshold = .02; sc.cycles.max_bounces = 7
    def shot(G, name, crop=None):
        cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); COL().link(co); sc.camera = co; cam.type = 'PANO'
        try: cam.panorama_type = 'FISHEYE_EQUIDISTANT'; cam.fisheye_fov = rad(FOV_)
        except AttributeError: cam.cycles.panorama_type = 'FISHEYE_EQUIDISTANT'; cam.cycles.fisheye_fov = rad(FOV_)
        co.location = CAM; co.rotation_euler = (LOOK - CAM).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = True; cam.dof.focus_distance = .86; cam.dof.aperture_fstop = 1.7; bpy.context.view_layer.update(); mw = co.matrix_world
        json.dump(dict(c=list(CAM), r=[mw[i][0] for i in range(3)], u=[mw[i][1] for i in range(3)], f=[-mw[i][2] for i in range(3)], fov=FOV_, sheet=SHEET), open(f'{out}/cam.json', 'w'))
        bg = sky(sc); bg.inputs[0].default_value = (1, .80, .58, 1); bg.inputs[1].default_value = .22
        area(sc, 'key', (1.5, -2.0, 2.1), (0, -.4, .3), 1.3, 62, (1, .86, .70)); area(sc, 'fill', (-2.4, -1.9, 1.0), (0, -.3, .2), 1.8, 20, (1, .78, .62)); area(sc, 'rim', (1.9, 1.2, 1.5), (0, 0, .7), .9, 26, (.62, .70, 1)); area(sc, 'rimw', (-1.8, 1.2, 1.8), (0, 0, .8), .9, 22, (1, .62, .34)); bulb(sc, 'top', (1.05, .55, 1.85), 20, (1, .82, .6), .2); bulb(sc, 'left', (-1.35, .75, 1.35), 13, (1, .70, .42), .25); bulb(sc, 'right', (1.35, 1.0, .75), 7, (1, .74, .48), .2)
        sc.render.use_border = bool(crop); sc.render.use_crop_to_border = bool(crop)
        if crop: x0, y0, x1, y1 = crop; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = x0, x1, 1 - y1, 1 - y0
        sc.view_settings.exposure = .15; shoot(sc, f'{out}/{name}.png')
    def show(G, *keep):
        for k, g in G.items():
            for o in family(g):
                if hasattr(o, 'visible_camera'): o.visible_camera = k in keep
    global sc_
    if part in ('plate', 'test'):
        G = desk(M)
        if part == 'plate': [setattr(o, 'visible_camera', False) for o in family(G['head'])]; [setattr(o, 'hide_render', True) for o in family(G['arm'])]
        shot(G, part if part == 'test' or not a else 'patch', (.08, .60, .34, .74) if part == 'plate' and a else None); return
    if part in ('head', 'blink'):
        for i, y in list(enumerate(YAWS))[a:b]:
            sc = setup(size, size, spp); sc.cycles.adaptive_threshold = .02; sc.cycles.max_bounces = 7; M = paints(); G = desk(M, yaw=y, closed=part == 'blink'); [setattr(o, 'hide_render', True) for o in family(G['arm'])]; show(G, 'head'); shot(G, f'{part}-{i:02d}', (.17, .06, .83, .66) if part == 'head' else (.26, .34, .74, .56))
        return
    if part == 'armmask':                                                # exact outlines: the whole arm, then pencil and hand alone (the sleeve cuts a hole)
        for i, tp in list(enumerate(TIPS))[a:b]:
            sc = setup(size, size, spp); sc.cycles.max_bounces = 0; sc.cycles.use_adaptive_sampling = False; sc.cycles.use_denoising = False; M = paints(); G = desk(M, tip=tp); show(G, 'arm'); box = json.load(open(f'{HERE}/{out}/arm-{i:02d}.box'))
            cloth = [o for o in family(G['arm']) if getattr(o.data, 'materials', None) and o.data.materials[0] == M['coat']]; print('cloth', len(cloth), 'of', len(family(G['arm'])))
            shot(G, f'all-{i:02d}', box)
            for o in cloth: o.is_holdout = True
            shot(G, f'top-{i:02d}', box)
        return
    for i, tp in list(enumerate(TIPS))[a:b]:
        sc = setup(size, size, spp); sc.cycles.adaptive_threshold = .02; sc.cycles.max_bounces = 7; M = paints(); G = desk(M, tip=tp); show(G, 'arm', 'sheet'); G['paper'].is_shadow_catcher = True; G['paper'].visible_camera = True
        if out != 'gl3':
            for o in family(G['head']): o.visible_camera = True; o.is_holdout = True
        x, y = project(on_sheet(*tp)); wx, wy = (.38, .56) if out == 'gl' else (.90, .70); pts = [project(p) for p in MARKS]; box = (max(0, x - wx), max(0, y - wy), min(1, x + .32), min(1, y + .07)) if out != 'gl3' else (max(0, min(p[0] for p in pts) - .10), max(0, min(p[1] for p in pts) - .08), min(1, max(p[0] for p in pts) + .16), min(1, max(p[1] for p in pts) + .09)); open(f'{HERE}/{out}/arm-{i:02d}.box', 'w').write(json.dumps(box)) if out == 'gl3' else None; shot(G, f'arm-{i:02d}', box)


# ---------------------------------------------------------------- the crew
CREW = dict(red=('#F4465A', '#C42D45', 'press', 40), teal=('#17B8B4', '#0C8E92', 'type', 38), violet=('#7E63F2', '#5B41CC', 'press2', 42), yellow=('#FFC21A', '#F09A00', 'carry', -34), gable=('#F3EFE9', '#FF5A34', 'point', 30))
def crew(name, size, spp, frames, out, only=None):
    os.makedirs(out, exist_ok=True); body, dark, job, turn = CREW[name]
    for k in range(frames):
        if only is not None and k != only: continue
        t = k / frames; tau = 2 * math.pi; sc = setup(size, size, spp); sc.cycles.adaptive_threshold = .02; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.look = 'None'; M = paints(); own = name == 'gable'; c1, c2 = coat('c1', body, .24, .7, .06), coat('c2', dark, .26, .7); joint = coat('j', '#2A2830', .4); limb = M['coat'] if own else c1; hand = M['skin'] if own else c1; shoe = M['dark'] if own else c2
        walk = job == 'carry'; bounce = .045 * abs(math.sin(tau * t)) if walk else .018 * (1 - math.cos(tau * t)) / 2; g = empty((0, 0, 0), (0, 0, rad(turn)), s=1.0)
        hip, sh = .40 + bounce, .84 + bounce; B = empty((0, 0, hip), (rad(-5 if walk else 0), rad(2.5 * math.sin(tau * t)), rad(4 * math.sin(tau * t)) if walk else 0), g)
        spun([(0, 0), (.20, .0), (.265, .06), (.285, .20), (.26, .36), (.19, .48), (.10, .53), (0, .53)], limb if own else c1, up=B); spun([(.10, .46), (.19, .455), (.225, .495), (.19, .54), (.1, .54)], M['scarf'] if own else c2, up=B)
        if not own: spun([(0, 0), (.09, 0), (.095, .012), (.08, .028), (0, .03)], glow('chest', (1, .93, .80), 3.0), (0, -.262, .27), (rad(84), 0, 0), up=B)
        nod = math.sin(tau * t); HD = empty((0, 0, .53), (rad(4 + 3 * nod), rad(3 * nod * (1 if job != 'type' else -1)), rad(5 * math.sin(tau * t + 1))), B, .86)
        if own: gable_head(HD, M, closed=k in (frames - 2, frames - 1))
        else:
            w, hw, hr, d = .50, .62, 1.06, .42; prism(HOUSE(w, hw, hr), -d, d, c1, .13, 12, HD); roof(HD, w, hw, hr + .02, d * 2 + .13, c2); prism([(-.36, .11), (.36, .11), (.36, .56), (0, .86), (-.36, .56)], -.03, .03, coat('face', '#0B0B10', .07, 1), .028, 6, HD, (0, -d - .008, 0)); box((.17, .17, .30), (.24, .20, 1.06), c1, .03, 4, up=HD); box((.22, .22, .06), (.24, .20, 1.22), joint, .025, 4, up=HD)
            shut = k in (frames - 2, frames - 1); e = glow('eye', (1, .86, .62), 7); [box((.105, .02, .024 if shut else .20), (s * .155, -d - .040, .39), e, .009 if shut else .05, 5, up=HD) for s in (1, -1)]
            for s in (1, -1): spun([(0, 0), (.15, 0), (.165, .02), (.165, .06), (.12, .10), (0, .10)], c2, (s * .49, 0, .36), (0, rad(90) * s, 0), up=HD)
        # arms: from the shoulder to where the hand has to be, in his own directions (front is -y)
        S = {s: V3((s * .25, -.02, .40)) for s in (1, -1)}; w1, w2 = math.sin(tau * t), math.sin(tau * t + 2.1)
        T = {'press': {1: (.32, -.52, .50 + .05 * w1), -1: (-.30, -.44 + .03 * w2, .34)}, 'type': {1: (.20, -.50, .34 + .05 * w1), -1: (-.20, -.50, .34 - .05 * w1)}, 'press2': {1: (.36, -.50 + .04 * w1, .62 + .04 * w2), -1: (-.34, -.18, .16)}, 'carry': {1: (.30, -.50, .32), -1: (-.30, -.50, .32)}, 'point': {1: (-.02 + .62, -.36, .40 + .06 * w1), -1: (-.38, -.12, .06 + .02 * w2)}}[job]
        for s in (1, -1): h = V3(T[s]); mid = (S[s] + h) / 2 + V3((s * .09, .03, -.07)); pipe([S[s], mid, h], [.078, .072, .066], limb, B); blob([(h.x, h.y, h.z, .098), (h.x - s * .07, h.y - .02, h.z + .045, .042), (h.x + s * .02, h.y - .075, h.z, .055)], hand, B, .012, 8)
        for s in (1, -1):
            a = rad(30) * math.sin(tau * t + (0 if s > 0 else math.pi)) if walk else 0; lift = max(0, math.cos(tau * t + (0 if s > 0 else math.pi))) * .10 if walk else 0; ft = V3((s * .125, -.30 * math.sin(a) - .0, .075 + lift)); pipe([(s * .12, 0, hip + .06), (s * .125, ft.y * .45 - .03 * (lift > 0), hip * .55 + .02), (ft.x, ft.y + .02, ft.z + .02)], [.085, .078, .075], limb, g); box((.19, .30, .13), (ft.x, ft.y - .045, ft.z - .008), shoe, .055, 6, (a * .5, 0, 0), g)
        fl = bpy.data.meshes.new('f'); fl.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)]); fl.materials.append(coat('fl', '#E9E6F6', .4)); fo = bpy.data.objects.new('f', fl); COL().link(fo); fo.is_shadow_catcher = True
        camera(sc, 180, 15, 9.0, (0, 0, .93), 15.2); bg = sky(sc); bg.inputs[0].default_value = (.90, .89, 1, 1); bg.inputs[1].default_value = .75; area(sc, 'key', (-1.6, -2.6, 5.6), (0, 0, .9), 2.2, 210, (1, .97, .94)); area(sc, 'rim', (3.6, 1.8, 2.2), (0, 0, 1), 1.4, 70, (.86, .84, 1)); area(sc, 'low', (2.5, -4, .9), (0, 0, .8), 2.0, 46, (1, .95, 1)); shoot(sc, f'{out}/{name}-{k:02d}.png')


if sys.argv[1] == 'lens': lens(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], *map(int, sys.argv[6:8]))
elif sys.argv[1] == 'crew': [crew(n, int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6], int(sys.argv[7]) if len(sys.argv) > 7 else None) for n in (CREW if sys.argv[2] == 'all' else sys.argv[2].split(','))]
