"""cut-outs for the booking screen -> public/visit"""
from PIL import Image
import numpy as np, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B=RENDERS; O=PUBLIC + 'visit/'
def save(im,name,q=82): im.save(O+name,quality=q,method=6); print(name,im.size,os.path.getsize(O+name)//1024,'KB')
def cut(p,pad=4):
    i=Image.open(p).convert('RGBA'); b=i.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); return i.crop((max(0,b[0]-pad),max(0,b[1]-pad),min(i.width,b[2]+pad),min(i.height,b[3]+pad))),b
for n in ('timber','concrete'): i,_=cut(B+f'vb/{n}.png'); i.thumbnail((400,420),Image.LANCZOS); save(i,n+'.webp')
i=Image.open(B+'vb/mitt.png').convert('RGBA'); a=np.asarray(i.getchannel('A')); ys,xs=np.where(a>128); mid=int(i.height*.5); row=np.where(a[mid]>128)[0]; print('mitt box',xs.min(),xs.max(),ys.min(),ys.max(),'edge at',row.max()/i.width,'size',i.size)
i,b=cut(B+'vb/mitt.png',0); print('cut box',b,'edge share',(row.max()-b[0])/i.width); save(i,'mitt.webp')
g=Image.open(B+'gc/gable-00.png').convert('RGBA'); w=g.width; c=g.crop((int(w*.19),int(w*-.02),int(w*.80),int(w*.59))); bg=Image.new('RGBA',c.size,(143,192,250,255)); bg.alpha_composite(c); bg=bg.convert('RGB').resize((160,160),Image.LANCZOS); save(bg,'face.webp',80)
