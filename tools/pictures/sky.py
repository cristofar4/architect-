"""the morning sky of the last scenes: blue above, peach below, streaks from a photograph"""
from PIL import Image
import numpy as np
from scipy import ndimage as nd
import os
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
S=HERE + '/clouds/c2.jpg'; O=PUBLIC + 'studio/'
a=np.asarray(Image.open(S).convert('RGB'),np.float32)/255; a=a[40:1180]; blue=a[...,2]-a[...,0]; w=np.clip(1-blue/.62,0,1); w=nd.gaussian_filter(w,2.2); w=np.clip((w-.18)/.72,0,1)
def grad(h,w_,stops):
    y=np.linspace(0,1,h); c=np.stack([np.interp(y,[s[0] for s in stops],[s[1][i] for s in stops]) for i in range(3)],-1); return np.repeat(c[:,None],w_,1)
hexs=lambda h: tuple(int(h[i:i+2],16)/255 for i in (1,3,5))
ST=[(0,hexs('#3f86e8')),(.22,hexs('#5a9bef')),(.42,hexs('#8ab8f5')),(.6,hexs('#cad9f1')),(.74,hexs('#f8dcc6')),(.88,hexs('#fde6d3')),(1,hexs('#fdf3ea'))]
def make(W,H,name,q,flip,crop):
    g=grad(H,W,ST); h,wd=w.shape; x0,x1,y0,y1=crop; m=w[int(y0*h):int(y1*h),int(x0*wd):int(x1*wd)]; m=m[:,::-1] if flip else m; m=np.asarray(Image.fromarray((m*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255; m=nd.gaussian_filter(m,W/500)
    y=np.linspace(0,1,H)[:,None]; m=m*(.50*np.exp(-((y-.36)/.30)**2)+.08); tint=grad(H,W,[(0,(1,1,1)),(.35,hexs('#fff7f2')),(.6,hexs('#ffe9d8')),(1,(1,1,1))]); o=g*(1-m[...,None])+tint*m[...,None]
    # a little grain, so that the soft sky does not break into bands
    o+=np.random.default_rng(1).normal(0,.0075,o.shape[:2])[...,None]; Image.fromarray((np.clip(o,0,1)*255).round().astype(np.uint8)).save(O+name,quality=q,method=6); import os; print(name,os.path.getsize(O+name)//1024,'KB')
make(1800,1125,'sky-l.webp',90,False,(0,1,.0,.86)); make(800,1500,'sky-m.webp',90,True,(.0,.62,0,.95))
