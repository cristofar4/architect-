"""Gable: head is a house, eyes are its windows. Faces +y. Pieces are modelled around their own joint so they can move."""
import math, numpy as np
from geo import *
COL = dict(wall='#F4F0F7', roof='#FF6A45', under='#E9552F', coat='#6A5BC4', coat2='#54479F', shoe='#2A2340', phone='#3A2F74', pad='#FFB48A', pencil='#FFB73A', wood='#E9C79C', lead='#2A2340', frame='#2A2340', skin='#F4F0F7', scarf='#FFB48A', blush='#FFC9B6')
M = {k: (lin(v), PLAIN) for k, v in COL.items()}; M['eye'] = (lin('#FFC26B'), LAMP)
def quadf(p, a, b, c, d, m):
    a, b, c, d = map(np.array, (a, b, c, d)); n = np.cross(b - a, c - a); n = n / np.linalg.norm(n); p.add([a, b, c, d], [n] * 4, [[0, 1, 2], [0, 2, 3]], m)
ARM = 1.0
def build():
    P = {}
    h = P['head'] = Part('head')                      # origin: neck
    w, d, z0, zw, zr = .33, .29, .02, .44, .78
    cbox(h, 0, 0, z0, w * 2, d * 2, zw - z0, M['wall'], .035, bottom=True)
    for s in (1, -1):                                  # gable ends
        y = s * (d - .004); t = [(-w, y, zw - .01), (w, y, zw - .01), (0, y, zr - .03)]; t = t if s < 0 else t[::-1]; h.add(t, [(0, s, 0)] * 3, [[0, 1, 2]], M['wall'])
    ov, oy, th = .085, .075, .06; run = w + ov; slope = (zr - zw) / w; ze = zw - ov * slope
    for s in (1, -1):                                  # two roof planes with thickness
        a = np.array([0, 0, zr]); e = np.array([s * run, 0, ze]); n = np.array([s * (zr - ze), 0, run]); n /= np.linalg.norm(n); Y = d + oy
        A, B = a + n * th, e + n * th; f = lambda p, y: np.array([p[0], y, p[2]])
        A = np.array([0, 0, zr + th / n[2]])
        q = [f(A, -Y), f(B, -Y), f(B, Y), f(A, Y)]; q = q if s > 0 else q[::-1]; quadf(h, *q, M['roof'])
        q = [f(a, -Y), f(a, Y), f(e, Y), f(e, -Y)]; q = q if s > 0 else q[::-1]; quadf(h, *q, M['under'])
        q = [f(e, -Y), f(e, Y), f(B, Y), f(B, -Y)]; q = q if s > 0 else q[::-1]; quadf(h, *q, M['under'])
        for yy, k in ((Y, 1), (-Y, -1)):
            q = [f(a, yy), f(A, yy), f(B, yy), f(e, yy)]; q = q if s * k > 0 else q[::-1]; quadf(h, *q, M['under'])
    cbox(h, .17, -.12, zr - .16, .13, .13, .27, M['wall'], .02); cbox(h, .17, -.12, zr + .1, .17, .17, .045, M['frame'], .012, bottom=True)
    for s in (1, -1):                                  # window eyes, lit from inside
        cbox(h, s * .135, d + .004, .19, .155, .03, .19, M['frame'], .03, bottom=True); cbox(h, s * .135, d + .012, .207, .121, .03, .156, M['eye'], .025, bottom=True)
        cbox(h, s * .135, d + .022, .28, .121, .016, .012, M['frame'], .003, bottom=True); cbox(h, s * .135, d + .022, .207, .012, .016, .156, M['frame'], .003, bottom=True)
        cyl_h(h, s * (w + .005), 0, .24, s, M)
    cbox(h, 0, d + .002, .085, .13, .02, .035, M['frame'], .015, bottom=True)   # small letterbox mouth
    tube(h, [(-(w + .06), 0, .3), (-(w + .105), -.02, .46), (-(w - .02), -.03, .74), (-.12, -.03, .93), (.12, -.03, .93), (w - .02, -.03, .74), (w + .105, -.02, .46), (w + .06, 0, .3)], [.03] * 8, M['phone'], 8)
    b = P['body'] = Part('body')                      # origin: hips
    lathe(b, 0, 0, 0, [(0, 0), (.2, 0), (.27, .05), (.265, .16), (.225, .36), (.15, .5), (.1, .53), (0, .53)], M['coat'], 22, hard=50)
    lathe(b, 0, 0, .43, [(.12, 0), (.175, .0), (.195, .05), (.17, .1), (.1, .1)], M['scarf'], 20, hard=60)
    for i in range(3): ball(b, 0, .262 - i * .018, .13 + i * .1, .018, M['scarf'], 8, 5)
    for n, s in (('armL', -1), ('armR', 1)):
        a = P[n] = Part(n); tube(a, [(0, 0, 0), (s * .035, .01, -.12 * ARM), (s * .045, .04, -.25 * ARM)], [.056] * 3, M['coat2'], 10); ball(a, s * .046, .05, -.25 * ARM - .04, .066, M['skin'], 12, 8)
    for n in ('legL', 'legR'):
        l = P[n] = Part(n); cyl(l, 0, 0, -.24, .062, .26, M['coat2'], 12); cbox(l, 0, .035, -.31, .13, .23, .085, M['shoe'], .035, bottom=True)
    c = P['pencil'] = Part('pencil')                  # along +z, tip up
    cyl(c, 0, 0, 0, .024, .3, M['pencil'], 6); lathe(c, 0, 0, .3, [(.024, 0), (.008, .055)], M['wood'], 6); lathe(c, 0, 0, .355, [(.008, 0), (0, .018)], M['lead'], 6); cyl(c, 0, 0, -.03, .025, .035, M['scarf'], 8)
    return P
def cyl_h(p, x, y, z, s, M):                          # ear cup lying on its side
    f = Xf(x, y, z, 0); prof = [(0, 0), (.115, 0), (.125, .02), (.12, .075), (.09, .1), (0, .1)]; q = Part('t'); lathe(q, 0, 0, 0, prof, M['phone'], 20, hard=50); lathe(q, 0, 0, .1, [(0, .002), (.062, .002), (.055, .014), (0, .014)], M['pad'], 16, hard=50)
    V, N, C, Mi, S, F, K, _ = q.arrays(); R = np.array([[0, 0, s], [0, s, 0], [-1, 0, 0]], float) if s > 0 else np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], float)
    for name in ('phone', 'pad'):
        c = np.array(lin(COL[name])); sel = np.abs(C[:, :3] - c).max(1) < 1e-4; keep = sel[F].all(1); idx = np.where(sel)[0]; mp = -np.ones(len(V), int); mp[idx] = np.arange(len(idx)); p.add(V[idx] @ R.T + [x, y, z], N[idx] @ R.T, mp[F[keep]], M[name])
JOINTS = dict(head=(0, 0, .82), body=(0, 0, .3), armL=(-.2, 0, .73), armR=(.2, 0, .73), legL=(-.1, 0, .32), legR=(.1, 0, .32), pencil=(.37, -.16, .98))
