import numpy as np,os,json,sys
sys.path.insert(0,'py')
from PIL import Image
A=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','..','assets','');R=A+'room/'
def enc(x): x=np.nan_to_num(np.clip(x.astype('f4'),0,None));return (np.sqrt(x/(1+x))*255+.5).clip(0,255).astype('u1')
def lm(m):
    f=f'out/lm_{m}.npy'
    if not os.path.exists(f): Image.new('RGB',(64,64),(110,100,95)).save(R+f'lm_{m}.webp',quality=90); return print('stand-in lightmap',m)
    from scipy.ndimage import gaussian_filter,median_filter
    x=np.load(f).astype('f4'); 
    if os.path.exists(f'out/lm_{m}_dn.npy'): x=np.load(f'out/lm_{m}_dn.npy').astype('f4')
    Image.fromarray(enc(x)).save(R+f'lm_{m}.webp',quality=93,method=5); print(m,x.shape,float(x.mean()),float(x.max()))
def probe(m):
    f=f'pano/probe_{m}.exr'
    if not os.path.exists(f):
        sky=np.load(f'sky/{m}.npy')[::4,::4]*.25; Image.fromarray(enc(np.minimum(sky,20))).resize((1024,512)).save(R+f'probe_{m}.webp',quality=92); return print('stand-in probe',m)
    from dev import rd; d=rd(f); k=[k for k in d if 'RGB' in k or 'Combined' in k] or list(d); Image.fromarray(enc(d[k[0]][...,:3])).save(R+f'probe_{m}.webp',quality=94,method=5); print('probe',m)
for m in('sunset','night'):
    if not os.path.exists(R+f'pano_{m}.webp') or os.path.getmtime(f'pano/{m}.jpg')>os.path.getmtime(R+f'pano_{m}.webp'): Image.open(f'pano/{m}.jpg').save(R+f'pano_{m}.webp',quality=86,method=4)
    lm(m);probe(m)
man={}
for d,_,fs in os.walk(A):
    for f in fs:
        p=os.path.relpath(os.path.join(d,f),A)
        if p not in('manifest.json','deck1.webp'): man[p.replace(os.sep,'/')]=os.path.getsize(os.path.join(d,f))
json.dump(man,open(A+'manifest.json','w'),separators=(',',':')); print(len(man),'files',sum(man.values())/1e6,'MB')
