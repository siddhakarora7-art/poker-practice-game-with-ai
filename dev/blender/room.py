# room.py build|bake MODE|probe MODE|view MODE [spp]
import bpy,sys,math,json,random,numpy as np,time,os
from mathutils import Vector,Matrix
act=sys.argv[1]; mode=sys.argv[2] if len(sys.argv)>2 else 'sunset'; TH=int(os.environ.get('TH','3'))
R=random.Random(5); pi=math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
# name:(rgb, rough, metal, tex, metres per repeat, emission rgb, strength, group)
M={'stone':((1,1,1),.16,0,'stone',1.6),'rug':((1,1,1),.95,0,'rug',0),'plaster':((.80,.74,.69),.9,0,None,1),'walnut':((1,1,1),.42,0,'walnut',1.1),'flute':((.95,.9,.88),.45,0,'walnut',1.1),
'bronze':((.075,.058,.05),.38,.8,None,1),'brass':((.86,.60,.30),.22,1,None,1),'curtain':((.70,.60,.55),.95,0,None,1),'teal':((.030,.155,.165),.82,0,None,1),'coral':((.70,.235,.175),.85,0,None,1),'sand':((.62,.53,.45),.9,0,None,1),
'dark':((.028,.026,.032),.45,0,None,1),'deck':((.50,.40,.34),.7,0,'walnut',.9),'tile':((.05,.30,.34),.25,0,None,1),'leaf':((.045,.115,.042),.55,0,None,1),'trunk':((.20,.14,.10),.9,0,None,1),'pot':((.55,.50,.47),.6,0,None,1),'art':((1,1,1),.7,0,'art',0),
'bottleA':((.05,.16,.07),.06,0,None,1),'bottleB':((.34,.12,.025),.06,0,None,1),'bottleC':((.45,.50,.52),.05,0,None,1),'bottleD':((.24,.03,.05),.06,0,None,1),
# emitters
'onyx':((1,1,1),.4,0,'onyx',.9,(1,.62,.30),2.2),'cove':((0,0,0),1,0,None,1,(1,.60,.30),9),'coveB':((0,0,0),1,0,None,1,(1,.34,.30),6),'neonP':((0,0,0),1,0,None,1,(1,.10,.32),30),'neonT':((0,0,0),1,0,None,1,(.06,.85,.95),20),'globe':((0,0,0),1,0,None,1,(1,.70,.42),9),'bulb':((0,0,0),1,0,None,1,(1,.62,.28),45),'pendant':((0,0,0),1,0,None,1,(1,.80,.58),13),'under':((0,0,0),1,0,None,1,(1,.26,.18),7),
# transparent, not baked
'glass':((1,1,1),.04,0,None,1),'water':((0,0,0),.05,0,None,1)}
EM=[k for k,v in M.items() if len(v)>5]; NB=EM+['glass','water','leaf']
A={}
def add(m,vs,fs,uv=None):
    a=A.setdefault(m,([],[],[])); b=len(a[0]); a[0].extend(vs)
    for i,f in enumerate(fs): a[1].append(tuple(b+k for k in f)); a[2].append(uv[i] if uv else None)
def xf(vs,loc=(0,0,0),rz=0,s=1):
    c,n=math.cos(rz),math.sin(rz); return [(loc[0]+(x*c-y*n)*s,loc[1]+(x*n+y*c)*s,loc[2]+z*s) for x,y,z in vs]
