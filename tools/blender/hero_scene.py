"""The hero still life: camera, light, materials. Used by hero_render.py and the other scenes"""
import bpy, math, numpy as np, mathutils, sys, os, time
from scene import reset, mesh_obj, nodes_mat, lin
HERE = os.path.dirname(os.path.abspath(__file__))
def link(nt, a, b): nt.links.new(a, b)
def node(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items():
        if a.startswith('_'): n.inputs[a[1:].replace('_', ' ')].default_value = v
        else: setattr(n, a, v)
    return n
def concrete(name='concrete', base='#D6CEC6', dark='#A89E95', scale=1.0, bump=.5):
    m, nt, out = nodes_mat(name); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=.93); b.inputs['Specular IOR Level'].default_value = .18
    tc = node(nt, 'ShaderNodeTexCoord'); n1 = node(nt, 'ShaderNodeTexNoise', _Scale=2.2 * scale, _Detail=6., _Roughness=.62); n2 = node(nt, 'ShaderNodeTexNoise', _Scale=70. * scale, _Detail=4., _Roughness=.7); v = node(nt, 'ShaderNodeTexVoronoi', _Scale=95. * scale)
    for n in (n1, n2, v): link(nt, tc.outputs['Object'], n.inputs['Vector'])
    r = node(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .70; r.color_ramp.elements[0].color = (*lin(dark), 1); r.color_ramp.elements[1].color = (*lin(base), 1); link(nt, n1.outputs[0], r.inputs[0])
    sp = node(nt, 'ShaderNodeValToRGB'); sp.color_ramp.elements[0].position = .02; sp.color_ramp.elements[1].position = .16; sp.color_ramp.elements[0].color = (.30, .27, .25, 1); sp.color_ramp.elements[1].color = (1, 1, 1, 1); link(nt, v.outputs['Distance'], sp.inputs[0])
    g = node(nt, 'ShaderNodeValToRGB'); g.color_ramp.elements[0].position = .34; g.color_ramp.elements[1].position = .66; g.color_ramp.elements[0].color = (.62, .60, .58, 1); g.color_ramp.elements[1].color = (1.12, 1.10, 1.08, 1); link(nt, n2.outputs[0], g.inputs[0])
    m1 = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m1.inputs[0].default_value = .8; link(nt, r.outputs[0], m1.inputs[6]); link(nt, g.outputs[0], m1.inputs[7])
    m2 = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m2.inputs[0].default_value = .55; link(nt, m1.outputs[2], m2.inputs[6]); link(nt, sp.outputs[0], m2.inputs[7]); link(nt, m2.outputs[2], b.inputs['Base Color'])
    ad = node(nt, 'ShaderNodeMath', operation='ADD'); mu = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); mu.inputs[1].default_value = .6; link(nt, n2.outputs[0], ad.inputs[0]); link(nt, v.outputs['Distance'], mu.inputs[0]); link(nt, mu.outputs[0], ad.inputs[1])
    bp = node(nt, 'ShaderNodeBump', _Strength=bump, _Distance=.02 / scale); link(nt, ad.outputs[0], bp.inputs['Height']); link(nt, bp.outputs[0], b.inputs['Normal']); link(nt, b.outputs[0], out.inputs[0]); return m
def gloss(name, col, rough): m, nt, out = nodes_mat(name); b = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=rough); b.inputs['Base Color'].default_value = (*lin(col), 1); link(nt, b.outputs[0], out.inputs[0]); return m
def petal():
    m, nt, out = nodes_mat('petal'); a = node(nt, 'ShaderNodeVertexColor', layer_name='Col'); d = node(nt, 'ShaderNodeBsdfPrincipled', _Roughness=.55); d.inputs['Specular IOR Level'].default_value = .25; d.inputs['Sheen Weight'].default_value = .25; t = node(nt, 'ShaderNodeBsdfTranslucent'); mx = node(nt, 'ShaderNodeMixShader'); mx.inputs[0].default_value = .38
    link(nt, a.outputs[0], d.inputs['Base Color']); link(nt, a.outputs[0], t.inputs[0]); link(nt, d.outputs[0], mx.inputs[1]); link(nt, t.outputs[0], mx.inputs[2]); link(nt, mx.outputs[0], out.inputs[0]); return m
def tubes(name, pts, rad, mat, n=40):
    """smooth pipe through points"""
    pts = [mathutils.Vector(p) for p in pts]; cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 14; cu.resolution_u = 24; s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for b, p, r in zip(s.bezier_points, pts, rad): b.co = p; b.radius = r; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, cu); cu.materials.append(mat); bpy.context.scene.collection.objects.link(o); return o
