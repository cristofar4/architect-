"""hero_sculpt.py <cell>: the concrete house model on its stone table, as meshes (hero/<name>.npz).
Each part is a distance field: boxes with rooms, windows, an arch and a stair cut out, edges chipped with noise, pits bored into the skin."""
import sys, time, numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
CELL = float(sys.argv[1]) if len(sys.argv) > 1 else .012; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None

@njit(fastmath=True)
def h3(i, j, k, s):
    n = (i * 374761393 + j * 668265263 + k * 1274126177 + s * 974711) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffffff) / 16777215.0
@njit(fastmath=True)
def vn(x, y, z, s):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - i, y - j, z - k
    u, v, w = u * u * (3 - 2 * u), v * v * (3 - 2 * v), w * w * (3 - 2 * w); r = 0.0
    for a in range(2):
        for b in range(2):
            for c in range(2): r += h3(i + a, j + b, k + c, s) * (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w)
    return r * 2 - 1
@njit(fastmath=True)
def fbm(x, y, z, s, o):
    r, a = 0.0, .5
    for q in range(o): r += a * vn(x, y, z, s + q); x, y, z, a = x * 2.03 + 3.1, y * 2.03 + 1.7, z * 2.03 + 5.3, a * .5
    return r
@njit(fastmath=True)
def pits(x, y, z, cell, s, rmin, rmax, dens):
    i, j, k = int(np.floor(x / cell)), int(np.floor(y / cell)), int(np.floor(z / cell)); best = 1e9
    for a in range(-1, 2):
        for b in range(-1, 2):
            for c in range(-1, 2):
                p, q, r = i + a, j + b, k + c
                if h3(p, q, r, s + 9) > dens: continue
                dx, dy, dz = (p + h3(p, q, r, s)) * cell - x, (q + h3(p, q, r, s + 1)) * cell - y, (r + h3(p, q, r, s + 2)) * cell - z
                rad = rmin + (rmax - rmin) * h3(p, q, r, s + 3) ** 2; d = np.sqrt(dx * dx + dy * dy + dz * dz) - rad
                if d < best: best = d
    return best
@njit(parallel=True, fastmath=True)
def age(D, E, ox, oy, oz, c, chip, rough, pit, seed, sx, sz):
    """D distance, E how sharp the edge is here (0 flat to .3 corner)"""
    nx, ny, nz = D.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                d = D[i, j, k]
                if d < -.16 or d > .10: continue
                x, y, z = ox + i * c, oy + j * c, oz + k * c
                n = fbm(x * 5 * sx, y * 5 * sx, z * 5 * sz, seed, 4); m = fbm(x * 17 * sx, y * 17 * sx, z * 17 * sz, seed + 20, 3)
                d += chip * E[i, j, k] * max(0., n * 1.9 + .30 + .55 * m) + rough * (.55 * n + .45 * m)
                if pit > 0:
                    d = max(d, -pits(x, y, z, .062, seed + 40, .006, .021 * pit, .72)); d = max(d, -pits(x, y, z, .028, seed + 60, .003, .0095 * pit, .6))
                D[i, j, k] = d
