# room textures: walnut, stone, rug, art, onyx
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,map_coordinates
def fb(h,w,fy,fx,octs=5,seed=0):
    r=np.random.default_rng(seed);o=np.zeros((h,w));a=1
    for k in range(octs):
        g=r.random((fy,fx)); y=np.arange(h)*fy/h;x=np.arange(w)*fx/w
        o+=a*map_coordinates(g,np.meshgrid(y,x,indexing='ij'),order=3,mode='grid-wrap');a*=.5;fy=min(fy*2,h);fx=min(fx*2,w)
    return (o-o.min())/(o.max()-o.min())
def ramp(t,st): xs=[s[0] for s in st];return np.stack([np.interp(t,xs,[s[1][c] for s in st]) for c in range(3)],-1)
def sv(a,f,q=88): Image.fromarray((np.clip(a,0,1)*255).astype('u1')).save('rt/'+f,quality=q,method=5)
n=1024
warp=fb(n,n,2,3,4,1); g=fb(n,n,3,44,3,2)*.5+fb(n,n,6,170,3,3)*.32+fb(n,n,2,9,3,4)*.6+warp*.3; g=(g-g.min())/np.ptp(g)
pl=np.repeat(np.random.default_rng(4).random(8),n//8)[None,:]*.22; t=np.clip(g*.85+pl-.05,0,1)
w=ramp(t,[(0,(.10,.052,.030)),(.35,(.20,.108,.062)),(.6,(.30,.172,.100)),(1,(.43,.265,.165))]); seam=(np.arange(n)%(n//8)<2)[None,:,None]; w=w*(1-.6*seam); sv(w,'walnut.webp')
a=fb(n,n,4,4,6,7); b=fb(n,n,3,3,6,8); vein=np.exp(-np.abs(a-.5)*46)*.8+np.exp(-np.abs(b-.46)*70)*.6; base=fb(n,n,6,6,6,9)
s=ramp(base*.7+.15,[(0,(.055,.058,.066)),(1,(.135,.135,.146))])+vein[...,None]*np.array([.33,.29,.25])*(.25+.75*fb(n,n,5,5,3,10))[...,None]; j=((np.arange(n)<2)|(np.arange(n)==n-1)); s=np.where(j[:,None,None]|j[None,:,None],s*.45,s); sv(s,'stone.webp')
o=fb(n,n,3,3,6,12); o2=fb(n,n,5,2,6,13); v=np.sin((o*3+o2*2.2)*9)*.5+.5; sv(ramp(v,[(0,(.50,.17,.05)),(.4,(.86,.42,.13)),(.75,(1,.70,.34)),(1,(1,.90,.70))]),'onyx.webp')
# rug: deco fans, deep teal with coral + sand border
W,H=1840,1360;im=Image.new('RGB',(W,H),(12,52,56));d=ImageDraw.Draw(im)
R=92
for r in range(-1,H//(R//2)+3):
    for c in range(-1,W//(2*R)+2):
        x=c*2*R+(R if r%2 else 0);y=r*R//2
        for k,cc in((1,(17,66,69)),(.8,(12,52,56)),(.62,(24,82,82)),(.45,(12,52,56)),(.27,(196,106,84))): d.ellipse([x-R*k,y-R*k,x+R*k,y+R*k],fill=cc)
for i,(m,cc) in enumerate(((0,(9,34,38)),(56,(214,112,88)),(70,(9,34,38)),(104,(226,186,140)),(110,(9,34,38)))): 
    e=[(0,56),(56,70),(70,104),(104,110),(110,124)][i]
    for q in range(*e): d.rectangle([q,q,W-1-q,H-1-q],outline=cc)
A=np.asarray(im)/255.; A=A*(.80+.34*np.random.default_rng(1).random((H,W,1)))*(.86+.24*fb(H,W,9,12,4,20))[...,None]; sv(A,'rug.webp',84)
# art: abstract sunset with a spade as the sun's shadow
W,H=1400,1000;yy,xx=np.mgrid[0:H,0:W]/np.array([H,W])[:,None,None]
c=ramp(yy+.05*fb(H,W,4,5,4,30),[(0,(.07,.10,.28)),(.3,(.42,.18,.38)),(.5,(.93,.35,.29)),(.66,(1,.63,.30)),(.69,(.05,.30,.36)),(1,(.02,.10,.16))])
r=np.hypot((xx-.5)*W/H,yy-.52); 
for i in range(9): band=(np.abs(yy-(.52+.02*i*1.4))<.0025*(i+1)*.8); r=np.where(band,9,r)
sun=1/(1+np.exp((r-.29)*400)); c=c*(1-sun[...,None])+ramp((yy-.23)/.58,[(0,(1,.86,.45)),(1,(1,.33,.40))])*sun[...,None]
im=Image.fromarray((np.clip(c,0,1)*255).astype('u1'));m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m);cx,cy,q=W/2,H*.50,150
d.polygon([(cx,cy-q*1.15),(cx-q*.98,cy+q*.12),(cx+q*.98,cy+q*.12)],fill=255);d.ellipse([cx-q*1.03,cy-q*.22,cx-q*.0+12,cy+q*.72],fill=255);d.ellipse([cx-12,cy-q*.22,cx+q*1.03,cy+q*.72],fill=255);d.polygon([(cx,cy+q*.2),(cx-q*.42,cy+q*1.12),(cx+q*.42,cy+q*1.12)],fill=255)
m=m.filter(ImageFilter.GaussianBlur(9)).point(lambda v:255 if v>127 else 0).filter(ImageFilter.GaussianBlur(1)); im.paste(Image.new('RGB',(W,H),(14,16,34)),(0,0),m)
A=np.asarray(im)/255.*(.90+.2*fb(H,W,60,90,3,31))[...,None]; sv(A,'art.webp',88)