def box(m,c,s,rz=0,bv=.0):
    x,y,z=[k/2 for k in s]
    if bv<=0:
        v=[(sx*x,sy*y,sz*z) for sz in(-1,1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]; f=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        add(m,xf(v,c,rz),f); return
    rr(m,c,s,rz,bv)
def loft(m,rings,closed=True,cap0=True,cap1=True,loc=(0,0,0),rz=0):
    n=len(rings[0]); v=[p for r in rings for p in r]; f=[]
    for i in range(len(rings)-1):
        for j in range(n if closed else n-1): a=i*n+j;b=i*n+(j+1)%n; f.append((a,b,b+n,a+n))
    if cap0: f.append(tuple(range(n-1,-1,-1)))
    if cap1: f.append(tuple(range((len(rings)-1)*n,len(rings)*n)))
    add(m,xf(v,loc,rz),f)
def rrect(x,y,r,k=5):
    p=[]
    for sx,sy,a0 in((1,-1,-90),(1,1,0),(-1,1,90),(-1,-1,180)):
        for i in range(k+1): q=math.radians(a0+90*i/k); p.append((sx*(x-r)+r*math.cos(q),sy*(y-r)+r*math.sin(q)))
    return p
def rr(m,c,s,rz=0,b=.03,rad=None):
    x,y,z=[k/2 for k in s]; b=min(b,z*.98,x*.9,y*.9); rad=max(rad or b,b); rings=[]
    for sgn,rng in((-1,range(0,5)),(1,range(4,-1,-1))):
        for i in rng: q=pi/2*i/4; ins=b*(1-math.sin(q)); zz=sgn*(z-b+b*math.cos(q)); rings.append([(px,py,zz) for px,py in rrect(x-ins,y-ins,max(rad-ins,.002))])
    loft(m,rings,loc=c,rz=rz)
def lathe(m,prof,loc=(0,0,0),n=20,cap=True): loft(m,[[(r*math.cos(2*pi*i/n),r*math.sin(2*pi*i/n),z) for i in range(n)] for r,z in prof],loc=loc,cap0=cap,cap1=cap)
def tube(m,pts,r,n=8,closed=False):
    P=[Vector(p) for p in pts]; rings=[]; up=Vector((0,0,1))
    for i,p in enumerate(P):
        t=(P[(i+1)%len(P)]-P[i-1]) if closed or 0<i<len(P)-1 else (P[1]-P[0] if i==0 else P[-1]-P[-2]); t.normalize(); s=t.cross(up if abs(t.z)<.95 else Vector((1,0,0))).normalized(); u=s.cross(t)
        rings.append([tuple(p+(s*math.cos(2*pi*k/n)+u*math.sin(2*pi*k/n))*r) for k in range(n)])
    if closed: rings.append(rings[0])
    loft(m,rings,cap0=not closed,cap1=not closed)
def sweep(m,out,prof,smoothclosed=True):
    """out(k)->(x,y,nx,ny) list ; prof [(offset,z)]"""
    loft(m,[[ (x+nx*o,y+ny*o,z) for x,y,nx,ny in out] for o,z in prof],cap0=False,cap1=False)
def quad(m,p,uv=None,tw=(0,0,1.3)): # always faces the middle of the room
    a,b,c=[Vector(q) for q in p[:3]]; n=(b-a).cross(c-a); ce=(a+c)/2
    if n.dot(Vector(tw)-ce)<0: p=list(p)[::-1]; uv=uv[::-1] if uv else None
    add(m,p,[(0,1,2,3)],[uv] if uv else None)
# ------- table outline
TA,TB,TN=1.2,.74,2.5
def outline(n=144,ins=0):
    P=[]
    for i in range(n):
        t=2*pi*i/n; c,s=math.cos(t),math.sin(t); x=TA*math.copysign(abs(c)**(2/TN),c); y=TB*math.copysign(abs(s)**(2/TN),s); P.append((x,y))
    o=[]
    for i in range(n):
        (x0,y0),(x1,y1)=P[i-1],P[(i+1)%n]; tx,ty=x1-x0,y1-y0; l=math.hypot(tx,ty); nx,ny=ty/l,-tx/l; o.append((P[i][0]+nx*ins,P[i][1]+ny*ins,nx,ny))
    return o
def seats():
    o=outline(1440); L=[0]
    for i in range(1,1440): L.append(L[-1]+math.hypot(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]))
    tot=L[-1]+math.hypot(o[0][0]-o[-1][0],o[0][1]-o[-1][1]); s0=L[1080]; r=[]
    # hero at bottom centre; six others spread, slightly bunched to the far side
    for k,f in enumerate((0,.243,.343,.438,.531,.627,.737)):
        s=(s0-f*tot)%tot; i=min(range(1440),key=lambda j:abs(L[j]-s)); r.append([round(v,4) for v in o[i]])
    return r
S=seats()
def table():
    o=outline()
    sweep('T_leather',o,[(-.138,.748),(-.140,.770),(-.128,.790),(-.104,.803),(-.070,.808),(-.034,.802),(-.008,.784),(.004,.758),(.002,.730),(-.012,.712)])
    sweep('T_wood',o,[(-.255,.7475),(-.250,.7485),(-.136,.7485)])
    sweep('T_brass',o,[(-.259,.7470),(-.2595,.7500),(-.2525,.7500),(-.252,.7470)]); sweep('T_brass',o,[(-.004,.728),(.007,.724),(.007,.712),(-.004,.708)])
    sweep('T_wood',o,[(-.012,.716),(-.030,.700),(-.045,.655),(-.075,.640),(-.40,.640)])
    n=len(o); add('T_felt',[(x+nx*-.256,y+ny*-.256,.7480) for x,y,nx,ny in o]+[(0,0,.7480)],[(i,(i+1)%n,n) for i in range(n)],[[((o[k][0]-o[k][2]*.256)/2.1+.5,(o[k][1]-o[k][3]*.256)/1.05+.5) if k<n else (.5,.5) for k in(i,(i+1)%n,n)] for i in range(n)])
    sweep('T_under',o,[(-.20,.636),(-.215,.630),(-.235,.636)])
    for sx in(-1,1):
        k=40; ring=lambda r,z:[(sx*.56+(r+.010*(i%2))*math.cos(2*pi*i/k),(r+.010*(i%2))*math.sin(2*pi*i/k),z) for i in range(k)]
        loft('T_wood',[ring(.20,.05),ring(.185,.12),ring(.185,.58),ring(.24,.64)]); lathe('T_brass',[(.27,0),(.27,.03),(.225,.045),(.22,.065)],(sx*.56,0,0),40)
    # cup holders between seats
    q=outline(720)
    for i in range(7):
        a,b=S[i],S[(i+1)%7]; ia,ib=[min(range(720),key=lambda j:math.hypot(q[j][0]-e[0],q[j][1]-e[1])) for e in(a,b)]; d=(ia-ib)%720; p=q[int(ia-d*(.42 if i==0 else .58 if i==6 else .5))%720]; c=(p[0]-p[2]*.196,p[1]-p[3]*.196,0)
        lathe('T_brass',[(.047,.7488),(.047,.7525),(.041,.7528),(.040,.7488),(.040,.700)],c,28,False); lathe('T_dark',[(.0405,.7005),(.0001,.7005)],c,28,False); CUPS.append([round(c[0],4),round(c[1],4)])
