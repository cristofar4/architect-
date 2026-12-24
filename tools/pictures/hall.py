"""the hall and the plant of the crew scene -> public/studio"""
from PIL import Image
import numpy as np, os
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B = RENDERS + 'gc/'
O = PUBLIC + 'studio/'


def save(im, name, q):
    im.save(O + name, quality=q, method=6)
    print(name, im.size, os.path.getsize(O + name) // 1024, 'KB')


a = np.asarray(Image.open(B + 'hall.png').convert('RGB'), np.float32) / 255
h, w = a.shape[:2]
soft = np.stack([nd.gaussian_filter(a[..., i], 46, mode='nearest') for i in range(3)], -1)
y = np.linspace(0, 1, h)[:, None, None]
m = np.clip((y - .5) / .24, 0, 1)
m = m * m * (3 - 2 * m)
a = a * (1 - m) + soft * m                                   # the hard edge of the window light on the floor melts away
g = a.mean(-1, keepdims=True)
a = g + (a - g) * .74                                        # a little less violet
a = 1 - (1 - a) * .78                                        # and lighter
for W, name in ((1400, 'hall-l.webp'), (860, 'hall-m.webp')):        # grain comes after the resizing, so that the soft light does not break into blocks
    H = round(W * h / w)
    c = np.stack([np.asarray(Image.fromarray(a[..., i].astype(np.float32), 'F').resize((W, H), Image.LANCZOS)) for i in range(3)], -1)
    c = c + np.random.default_rng(2).normal(0, .0065, (H, W, 1))
    save(Image.fromarray((np.clip(c, 0, 1) * 255).round().astype(np.uint8)), name, 90)

p = Image.open(B + 'plant.png').convert('RGBA')
b = p.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()
p = p.crop(b)
p.thumbnail((420, 420), Image.LANCZOS)
save(p, 'plant.webp', 80)
