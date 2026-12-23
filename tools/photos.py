"""photos.py <folder with originals>: writes the sizes the site uses into public/photos (needs Pillow)
name.jpg becomes name-m.webp (cards), name-l.webp (project page) and name-s.webp (small)"""
import sys, os
from PIL import Image
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'photos'); os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    n, e = os.path.splitext(f)
    if e.lower() not in ('.jpg', '.jpeg', '.png', '.webp'): continue
    im = Image.open(os.path.join(src, f)).convert('RGB')
    for size, w, q in (('m', 1200, 78), ('l', 1840, 76), ('s', 800, 76)):
        w = int(w * .72) if im.height > im.width else w
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(os.path.join(out, f'{n}-{size}.webp'), quality=q, method=5); print(n, size, w, round(im.height * w / im.width))