CUPS=[]
def chair(loc,rz):
    def P(vs): return xf(vs,loc,rz)
    k=26; back=[]
    for lay,(ri,ro) in enumerate(((.262,.31),)):
        rings=[]
        for j in range(k+1):
            a=math.radians(-196+212*j/k); e=min(1,(1-abs(j/k-.5)*2)*3.2); top=.60+.27*(math.sin(e*pi/2)); c,s=math.cos(a),math.sin(a); prof=[(ri,.40),(ri-.018,.50),(ri-.012,top-.05),(ri+.006,top-.012),((ri+ro)/2,top),(ro-.006,top-.014),(ro,top-.06),(ro-.004,.40)]
            rings.append([(c*r,s*r-.02,z) for r,z in prof])
    loft('C_fabric',[P(r) for r in rings])
    rr2=[]; 
    b=.045
    for i in range(6): q=pi/2*i/5; rr2.append([(x,y+.02,.36+b-b*math.cos(q)) for x,y in rrect(.248-b*(1-math.sin(q)),.250-b*(1-math.sin(q)),.13)])
    for i in range(5,-1,-1): q=pi/2*i/5; rr2.append([(x,y+.02,.47-b+b*math.cos(q)*(1+.0)) for x,y in rrect(.248-b*(1-math.sin(q)),.250-b*(1-math.sin(q)),.13)])
    loft('C_seat',[P(r) for r in rr2])
    for sx in(-1,1):
        for sy in(-1,1): tube('C_brass',P([(sx*.17,sy*.16,.37),(sx*.225,sy*.22,.0)]),.011,8)
def props():
    o=outline(96); # pendant
    sweep('P_brass',[(x*.62,y*.62,nx,ny) for x,y,nx,ny in o],[(-.030,2.30),(-.030,2.375),(.030,2.375),(.030,2.30),(.026,2.30),(.026,2.368),(-.026,2.368),(-.026,2.30),(-.030,2.30)])
    sweep('P_glow',[(x*.62,y*.62,nx,ny) for x,y,nx,ny in o],[(-.026,2.306),(-.015,2.296),(.015,2.296),(.026,2.306)])
    for sx in(-1,1):
        for sy in(-1,1): tube('P_brass',[(sx*.62,sy*.36,2.37),(sx*.62,sy*.36,3.6)],.004,6)
