import OpenEXR,numpy as np,sys
from PIL import Image
def rd(f):
    F=OpenEXR.File(f); d={}
    for p in F.parts:
        for k,c in p.channels.items(): d[k]=c.pixels
    return d
def tm(x,e=1.): x=np.maximum(x,0)*e; x=x*(1+x/9)/(1+x); return (np.clip(x,0,1)**(1/2.2)*255).astype('u1')
if __name__=='__main__':
    ims=[]
    for a in sys.argv[2:]:
        f,e=a.split('@'); d=rd(f); print(f,{k:v.shape for k,v in d.items()}); c=d['ViewLayer.Combined'][...,:3]; ims.append(Image.fromarray(tm(c,float(e))))
    W=max(i.width for i in ims); S=Image.new('RGB',(W,sum(i.height+6 for i in ims))); y=0
    for i in ims: S.paste(i,(0,y)); y+=i.height+6
    S.save(sys.argv[1])
