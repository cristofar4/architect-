"""four material swatches for the crew's first panel, cut from the site's own photographs"""
from PIL import Image
import os
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
P = PUBLIC
O = P + 'studio/'


def cut(src, x0, x1, yc, name, w=240, h=160):
    im = Image.open(P + src).convert('RGB')
    W, H = im.size
    cw = (x1 - x0) * W
    ch = cw * h / w
    y0 = yc * H - ch / 2
    im.crop([round(v) for v in (x0 * W, y0, x0 * W + cw, y0 + ch)]).resize((w, h), Image.LANCZOS).save(O + name, quality=82, method=6)
    print(name, os.path.getsize(O + name) // 1024, 'KB')


cut('photos/euc-living-l.webp', .775, .895, .30, 'oak.webp')
cut('photos/euc-dining-l.webp', .36, .505, .31, 'concrete.webp')
cut('cards/clay.webp', .01, .25, .42, 'clay.webp')
cut('cards/arches.webp', .20, .77, .30, 'plaster.webp')