# ------- room
X0,X1,Y0,Y1,ZC=-6,6,-4.3,4.4,3.25
def room():
    quad('stone',[(X0,Y0,0),(X1,Y0,0),(X1,Y1,0),(X0,Y1,0)])
    # rug
    rw,rd=2.55,1.88; box('dark',(0,0,.006),(rw*2,rd*2,.012)); quad('rug',[(-rw,-rd,.0135),(rw,-rd,.0135),(rw,rd,.0135),(-rw,rd,.0135)],[(0,0),(1,0),(1,1),(0,1)])
    # ceiling with an oval recess
    o=[(x*1.85,y*2.25,nx,ny) for x,y,nx,ny in outline(96)]; n=len(o); hx,hy=2.9,2.2
    def onrect(x,y): s=1/max(abs(x)/hx,abs(y)/hy); return (x*s,y*s)
    rc=[onrect(x,y) for x,y,_,_ in o]
    add('plaster',[(x,y,ZC) for x,y,_,_ in o]+[(x,y,ZC) for x,y in rc],[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    for a in(((X0,Y0),(X1,Y0),(X1,-hy),(X0,-hy)),((X0,hy),(X1,hy),(X1,Y1),(X0,Y1)),((X0,-hy),(-hx,-hy),(-hx,hy),(X0,hy)),((hx,-hy),(X1,-hy),(X1,hy),(hx,hy))): quad('plaster',[(x,y,ZC) for x,y in reversed(a)])
    # corners of the hx/hy rect that the radial map skips
    sweep('plaster',o,[(0,ZC),(0,ZC+.06),(.16,ZC+.06),(.16,ZC+.34)][::-1]); sweep('cove',o,[(.10,ZC+.075),(.14,ZC+.075)])
    add('plaster',[(x+nx*.17,y+ny*.17,ZC+.34) for x,y,nx,ny in o],[tuple(range(n-1,-1,-1))])
    for i in range(-19,20):
        x=i*.125; hw=2.25*TB*(max(0,1-abs(x/(1.85*TA))**TN))**(1/TN)
        if hw>.1: box('walnut',(x,0,ZC+.29),(.045,hw*2,.09))
    for x,y in DOWN: lathe('brass',[(.062,ZC-.012),(.062,ZC+.0),(.045,ZC-.002),(.045,ZC+.03)],(x,y,0),20,False); lathe('globe',[(.0001,ZC-.001),(.044,ZC-.001)],(x,y,0),20,False)
    # window wall
    for i in range(7): box('bronze',(X0+i*2,Y1,ZC/2),(.07,.13,ZC))
    box('bronze',(0,Y1,.04),(12,.14,.08)); box('bronze',(0,Y1,ZC-.09),(12,.16,.18)); box('bronze',(0,Y1,2.72),(12,.06,.045))
    for i in range(6): x=X0+i*2; quad('glass',[(x+.03,Y1,.08),(x+1.97,Y1,.08),(x+1.97,Y1,ZC-.18),(x+.03,Y1,ZC-.18)])
    # sheer curtains
    for x0,x1 in((X0+.12,X0+1.25),(X1-1.25,X1-.12)):
        k=90; v=[];
        for z in(0.02,1.1,2.2,ZC-.02):
            for i in range(k+1): t=i/k; v.append((x0+(x1-x0)*t+.012*math.sin(t*61+z),Y1-.24+.055*math.sin(t*74)+.02*math.sin(t*31+z*1.4),z))
        add('curtain',v,[(j*(k+1)+i,j*(k+1)+i+1,(j+1)*(k+1)+i+1,(j+1)*(k+1)+i) for j in range(3) for i in range(k)])
    # left wall: fluted walnut, onyx bar niche
    def flutes(x,y0,y1,z0,z1,nx,w=.07):
        k=int((y1-y0)/w); v=[];f=[]
        for i in range(k):
            for j in range(5): q=pi*j/4; y=y0+i*w+w/2-math.cos(q)*w/2; v+=[(x+nx*math.sin(q)*w*.38,y,z0),(x+nx*math.sin(q)*w*.38,y,z1)]
        for i in range(k*5-1): a=i*2; f.append((a,a+2,a+3,a+1) if nx>0 else (a,a+1,a+3,a+2))
        add('flute',v,f)
    BY0,BY1=-.6,2.9
    flutes(X0+.02,Y0,BY0,0,ZC,1); flutes(X0+.02,BY1,Y1-.1,0,ZC,1); quad('walnut',[(X0+.02,BY0,2.5),(X0+.02,BY1,2.5),(X0+.02,BY1,ZC),(X0+.02,BY0,ZC)][::-1])
    quad('onyx',[(X0-.18,BY0,1.0),(X0-.18,BY1,1.0),(X0-.18,BY1,2.5),(X0-.18,BY0,2.5)][::-1]); box('walnut',(X0-.02,(BY0+BY1)/2,.5),(.36,BY1-BY0,1.0)); box('walnut',(X0-.07,BY0,1.75),(.24,.05,1.5)); box('walnut',(X0-.07,BY1,1.75),(.24,.05,1.5)); box('walnut',(X0-.07,(BY0+BY1)/2,2.5),(.24,BY1-BY0+.05,.05))
    box('stone',(X0+.0,(BY0+BY1)/2,1.02),(.42,BY1-BY0+.1,.04))
    def bottle(x,y,z):
        m=R.choice(['bottleA','bottleB','bottleB','bottleC','bottleC','bottleD']); r=R.uniform(.030,.041); h=R.uniform(.15,.21); t=R.uniform(.06,.11)
        lathe(m,[(r*.9,0),(r,.008),(r,h*.82),(r*.86,h*.93),(.012,h),(.011,h+t),(.014,h+t),(.014,h+t+.018)],(x,y,z),14); 
        if R.random()<.5: lathe('brass',[(.0125,h+t-.03),(.0145,h+t-.03),(.0145,h+t+.03),(.0001,h+t+.031)],(x,y,z),10)
        else: lathe('dark',[(.0145,h+t-.01),(.015,h+t+.03),(.0001,h+t+.031)],(x,y,z),10)
        lathe('sand',[(r*1.012,h*.25),(r*1.012,h*.62)],(x,y,z),14,False)
    for z in(1.04,1.50,1.94):
        if z>1.1: box('bronze',(X0-.05,(BY0+BY1)/2,z-.012),(.20,BY1-BY0-.05,.018))
        y=BY0+.12
        while y<BY1-.1: bottle(X0-.05+R.uniform(-.03,.02),y,z); y+=R.uniform(.088,.155)
    # bar counter
    cx=-4.55; rr('dark',(cx,1.15,1.075),(.62,3.9,.05),0,.02); box('walnut',(cx-.04,1.15,.53),(.44,3.6,1.04)); 
    flutes(cx+.185,-.64,2.94,.12,1.03,1,.06); tube('brass',[(cx+.36,-.6,.2),(cx+.36,2.9,.2)],.018,10); box('cove',(cx+.24,1.15,1.042),(.03,3.5,.008))
    for y in(-.1,1.15,2.4): tube('brass',[(cx+.36,y,.2),(cx+.2,y,.2)],.010,8)
    for y in(-.1,.75,1.6,2.45):
        x=cx+.78; lathe('teal',[(.0001,.70),(.17,.70),(.19,.72),(.19,.76),(.17,.785),(.0001,.79)],(x,y,0),26); lathe('brass',[(.018,.02),(.018,.70)],(x,y,0),12); lathe('brass',[(.20,0),(.20,.012),(.03,.03)],(x,y,0),26); tube('brass',[(x+.15*math.cos(a*pi/12),y+.15*math.sin(a*pi/12),.28) for a in range(24)],.008,6,True)
    # neon sign above the bar
    cu=bpy.data.curves.new('t','FONT'); cu.body='Nightriver'; cu.font=bpy.data.fonts.load(os.path.abspath('rt/tilt.ttf')); cu.size=.62; cu.extrude=.008; cu.align_x='CENTER'; ob=bpy.data.objects.new('t',cu); col.objects.link(ob); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); xs=[v.co.x for v in me.vertices]; add('neonP',[(X0+.10+v.co.z,1.15+v.co.x*1.0,2.66+v.co.y) for v in me.vertices],[tuple(p.vertices) for p in me.polygons]); bpy.data.objects.remove(ob)
    # right wall: panelling, art, lounge
    quad('walnut',[(X1,Y0,0),(X1,Y1,0),(X1,Y1,ZC),(X1,Y0,ZC)]); flutes(X1-.02,2.95,Y1-.1,0,ZC,-1); flutes(X1-.02,Y0,-.55,0,ZC,-1)
    box('bronze',(X1-.04,1.2,1.78),(.05,2.62,1.92)); quad('art',[(X1-.07,-.05,.87),(X1-.07,2.45,.87),(X1-.07,2.45,2.69),(X1-.07,-.05,2.69)][::1],[(1,0),(0,0),(0,1),(1,1)]); box('brass',(X1-.22,1.2,2.86),(.04,1.5,.03)); box('cove',(X1-.22,1.2,2.842),(.025,1.45,.006))
    # curved sofa
    def sofa(cx,cy,r0,a0,a1):
        k=28
        def arcring(prof): return [[(cx+r*math.cos(a),cy+r*math.sin(a),z) for r,z in prof] for a in[math.radians(a0+(a1-a0)*i/k) for i in range(k+1)]]
        loft('coral',arcring([(r0,.13),(r0-.02,.30),(r0+.01,.40),(r0+.06,.435),(r0+.60,.43),(r0+.62,.13)])); loft('coral',arcring([(r0+.56,.13),(r0+.545,.60),(r0+.58,.76),(r0+.67,.80),(r0+.77,.76),(r0+.80,.60),(r0+.78,.13)])); loft('dark',arcring([(r0+.05,.0),(r0+.05,.13),(r0+.72,.13),(r0+.72,0)]))
    sofa(3.55,1.35,1.35,-62,62)
    for a,m in((-40,'teal'),(-28,'sand'),(38,'teal')): q=math.radians(a); rr(m,(3.55+1.82*math.cos(q),1.35+1.82*math.sin(q),.63),(.16,.42,.40),q,.075,.08)
    lathe('stone',[(.0001,.36),(.42,.36),(.43,.37),(.43,.395),(.42,.40),(.0001,.40)],(3.95,1.35,0),40); lathe('brass',[(.24,0),(.24,.015),(.05,.03),(.05,.36)],(3.95,1.35,0),24)
    lathe('brass',[(.16,0),(.16,.015),(.012,.03),(.012,1.45)],(5.45,3.45,0),20); lathe('globe',[(.0001,1.42),(.10,1.45),(.155,1.54),(.165,1.62),(.14,1.71),(.08,1.77),(.0001,1.785)],(5.45,3.45,0),24)
    # back wall
    quad('walnut',[(X1,Y0,0),(X0,Y0,0),(X0,Y0,ZC),(X1,Y0,ZC)][::-1]); box('dark',(0,Y0+.03,1.2),(1.9,.05,2.4)); box('brass',(-.06,Y0+.08,1.1),(.02,.04,.9)); box('brass',(.06,Y0+.08,1.1),(.02,.04,.9))
    for x in(-3.4,-1.9,1.9,3.4): box('coveB',(x,Y0+.05,1.7),(.03,.02,1.9)); 
    # plants
    def palm(x,y,z0,h,n,L,lean=0,seed=0):
        q=random.Random(seed); pts=[(x+lean*(t**1.6),y,z0+h*t) for t in[i/7 for i in range(8)]]; 
        for i in range(7): p,p2=pts[i],pts[i+1]; r=.085*(1-.35*i/7)*(h/3.2); loft('trunk',[[(p[0]+rr_*math.cos(a),p[1]+rr_*math.sin(a),zz) for a in[2*pi*k/10 for k in range(10)]] for rr_,zz in((r*1.12,p[2]),(r*.94,p2[2]))])
        cx,cy,cz=pts[-1]
        for i in range(n):
            a=2*pi*i/n*1.0+q.uniform(-.25,.25); up=q.uniform(.1,1.15); l=L*q.uniform(.8,1.1); prev=None; seg=13; d=Vector((math.cos(a),math.sin(a),0)); side=Vector((-math.sin(a),math.cos(a),0)); sp=[]
            for j in range(seg+1):
                t=j/seg; sp.append(Vector((cx,cy,cz))+d*(l*t*(1-.12*t))+Vector((0,0,l*(up*t-(.62+up*.75)*t*t))))
            for j in range(1,seg+1):
                p=sp[j]; tan=(sp[j]-sp[j-1]).normalized(); t=j/seg; w=l*.34*math.sin(pi*min(1,t*.9+.12))**.7; 
                for s in(-1,1):
                    for off in(0,.5):
                        b=p-tan*(l/seg)*off; tip=b+side*s*w*q.uniform(.9,1.05)+tan*w*.55+Vector((0,0,-w*q.uniform(.25,.55))); e=tan*(l/seg)*.24; add('leaf',[tuple(b-e),tuple(b+e),tuple(tip)],[(0,1,2)])
    lathe('pot',[(.20,0),(.27,.05),(.29,.5),(.26,.52),(.25,.46),(.0001,.46)],(-5.35,3.55,0),28); palm(-5.35,3.55,.45,.95,15,1.0,0,3)
    lathe('pot',[(.18,0),(.25,.05),(.26,.42),(.23,.44),(.22,.40),(.0001,.40)],(5.3,-1.1,0),28); palm(5.3,-1.1,.4,.85,13,.9,0,5)
    # terrace
    quad('deck',[(-11,Y1,-.02),(11,Y1,-.02),(11,6.15,-.02),(-11,6.15,-.02)]); PX,PY0,PY1=5.2,6.15,8.9
    for a in(((-11,6.15),(-PX,6.15),(-PX,9.4),(-11,9.4)),((PX,6.15),(11,6.15),(11,9.4),(PX,9.4))): quad('deck',[(x,y,-.02) for x,y in a])
    quad('tile',[(-PX,PY0,-1),(PX,PY0,-1),(PX,PY1,-1),(-PX,PY1,-1)]); quad('tile',[(-PX,PY1,-1),(PX,PY1,-1),(PX,PY1,-.09),(-PX,PY1,-.09)][::-1]); quad('tile',[(-PX,PY0,-1),(-PX,PY1,-1),(-PX,PY1,-.02),(-PX,PY0,-.02)]); quad('tile',[(PX,PY0,-1),(PX,PY1,-1),(PX,PY1,-.02),(PX,PY0,-.02)][::-1]); box('stone',(0,PY0-.09,.0),(PX*2+.3,.20,.05))
    quad('water',[(-PX,PY0,-.075),(PX,PY0,-.075),(PX,PY1,-.075),(-PX,PY1,-.075)])
    for x in[-10+i*2 for i in range(11)]:
        if abs(x)>PX-.1: tube('bronze',[(x,9.3,-.02),(x,9.3,1.02)],.02,8)
    for a,b in((-11,-PX),(PX,11)): quad('glass',[(a,9.3,.05),(b,9.3,.05),(b,9.3,1.0),(a,9.3,1.0)]); tube('bronze',[(a,9.3,1.03),(b,9.3,1.03)],.018,8)
    box('neonT',(0,PY1-.01,-.115),(PX*2,.02,.02))
    for sx in(-1,1):
        x=sx*7.4
        for dx in(-.75,.75):
            rr('sand',(x+dx,7.2,.30),(.62,1.35,.10),0,.04); 
            v=[(-.31,0,0),(.31,0,0),(.31,.62,.42),(-.31,.62,.42),(-.31,-.03,-.09),(.31,-.03,-.09),(.31,.60,.33),(-.31,.60,.33)]; add('sand',xf(v,(x+dx,7.87,.35)),[(0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(1,5,6,2),(3,7,4,0)]); box('dark',(x+dx,7.3,.13),(.56,1.5,.24))
        lathe('globe',[(.0001,.02),(.12,.05),(.17,.17),(.12,.29),(.0001,.32)],(x,7.6,0),20)
    for i,(x,y,h,ln,sd) in enumerate(((-6.35,8.5,3.0,.35,1),(-8.8,7.9,3.9,-.4,2),(6.2,8.7,3.5,-.25,4),(8.9,8.1,3.1,.4,6))): lathe('pot',[(.26,0),(.36,.06),(.38,.55),(.34,.58),(.32,.5),(.0001,.5)],(x,y,-.02),28); palm(x,y,.4,h,19,1.75,ln,sd)
    # festoon lights
    for (a,b,sag) in(((-6.4,8.6,3.5),(-1.6,4.7,3.15),.55),((-1.6,4.7,3.15),(3.1,4.7,3.15),.0),((3.1,4.7,3.15),(6.2,8.7,3.9),.55),((-8.8,7.9,4.1),(-6.4,8.6,3.5),.3)):
        if sag==0: continue
        k=26; pts=[(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-sag*4*t*(1-t)) for t in[i/k for i in range(k+1)]]; tube('dark',pts,.006,5)
        for i in range(1,k,2): p=pts[i]; lathe('bulb',[(.0001,-.085),(.018,-.075),(.024,-.055),(.018,-.03),(.008,-.015),(.0001,-.014)],p,8)
DOWN=[(-5.5,y) for y in(-3.7,-2.6,-1.5,3.6)]+[(5.5,y) for y in(-3.7,-2.6,-1.5,3.5)]+[(x,-3.75) for x in(-4.2,-2.6,2.6,4.2)]+[(-3.5,-2.4),(3.6,-2.4),(3.4,1.35),(-3.2,2.9),(3.0,3.3)]
def mk(name,parts,m2):
    v,f,uv=parts; me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.update(); u=me.uv_layers.new(name='UVMap'); sc_=M.get(name,((0,),0,0,None,1))[4] or 1
    for p in me.polygons:
        n=p.normal; ax=max(range(3),key=lambda i:abs(n[i])); given=uv[p.index]
        for k,li in enumerate(p.loop_indices):
            if given: u.data[li].uv=given[k]; continue
            c=me.vertices[me.loops[li].vertex_index].co; u.data[li].uv=((c.x/sc_,c.y/sc_) if ax==2 else ((c.y/sc_,c.z/sc_) if ax==0 else (c.x/sc_,c.z/sc_)))
    me.materials.append(m2); o=bpy.data.objects.new(name,me); col.objects.link(o); return o
def pmat(n):
    spec=M.get(n) or EX[n]; m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*spec[0],1); b.inputs['Roughness'].default_value=spec[1]; b.inputs['Metallic'].default_value=spec[2]
    im=None
    if spec[3]:
        tx=t.nodes.new('ShaderNodeTexImage'); tx.image=bpy.data.images.load(os.path.abspath(f'rt/{spec[3]}.webp'),check_existing=True); mx=t.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*spec[0],1); t.links.new(tx.outputs[0],mx.inputs[6]); t.links.new(mx.outputs[2],b.inputs['Base Color']); im=mx.outputs[2]
    if len(spec)>5:
        b.inputs['Emission Color'].default_value=(*spec[5],1); b.inputs['Emission Strength'].default_value=spec[6]
        if im: t.links.new(im,b.inputs['Emission Color'])
    if n=='curtain' or n=='leaf':
        # let light bleed through thin sheets
        tr=t.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(*[c*1.1 for c in spec[0]],1); mi=t.nodes.new('ShaderNodeMixShader'); mi.inputs[0].default_value=.45; ou=next(x for x in t.nodes if x.type=='OUTPUT_MATERIAL'); t.links.new(b.outputs[0],mi.inputs[1]); t.links.new(tr.outputs[0],mi.inputs[2]); t.links.new(mi.outputs[0],ou.inputs[0])
    return m
