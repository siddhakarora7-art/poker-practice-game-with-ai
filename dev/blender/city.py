# bay city, path traced to a wide equirect strip.  city.py mode width samples out [skyfile]
import bpy,sys,math,numpy as np,random,time
from mathutils import Vector,Matrix
mode,W,SPP,out,skyf=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]
night=mode=='night'; R=random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
CAMH=118.
# ---------- materials
def mat(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); return m,t,o
def N(t,k,**kw):
    n=t.nodes.new('ShaderNode'+k)
    for a,v in kw.items(): setattr(n,a,v)
    return n
def MA(t,op,a,b=None,c=None):
    n=N(t,'Math',operation=op)
    for i,v in enumerate((a,b,c)):
        if v is None: continue
        if hasattr(v,'node'): t.links.new(v,n.inputs[i])
        else: n.inputs[i].default_value=v
    return n.outputs[0]
def facade(name,wall,glass,cw,ch,fw,fh,lit,litE,rough=.08,metal=.0,tint=None,warm=.7):
    """window grid from world position; cw/ch cell size, fw/fh glass fraction"""
    m,t,o=mat(name); L=t.links.new
    g=N(t,'NewGeometry'); s=N(t,'SeparateXYZ'); L(g.outputs['Position'],s.inputs[0]); nn=N(t,'SeparateXYZ'); L(g.outputs['True Normal'],nn.inputs[0])
    # tangent coordinate along the wall: u = -ny*x + nx*y
    u=MA(t,'SUBTRACT',MA(t,'MULTIPLY',s.outputs[1],nn.outputs[0]),MA(t,'MULTIPLY',s.outputs[0],nn.outputs[1])); z=s.outputs[2]
    cu=MA(t,'DIVIDE',u,cw); cz=MA(t,'DIVIDE',z,ch); fu=MA(t,'FRACT',cu); fz=MA(t,'FRACT',cz); iu=MA(t,'FLOOR',cu); iz=MA(t,'FLOOR',cz)
    win=MA(t,'MULTIPLY',MA(t,'LESS_THAN',MA(t,'ABSOLUTE',MA(t,'SUBTRACT',fu,.5)),fw/2),MA(t,'LESS_THAN',MA(t,'ABSOLUTE',MA(t,'SUBTRACT',fz,.5)),fh/2))
    win=MA(t,'MULTIPLY',win,MA(t,'LESS_THAN',MA(t,'ABSOLUTE',nn.outputs[2]),.5))
    oi=N(t,'ObjectInfo'); cv=N(t,'CombineXYZ'); L(iu,cv.inputs[0]); L(iz,cv.inputs[1]); L(MA(t,'MULTIPLY',oi.outputs['Random'],997.),cv.inputs[2])
    wn=N(t,'TexWhiteNoise',noise_dimensions='3D'); L(cv.outputs[0],wn.inputs[0]); r=wn.outputs[0]
    cv2=N(t,'CombineXYZ'); L(MA(t,'FLOOR',MA(t,'DIVIDE',iu,3.)),cv2.inputs[0]); L(iz,cv2.inputs[1]); L(MA(t,'MULTIPLY',oi.outputs['Random'],331.),cv2.inputs[2])
    wn2=N(t,'TexWhiteNoise',noise_dimensions='3D'); L(cv2.outputs[0],wn2.inputs[0])
    on=MA(t,'GREATER_THAN',MA(t,'ADD',MA(t,'MULTIPLY',r,.55),MA(t,'MULTIPLY',wn2.outputs[0],.45)),MA(t,'SUBTRACT',MA(t,'MULTIPLY_ADD',oi.outputs['Random'],.22,.89),lit))
    # glass panel normal jitter -> glittering reflections
    nj=N(t,'VectorMath',operation='MULTIPLY_ADD'); L(wn.outputs[1],nj.inputs[0]); nj.inputs[1].default_value=(.03,.03,.016); nj.inputs[2].default_value=(-.015,-.015,-.008)
    na=N(t,'VectorMath',operation='ADD'); L(g.outputs['Normal'],na.inputs[0]); L(nj.outputs[0],na.inputs[1])
    pw=N(t,'BsdfPrincipled'); pw.inputs['Base Color'].default_value=(*wall,1); pw.inputs['Roughness'].default_value=.7
    cvar=N(t,'MixRGB'); cvar.blend_type='MULTIPLY'; cvar.inputs[0].default_value=1; cvar.inputs[1].default_value=(*wall,1); vv=N(t,'ValToRGB'); vv.color_ramp.elements[0].color=(.62,.6,.66,1); vv.color_ramp.elements[1].color=(1.1,1.02,.95,1); L(oi.outputs['Random'],vv.inputs[0]); L(vv.outputs[0],cvar.inputs[2]); L(cvar.outputs[0],pw.inputs['Base Color'])
    pg=N(t,'BsdfPrincipled'); pg.inputs['Base Color'].default_value=(*glass,1); pg.inputs['Roughness'].default_value=rough; pg.inputs['Metallic'].default_value=metal; pg.inputs['IOR'].default_value=1.9; L(na.outputs[0],pg.inputs['Normal'])
    cr=N(t,'ValToRGB'); cr.color_ramp.interpolation='CONSTANT'; e=cr.color_ramp.elements; e[0].color=(1,.50,.18,1); e[1].position=warm*.6; e[1].color=(1,.74,.46,1); x=e.new(warm); x.color=(.78,.88,1,1); x=e.new(.965); x.color=(1,.25,.62,1); x=e.new(.982); x.color=(.2,.85,1,1)
    L(wn2.outputs[0],cr.inputs[0]); em=MA(t,'MULTIPLY',MA(t,'MULTIPLY',on,litE),MA(t,'ADD',.25,MA(t,'POWER',r,2.)))
    L(cr.outputs[0],pg.inputs['Emission Color']); L(em,pg.inputs['Emission Strength'])
    mx=N(t,'MixShader'); L(win,mx.inputs[0]); L(pw.outputs[0],mx.inputs[1]); L(pg.outputs[0],mx.inputs[2]); L(mx.outputs[0],o.inputs[0]); return m
