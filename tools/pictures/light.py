"""lamp and furniture renders -> public/light, large and medium"""
from PIL import Image
import os
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B = RENDERS; O = PUBLIC + 'light/'
os.makedirs(O, exist_ok=True); tot = 0
for n in ('moss', 'smoke', 'block', 'amber', 'night', 'paper'):
    for st in ('off', 'on'):
        f = f'{B}lamps_out/{n}-{st}.png'
        if not os.path.exists(f): print('waiting for', n, st); continue
        a = Image.open(f).convert('RGBA')
        for s, w, q in (('l', 700, 80), ('m', 400, 78)):
            g = f'{O}{n}-{st}-{s}.webp'; a.resize((w, w), Image.LANCZOS).save(g, quality=q, alpha_quality=88, method=6); tot += os.path.getsize(g)
for n in ('table', 'counter', 'bed'):
    for st in ('off', 'on'):
        f = f'{B}seats_out/{n}-{st}.png'
        if not os.path.exists(f): print('waiting for', n, st); continue
        a = Image.open(f).convert('RGBA')
        for s, w, q in (('l', 2160, 76), ('m', 1240, 74)):
            g = f'{O}{n}-{st}-{s}.webp'; a.resize((w, round(a.height * w / a.width)), Image.LANCZOS).save(g, quality=q, alpha_quality=86, method=6); tot += os.path.getsize(g)
print(tot // 1024, 'KB', len(os.listdir(O)), 'files')
