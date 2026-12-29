# Volumetric sunset / night sky -> equirect float (upper hemisphere + mirrored low band). Blender frame: +Y = window direction, X right, Z up
import numpy as np,sys
from scipy.ndimage import map_coordinates,gaussian_filter,zoom
from multiprocessing import Pool
W,H=int(sys.argv[2]) if len(sys.argv)>2 else 2048,None; H=W//2
mode=sys.argv[1]
rng=np.random.default_rng(11)
def fbm3(n,oct0=4,octs=5,seed=0):
    r=np.random.default_rng(seed);out=np.zeros((n,n,n),'f4');a=1.;f=oct0
    for o in range(octs):
        g=r.random((f,f,f),dtype='f4');g=np.pad(g,((0,3),)*3,mode='wrap')
        c=(np.arange(n)*f/n).astype('f4');i=c.astype(int);t=c-i;t=t*t*(3-2*t)
        def L(ax,arr):
            sh=[1,1,1];sh[ax]=n;T=t.reshape(sh);return np.take(arr,i,ax)*(1-T)+np.take(arr,i+1,ax)*T
        out+=a*L(2,L(1,L(0,g)));a*=.5;f=min(f*2,n)
    out-=out.min();out/=out.max();return out
N=160
base=fbm3(N,4,5,3);det=fbm3(N,8,4,9)
def worley(n,f,seed):
    from scipy.spatial import cKDTree
    r=np.random.default_rng(seed);p=(np.stack(np.meshgrid(*[np.arange(f)]*3,indexing='ij'),-1).reshape(-1,3)+r.random((f**3,3)))/f
    q=np.stack(np.meshgrid(*[(np.arange(n)+.5)/n]*3,indexing='ij'),-1).reshape(-1,3)
    d,_=cKDTree(p,boxsize=1.0001).query(q,workers=4);d=(d*f).reshape(n,n,n);return np.clip(1-d,0,1).astype('f4')
wo=zoom(worley(80,6,5)*.65+worley(80,12,6)*.35,2,order=1)
shape=np.clip(base*.62+wo*.5,0,None);shape/=shape.max()
def S(v,x,y,z,sc): return map_coordinates(v,[(x*sc)%N,(y*sc)%N,(z*sc)%N],order=1,mode='grid-wrap')
Z0,Z1=1.35,3.1
SUNAZ,SUNEL=np.radians(15),np.radians(4.2)
sun=np.array([np.sin(SUNAZ)*np.cos(SUNEL),np.cos(SUNAZ)*np.cos(SUNEL),np.sin(SUNEL)])
Ld=sun.copy()
def dens(x,y,z):
    h=(z-Z0)/(Z1-Z0); prof=np.clip(h*7,0,1)*np.clip((1-h)*1.6,0,1)
    b=S(shape,x,y,z,N/9.5); cov=S(base,x+3.1,y+1.7,z*0+.4,N/46.)
    d=np.clip(b-(1.13-cov*.66)+.16*prof-.10,0,1)*prof
    d=np.clip(d-.10*S(det,x,y,z,N/2.1)*(d<.35),0,1); return d*9.
def lerp(a,b,t): return a+(b-a)*t
def ramp(t,stops):
    t=np.clip(t,0,1);xs=[s[0] for s in stops];return np.stack([np.interp(t,xs,[s[1][c] for s in stops]) for c in range(3)],-1)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def clear(d):
    el=np.arcsin(np.clip(d[...,2],-1,1))/(np.pi/2); cs=d@sun; e=np.clip(el,0,1)
    if mode=='sunset':
        toward=ramp(e,[(0,(1.55,.50,.14)),(.05,(1.35,.46,.17)),(.13,(.98,.36,.24)),(.25,(.55,.26,.33)),(.42,(.23,.17,.36)),(.7,(.075,.095,.27)),(1,(.03,.05,.17))])
        away=ramp(e,[(0,(.26,.16,.25)),(.08,(.40,.20,.30)),(.2,(.30,.19,.34)),(.45,(.11,.12,.29)),(1,(.03,.05,.17))])
        k=sm(-.75,.95,cs)[...,None]; c=away*(1-k)+toward*k
        c+=np.array([1.,.42,.12])*(np.exp((cs-1)*22)*1.5)[...,None]*np.exp(-e*5)[...,None]
        c+=np.array([1.,.6,.25])*(np.exp((cs-1)*260)*5)[...,None]
        c+=np.array([1.,.72,.38])*(sm(.99990,.99996,cs)*55)[...,None]
    else:
        c=ramp(e,[(0,(.115,.050,.088)),(.04,(.082,.042,.090)),(.12,(.040,.029,.078)),(.3,(.014,.017,.054)),(1,(.004,.007,.024))])
        c=c*(1+.7*np.exp(-((np.arctan2(d[...,0],d[...,1]))/.9)**2))[...,None]
    return c