PIECES = ['ground', 'first', 'second', 'tower', 'stair', 'slab', 'rockL', 'rockR']
def load(names=PIECES):
    con, sl, rk, bl = concrete(), concrete('slab', '#C3B8AE', '#857B73', .8, .7), concrete('rock', '#6A625C', '#3B3532', .6, .9), gloss('black', '#15110F', .34); objs = {}
    for n in names:
        z = np.load(f'{HERE}/hero/{n}.npz'); objs[n] = mesh_obj(n, z['V'], None, z['F'], None, [sl if n == 'slab' else rk if n[:4] == 'rock' else con]); objs[n].data.polygons.foreach_set('use_smooth', np.ones(len(z['F']), bool))
    tubes('archA', [(-1.9, -.55, -2.6), (-1.15, -.55, -1.25), (-.1, -.5, -.78), (.95, -.5, -1.25), (1.35, -.5, -2.6)], [.46, .42, .36, .42, .46], bl); tubes('archB', [(.9, .5, -2.7), (1.35, .3, -1.1), (2.0, .3, -.72), (2.5, .4, -1.3), (2.6, .5, -2.7)], [.36, .34, .28, .34, .36], bl); tubes('archC', [(-2.6, .6, -2.7), (-1.6, .5, -.9), (-.9, .5, -.75), (0, .5, -1.2), (.3, .5, -2.7)], [.4, .38, .3, .36, .4], bl)
    return objs
AZ, EL, DIST, TGT, FOV = 220, 10, 15.0, (.03, -.10, 1.20), 24.2   # camera: seen from the front left corner
def camera(sc, az=AZ, el=EL, dist=DIST, tgt=TGT, fov=FOV):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); place(o, az, el, dist, tgt); c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(fov); sc.collection.objects.link(o); sc.camera = o; return o
def place(o, az=AZ, el=EL, dist=DIST, tgt=TGT):
    a, b = math.radians(az), math.radians(el); d = np.array([math.sin(a) * math.cos(b), math.cos(a) * math.cos(b), math.sin(b)]); o.location = np.array(tgt) + d * dist; o.rotation_euler = mathutils.Vector(-d).to_track_quat('-Z', 'Y').to_euler()
def sunlight(sc, name='sun', ang=1.4):
    l = bpy.data.lights.new(name, 'SUN'); l.angle = math.radians(ang); o = bpy.data.objects.new(name, l); sc.collection.objects.link(o); return o
