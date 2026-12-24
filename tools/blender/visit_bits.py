"""visit_bits.py <timber|concrete|mitt> <width> <samples> <out.png>
The hero's house as a small model in two ways of building, and the mascot's hand that holds the folding panel"""
import sys, os; what, W, SPP, OUT = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
sys.argv = ['x', 'none']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_scene import *
import mascot as T
if what in ('timber', 'concrete'):
    sc = setup(W, W, SPP); objs = load(('ground', 'first', 'second', 'tower', 'stair')); [setattr(o, 'hide_render', True) for o in sc.collection.objects if o.name.startswith('arch')]
    if what == 'timber':
        m = T.grain('timber', '#D9A263', '#A8703A', 'Z', 1.5, .5); w = T.coat('white', '#F3EEE6', .6, 0)
        for n, o in objs.items(): o.data.materials.clear(); o.data.materials.append(w if n in ('stair', 'second') else m)
    camera(sc, 205, 15, 15, (.05, 0, 1.45), 15.5); bg = sky(sc); bg.inputs[0].default_value = (.80, .88, 1, 1); bg.inputs[1].default_value = .7; aim(sunlight(sc, 'sun', 4), 250, 42, 4.6, (1, .95, .88)); area(sc, 'rim', (4, 3, 3), (0, 0, 1), 2, 140, (.8, .88, 1)); shoot(sc, OUT)
else:
    # the panel is a sheet standing in the picture that hides what is behind it: the hand comes from below, fingers behind, thumb in front
    sc = setup(W, W, SPP); M = T.paints(); hold = T.box((3, .05, 3), (1.5, 0, 1.12), M['skin'], .02); hold.is_holdout = True
    chain = lambda p, q, r0, r1, n=9: [tuple(p[i] + (q[i] - p[i]) * k / (n - 1) for i in range(3)) + (r0 + (r1 - r0) * k / (n - 1),) for k in range(n)]
    T.blob(chain((-.20, .10, -.44), (-.17, .10, .22), .27, .30) + chain((-.17, .12, .22), (.10, .16, .40), .28, .24, 5), M['skin'], None, .022, 14)
    T.blob(chain((-.30, -.06, -.26), (-.16, -.19, .02), .165, .165, 6) + chain((-.16, -.19, .02), (.17, -.22, .30), .165, .150, 9), M['skin'], None, .02, 12)
    T.pipe([(-.20, .10, -.62), (-.27, .11, -.95), (-.40, .12, -1.5)], [.27, .30, .33], M['coat']); T.pipe([(-.20, .10, -.56), (-.215, .10, -.70)], [.295, .305], M['scarf'])
    c = camera(sc, 180, 0, 14, (-.18, 0, -.42), 9.2); bg = sky(sc); bg.inputs[0].default_value = (.90, .93, 1, 1); bg.inputs[1].default_value = .7; aim(sunlight(sc, 'sun', 5), 205, 48, 3.6, (1, .95, .88)); area(sc, 'rim', (-3, 2, 1), (0, 0, -.3), 1.6, 90, (.75, .86, 1)); area(sc, 'soft', (1, -4, 1), (0, 0, -.2), 2, 50, (1, .93, .88)); shoot(sc, OUT)