def row(args):
    j0,j1=args
    el=(.5-(np.arange(j0,j1)+.5)/H)*np.pi; az=((np.arange(W)+.5)/W-.5)*2*np.pi
    E,A=np.meshgrid(el,az,indexing='ij'); d=np.stack([np.sin(A)*np.cos(E),np.cos(A)*np.cos(E),np.sin(E)],-1)
    flat=d.reshape(-1,3); up=flat.copy(); up[:,2]=np.abs(up[:,2]); up/=np.linalg.norm(up,axis=1,keepdims=True)
    C=clear(up); T=np.ones(len(up)); acc=np.zeros_like(C)
    z=up[:,2]+.012 # soft horizon curvature
    t0=(Z0-.12)/z; t1=(Z1-.12)/z; far=95.
    ok=t0<far; idx=np.where(ok)[0]; t1=np.minimum(t1,far+8)
    cs=up@sun; hg=lambda g:(1-g*g)/(1+g*g-2*g*cs)**1.5
    ph=.55*hg(.72)*.42+.45*hg(-.15)*.9
    ns=56; r2=np.random.default_rng(j0); jit=r2.random(len(up))
    if mode=='sunset': SUNC=np.array([1.75,.50,.17])*1.75; AMBT=np.array([.105,.085,.21]); AMBB=np.array([.27,.085,.15])
    else: SUNC=np.array([.0,.0,.0]); AMBT=np.array([.004,.005,.016]); AMBB=np.array([.050,.020,.044])
    for s in range(ns):
        k=idx[T[idx]>.02]
        if not len(k): break
        dt=(t1[k]-t0[k])/ns; t=t0[k]+(s+jit[k])*dt; p=up[k]*t[:,None]; pz=np.clip(.12+z[k]*t,Z0,Z1)
        de=dens(p[:,0],p[:,1],pz); m=de>1e-3
        if not m.any(): continue
        kk=k[m]; de=de[m]; pp=p[m]; pzz=pz[m]; dtt=np.minimum(dt[m],.35*np.maximum(1,t[m]/22))
        tau=np.zeros(len(kk))
        if mode=='sunset':
            for L,w in((.12,.18),(.34,.3),(.8,.6),(1.7,1.1)):
                tau+=dens(pp[:,0]+Ld[0]*L,pp[:,1]+Ld[1]*L,np.clip(pzz+Ld[2]*L-.05*L,Z0,Z1))*w
        li=np.exp(-tau*.95)*.86+.14*np.exp(-tau*.2); h=(pzz-Z0)/(Z1-Z0)
        fade=np.exp(-t[m]/48.)[:,None]
        col=SUNC*(li*(ph[kk]+.16))[:,None]+AMBB*(1-h)[:,None]+AMBT*h[:,None]
        col=col*fade+C[kk]*(1-fade)*1.0
        a=1-np.exp(-de*dtt*1.15); acc[kk]+=col*(a*T[kk])[:,None]; T[kk]*=1-a
    out=acc+C*T[:,None]
    # cirrus
    zc=up[:,2]+.02; u=up[:,0]/zc*7.5; v=up[:,1]/zc*7.5
    ci=S(base,u*.55+v*.2,v*.12,u*0+.2,N/18.)*S(det,u*.9,v*.22,u*0+.7,N/16.); ci=sm(.24,.52,ci)*sm(.05,.22,up[:,2])*.55*T
    cc=np.array([1.5,.62,.50])*(.45+.9*sm(-.2,1,cs))[:,None] if mode=='sunset' else np.array([.02,.017,.035])*np.ones((len(up),1))
    out=out*(1-ci[:,None])+cc*ci[:,None]
    if mode=='night':
        st=r2.random(len(up)); br=(st>.9992)*(r2.random(len(up))**3)*1.3*sm(.1,.35,up[:,2])*(T**4); out+=br[:,None]*np.array([.9,.95,1.1])
    return out.reshape(j1-j0,W,3).astype('f4')
if __name__=='__main__':
    nb=16; ed=np.linspace(0,H//2,nb+1).astype(int)
    with Pool(3) as p: top=np.concatenate(p.map(row,list(zip(ed[:-1],ed[1:])),chunksize=1),0)
    full=np.concatenate([top,top[::-1]*.55],0)
    np.save(f'sky/{mode}.npy',full)
    from PIL import Image
    x=top*1.0; x=x/(1+x*.55); Image.fromarray((np.clip(x,0,1)**(1/2.2)*255).astype('u1')).resize((1600,400)).save(f'sky/{mode}.png'); print(mode,full.shape,full.max())
