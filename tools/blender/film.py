"""film.py <size> <spp> <frames total> <from> <to> <outdir>: Gable at the drawing table, seen through a fisheye peephole"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene import *; import house as H, gable, mathutils
from geo import Part, cbox, tube, ball, cyl, lathe, lin, PLAIN, LAMP, Xf
size, spp, NF, f0, f1, out = *map(int, sys.argv[1:6]), sys.argv[6]; STEP = int(sys.argv[7]) if len(sys.argv) > 7 else 1; os.makedirs(out, exist_ok=True)
sc = reset(); mh = H.mini_house; H.mini_house = lambda p, x, y, z, s: mh(p, 4.62, 4.62, z, .034)
objs, P, L = build(lamp=2.0, hide=('roof',)); Z1 = 3.1; T = Z1 + .8
mo, ml, eye = mat_opaque(), mat_lamp(3.0), mat_lamp(2.1); [n for n in eye.node_tree.nodes if n.type == 'EMISSION'][0].inputs[0].default_value = (1, .47, .13, 1)
def obj(p, extra=None):
    V, N, C, Mi, S, F, K, _ = p.arrays(); return mesh_obj(p.name, V, N, F, C, [mo, extra or ml], np.where(Mi[F[:, 0]] == LAMP, 1, 0))
# drawing on the table: the plan of the house
w = (lin('#F6F3FA'), PLAIN); ink = (lin('#3A2F74'), PLAIN); cor = (lin('#FF6A45'), PLAIN); d = Part('sheet'); cx, cy = 3.27, 4.24
cbox(d, cx, cy, T, 1.05, .74, .004, w, .001); cbox(d, cx - .95, cy + .1, T, .6, .5, .003, (lin('#CFC6EE'), PLAIN), .001, Xf(0, 0, 0, 0)); zt = T + .0055
q = .24; r = .2; a = np.linspace(np.pi, np.pi / 2, 16); arc = [(cx + q + r * math.cos(t), cy - q + r * math.sin(t), zt) for t in a]
line = [(cx + q - r, cy - q, zt), (cx - q, cy - q, zt), (cx - q, cy + q, zt), (cx + q, cy + q, zt), (cx + q, cy - q + r, zt)]
tube(d, line, [.0055] * len(line), ink, 5); tube(d, arc, [.0055] * len(arc), ink, 5); cyl(d, cx + q - .05, cy - q + .05, zt - .001, .045, .003, cor, 20)
for i in range(5): tube(d, [(cx - q + .03, cy - q + .1 + i * .07, zt), (cx - .02 - .02 * i, cy - q + .1 + i * .07, zt)], [.0022] * 2, ink, 4)
cyl(d, 2.42, 4.05, T, .05, .1, cor, 18); cyl(d, 2.42, 4.05, T + .085, .044, .016, (lin('#3a2030'), PLAIN), 16)
for i, c in enumerate(('#FF6A45', '#6A5BC4', '#FFB73A', '#F6F3FA')): cbox(d, 3.98 + .012 * i, 4.02, T + i * .034, .34, .24, .032, (lin(c), PLAIN), .004)
lathe(d, 4.12, 4.02, T + .137, [(0, 0), (.07, 0), (.07, .012), (.012, .02), (.012, .2), (0, .2)], (lin('#D9A441'), PLAIN), 16); lathe(d, 4.12, 4.02, T + .33, [(0, 0), (.13, 0), (.095, .16), (0, .16)], (lin('#FFE2B8'), LAMP), 20, hard=30)
obj(d)
gable.ARM = 1.7; G = gable.build(); g = {k: obj(p, eye if k == 'head' else None) for k, p in G.items()}; root = np.array([3.28, 3.62, Z1 + .44]); J = {k: root + np.array(v) for k, v in gable.JOINTS.items()}
hand = Part('drawpencil'); cyl(hand, 0, 0, 0, .02, .27, gable.M['pencil'], 6); lathe(hand, 0, 0, -.055, [(0, 0), (.02, .055)], gable.M['wood'], 6); cyl(hand, 0, 0, .27, .021, .03, gable.M['scarf'], 8); hp = obj(hand)
puffs = []
for i in range(4):
    b = Part(f'puff{i}'); ball(b, 0, 0, 0, .075, (lin('#EDE6FF'), PLAIN), 16, 10); puffs.append(obj(b))
world(sc, (.05, .035, .16), (.16, .09, .30), 1.0)
def light(p, e, col=(1, .68, .4), r=.12): l = bpy.data.lights.new('l', 'POINT'); l.energy = e; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; sc.collection.objects.link(o)
light((4.12, 4.02, T + .42), 11); light((1.6, 5.3, Z1 + 2.2), 26, (1, .78, .56), .4); light((5.6, 5.0, Z1 + 2.3), 26, (1, .74, .5), .4); light((3.2, 4.9, Z1 + 2.45), 12, (.72, .66, 1), .5)
for an in (30, 150, 270): light((3.2 + 1.2 * math.cos(math.radians(an)), -3.2 + 1.2 * math.sin(math.radians(an)), .45), 190, (1, .55, .3))
light((3.2, -3.2, 5.6), 160, (1, .5, .3), .6); light((-5, -3, Z1 + 2.3), 90); light((-4, 3, Z1 + 2.3), 60)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'PANO'
try: cam.panorama_type = 'FISHEYE_EQUIDISTANT'; cam.fisheye_fov = math.radians(168)
except AttributeError: cam.cycles.panorama_type = 'FISHEYE_EQUIDISTANT'; cam.cycles.fisheye_fov = math.radians(168)
sc.render.use_persistent_data = True; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - High Contrast'
except Exception: pass
sc.view_settings.exposure = .35; sc.render.resolution_x = sc.render.resolution_y = size; sc.render.image_settings.file_format = 'PNG'; tau = 2 * math.pi
ease = lambda x: max(0, min(1, x)) ** 2 * (3 - 2 * max(0, min(1, x)))
E = lambda *a: mathutils.Euler(a, 'XYZ')
em = [n for n in eye.node_tree.nodes if n.type == 'EMISSION'][0]
for f in range(f0, f1, STEP):
    t = f / NF; look = ease((t - .56) / .1) * (1 - ease((t - .9) / .1)); beat = max(0, math.sin(tau * 6 * t)) ** 1.5; sway = math.sin(tau * 2 * t)
    for k, o in g.items(): o.location = J[k]
    dip = -.012 * beat; 
    for k in ('head', 'body', 'armL', 'armR'): g[k].location.z += dip
    g['head'].rotation_euler = E(-.30 * (1 - look) - .10 * beat + .10 * look, .055 * sway * (1 - look) + .16 * look, .10 * sway * (1 - look)); g['body'].rotation_euler = E(-.06, .02 * sway, .04 * sway)
    ph = tau * 4 * t; ang = math.pi * (.75 + .25 * math.sin(ph)); lift = .05 * look; tip = mathutils.Vector((cx + q + r * math.cos(ang), cy - q + r * math.sin(ang), T + .008 + lift)); u = mathutils.Vector((.22, -.42, .88)).normalized()
    hp.location = tip + u * .055; hp.rotation_euler = u.to_track_quat('Z', 'Y').to_euler(); hR = tip + u * .2; hL = mathutils.Vector((cx - .30, cy - .27 + .004 * beat, T + .05))
    for k, h in (('armR', hR), ('armL', hL)):
        S = mathutils.Vector(g[k].location); v = h - S; tipv = mathutils.Vector(((.046 if k == 'armR' else -.046), .05, -.25 * gable.ARM - .04)); g[k].rotation_euler = tipv.rotation_difference(v).to_euler(); z = v.length / tipv.length; g[k].scale = (1, 1, z)
    pr = E(*g['head'].rotation_euler).to_matrix(); g['pencil'].location = mathutils.Vector(g['head'].location) + pr @ mathutils.Vector((.37, -.16, .16)); g['pencil'].rotation_euler = (pr @ E(.35, 0, 0).to_matrix()).to_euler()
    blink = 1 if any(abs(f / NF - q) < .0183 for q in (.30, .735, .765)) else 0; em.inputs[1].default_value = .06 if blink else 2.1
    top = mathutils.Vector(g['head'].location) + pr @ mathutils.Vector((.17, -.12, .98))
    for i, o in enumerate(puffs): u = (t * 2 + i / 4) % 1; o.location = top + mathutils.Vector((.09 * math.sin(u * 4 + i), .02, .04 + .62 * u)); s = .35 + 1.15 * u; s *= max(.001, min(1, u * 8) * (1 - ease((u - .55) / .45))); o.scale = (s, s, s)
    c = mathutils.Vector((3.30, 4.63, Z1 + 1.66)); co.location = c; tgt = mathutils.Vector((3.27, 3.62, Z1 + 1.36)); co.rotation_euler = (tgt - c).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'{out}/{f:03d}.png'; t0 = time.time(); bpy.ops.render.render(write_still=True); print('frame', f, round(time.time() - t0, 1), 's', flush=True)
