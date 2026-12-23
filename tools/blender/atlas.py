"""Split every part into lightmapped and vertex-lit vertices, unwrap the first kind, build light probes for the second."""
import numpy as np, xatlas, pickle, sys, time
import house as H
from geo import *

PAL = {}
def pal_index(C, M):
    key = np.round(np.c_[C, M[:, None]], 5); out = np.empty(len(C), np.uint8)
    for u in np.unique(key, axis=0):
        t = tuple(u); PAL.setdefault(t, len(PAL)); out[(key == u).all(1)] = PAL[t]
    return out

def weld(cols, F):
    """merge vertices that agree on everything"""
    key = np.concatenate([np.round(c.reshape(len(c), -1).astype(float), d) for c, d in cols], 1)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); F2 = rank[inv][F]
    ok = (F2[:, 0] != F2[:, 1]) & (F2[:, 1] != F2[:, 2]) & (F2[:, 0] != F2[:, 2]); return first[order], F2[ok]

def prepare(res):
    P, L = H.build_all(); out = {}
    for k, p in P.items():
        if not p.F or k.endswith('_glass'): continue
        V, N, C, M, S, F, K, Q = p.arrays(); pi = pal_index(C, M); Q = np.where(K == 1, Q, 0)
        keep, F = weld([(V, 4), (N, 3), (pi, 0), (S, 0), (K, 0), (Q, 0)], F); V, N, pi, S, K, M, Q = V[keep], N[keep], pi[keep], S[keep], K[keep], M[keep], Q[keep]
        fk = K[F[:, 0]]; Fm, Fr = F[fk == 1], F[fk != 1]; d = dict(edges=np.array(p.E, float) if p.E else np.zeros((0, 2, 3)))
        ur, Fr2 = np.unique(Fr, return_inverse=True); Fr2 = Fr2.reshape(-1, 3)
        d['rest'] = dict(V=V[ur], N=N[ur], pi=pi[ur], S=S[ur], K=K[ur], F=Fr2)
        if len(Fm):
            um, Fm2 = np.unique(Fm, return_inverse=True); Fm2 = Fm2.reshape(-1, 3); vm, nm = V[um], N[um]; _, qi = np.unique(Q[um], return_inverse=True); vm = vm + np.stack([qi % 24, (qi // 24) % 24, qi // 576], 1) * 38.0   # keep primitives apart so tiles stay tiles
            co = xatlas.ChartOptions(); co.normal_deviation_weight = 1.0; co.normal_seam_weight = .5; co.max_cost = 4.0; co.max_iterations = 2
            po = xatlas.PackOptions(); po.resolution = res; po.padding = max(2, res // 700); po.bilinear = True; po.rotate_charts = True; po.create_image = False
            area = np.linalg.norm(np.cross(vm[Fm2[:, 1]] - vm[Fm2[:, 0]], vm[Fm2[:, 2]] - vm[Fm2[:, 0]]), axis=1).sum() / 2; tpu = (res * res * .8 / area) ** .5
            while True:
                a = xatlas.Atlas(); a.add_mesh(vm.astype(np.float32), Fm2.astype(np.uint32), nm.astype(np.float32)); po.texels_per_unit = tpu; a.generate(co, po)
                if a.atlas_count == 1 and max(a.width, a.height) <= res: break
                tpu *= .95
            vmap, idx, uv = a[0]; uv = uv * [a.width / res, a.height / res]
            q = um[vmap]; d['map'] = dict(V=V[q], N=N[q], pi=pi[q], S=S[q], K=K[q], F=idx.reshape(-1, 3).astype(int), uv=uv, size=(res, res))
            uu = d['map']['uv'] * res; fi = d['map']['F']; e1, e2 = uu[fi[:, 1]] - uu[fi[:, 0]], uu[fi[:, 2]] - uu[fi[:, 0]]; tx = (abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2 / area) ** .5
            print(f'{k:8s} map verts {len(q):6d} charts {a.chart_count:5d} atlas {a.width}x{a.height} util {a.utilization:.2f} texels/m {tx:.0f} | vertex-lit {len(ur)}')
        else: print(f'{k:8s} vertex-lit {len(ur)}')
        out[k] = d
    glass = {k: (lambda a: dict(V=a[0], N=a[1], F=a[5]))(p.arrays()) for k, p in P.items() if k.endswith('_glass') and p.F}
    pal = np.array([k for k, _ in sorted(PAL.items(), key=lambda t: t[1])]); return dict(parts=out, glass=glass, pal=pal, leaves=L, lamps=H.LAMPS)

if __name__ == '__main__':
    res = int(sys.argv[1]); t = time.time(); D = prepare(res); pickle.dump(D, open(f'atlas_{res}.pkl', 'wb')); print('palette', len(D['pal']), 'lamps', len(D['lamps']), round(time.time() - t, 1), 's')
