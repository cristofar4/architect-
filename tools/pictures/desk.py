"""desk and crew renders -> public/studio. desk_out.py <desk|crew|all>"""
import sys, os, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B = RENDERS; O = PUBLIC + 'studio/'; os.makedirs(O, exist_ok=True); what = sys.argv[1]
RAD = lambda d: d * np.pi / 180


def save(im, name, q, aq=88): g = O + name; im.save(g, quality=q, alpha_quality=aq, method=6); print(name, im.size, os.path.getsize(g) // 1024, 'KB')
def sheet(cells, cols, w, h):
    rows = -(-len(cells) // cols); S = Image.new('RGBA', (cols * w, rows * h))
    for i, c in enumerate(cells): S.paste(c.resize((w, h), Image.LANCZOS), ((i % cols) * w, (i // cols) * h))
    return S, rows


if what in ('desk', 'all'):
    P = Image.open(B + 'gl/plate.png').convert('RGB'); n = P.width; a = np.asarray(P, np.float32); yy, xx = np.mgrid[0:n, 0:n]; r = np.hypot(xx - n / 2 + .5, yy - n / 2 + .5) / (n / 2)
    # colours drift apart towards the rim, as they do in a real lens
    out = []
    for c, k in zip(range(3), (1.007, 1.0, .993)):
        s = 1 + (k - 1) * np.clip((r - .55) / .45, 0, 1) ** 1.5; X = n / 2 - .5 + (xx - n / 2 + .5) * s; Y = n / 2 - .5 + (yy - n / 2 + .5) * s; out.append(nd.map_coordinates(a[..., c], [Y, X], order=1, mode='nearest'))
    a = np.stack(out, -1); soft = np.stack([nd.gaussian_filter(a[..., c], n / 420) for c in range(3)], -1); t = np.clip((r - .80) / .2, 0, 1)[..., None]; a = a * (1 - t) + soft * t; a *= (1 - .42 * np.clip((r - .74) / .26, 0, 1) ** 2)[..., None]; D = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); D = D.convert('RGB')
    save(D, 'desk-l.webp', 82); save(D.resize((860, 860), Image.LANCZOS), 'desk-m.webp', 78)
    meta = {}; ref = 1200
    def border(name):                                    # where the crop of a render sits in the full picture, as Blender rounds it
        return name
    # heads: all have the same crop
    hs = [Image.open(f'{B}gl/head-{i:02d}.png').convert('RGBA') for i in range(21)]; x0, y0 = .17, .06; bb = None
    for im in hs: b = im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox(); bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
    hs = [im.crop(bb) for im in hs]; w, h = hs[0].size; meta['head'] = dict(x=round(round(x0 * ref) / ref + bb[0] / ref, 5), y=round(round(y0 * ref) / ref + bb[1] / ref, 5), w=round(w / ref, 5), h=round(h / ref, 5), cols=6)
    for s, k, q in (('l', .82, 78), ('m', .50, 74)): S, rows = sheet(hs, 6, round(w * k), round(h * k)); save(S, f'head-{s}.webp', q)
    meta['head']['rows'] = rows
    if os.path.exists(f'{B}gl/blink-20.png'):
        bs = [Image.open(f'{B}gl/blink-{i:02d}.png').convert('RGBA') for i in range(21)]; w, h = bs[0].size; m = np.zeros((h, w), np.float32); m[8:-8, 8:-8] = 1; m = Image.fromarray((nd.gaussian_filter(m, 5) * 255).astype(np.uint8))
        for im in bs: im.putalpha(Image.fromarray((np.asarray(im.getchannel('A'), np.float32) * np.asarray(m, np.float32) / 255).astype(np.uint8)))
        meta['blink'] = dict(x=round(round(.26 * ref) / ref, 5), y=round(round(.34 * ref) / ref, 5), w=round(w / ref, 5), h=round(h / ref, 5), cols=6)
        for s, k, q in (('l', .70, 74), ('m', .42, 70)): S, rows = sheet(bs, 6, round(w * k), round(h * k)); save(S, f'blink-{s}.webp', q, 80)
        meta['blink']['rows'] = rows
    # hands: every one has its own crop, put on equal cells
    cam = json.load(open(B + 'gl/cam.json')); C, R, U, F = (np.array(cam[k]) for k in 'cruf'); sh = cam['sheet']; an = RAD(sh['rot'])
    def proj(u, v): p = np.array([sh['c'][0] + u * np.cos(an) - v * np.sin(an), sh['c'][1] + u * np.sin(an) + v * np.cos(an), sh['z']]) - C; p /= np.linalg.norm(p); t = np.arccos(p @ F); x, y = p @ R, p @ U; k = t / RAD(cam['fov']) / np.hypot(x, y); return .5 + k * x, .5 - k * y
    TIPS = [(-.62 + .31 * i, -.40 + .40 * j) for j in range(3) for i in range(5)]; raw = []
    for i, tp in enumerate(TIPS):
        x, y = proj(*tp); cx, cy = max(0, x - .38), max(0, y - .56); im = Image.open(f'{B}gl/arm-{i:02d}.png').convert('RGBA'); A = np.asarray(im.getchannel('A'), np.float32); hh, ww = A.shape; e = 26; m = np.ones((hh, ww), np.float32); m[-e:] *= np.linspace(1, 0, e)[:, None]; m[:, -e:] *= np.linspace(1, 0, e)[None]; m[:, :e] *= np.linspace(0, 1, e)[None]; near = nd.binary_dilation(A > 247, iterations=3); A2 = np.where(near, A, np.clip(A * m - 3, 0, 255)); im.putalpha(Image.fromarray(A2.astype(np.uint8)))
        b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); raw.append((im.crop(b), round(cx * ref) + b[0], round(cy * ref) + b[1]))
    w = max(r_[0].width for r_ in raw); h = max(r_[0].height for r_ in raw); cells = []
    for im, x, y in raw: c = Image.new('RGBA', (w, h)); c.paste(im, (0, 0)); cells.append(c)
    meta['hand'] = dict(w=round(w / ref, 5), h=round(h / ref, 5), cols=5, rows=3, cells=[[round(x / ref, 5), round(y / ref, 5)] for _, x, y in raw])
    for s, k, q in (('l', .86, 80), ('m', .52, 76)): S, rows = sheet(cells, 5, round(w * k), round(h * k)); save(S, f'hand-{s}.webp', q)
    json.dump(meta, open(O + 'desk.json', 'w'), separators=(',', ':')); print(json.dumps(meta)[:400])

if what in ('crew', 'all'):
    meta = {}
    for n in ('red', 'teal', 'violet', 'yellow', 'gable'):
        if not os.path.exists(f'{B}gc/{n}-15.png'): print('waiting for', n); continue
        ims = [Image.open(f'{B}gc/{n}-{k:02d}.png').convert('RGBA') for k in range(16)]; N = ims[0].width; yy, xx = np.mgrid[0:N, 0:N]; out = []
        # the feet stand at the middle of the picture; keep only the shadow close to them
        foot = .905; mask = np.clip(1.25 - np.hypot((xx / N - .53) / .33, (yy / N - foot) / .115), 0, 1) ** .8; bb = None
        for im in ims:
            A = np.asarray(im.getchannel('A'), np.float32); near = nd.binary_dilation(A > 245, iterations=2); A2 = np.where(near, A, A * mask); im.putalpha(Image.fromarray(A2.astype(np.uint8))); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
        cs = [im.crop(bb) for im in ims]; w, h = cs[0].size; meta[n] = dict(w=round(w / N, 4), h=round(h / N, 4), fx=round((.5 * N - bb[0]) / w, 4), fy=round((foot * N - bb[1]) / h, 4))
        for s, k, q in (('l', 1, 80), ('m', .68, 76)): S, rows = sheet(cs, 4, round(w * k), round(h * k)); save(S, f'{n}-{s}.webp', q)
    json.dump(meta, open(O + 'crew.json', 'w'), separators=(',', ':')); print(meta)
