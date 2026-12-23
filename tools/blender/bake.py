"""bake.py <res> <spp> <layer>   layer: day (assembled, sky) | open (each storey on its own, sky) | lamp (assembled, lamps)"""
import sys, os, pickle, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene import *
import pyoidn
PO = '--probes' in sys.argv; sys.argv = [a for a in sys.argv if a != '--probes']
res, spp, layer = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
D = pickle.load(open(f'atlas_{res}.pkl', 'rb')); sc = reset(); PAL = D['pal']; t0 = time.time()
sc.cycles.samples = spp; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.use_adaptive_sampling = False
opaque, glass = mat_opaque(), mat_glass(); dark = mat_lamp(.6)
RES = dict(roof=min(res, 1024)) if layer == 'day' else {k: min(res, 1024) for k in D['parts']}

def tint(m, img):      # every baked material needs the target image as its active node
    n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
obj, probe, img, pimg = {}, {}, {}, {}
for k, d in D['parts'].items():
    if 'map' in d:
        q = d['map']; r = RES.get(k, res); img[k] = bpy.data.images.new(k, r, r, float_buffer=True, alpha=False); m = opaque.copy(); tint(m, img[k])
        o = mesh_obj(k + '_map', q['V'], q['N'], q['F'], PAL[q['pi']][:, :3], [m]); uv = o.data.uv_layers.new(name='lm'); uv.data.foreach_set('uv', q['uv'][q['F'].ravel()].astype(np.float32).ravel()); obj[k] = o
    q = d['rest']; mesh_obj(k + '_rest', q['V'], q['N'], q['F'], PAL[q['pi']][:, :3], [opaque])
    # light probes: every vertex samples a hair above the surface, pulled towards the middle of its faces
    V, N, F = q['V'], q['N'], q['F']; c = V[F].mean(1); acc = np.zeros_like(V); cnt = np.zeros(len(V))
    for i in range(3): np.add.at(acc, F[:, i], c); np.add.at(cnt, F[:, i], 1)
    pull = acc / np.maximum(cnt, 1)[:, None] - V; L = np.linalg.norm(pull, axis=1, keepdims=True); pull *= np.minimum(1, .1 / np.maximum(L, 1e-6)) * .6
    along = (pull * N).sum(1, keepdims=True); pull = pull - N * along + N * np.maximum(along, 0)   # never sink below a convex corner
    p0 = V + pull + N * .012; u = np.cross(N, [.31, .52, .79]); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(N, u); e = .004
    pv = np.stack([p0 - u * e - w * e, p0 + u * e * 2 - w * e, p0 - u * e + w * e * 2], 1).reshape(-1, 3); n = len(p0); W = int(math.ceil(n ** .5))
    pf = np.arange(n * 3).reshape(-1, 3); i = np.arange(n); x, y = i % W, i // W; puv = np.stack([np.stack([x + .05, y + .05], 1), np.stack([x + 1.4, y + .05], 1), np.stack([x + .05, y + 1.4], 1)], 1).reshape(-1, 2) / W
    im = bpy.data.images.new(k + '_p', W, W, float_buffer=True, alpha=False); m = opaque.copy(); tint(m, im); o = mesh_obj(k + '_probe', pv, np.repeat(N, 3, 0), pf, np.full((len(pv), 3), .8), [m])
    uv = o.data.uv_layers.new(name='lm'); uv.data.foreach_set('uv', puv[pf.ravel()].astype(np.float32).ravel()); pimg[k] = (im, n)
    for f in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_shadow', 'visible_volume_scatter'): setattr(o, f, False)
    probe[k] = o
for k, q in D['glass'].items(): mesh_obj(k, q['V'], q['N'], q['F'], None, [glass])
V, N, F, C = leaf_mesh(D['leaves']); mesh_obj('tree_leaves', V, N, F, C, [mat_leaf()]); floor()
def part_of(o): return o.name.split('_')[0]
def show(names):
    for o in sc.objects:
        if o.type == 'MESH' and o.name != 'floor': o.hide_render = part_of(o) not in names