LE=1.5 if night else .95; LT=.36 if night else .11
F=[facade('glassblue',(.10,.12,.15),(.045,.075,.11),1.6,3.8,.93,.90,LT*.8,LE,.05,.55),
   facade('glassbronze',(.14,.10,.09),(.13,.075,.06),1.5,3.8,.92,.88,LT*.75,LE,.07,.6),
   facade('white',(.72,.68,.66),(.05,.07,.10),4.2,3.4,.80,.70,LT,LE*1.15),
   facade('office',(.34,.33,.36),(.05,.07,.09),2.4,3.7,.62,.66,LT*1.05,LE),
   facade('teal',(.12,.17,.18),(.03,.11,.13),1.8,3.8,.94,.84,LT*.9,LE,.05,.5),
   facade('rose',(.62,.42,.40),(.06,.06,.09),3.6,3.3,.55,.60,LT,LE*1.1),
   facade('deco',(.75,.60,.52),(.05,.07,.1),3.2,3.4,.45,.55,LT*1.1,LE*1.2)]
def flat(n,c,ro=.7,em=None,es=0,me=0):
    m,t,o=mat(n); p=N(t,'BsdfPrincipled'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=ro; p.inputs['Metallic'].default_value=me
    if em: p.inputs['Emission Color'].default_value=(*em,1); p.inputs['Emission Strength'].default_value=es
    t.links.new(p.outputs[0],o.inputs[0]); return m
slab=flat('slab',(.80,.77,.75),.6); roofm=flat('roof',(.16,.15,.17),.9); NE=1. if night else .38
NEON=[flat(f'neon{i}',(0,0,0),.5,c,s*NE) for i,(c,s) in enumerate([((1,.09,.38),26),((.06,.78,1),20),((1,.36,.07),24),((.5,.14,1),26),((.95,.93,.85),12),((.08,1,.62),14)])]
red=flat('beacon',(0,0,0),.5,(1,.03,.02),120 if night else 60); lamp=flat('lamp',(0,0,0),.5,(1,.60,.26),(46 if night else 24)); wl=flat('wl',(0,0,0),.5,(1,.86,.66),(32 if night else 14))
# ---------- geometry batches
B={}
def batch(m): return B.setdefault(m.name,([],[],m))
def prism(poly,z0,z1,m,cap=None):
    v,f,_=batch(m); n=len(poly); b=len(v); v+= [(x,y,z0) for x,y in poly]+[(x,y,z1) for x,y in poly]
    f+=[(b+i,b+(i+1)%n,b+n+(i+1)%n,b+n+i) for i in range(n)]
    V,F_,_=batch(cap or roofm); c=len(V); V+=[(x,y,z1+.02) for x,y in poly]; F_.append(tuple(range(c,c+n)))
def rect(cx,cy,w,d,a,r=0,k=1):
    ca,sa=math.cos(a),math.sin(a); p=[]
    if r<=0: p=[(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]
    else:
        for (sx,sy,a0) in((1,-1,-90),(1,1,0),(-1,1,90),(-1,-1,180)):
            for i in range(k+1):
                q=math.radians(a0+90*i/k); p.append((sx*(w/2-r)+r*math.cos(q),sy*(d/2-r)+r*math.sin(q)))
    return [(cx+x*ca-y*sa,cy+x*sa+y*ca) for x,y in p]
objs=[]
def flush(name):
    for k,(v,f,m) in list(B.items()):
        me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(m); o=bpy.data.objects.new(name,me); col.objects.link(o)
    B.clear()
def tower(x,y,h,w,d,style=None,detail=True,z0=2):
    a=R.choice([0,0,0,R.uniform(-.5,.5)]); s=style or R.choice(['glass','glass','condo','condo','step','office','deco','twin'])
    if s=='glass':
        m=R.choice([F[0],F[0],F[1],F[4]]); r=R.choice([0,0,w*.18,w*.3]); prism(rect(x,y,w,d,a,r,6),z0,h,m)
        t=R.random()
        if t<.55: prism(rect(x,y,w*.72,d*.72,a,r*.7,6),h,h+R.uniform(6,20),m)
        n=R.choice(NEON)
        if R.random()<.6: prism(rect(x,y,w*1.012,d*1.012,a,r,6),h-2.2,h-.6,n)
        if R.random()<.3:
            for sx in(-1,1): prism(rect(x+math.cos(a)*sx*w*.503,y+math.sin(a)*sx*w*.503,.7,.9,a),z0+12,h,n)
    elif s=='condo':
        m=F[2] if R.random()<.7 else F[5]; r=R.choice([3,w*.25,w*.42]); r=min(r,w*.45,d*.45); prism(rect(x,y,w,d,a,r,7),z0,h,m)
        if detail:
            z=z0+10
            while z<h: prism(rect(x,y,w+4.2+1.6*math.sin(z*.05+x),d+4.2,a,min(r+2,d*.48),6),z,z+.55,slab,slab); z+=3.4
        prism(rect(x,y,w*.55,d*.55,a),h,h+9,F[3]); 
        if R.random()<.5: prism(rect(x,y,w+5,d+5,a,min(r+2,d*.48),6),h+.2,h+1.2,R.choice(NEON[:5]))
    elif s=='step':
        m=R.choice([F[3],F[6],F[1]]); k=1.;z=z0; hh=[h*.5,h*.75,h*.92,h]
        for e in hh:
            prism(rect(x,y,w*k,d*k,a),z,e,m); 
            if R.random()<.45: prism(rect(x,y,w*k+.6,d*k+.6,a),e-1.1,e-.2,R.choice(NEON))
            z=e;k*=.78
        prism(rect(x,y,1.6,1.6,a),h,h+R.uniform(15,42),slab)
    elif s=='twin':
        m=R.choice([F[0],F[4]]); o=w*.42
        for q,hh in((-1,h),(1,h*.86)): prism(rect(x+q*o*math.cos(a),y+q*o*math.sin(a),w*.55,d,a,4,5),z0,hh,m); prism(rect(x+q*o*math.cos(a),y+q*o*math.sin(a),w*.56,d*1.01,a,4,5),hh-2,hh-.8,NEON[R.choice([0,1,4])])
    else:
        m=F[3] if s=='office' else F[6]; prism(rect(x,y,w,d,a),z0,h,m); prism(rect(x,y,w*.5,d*.5,a),h,h+7,roofm)
        if R.random()<.35: prism(rect(x,y,w+.5,d+.5,a),h-1.4,h-.3,R.choice(NEON))
    if h>120: prism(rect(x,y,1.5,1.5,0),h+22,h+23.5,red)
def pol(az,d): return d*math.sin(math.radians(az)),d*math.cos(math.radians(az))
# far skyline: the downtown cluster across the bay, leaving a sun gap near az 15
prof=[(-46,150),(-38,240),(-31,190),(-24,330),(-18,400),(-12,300),(-6,360),(0,210),(6,120),(11,70),(19,60),(25,130),(31,250),(37,330),(43,270),(50,190),(60,140)]
for i in range(400):
    az=R.uniform(-62,66); hmax=np.interp(az,[p[0] for p in prof],[p[1] for p in prof]); q=R.random()
    d=R.uniform(1580,2550); h=hmax*1.22*(.28+.72*q**1.7)*R.uniform(.75,1.05); x,y=pol(az,d); tower(x,y,max(18,h),R.uniform(24,46),R.uniform(24,40),detail=h>90)
for az,d,h,s,w in[(-18.5,2150,420,'glass',46),(-23.5,2250,350,'condo',44),(-9,2200,335,'twin',58),(-13.5,2100,300,'condo',40),(-4.5,2300,372,'step',50),(36.5,2200,345,'glass',44),(31.5,2150,268,'condo',42),(42,2300,300,'step',50),(-36,2100,262,'twin',56),(1.5,2150,236,'condo',38)]: tower(*pol(az,d*.76),h*1.28,w,w*.85,s)
flush('far')
# near towers that frame the view
for az,d,h,s,w in[(-41,520,205,'condo',38),(-50,430,262,'glass',42),(-62,460,226,'condo',40),(-34.5,760,186,'glass',40),(-74,420,250,'step',42),(49,500,236,'condo',38),(57,440,272,'glass',44),(41.5,820,168,'twin',52),(69,430,215,'condo',40),(82,450,260,'glass',42),(-88,450,220,'condo',40)]: tower(*pol(az,d),h,w,w*.9,s)
for i in range(330):
    az=R.choice([R.uniform(-105,-37),R.uniform(39,110)]); d=R.uniform(480,1480); x,y=pol(az,d); tower(x,y,R.uniform(16,95)*(1.25 if d>900 else .8),R.uniform(22,40),R.uniform(20,36),detail=d<900)
flush('near')
# low shoreline district + islands
def low(cx,cy,rx,ry,n,hr=(5,14)):
    for i in range(n):
        a=R.uniform(0,6.283); q=math.sqrt(R.random()); x,y=cx+rx*q*math.cos(a),cy+ry*q*math.sin(a); prism(rect(x,y,R.uniform(10,20),R.uniform(9,16),R.uniform(0,1.5)),1,R.uniform(*hr),R.choice([F[2],F[5],F[6]]))
isl=[(-300,1040,165,52),(110,1150,200,46),(430,1010,130,46),(-60,900,105,32)]
grass=flat('grass',(.035,.06,.028),.9); sand=flat('sand',(.62,.47,.33),.9)
for x,y,rx,ry in isl:
    low(x,y,rx*.8,ry*.7,int(rx*.22)); el=lambda k:[(x+rx*k*math.cos(i*.1571),y+ry*k*math.sin(i*.1571)) for i in range(40)]
    prism(el(1.06),-1,1.0,sand,sand); prism(el(1),-1,1.6,grass,grass)
    for i in range(int(rx*.5)): a=R.uniform(0,6.283); prism(rect(x+rx*.97*math.cos(a),y+ry*.97*math.sin(a),1.1,1.1,0),4,5.2,lamp)
    for i in range(int(rx*.9)): a=R.uniform(0,6.283); q=R.uniform(.7,1); px,py=x+rx*q*math.cos(a),y+ry*q*math.sin(a); h=R.uniform(7,13); prism(rect(px,py,.5,.5,0),1,h,slab); prism(rect(px,py,5.5,5.5,a,2,2),h-.6,h+.5,grass,grass)
low(0,2100,1900,480,500,(6,34))
for i in range(700):
    az=R.choice([R.uniform(-120,-37),R.uniform(39,120)]); d=R.uniform(330,1480); x,y=pol(az,d); prism(rect(x,y,R.uniform(12,26),R.uniform(12,20),R.choice([0,.3])),1,R.uniform(5,16),R.choice([F[2],F[5],F[6],F[3]]))
for i in range(1500):
    az=R.choice([R.uniform(-120,-35),R.uniform(37,120)]); d=round(R.uniform(300,1480)/70)*70+R.uniform(-3,3); x,y=pol(az,d); prism(rect(x,y,1.3,1.3,0),5,6.2,R.choice([lamp,lamp,lamp,wl,red]))
flush('low')
# land
def land(poly,z,m):
    me=bpy.data.meshes.new('land'); me.from_pydata([(x,y,z) for x,y in poly],[],[tuple(range(len(poly)))]); me.materials.append(m); col.objects.link(bpy.data.objects.new('land',me))
def arc(d0,d1,a0,a1,n=60): return [pol(a0+(a1-a0)*i/n,d0+14*math.sin(i*1.3)) for i in range(n+1)]+[pol(a1-(a1-a0)*i/n,d1) for i in range(n+1)]
ground=flat('ground',(.05,.045,.05),.9)
land(arc(1500,6200,-120,120),1.5,ground); land(arc(150,1520,-125,-35),1.2,ground); land(arc(150,1520,38,125),1.2,ground); land(arc(0.5,470,-126,126),1.0,ground)
for i in range(420):
    az=R.uniform(-60,64); x,y=pol(az,1503+R.uniform(0,10)); prism(rect(x,y,1.6,1.6,0),5,7,R.choice([lamp,lamp,wl,NEON[0],NEON[1]]))
# causeway with lamps and traffic
def bridge(p0,p1,z,n):
    x0,y0=p0;x1,y1=p1;L=math.hypot(x1-x0,y1-y0);a=math.atan2(y1-y0,x1-x0)
    arch=lambda t:z+17*math.exp(-((t-.52)/.13)**2)
    for i in range(n):
        t=(i+.5)/n;x,y=x0+(x1-x0)*t,y0+(y1-y0)*t; zz=arch(t); prism(rect(x,y,L/n*1.02,17,a),zz-1.8,zz,slab,ground); prism(rect(x,y,2.2,13,a),-2,zz-1.6,slab)
        if i%2==0:
            for s in(-1,1): prism(rect(x-math.sin(a)*s*8,y+math.cos(a)*s*8,.35,.35,a),zz,zz+9,slab); prism(rect(x-math.sin(a)*s*7,y+math.cos(a)*s*7,1.5,1.5,a),zz+8.6,zz+9.5,lamp)
        if R.random()<.8: prism(rect(x-math.sin(a)*4,y+math.cos(a)*4,2.0,1.6,a),zz+.4,zz+1.3,wl)
        if R.random()<.8: prism(rect(x+math.sin(a)*4,y-math.cos(a)*4,2.0,1.6,a),zz+.4,zz+1.3,red)
bridge(pol(-36,1290),pol(39,1390),8,150)
# yachts
hull=flat('hull',(.85,.85,.88),.25)
for i in range(46):
    az=R.uniform(-28,32); d=R.uniform(800,1420); x,y=pol(az,d); s=R.uniform(.6,1.8); a=R.uniform(0,3.1)
    prism(rect(x,y,22*s,5.5*s,a,2.5*s,3),0,2.4*s,hull,hull); prism(rect(x,y,12*s,4*s,a,1.5*s,3),2.4*s,4.4*s,F[2],hull); prism(rect(x,y,1.*s,1.*s,a),6.2*s,7.*s,wl); prism(rect(x,y,16*s,4.4*s,a,2,2),.9*s,1.3*s,NEON[R.choice([1,4,4])])
# observation wheel on the far shore
wx,wy=pol(8,1492)
for i in range(64):
    q=i*math.pi/32; prism(rect(wx+62*math.cos(q),wy,6.4,1.2,0),66+62*math.sin(q)-1,66+62*math.sin(q)+1,NEON[0] if i%8<4 else NEON[1])
for s in(-1,1): prism(rect(wx+s*14,wy,2,2,0),1,66,slab)
flush('sea')
# water
m,t,o=mat('water'); p=N(t,'BsdfPrincipled'); p.inputs['Base Color'].default_value=(.006,.020,.032,1); p.inputs['Roughness'].default_value=.06; p.inputs['IOR'].default_value=1.33
g=N(t,'NewGeometry'); no=N(t,'TexNoise'); no.inputs['Scale'].default_value=.055; no.inputs['Detail'].default_value=6; no.inputs['Roughness'].default_value=.62; mp=N(t,'Mapping'); mp.inputs['Scale'].default_value=(1,1.7,1); t.links.new(g.outputs['Position'],mp.inputs[0]); t.links.new(mp.outputs[0],no.inputs['Vector'])
bu=N(t,'Bump'); bu.inputs['Strength'].default_value=.55; bu.inputs['Distance'].default_value=2.1; t.links.new(no.outputs[0],bu.inputs['Height']); t.links.new(bu.outputs[0],p.inputs['Normal']); t.links.new(p.outputs[0],o.inputs[0])
land([(-9000,-2000),(9000,-2000),(9000,9000),(-9000,9000)],0,m)
# ---------- world
sky=np.load(skyf); h,w,_=sky.shape; sky=np.minimum(sky,60 if not night else 5); im=bpy.data.images.new('sky',w,h,float_buffer=True,alpha=False); im.colorspace_settings.name='Linear Rec.709' if 'Linear Rec.709' in [i.name for i in bpy.types.ColorManagedInputColorspaceSettings.bl_rna.properties['name'].enum_items] else 'Non-Color'
a=np.ones((h,w,4),'f4'); a[...,:3]=sky[::-1]; im.pixels.foreach_set(a.ravel()); im.pack()
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; t=wd.node_tree; t.nodes.clear(); ou=t.nodes.new('ShaderNodeOutputWorld'); bg=t.nodes.new('ShaderNodeBackground'); en=t.nodes.new('ShaderNodeTexEnvironment'); en.image=im; tc=t.nodes.new('ShaderNodeTexCoord'); mp=t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,0,math.radians(-90)); 
# our image centre column = +Y ; blender equirect centre column = -Y? measured: centre is +Y with x to the right -> flip handled by u
t.links.new(tc.outputs['Generated'],mp.inputs[0]); t.links.new(mp.outputs[0],en.inputs[0]); t.links.new(en.outputs[0],bg.inputs[0]); t.links.new(bg.outputs[0],ou.inputs[0])
if not night:
    SUNAZ,SUNEL=math.radians(15),math.radians(4.2); s=bpy.data.lights.new('sun','SUN'); s.energy=2.6; s.color=(1,.46,.17); s.angle=.012; so=bpy.data.objects.new('sun',s); d=Vector((math.sin(SUNAZ)*math.cos(SUNEL),math.cos(SUNAZ)*math.cos(SUNEL),math.sin(SUNEL))); so.rotation_euler=d.to_track_quat('Z','Y').to_euler(); col.objects.link(so)
# ---------- camera + render
cam=bpy.data.cameras.new('c'); cam.type='PANO'; cam.clip_end=30000; co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co; co.location=(0,0,CAMH); co.rotation_euler=(math.pi/2,0,0)
cam.panorama_type='EQUIRECTANGULAR'; LO,LA0,LA1=110,-14,44
cam.latitude_min=math.radians(LA0); cam.latitude_max=math.radians(LA1); cam.longitude_min=math.radians(-LO); cam.longitude_max=math.radians(LO)
sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=SPP; c.use_denoising=False; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=3; c.sample_clamp_indirect=6; c.sample_clamp_direct=0; c.use_adaptive_sampling=True; c.adaptive_threshold=.02; c.caustics_reflective=False
sc.render.threads_mode='FIXED'; sc.render.threads=int(sys.argv[6]) if len(sys.argv)>6 else 4
sc.render.resolution_x=W; sc.render.resolution_y=int(W*(LA1-LA0)/(2*LO)); sc.view_settings.view_transform='Raw'
vl=sc.view_layers[0]; vl.use_pass_z=True; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'
sc.render.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(sc.render.image_settings,'media_type') else None
sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; sc.render.filepath=out
t0=time.time(); bpy.ops.render.render(write_still=True); print('RENDER',time.time()-t0,sc.render.resolution_x,sc.render.resolution_y,sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