EX={'T_leather':((.035,.022,.022),.42,0,None),'T_wood':((1,1,1),.25,0,'walnut'),'T_brass':((.86,.60,.30),.22,1,None),'T_felt':((.02,.20,.20),.95,0,None),'T_dark':((.02,.02,.02),.4,0,None),'T_under':((0,0,0),1,0,None,1,(1,.26,.18),7),'C_fabric':((.028,.135,.145),.85,0,None),'C_seat':((.028,.135,.145),.85,0,None),'C_brass':((.86,.60,.30),.25,1,None),'P_brass':((.86,.60,.30),.25,1,None),'P_glow':((0,0,0),1,0,None,1,(1,.80,.58),13)}
def smooth(o,deg=40):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
def tidy(o):
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5) if o.name not in('leaf',) else None; bmesh.ops.recalc_face_normals(bm,faces=bm.faces) if o.name[:2] in('T_','C_','P_') or o.name in('bottleA','bottleB','bottleC','bottleD','brass','teal','coral','sand','dark','trunk','pot','bronze','globe','bulb') else None; bm.to_mesh(o.data); bm.free()
if act=='build':
    A.clear(); table(); parts=dict(A); A.clear(); chair((0,0,0),0); parts.update(A); A.clear(); props(); parts.update(A); A.clear()
    PO=[mk(k,v,pmat(k)) for k,v in parts.items()]
    for o in PO: tidy(o); smooth(o,50 if o.name!='T_wood' else 35)
    bpy.ops.object.select_all(action='DESELECT')
    for o in PO: o.select_set(True)
    ex=dict(export_format='GLB',use_selection=True,export_animations=False,export_materials='EXPORT',export_yup=True,export_image_format='NONE')
    bpy.ops.export_scene.gltf(filepath='out/props.glb',**ex)
    for o in PO: bpy.data.objects.remove(o)
    json.dump({'seats':S,'cups':CUPS,'mats':{k:[*v] for k,v in M.items()},'ex':{k:[*v] for k,v in EX.items()}},open('out/room.json','w'),separators=(',',':'))
    room(); RO=[mk(k,v,pmat(k)) for k,v in A.items()]
    for o in RO: tidy(o); smooth(o)
    bk=[o for o in RO if o.name not in NB]; bpy.ops.object.select_all(action='DESELECT')
    for o in bk: l=o.data.uv_layers.new(name='LM'); o.data.uv_layers.active=l; o.select_set(True)
    bpy.context.view_layer.objects.active=bk[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0,area_weight=.6,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
    # leaves need far fewer texels
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in bk:
        k={'trunk':.35,'deck':.5,'tile':.35,'dark':.5,'bronze':.5,'pot':.45,'sand':.6,'bottleA':.4,'bottleB':.4,'bottleC':.4,'bottleD':.4,'brass':.3,'flute':.8}.get(o.name,1.)
        if k!=1:
            u=o.data.uv_layers['LM'].data; a=np.empty(len(u)*2,'f4'); u.foreach_get('uv',a); u.foreach_set('uv',a*k)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); t0=time.time(); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='ADD',margin=.0012,shape_method='AABB'); print('pack',time.time()-t0); bpy.ops.object.mode_set(mode='OBJECT')
    print({o.name:len(o.data.polygons) for o in RO},sum(len(o.data.polygons) for o in RO))
    for o in RO: o.data.uv_layers.active_index=0; o.data.uv_layers[0].active_render=True
    bpy.ops.object.select_all(action='DESELECT')
    for o in RO: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath='out/room.glb',**ex); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('out/room.blend')); print('sizes',os.path.getsize('out/room.glb'),os.path.getsize('out/props.glb'))
