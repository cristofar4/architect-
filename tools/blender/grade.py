"""grade.py: warms the lit lamps from out/lamps and writes public/lamps/*.webp"""
from PIL import Image, ImageFilter
import numpy as np, os
HERE = os.path.dirname(os.path.abspath(__file__))
d=HERE+'/out/'; o=HERE+'/../../public/lamps/'
ss=lambda a,b,x: (lambda t: t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); yy,xx=np.mgrid[0:512,0:512]
for i,n in enumerate(('dome','cone','globe')):
    on,off=[np.asarray(Image.open(d+f'lamps/{n}-{k}.png').convert('RGBA'),float)/255 for k in ('on','off')]
    L=lambda a:(a[...,:3]*[.3,.59,.11]).sum(-1); mx,mn=off[...,:3].max(-1),off[...,:3].min(-1); sat=(mx-mn)/np.maximum(mx,.01); grey=(1-ss(.24,.34,sat))*(1 if n=='globe' else (yy>300))
    if n=='globe': grey=grey*(yy>96)
    m=np.asarray(Image.fromarray((np.clip(grey,0,1)*255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(.7)),float)/255; c=on[...,:3].copy(); core=ss(.93,.985,L(on))*(n!='globe')
    if n=='globe': r=np.hypot(xx-256.5,yy-250)/142; ramp=ss(.1,1.05,r)[...,None]; warm=np.array([1,.965,.86])*(1-ramp)+np.array([1,.70,.36])*ramp
    else: t=ss(.58,.92,L(on))[...,None]; warm=np.array([.95,.55,.26])*(1-t)+np.array([1,.86,.56])*t
    warm=warm*(1-core[...,None])+np.array([1,.985,.93])*core[...,None]; c=c*(1-m[...,None])+warm*m[...,None]
    for k,a in (('on',np.dstack([c,on[...,3]])),('off',off)):
        im=Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'),'RGBA'); im.save(o+f'{n}-{k}.webp',quality=86,alpha_quality=92,method=6)