def aim(o, az, alt, e, col): a, b = math.radians(az), math.radians(alt); o.rotation_euler = mathutils.Vector((-math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), -math.sin(b))).to_track_quat('-Z', 'Y').to_euler(); o.data.energy = e; o.data.color = col
def area(sc, name, pos, look, size, e, col): l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = e; l.color = col; o = bpy.data.objects.new(name, l); o.location = pos; o.rotation_euler = (mathutils.Vector(look) - mathutils.Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
def bulb(sc, name, pos, e, col=(1, .55, .24), r=.05): l = bpy.data.lights.new(name, 'POINT'); l.energy = e; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new(name, l); o.location = pos; sc.collection.objects.link(o); return o
def sky(sc): w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; return bg
ROOMS = [(0, .1, .62), (.5, .15, 1.62), (-.3, .3, 2.52)]
def rig(sc):
    R = {'sun': sunlight(sc), 'sky': sky(sc), 'rim': area(sc, 'rim', (4.6, 4.2, 2.6), (.2, 0, 1), 2.6, 0, (1, .82, .7)), 'fill': area(sc, 'fill', (-1.5, -7.5, 3.4), (.2, 0, 1), 5, 0, (1, .9, .84)), 'rooms': [bulb(sc, f'room{i}', p, 0, r=.09) for i, p in enumerate(ROOMS)]}; return R
def day(R, az=262, alt=37, k=1.0): aim(R['sun'], az, alt, 8.5 * k, (1, .92, .83)); R['sky'].inputs[0].default_value = (.93, .84, .78, 1); R['sky'].inputs[1].default_value = .20; R['rim'].data.energy = 90; R['fill'].data.energy = 16; [setattr(b.data, 'energy', 0) for b in R['rooms']]
def night(R, k=1.0):
    """after sunset: lamps on in the rooms, a little blue left in the sky"""
    aim(R['sun'], 250, 30, .16 * k, (.55, .62, 1)); R['sky'].inputs[0].default_value = (.36, .34, .62, 1); R['sky'].inputs[1].default_value = .17 * k; R['rim'].data.energy = 40 * k; R['rim'].data.color = (.7, .6, 1); R['fill'].data.energy = 5.5 * k
    for b, e in zip(R['rooms'], (26, 26, 24)): b.data.energy = e
def hour(R, t):
    """one day over the model: 0 morning, .35 noon, .7 evening, 1 night. Returns the colours of the wall behind"""
    ip = lambda ks, vs: np.array([np.interp(t, ks, c) for c in np.array(vs, float).T]) if np.ndim(vs[0]) else float(np.interp(t, ks, vs))
    K = (0, .35, .66, .80, .90, 1); aim(R['sun'], ip(K, (268, 212, 158, 142, 136, 132)), ip(K, (33, 50, 19, 7, 3, 2)), ip(K, (8.5, 9.0, 7.2, 3.6, .5, .16)), ip(K, [(1, .92, .83), (1, .95, .89), (1, .74, .50), (1, .50, .26), (.8, .5, .5), (.55, .62, 1)]))
    R['sky'].inputs[0].default_value = (*ip(K, [(.93, .84, .78), (.93, .86, .82), (.90, .72, .66), (.72, .52, .62), (.48, .40, .62), (.36, .34, .62)]), 1); R['sky'].inputs[1].default_value = ip(K, (.20, .23, .20, .18, .16, .16)); R['rim'].data.energy = ip(K, (90, 70, 60, 50, 42, 40)); R['rim'].data.color = ip(K, [(1, .82, .7), (1, .86, .76), (1, .7, .55), (.9, .6, .7), (.75, .6, 1), (.7, .6, 1)]); R['fill'].data.energy = ip(K, (16, 18, 13, 9, 6, 5.5)); on = ip((0, .66, .78, .9, 1), (0, 0, .5, 1, 1))
    for b, e in zip(R['rooms'], (26, 26, 24)): b.data.energy = e * on
    return [tuple(ip(K, v)) for v in ([(78, 63, 53), (92, 78, 68), (84, 56, 44), (62, 38, 40), (34, 24, 34), (22, 17, 26)], [(139, 117, 102), (156, 138, 124), (166, 112, 82), (128, 74, 62), (64, 44, 54), (44, 33, 44)], [(205, 186, 170), (218, 204, 190), (232, 180, 136), (206, 128, 92), (112, 78, 80), (84, 62, 66)])]
def figure(name, pos, turn, mat, h=.33, arm=0.0):
    """one of the little people from an architect's model box"""
    from geo import Part, lathe, ball, tube
    from geo import PLAIN
    p = Part(name); c = (lin('#EFEAE4'), PLAIN); s = h / 1.75; lathe(p, 0, 0, .78 * s, [(.10 * s, 0), (.155 * s, .06 * s), (.15 * s, .25 * s), (.185 * s, .52 * s), (.12 * s, .62 * s), (.05 * s, .67 * s), (0, .68 * s)], c, 14); ball(p, 0, 0, 1.60 * s, .115 * s, c, 14, 10)
    for q in (-1, 1): tube(p, [(q * .075 * s, 0, .86 * s), (q * .085 * s, .02 * s * q, .45 * s), (q * .09 * s, .07 * s * q, .02 * s)], [.075 * s, .06 * s, .05 * s], c, 8); tube(p, [(q * .17 * s, 0, 1.36 * s), (q * .24 * s, -.03 * s, 1.08 * s), (q * (.20 + arm) * s, -(.12 + arm) * s, (.88 + arm * 1.6) * s)], [.055 * s, .045 * s, .035 * s], c, 8)
    V, N, C, Mi, S, F, K, _ = p.arrays(); o = mesh_obj(name, V, N, F, C, [mat]); o.location = pos; o.rotation_euler = (0, 0, turn); return o
def people(mat): return [figure('p0', (-.50, -1.10, .56), .3, mat), figure('p1', (-.86, -.80, 1.05), -.5, mat, arm=.25), figure('p2', (.92, -.22, 2.07), 2.4, mat), figure('p3', (.62, -1.28, .0), 1.2, mat), figure('p4', (.79, -1.36, .0), -2.2, mat, h=.24)]
def setup(w, h, spp):
    sc = reset(); sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = spp; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.view_settings.view_transform = 'AgX'
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    return sc
def shoot(sc, path): sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print('rendered', path, round(time.time() - t, 1), 's', flush=True)
def backdrop(path, out, top=(78, 63, 53), mid=(139, 117, 102), low=(205, 186, 170), glow=(.86, .80)):
    """the studio wall behind the model: dark brown at the upper left, pale at the lower right"""
    from PIL import Image
    im = np.asarray(Image.open(path).convert('RGBA'), np.float32) / 255; h, w = im.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); u, v = x / w, y / h
    t = np.clip(.10 + .55 * u + .48 * v, 0, 1); t = np.clip(t - .16 * np.exp(-((u - .1) ** 2 + (v - .75) ** 2) / .05), 0, 1); s = t * t * (3 - 2 * t); a, b, c = [np.array(q, np.float32) / 255 for q in (top, mid, low)]
    bg = np.where(s[..., None] < .5, a + (b - a) * s[..., None] * 2, b + (c - b) * (s[..., None] * 2 - 1)); bg += np.random.default_rng(1).normal(0, .006, bg.shape); al = im[..., 3:]; o = im[..., :3] * al + bg * (1 - al); Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype('uint8')).save(out)
