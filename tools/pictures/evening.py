import numpy as np, os
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
z=np.load(HERE + '/evening.npz'); D,N,a=z['D'][...,::-1],z['N'][...,::-1],z['a']; O=PUBLIC + 'evening/'; os.makedirs(O,exist_ok=True)
def rgba(i): return Image.fromarray(np.dstack([i,a]))
for tag,w in (('l',1840),('m',1240)):
    s=lambda im,k=1:im.resize((round(w*k),round(im.height*w*k/im.width)),Image.LANCZOS)
    s(Image.fromarray(D),.62).save(O+f'sky-day-{tag}.webp',quality=70,method=6); s(Image.fromarray(N),.62).save(O+f'sky-night-{tag}.webp',quality=72,method=6)
    s(rgba(D)).save(O+f'house-day-{tag}.webp',quality=78,alpha_quality=80,method=6); s(rgba(N)).save(O+f'house-night-{tag}.webp',quality=80,alpha_quality=80,method=6)
print({f:os.path.getsize(O+f)//1024 for f in sorted(os.listdir(O))})
