"""turn the renders and cloud photographs into the web files of the floating plot"""
import numpy as np, json, os
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); RENDERS = HERE + '/../blender/out/'; PUBLIC = HERE + '/../../public/'
B=RENDERS + 'island/'; O=PUBLIC + 'plot/'; C=HERE + '/clouds/'
def save(im, name, q=80): im.save(O+name+'.webp', quality=q, method=6, alpha_quality=88); print(name, im.size, os.path.getsize(O+name+'.webp')//1024,'KB')
m = json.load(open(B+'island.json')); m.setdefault('cut', [m['o'][0]-.045, m['o'][0]+.105, m['o'][1]-.125, m['o'][1]+.055])
i = Image.open(B+'bare.png').convert('RGBA'); bb = i.getbbox(); print('box', bb, i.size)
a = np.asarray(i).astype(np.float32); ys,xs = np.where(a[...,3]>20); x0,x1,y0,y1 = xs.min(),xs.max()+1,ys.min(),ys.max()+1; pad=6; x0-=pad;y0-=pad;x1+=pad;y1+=pad
W,H=i.size; cut=i.crop((x0,y0,x1,y1)); w,h=cut.size; meta={'aspect':w/h}
f=lambda p,s:(p*s)
o=(m['o'][0]*W-x0, m['o'][1]*H-y0); meta['o']=[o[0]/w,o[1]/h]
for k in 'xyz': meta[k]=[m[k][0]*W/w, m[k][1]*H/h]
c=m['cut']; ox,oy=m['o']; meta['cut']=[(c[0]-ox)*W/w,(c[1]-ox)*W/w,(c[2]-oy)*H/h,(c[3]-oy)*H/h]
print(json.dumps({k:([round(q,5) for q in v] if isinstance(v,list) else round(v,5)) for k,v in meta.items()}))
save(cut,'isle-l',80); save(cut.resize((1000,round(1000*h/w)),Image.LANCZOS),'isle-m',80)
for n in range(5):
    p=Image.open(B+f'p{n}.png').convert('RGBA'); s=Image.open(B+f's{n}.png').convert('RGBA'); print(n,p.size,s.size)
    save(p,f'p{n}',82); al=np.asarray(s).astype(np.float32)[...,3]; al=np.clip((al-10)*1.02,0,255); g=np.zeros((*al.shape,4),np.uint8); g[...,:3]=(24,30,84); g[...,3]=al*.92; save(Image.fromarray(g),f's{n}',60)
# clouds: keep only what is whiter than the sky, tint towards the page's lavender
def cloud(path, box, name, key, width, lo, hi, feather, tint=((205,213,244),(255,255,255)), q=62):
    im=Image.open(path).convert('RGB').crop(box); im=im.resize((width,round(im.height*width/im.width)),Image.LANCZOS); a=np.asarray(im).astype(np.float32)/255; L=a@[.3,.59,.11]; sat=(a.max(-1)-a.min(-1))/(a.max(-1)+1e-4)
    k = 1-np.clip((sat-lo)/(hi-lo),0,1) if key=='sat' else np.clip((L-lo)/(hi-lo),0,1); k=k*k*(3-2*k); hh,ww=k.shape; y,x=np.mgrid[0:hh,0:ww]; l,t,r,b=feather
    e=np.ones_like(k)
    for d,s in ((x/ww,l),(y/hh,t),(1-x/ww,r),(1-y/hh,b)):
        if s: q_=np.clip(d/s,0,1); e*=q_*q_*(3-2*q_)
    k*=e; g=np.clip((L-.45)/.5,0,1)[...,None]; c=np.array(tint[0])*(1-g)+np.array(tint[1])*g; out=np.concatenate([c,(k*255)[...,None]],-1).clip(0,255).astype(np.uint8); save(Image.fromarray(out,'RGBA'),name,q)
c5=Image.open(C+'c5.jpg').size; c7=Image.open(C+'c7.jpg').size; c4=Image.open(C+'c4.jpg').size; print(c5,c7,c4)
s=c5[0]/460
cloud(C+'c5.jpg',(0,int(105*s),c5[0],c5[1]),'sea','sat',1400,.10,.30,(0,.30,0,0))
s=c7[0]/460
cloud(C+'c7.jpg',(int(5*s),int(100*s),int(165*s),int(265*s)),'puff-a','lum',620,.80,.93,(.22,.12,.22,.34))
cloud(C+'c7.jpg',(int(165*s),int(60*s),int(400*s),int(305*s)),'puff-b','lum',760,.80,.93,(.2,.12,.2,.3))
s=c4[0]/460
cloud(C+'c4.jpg',(int(205*s),int(45*s),int(400*s),int(205*s)),'puff-c','sat',760,.16,.50,(.12,.12,.12,.12))
