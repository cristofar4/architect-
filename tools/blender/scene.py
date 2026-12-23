import bpy, math, sys, time, json
import numpy as np
from geo import *
import house as H

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 3; sc.cycles.transparent_max_bounces = 8
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    return sc

def mesh_obj(name, V, N, F, C=None, mats=None, midx=None, sc=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel())
    me.loops.add(len(F) * 3); me.loops.foreach_set('vertex_index', np.asarray(F, np.int32).ravel()); me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start', np.arange(0, len(F) * 3, 3, dtype=np.int32))
    me.update(calc_edges=True)
    if N is not None:
        me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.normals_split_custom_set_from_vertices([tuple(n) for n in N])
    if C is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[C, np.ones(len(C))].astype(np.float32).ravel())
    for m in mats or []: me.materials.append(m)
    if midx is not None: me.polygons.foreach_set('material_index', np.asarray(midx, np.int32))
    o = bpy.data.objects.new(name, me); (sc or bpy.context.scene).collection.objects.link(o); return o

def nodes_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); return m, nt, out

def mat_opaque():
    m, nt, out = nodes_mat('opaque'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    nt.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .62; b.inputs['Specular IOR Level'].default_value = .3
    nt.links.new(b.outputs[0], out.inputs[0]); return m
def mat_glass(tint=(.62, .55, 1)):
    m, nt, out = nodes_mat('glass'); t = nt.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (*[1 - (1 - c) * .22 for c in tint], 1); g = nt.nodes.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = .04
    f = nt.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.35; mx = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(f.outputs[0], mx.inputs[0]); nt.links.new(t.outputs[0], mx.inputs[1]); nt.links.new(g.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); return m
def mat_water():
    m, nt, out = nodes_mat('water'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*lin('#463C93'), 1); b.inputs['Roughness'].default_value = .06; nt.links.new(b.outputs[0], out.inputs[0]); return m
def mat_lamp(power):
    m, nt, out = nodes_mat('lamp'); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (1, .62, .28, 1); e.inputs[1].default_value = power; nt.links.new(e.outputs[0], out.inputs[0]); return m
def mat_leaf():
    m, nt, out = nodes_mat('leaf'); a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; d = nt.nodes.new('ShaderNodeBsdfDiffuse'); t = nt.nodes.new('ShaderNodeBsdfTranslucent'); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .35
    for q in (d, t): nt.links.new(a.outputs['Color'], q.inputs[0])
    nt.links.new(d.outputs[0], mx.inputs[1]); nt.links.new(t.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); return m

LEAF = [lin(h) for h in ('#FF5B38', '#FF7746', '#F2452F', '#FF9A5C', '#FFB48A', '#E93A34')]
def leaf_mesh(L):
    V, N, C, F = [], [], [], []
    shape = np.array([(0, -.5, 0), (.34, -.05, .06), (0, .62, 0), (-.34, -.05, .06), (0, 0, -.05)])
    for l in L:
        c, n, a, s, k = l[:3], l[3:6], l[6], l[7], l[8]; u = np.cross(n, [.3, .2, .93]); u /= np.linalg.norm(u) + 1e-9; v = np.cross(n, u); u, v = u * math.cos(a) + v * math.sin(a), v * math.cos(a) - u * math.sin(a); b = len(V)
        for q in shape * s * 1.25: V.append(c + u * q[0] + v * q[1] + n * q[2]); N.append(n)
        F += [[b, b + 1, b + 4], [b + 1, b + 2, b + 4], [b + 2, b + 3, b + 4], [b + 3, b, b + 4]]; C += [LEAF[min(5, int(k * k * 6))]] * 5
    return np.array(V), np.array(N), np.array(F), np.array(C)

def build(offsets=None, hide=(), lamp=0.0, leaves=True):
    P, L = H.build_all(); offsets = offsets or {}; mo, mg, mw, ml, mlf = mat_opaque(), mat_glass(), mat_water(), mat_lamp(max(lamp, .9)), mat_leaf(); objs = {}
    for k, p in P.items():
        base = k.replace('_glass', '')
        if not p.F or base in hide: continue
        V, N, C, Mi, S, F, K, _ = p.arrays(); V = V + [0, 0, offsets.get(base, 0)]
        if k.endswith('_glass'): objs[k] = mesh_obj(k, V, N, F, C, [mg]); continue
        fm = Mi[F[:, 0]]; idx = np.where(fm == LAMP, 1, np.where(fm == WATER, 2, 0)); objs[k] = mesh_obj(k, V, N, F, C, [mo, ml, mw], idx)
    if leaves and 'tree' not in hide: V, N, F, C = leaf_mesh(L); objs['leaves'] = mesh_obj('leaves', V, N, F, C, [mlf])
    return objs, P, L

def world(sc, top=(.80, .83, 1.0), horizon=(.95, .90, .95), k=.9):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); s = nt.nodes.new('ShaderNodeSeparateXYZ'); r = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], s.inputs[0]); nt.links.new(s.outputs['Z'], r.inputs[0]); r.color_ramp.elements[0].color = (*horizon, 1); r.color_ramp.elements[1].color = (*top, 1); nt.links.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = k
def sun(sc, az, alt, e, col=(1, .93, .84), ang=1.2):
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.color = col; l.angle = math.radians(ang); o = bpy.data.objects.new('sun', l); a, b = math.radians(az), math.radians(alt)
    d = np.array([math.sin(a) * math.cos(b), math.cos(a) * math.cos(b), math.sin(b)]); import mathutils; o.rotation_euler = mathutils.Vector(-d).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
def camera(sc, target, dist, az, el, fov=20, ortho=None):
    import mathutils; c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); a, b = math.radians(az), math.radians(el)
    d = np.array([math.sin(a) * math.cos(b), math.cos(a) * math.cos(b), math.sin(b)]); o.location = np.array(target) + d * dist; o.rotation_euler = mathutils.Vector(-d).to_track_quat('-Z', 'Y').to_euler(); c.angle = math.radians(fov); c.clip_end = 500; sc.collection.objects.link(o); sc.camera = o
def floor(z=-2.45, col='#DCD9E6'):
    m, nt, out = nodes_mat('floor'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*lin(col), 1); nt.links.new(d.outputs[0], out.inputs[0]); s = 300; mesh_obj('floor', [(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)], None, [[0, 1, 2], [0, 2, 3]], None, [m])
def render(sc, path, w, h, spp, exposure=0, look='AgX - Medium High Contrast', vt='AgX'):
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = spp; sc.view_settings.view_transform = vt
    try: sc.view_settings.look = look
    except Exception: pass
    sc.view_settings.exposure = exposure; sc.render.filepath = path; sc.render.image_settings.file_format = 'PNG' if path.endswith('png') else 'JPEG'; t = time.time(); bpy.ops.render.render(write_still=True); print('rendered', path, round(time.time() - t, 1), 's')