else:
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath('out/room.blend')); sc=bpy.context.scene; col=sc.collection; night=mode=='night'
    RO=[o for o in bpy.data.objects if o.type=='MESH']
    for o in RO:
        if o.name in('glass',) : o.hide_render=True
        if o.name=='water':
            w=o.data.materials[0].node_tree; b=next(x for x in w.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.02,.12,.14,1); b.inputs['Emission Color'].default_value=(.05,.75,.85,1); b.inputs['Emission Strength'].default_value=1.1 if night else .35
        if o.name in EM:
            b=next(x for x in o.data.materials[0].node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Emission Strength'].default_value=M[o.name][6]*(1.0 if night else .85)
    A.clear(); occ=[]
    if act!='probe':
        table()
        for s in S[1:]: chair((s[0]+s[2]*.31,s[1]+s[3]*.31,.0135),math.atan2(-s[3],-s[2])-pi/2)
    props(); occ=[mk(k,v,pmat(k)) for k,v in A.items()]
    # world: sky + city strip
    sky=np.load(f'sky/{mode}.npy')[::2,::2]; hh,ww,_=sky.shape; sky=sky.copy(); pn=f'pano/{mode}.npy'; pn=pn if os.path.exists(pn) else f'pano/t{mode[0]}.npy'; p=np.load(pn).astype('f4'); ph,pw,_=p.shape
    x0,x1=int(ww*(.5-110/360)),int(ww*(.5+110/360)); y0,y1=int(hh*(90-44)/180),int(hh*(90+14)/180); yi=((np.arange(y0,y1)-y0)*ph/(y1-y0)).astype(int); xi=((np.arange(x0,x1)-x0)*pw/(x1-x0)).astype(int); sky[y0:y1,x0:x1]=p[yi][:,xi]; sky[y1:]=sky[y1:]*0+np.array([.03,.022,.03] if not night else [.012,.010,.018]); sky=np.minimum(sky,40)
    im=bpy.data.images.new('sky',ww,hh,float_buffer=True,alpha=False); im.colorspace_settings.name='Non-Color'; a=np.ones((hh,ww,4),'f4'); a[...,:3]=sky[::-1]; im.pixels.foreach_set(a.ravel()); im.pack()
    wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; t=wd.node_tree; t.nodes.clear(); ou=t.nodes.new('ShaderNodeOutputWorld'); bg=t.nodes.new('ShaderNodeBackground'); bg.inputs[1].default_value=1.0 if not night else 1.5; en=t.nodes.new('ShaderNodeTexEnvironment'); en.image=im; tc=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,-pi/2); t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],en.inputs[0]); t.links.new(en.outputs[0],bg.inputs[0]); t.links.new(bg.outputs[0],ou.inputs[0])
    if not night:
        a,e=math.radians(15),math.radians(6.5); s=bpy.data.lights.new('sun','SUN'); s.energy=5.5; s.color=(1,.47,.19); s.angle=.012; so=bpy.data.objects.new('sun',s); d=Vector((math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e))); so.rotation_euler=d.to_track_quat('Z','Y').to_euler(); col.objects.link(so)
    for x,y in DOWN:
        l=bpy.data.lights.new('d','SPOT'); l.energy=62 if abs(x)>5 or y<-3.6 else 40; l.color=(1,.66,.40); l.spot_size=math.radians(78); l.spot_blend=.7; l.shadow_soft_size=.045; lo=bpy.data.objects.new('d',l); lo.location=(x,y,ZC-.03); col.objects.link(lo)
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.max_bounces=7; c.diffuse_bounces=5; c.glossy_bounces=3; c.sample_clamp_indirect=4; c.caustics_reflective=False; c.caustics_refractive=False; sc.render.threads_mode='FIXED'; sc.render.threads=TH; sc.view_settings.view_transform='Raw'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; t0=time.time()
    if act in('view','probe'):
        cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co; c.samples=int(sys.argv[3]); c.use_adaptive_sampling=True
        if act=='view':
            V={'hero':((0,-1.42,1.42),(0,1.6,.80),46),'wide':((3.9,-3.6,2.3),(-1.2,1.6,1.0),62),'left':((1.5,-2.6,1.7),(-5,1.6,1.4),60)}[sys.argv[4]]; co.location=V[0]; co.rotation_euler=(Vector(V[1])-Vector(V[0])).to_track_quat('-Z','Y').to_euler(); cam.sensor_fit='VERTICAL'; cam.angle=math.radians(V[2]); sc.render.resolution_x,sc.render.resolution_y=960,540; f=f'pano/v_{mode}_{sys.argv[4]}.exr'
        else:
            cam.type='PANO'; cam.panorama_type='EQUIRECTANGULAR'; co.location=(0,0,1.25); co.rotation_euler=(pi/2,0,0); sc.render.resolution_x,sc.render.resolution_y=1024,512; f=f'pano/probe_{mode}.exr'
        sc.render.image_settings.media_type='IMAGE'; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.filepath=os.path.abspath(f); bpy.ops.render.render(write_still=True); print('RENDERED',f,time.time()-t0)
    else:
        SZ=int(sys.argv[4]) if len(sys.argv)>4 else 2048; img=bpy.data.images.new('LM',SZ,SZ,float_buffer=True,alpha=False); img.colorspace_settings.name='Non-Color'; bpy.ops.object.select_all(action='DESELECT'); bk=[o for o in RO if o.name not in NB]
        for o in bk:
            o.data.uv_layers.active_index=1; o.data.uv_layers[1].active_render=False; o.data.uv_layers[0].active_render=True
            n=o.data.materials[0].node_tree; x=n.nodes.new('ShaderNodeTexImage'); x.image=img; n.nodes.active=x; o.select_set(True)
            u=n.nodes.new('ShaderNodeUVMap'); u.uv_map='UVMap'
            for y in n.nodes:
                if y.type=='TEX_IMAGE' and y!=x: n.links.new(u.outputs[0],y.inputs[0])
        bpy.context.view_layer.objects.active=bk[0]; c.samples=int(sys.argv[3]); c.use_adaptive_sampling=False
        bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=6,use_clear=True); a=np.empty(SZ*SZ*4,'f4'); img.pixels.foreach_get(a); np.save(f'out/lm_{mode}.npy',a.reshape(SZ,SZ,4)[::-1,:,:3].astype('f2')); print('BAKED',mode,time.time()-t0)