if layer == 'lamp':
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
    # ceiling glow per room, plus every lamp in the model, plus uplights around the tree
    rooms = [(-4.9, -3.6, 2.5, 26), (-4.6, 2.9, 2.5, 13), (1.6, 4.9, 2.5, 22), (5.8, 3.2, 2.5, 17), (-5.0, -3.0, 5.6, 21), (-4.4, 2.9, 5.6, 12), (1.6, 4.9, 5.6, 21), (6.4, 4.6, 5.6, 17), (-5.9, -1.0, 8.7, 19), (-6.2, 3.2, 8.7, 10), (-3.0, 3.6, 8.7, 6), (.7, 5.0, 8.7, 15)]
    def lamp(p, e, r): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o)
    for x, y, z, e in rooms: lamp((x, y, z), e * 2.6, .32)
    for part, p, e in D['lamps']: lamp(p, e * 26, .1)
    for a in (30, 150, 270): lamp((3.2 + 1.15 * math.cos(math.radians(a)), -3.2 + 1.15 * math.sin(math.radians(a)), .42), 22, .06)
    for a in (-92, -66, -40, -14, 4): lamp((3.2 + 7.35 * math.cos(math.radians(a)), -3.2 + 7.35 * math.sin(math.radians(a)), .34), 7, .2)
    for a in range(0, 360, 30): lamp((.7 + 13.6 * math.cos(math.radians(a)), -.9 + 13.6 * math.sin(math.radians(a)), .2 if 60 < a < 210 else -.9), 2.2, .1)
else: world(sc, (1, 1, 1), (.86, .86, .86), 1.0)

def run(names, vis):
    show(vis); vl = bpy.context.view_layer; out = {}
    sc.render.bake.use_pass_direct = sc.render.bake.use_pass_indirect = True; sc.render.bake.use_pass_color = False; sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'
    a = [obj[n] for n in names if n in obj]
    for target, objs, mg in (('map', a, 6), ('probe', [probe[n] for n in names], 0)):
        if not objs or (PO and target == 'map'): continue
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; vl.objects.active = objs[0]; sc.cycles.samples = spp if target == 'map' else spp * 4; sc.render.bake.margin = mg
        t = time.time(); bpy.ops.object.bake(type='DIFFUSE', target='IMAGE_TEXTURES', use_clear=True, margin=mg); print(' ', target, len(objs), 'objects', round(time.time() - t, 1), 's', flush=True)
    for n in names:
        if n in img and not PO:
            r = img[n].size[0]; b = np.empty(r * r * 4, np.float32); img[n].pixels.foreach_get(b); out[n + '_img'] = b.reshape(r, r, 4)[..., :3].copy()
        im, cnt = pimg[n]; r = im.size[0]; b = np.empty(r * r * 4, np.float32); im.pixels.foreach_get(b); out[n + '_vtx'] = b.reshape(-1, 4)[:cnt, :3].copy()
    return out
ALL = ['site', 'ground', 'first', 'second', 'roof', 'tree']; got = {}
if layer in ('day', 'lamp'): got.update(run([n for n in ALL if not only or n in only], ALL))
else:
    for names, vis in ((['site', 'ground', 'tree'], ['site', 'ground', 'tree']), (['first'], ['first']), (['second'], ['second'])):
        names = [n for n in names if not only or n in only]
        if names: got.update(run(names, vis))
np.savez_compressed(f'bake_{res}_{layer}{"_" + "-".join(only) if only else ""}{"_probes" if PO else ""}.npz', **got); print('done', layer, round(time.time() - t0, 1), 's')
for k, v in got.items(): print(k, v.shape, 'mean', v.mean().round(3), 'p99', np.percentile(v, 99).round(3), 'max', v.max().round(2))
