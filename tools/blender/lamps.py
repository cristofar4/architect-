"""lamps.py <outdir> <dome|cone|globe>: a pendant lamp, on and off, with a transparent background"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scene import *; from geo import Part, lathe, cyl, ball, lin, PLAIN, LAMP
out, name = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); BR = (lin('#E0A93F'), PLAIN); W = (lin('#FFF3E2'), PLAIN); GL = (lin('#FFE2B8'), LAMP)
arc = lambda r, h, a0, a1, n, ox=0, oz=0: [(ox + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), oz + h * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def dome(p, col): lathe(p, 0, 0, 0, arc(.5, .47, 0, 84, 30) + [(.05, .485), (0, .485)], col, 96, hard=70); lathe(p, 0, 0, 0, [(0, .45)] + arc(.482, .452, 88, 0, 30) + [(.5, 0)], W, 96, hard=70); ball(p, 0, 0, .13, .105, GL, 32, 20); cyl(p, 0, 0, .22, .045, .2, BR, 24)
def cone(p, col): prof = [(.56, 0), (.562, .012), (.556, .03)] + [(.556 - .47 * (t ** .72), .03 + .33 * t ** 1.25) for t in [i / 22 for i in range(1, 23)]]; lathe(p, 0, 0, 0, prof + [(.08, .44), (.074, .458), (.055, .466), (0, .466)], col, 96, hard=50); lathe(p, 0, 0, 0, [(0, .40), (.07, .39)] + [(a - .012, b - .012) for a, b in reversed(prof[3:])] + [(.548, .012), (.56, 0)], W, 96, hard=50); ball(p, 0, 0, .10, .10, GL, 32, 20); cyl(p, 0, 0, .18, .04, .2, BR, 24)
def globe(p, col): ball(p, 0, 0, .33, .36, GL, 72, 48); lathe(p, 0, 0, .6, [(.17, 0), (.172, .02), (.15, .07), (.10, .11), (.05, .13), (0, .13)], BR, 56, hard=60); lathe(p, 0, 0, .29, [(.361, 0), (.374, .008), (.378, .024), (.374, .04), (.361, .048)], BR, 96, hard=70)
fn, col = {'dome': (dome, '#FF4F2B'), 'cone': (cone, '#7E5BD6'), 'globe': (globe, '#FFFFFF')}[name]
for on in (1, 0):
    sc = reset(); p = Part('l'); fn(p, (lin(col), PLAIN)); cyl(p, 0, 0, .46 if name != 'globe' else .72, .03, .09, BR, 24); V, N, C, Mi, S, F, K, _ = p.arrays(); mo = mat_opaque(); b0 = [n for n in mo.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b0.inputs['Roughness'].default_value = .3
    ml = mat_lamp(1); nt = ml.node_tree; o = [n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'][0]; e = [n for n in nt.nodes if n.type == 'EMISSION'][0]
    if on:
        lw = nt.nodes.new('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (1, .80, .46, 1); r.color_ramp.elements[1].color = (1, .40, .12, 1); nt.links.new(lw.outputs['Facing'], r.inputs[0]); nt.links.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1.12 if name == 'globe' else 13
    else: b = nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (.70, .64, .72, 1); b.inputs['Roughness'].default_value = .16; nt.links.new(b.outputs[0], o.inputs[0])
    mesh_obj('l', V, N, F, C, [mo, ml], np.where(Mi[F[:, 0]] == LAMP, 1, 0)); world(sc, (.80, .76, 1), (.62, .50, .74), .62); sun(sc, 128, 42, 1.5, (1, .93, .96), 9); camera(sc, (0, 0, .30), 9, 180, -17, 8.4); sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.use_denoising = True
    render(sc, f'{out}/{name}-{"on" if on else "off"}.png', 512, 512, 48)
