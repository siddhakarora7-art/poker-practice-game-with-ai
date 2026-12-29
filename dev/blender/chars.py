# usage: chars.py fbxname outid prefix gender
import bpy,sys,os
from mathutils import Matrix
src,oid,g=sys.argv[1:4]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.fbx_import(filepath=f'dl/av/{src}_facial.fbx')
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE'); me=next(o for o in bpy.data.objects if o.type=='MESH' and 'hipoly' in o.name)
for o in list(bpy.data.objects):
    if o not in(arm,me): bpy.data.objects.remove(o)
KEEP={'AK_09_EyeBlinkLeft':'blinkL','AK_10_EyeBlinkRight':'blinkR','AK_44_MouthSmileLeft':'smileL','AK_45_MouthSmileRight':'smileR','AK_03_BrowInnerUp':'browUp','AK_01_BrowDownLeft':'browDnL','AK_02_BrowDownRight':'browDnR','AK_04_BrowOuterUpLeft':'browOutL','AK_05_BrowOuterUpRight':'browOutR','AK_25_JawOpen':'jaw','AK_19_EyeSquintLeft':'squintL','AK_20_EyeSquintRight':'squintR','AK_30_MouthFrownLeft':'frownL','AK_31_MouthFrownRight':'frownR','AK_38_MouthPucker':'pucker','AK_36_MouthPressLeft':'pressL','AK_37_MouthPressRight':'pressR'}
bpy.context.view_layer.objects.active=me
ks=me.data.shape_keys.key_blocks
for k in list(ks):
    if k.name=='Basis': continue
    if k.name in KEEP: k.name=KEEP[k.name]
    else: me.shape_key_remove(k)
for m in me.data.materials:
    n=m.name.split('_',1)[1]; m.name=n
    m.node_tree.nodes.clear() if m.node_tree else None
if arm.animation_data: arm.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
me.name=oid
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=f'out/chars/{oid}.glb',export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_skins=True,export_texcoords=True,export_normals=True,export_tangents=False,export_materials='EXPORT',export_yup=True,export_all_influences=False,export_influence_nb=4)
print('OK',oid,os.path.getsize(f'out/chars/{oid}.glb'),len(me.data.vertices))
