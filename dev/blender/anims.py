# bake seated clips to compact quaternion data: usage anims.py gender
import bpy,sys,json,numpy as np,glob,os
g=sys.argv[1]; FPS=15
CL={'idle1':('idle_neutral_01',16),'idle2':('idle_neutral_02',16),'relaxed':('idle_relaxed_01',16),'look':('idle_look_around',99),'think':('gestic_thoughtful',99),'shrug':('gestic_shrug_01',99),'shrug2':('gestic_shrug_02',99),'face':('idle_touch_face',99),'scratch':('idle_scratch_head',99),'wait':('idle_waiting_01',16),'nervous':('idle_nervous_01',16),'roll':('idle_roll_head',99)}
out={};blob=bytearray()
SKIP=('Nub','Lip','Mouth','Tongue','Jaw','Masseter','Caninus','Blink','Cheek','Eyebrow','MNose','lip','Eye','Toe')
for k,(n,sec) in CL.items():
    f=f'dl/an/{g}_sit_table_{n}.max.fbx'
    if not os.path.exists(f): continue
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.fbx_import(filepath=f)
    arm=next(o for o in bpy.data.objects if o.type=='ARMATURE'); sc=bpy.context.scene
    f0,f1=[int(v) for v in bpy.data.actions[0].frame_range]; step=sc.render.fps/FPS
    N=min(int((f1-f0)/step),sec*FPS)
    bones=[b for b in arm.pose.bones if not any(s in b.name for s in SKIP)]
    R=np.zeros((N,len(bones),4),'f4'); P=np.zeros((N,3),'f4')
    # glTF node-local = parent_rest^-1 * matrix_basis chain; same convention as the Blender exporter (Y-up only at root)
    from mathutils import Matrix
    for i in range(N):
        fr=f0+i*step; sc.frame_set(int(fr),subframe=fr-int(fr))
        for j,b in enumerate(bones):
            m=(b.parent.matrix.inverted()@b.matrix) if b.parent else (Matrix.Rotation(-1.5707963267948966,4,'X')@arm.matrix_world@b.matrix)
            q=m.to_quaternion(); R[i,j]=(q.x,q.y,q.z,q.w)
            if not b.parent: P[i]=m.to_translation()
    for i in range(1,N):
        s=np.sum(R[i]*R[i-1],-1)<0; R[i][s]*=-1
    out[k]={'n':N,'off':len(blob),'bones':[b.name for b in bones]}
    blob+=np.round(R*32767).astype('<i2').tobytes(); out[k]['poff']=len(blob); blob+=P.astype('<f4').tobytes()
    print(k,N,len(bones),P[0])
b0=next(iter(out.values()))['bones']; assert all(o['bones']==b0 for o in out.values())
for o in out.values(): del o['bones']
json.dump({'fps':FPS,'bones':b0,'clips':out},open(f'out/chars/anim_{g}.json','w'),separators=(',',':')); open(f'out/chars/anim_{g}.bin','wb').write(blob); print(g,len(blob))