def box(P, lo, hi, r=0.):
    c, h = (np.array(lo) + hi) / 2, (np.array(hi) - lo) / 2 - r; q = [np.abs(P[a] - c[a]) - h[a] for a in range(3)]
    return np.sqrt(sum(np.maximum(a, 0) ** 2 for a in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
def arch(P, ax, c, w, h, lo, hi):
    """a doorway with a round head along axis ax (0 or 1) centred on c, from z 0"""
    o = 1 - ax; u, z = P[o] - c, P[2]; q = np.where(z < h - w / 2, np.abs(u) - w / 2, np.sqrt(u ** 2 + (z - h + w / 2) ** 2) - w / 2)
    return np.maximum(np.maximum(q, P[ax] - hi), lo - P[ax])
def disc(P, ax, cu, cz, r, lo, hi): o = 1 - ax; return np.maximum(np.maximum(np.sqrt((P[o] - cu) ** 2 + (P[2] - cz) ** 2) - r, P[ax] - hi), lo - P[ax])
cut = lambda d, *o: np.maximum.reduce([d] + [-q for q in o]); add = lambda *o: np.minimum.reduce(o)
W = .15
def ground(P):
    d = box(P, (-1.05, -.95, 0), (1.05, .95, 1.0), .012); room = box(P, (-1.05 + W, -.95 + W, .06), (1.05 - W, .95 - W, 1 - .13))
    d = cut(d, room, box(P, (.02, -1.2, .06), (.84, 0, .78)), arch(P, 0, .16, .46, .74, -1.3, 0), box(P, (-.66, -1.2, .50), (-.24, 0, .80)))
    return add(d, box(P, (.40, -.93, 0), (.47, -.84, .80), .006))
def first(P):
    d = box(P, (-.72, -.72, 1.0), (1.28, .95, 1.94), .012); room = box(P, (-.72 + W, -.72 + W, 1.12), (1.28 - W, .95 - W, 1.94 - .13))
    d = cut(d, room, box(P, (-.40, -1.2, 1.24), (1.02, 0, 1.70)), box(P, (-1.2, -.34, 1.20), (0, .22, 1.72)), box(P, (.6, .1, 1.24), (1.6, .62, 1.68)))
    fins = [box(P, (x, -.72, 1.2), (x + .055, -.52, 1.74), .004) for x in (-.10, .20, .50, .80)]
    para = cut(box(P, (-1.05, -.95, 1.0), (-.40, .95, 1.17), .01), box(P, (-.97, -.87, .9), (-.3, .87, 1.3)))
    return add(d, para, *fins)
def second(P):
    d = box(P, (-1.02, -.42, 1.94), (.42, .95, 2.86), .012); room = box(P, (-1.02 + W, -.42 + W, 2.06), (.42 - W, .95 - W, 2.86 - .16))
    d = cut(d, room, box(P, (-.74, -1.2, 2.10), (-.08, .1, 2.70)), disc(P, 0, .34, 2.42, .235, -1.4, -.2), box(P, (.1, .1, 2.12), (.8, .58, 2.62)), box(P, (-.94, -.34, 2.79), (.34, .87, 3.1)))
    return add(d, cut(box(P, (.42, -.42, 1.94), (1.28, .95, 2.07), .01), box(P, (.3, -.34, 2.0), (1.20, .87, 2.3))))
def tower(P): return cut(box(P, (-.02, .34, 2.70), (.30, .72, 3.30), .01), box(P, (.05, .41, 2.9), (.23, .65, 3.6)), box(P, (.05, -.2, 3.02), (.23, .5, 3.20)))
def stair(P): return add(*[box(P, (-1.02 + i * .135, -1.27, 0), (-1.02 + (i + 1) * .135 + .002, -.94, .14 * (i + 1)), .006) for i in range(7)], box(P, (-.077, -1.27, 0), (.06, -.94, .98), .006))
def slab(P):
    x, y, z = P; w = .10 * np.sin(x * 2.1 + .6) + .06 * np.sin(x * 5.3 + 2) ; u = .12 * np.sin(y * 2.6 + 1) + .05 * np.sin(y * 7 + .4)
    a = np.maximum(np.maximum(np.abs(x + .02 + u) - 2.16, np.abs(y + .06 + w) - 1.42), np.abs(z + .20) - .195); return a
def rock(P, c, r, s): return np.sqrt(((P[0] - c[0]) / s[0]) ** 2 + ((P[1] - c[1]) / s[1]) ** 2 + ((P[2] - c[2]) / s[2]) ** 2) * r - r
PARTS = {  # name: field, low corner, high corner, chip, rough, pit, seed, noise stretch across and up
    'ground': (ground, (-1.12, -1.02, -.05), (1.12, 1.02, 1.07), .34, .006, 1, 3, 1, 1), 'first': (first, (-1.12, -1.02, .93), (1.35, 1.02, 2.0), .34, .006, 1, 11, 1, 1),
    'second': (second, (-1.09, -.5, 1.87), (1.35, 1.02, 2.94), .36, .006, 1, 23, 1, 1), 'tower': (tower, (-.09, .27, 2.63), (.37, .79, 3.38), .30, .006, 1, 31, 1, 1),
    'stair': (stair, (-1.10, -1.34, -.05), (.13, -.87, 1.05), .26, .005, .8, 37, 1, 1),
    'slab': (slab, (-2.6, -1.8, -.52), (2.85, 1.8, .10), .62, .012, .55, 41, .8, 3.4),
    'rockL': (lambda P: rock(P, (-1.75, .2, -1.2), .8, (.82, .8, 1.0)), (-2.8, -.9, -2.5), (-.7, 1.3, -.2), .2, .17, 0, 53, .8, 1.1),
    'rockR': (lambda P: rock(P, (1.75, .35, -1.45), .7, (.75, .7, .95)), (.75, -.6, -2.6), (2.75, 1.3, -.3), .2, .16, 0, 67, .8, 1.1),
}
for name, (f, lo, hi, chip, rough, pit, seed, sx, sz) in PARTS.items():
    if ONLY and name not in ONLY: continue
    t = time.time(); c = CELL * (1.45 if name == 'slab' else 1.7 if name.startswith('rock') else 1.0); ax = [np.arange(lo[a], hi[a] + c, c, dtype=np.float32) for a in range(3)]
    P = np.meshgrid(*ax, indexing='ij', sparse=True); D = np.broadcast_to(f(P), [len(a) for a in ax]).astype(np.float32).copy()
    E = np.clip(.5 - gaussian_filter((D < 0).astype(np.float32), .030 / c * (2.2 if name == 'slab' else 1)), 0, .34); age(D, E, *lo, c, chip, rough, pit, seed, sx, sz)
    V, F, N, _ = marching_cubes(D, 0, spacing=(c, c, c)); V += np.array(lo); np.savez(f'hero/{name}.npz', V=V.astype(np.float32), F=F[:, ::-1].astype(np.int32)); print(name, D.shape, len(V), len(F), round(time.time() - t, 1), 's', flush=True)
