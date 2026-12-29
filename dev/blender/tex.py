from PIL import Image
import numpy as np,sys,os
from concurrent.futures import ThreadPoolExecutor
M={'dealer':'m015','imani':'f014','walt':'m004','rosa':'f022','kenji':'m024','dez':'m006'}
def one(a):
    oid,p,part=a; r=[]
    def L(k): return Image.open(f'dl/av/{p}_{part}_{k}.tga')
    if part=='opacity':
        if not os.path.exists(f'dl/av/{p}_opacity_color.tga'): return oid+' no opacity'
        im=L('color'); s=im.size; im=im.convert('RGBA'); im.save(f'out/tex/{oid}_hair.webp',quality=88,method=5); return f'{oid} hair {s} {im.getextrema()}'
    c=L('color').convert('RGB'); s=c.size
    if part=='body': c=c.resize((1536,1536),Image.LANCZOS)
    c.save(f'out/tex/{oid}_{part}_c.webp',quality=86,method=5)
    n=L('normal').convert('RGB').resize((1024,1024),Image.LANCZOS); n.save(f'out/tex/{oid}_{part}_n.webp',quality=88,method=5)
    sp=L('specular').convert('L').resize((1024,1024),Image.LANCZOS); sp.save(f'out/tex/{oid}_{part}_s.webp',quality=80,method=5)
    return f'{oid} {part} {s} specmean {np.asarray(sp).mean():.0f} max {np.asarray(sp).max()} nmean {np.asarray(n).reshape(-1,3).mean(0).round()}'
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(one,[(o,p,q) for o,p in M.items() for q in('body','head','opacity')]): print(r)
