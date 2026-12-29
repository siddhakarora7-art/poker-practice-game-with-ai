# haze + tone-encode panoramas: comp.py in.exr mode out.jpg
import numpy as np,sys
sys.path.insert(0,'py')
from dev import rd,tm
from PIL import Image
from scipy.ndimage import gaussian_filter
f,mode,out=sys.argv[1:4]; d=rd(f); c=d['ViewLayer.Combined'][...,:3].astype('f4'); z=d['ViewLayer.Depth.Z'].astype('f4'); H,W,_=c.shape
el=44-(np.arange(H)+.5)/H*58; az=((np.arange(W)+.5)/W-.5)*220
skym=z>2e4
hz=int((44-1.2)/58*H); band=c[hz-max(2,H//90):hz+1].copy(); m=skym[hz-max(2,H//90):hz+1]
hc=(band*m[...,None]).sum(0)/np.maximum(m.sum(0),1)[:,None]; ok=m.sum(0)>0
for k in range(3): hc[:,k]=np.interp(np.arange(W),np.where(ok)[0],hc[ok,k])
hc=np.minimum(hc,3.0); hc=gaussian_filter(hc,(W/28,0),mode='nearest')
L=4300. if mode=='sunset' else 6500.
a=(1-np.exp(-np.maximum(z-250,0)/L))*(~skym); a=a*np.exp(-np.maximum(el,0)/9)[:,None]*.95
c=c*(1-a[...,None])+hc[None]*a[...,None]*(1.0 if mode=='sunset' else .8)
# lens bloom on the plate
s=W/6144
br=np.maximum(c-(1.6 if mode=='sunset' else .9),0); br=np.minimum(br,14)
c+=gaussian_filter(br,(5*s,5*s,0))*.22+gaussian_filter(br,(22*s,22*s,0))*.10+gaussian_filter(br,(90*s,90*s,0))*.05
np.save(out.rsplit('.',1)[0]+'.npy',c[::2,::2].astype('f2') if W>3000 else c.astype('f2'))
enc=np.clip(c,0,None); enc=enc/(enc+1.) # decode: x/(1-x)
Image.fromarray((np.clip(np.sqrt(enc),0,1)*255+.5).astype('u1')).save(out,quality=90)
Image.fromarray(tm(c,1. if mode=='sunset' else 1.7)).save(out.rsplit('.',1)[0]+'_view.png')
