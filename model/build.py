import bpy as b, math as m, random, os
from mathutils import Vector
random.seed(7)
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.fps=24
scene.frame_end=144
arm=b.data.armatures.new("Maltese")
rig=b.data.objects.new("Maltese",arm)
scene.collection.objects.link(rig)
b.context.view_layer.objects.active=rig
rig.select_set(True)
b.ops.object.mode_set(mode="EDIT")
def bone(name,p,parent=None):
 a=arm.edit_bones.new(name)
 a.head=p
 a.tail=Vector(p)+Vector((0,0,.28))
 if parent:a.parent=arm.edit_bones[parent]
bone("Root",(0,0,0))
bone("Chest",(0,0,.55),"Root")
bone("Head",(0,-.08,1.55),"Chest")
bone("Tail",(.47,.34,.33),"Root")
for side in [-1,1]:
 bone("Ear"+str(side),(.69*side,-.1,2.43),"Head")
 bone("Eye"+str(side),(.317*side,-.806,2.23),"Head")
 bone("Paw"+str(side),(.31*side,-.32,.58),"Root")
b.ops.object.mode_set(mode="OBJECT")
rig.select_set(False)
mats={}
for name,color in dict(fur='fff7ee',cream='f5e4d3',snow='ffffff',eye='40241b',black='211921',pink='f37782',orange='ff751e',gold='ffc45b',teal='12635b').items():
 mat=b.data.materials.new(name)
 mat.diffuse_color=tuple((int(color[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
 mat.roughness=.23 if name in ('eye','black') else .76
 mats[name]=mat
parts=[]
def puff(p,s,c='fur',joint='Head',rot=0,detail=16):
 b.ops.mesh.primitive_uv_sphere_add(segments=detail,ring_count=detail//2,location=p)
 o=b.context.object
 o.scale=s
 o.rotation_euler.y=rot
 o.data.materials.append(mats[c])
 for f in o.data.polygons:f.use_smooth=True
 o.vertex_groups.new(name=joint).add(range(len(o.data.vertices)),1,'REPLACE')
 parts.append(o)
puff((0,.09,.92),(.69,.62,.88),'fur','Chest',0,28)
for i in [-1,1]:
 puff((i*.51,.21,.43),(.39,.49,.42),'cream','Root')
 puff((i*.62,-.13,.19),(.29,.39,.18),'fur','Root')
 j='Paw'+str(i)
 puff((i*.32,-.34,.58),(.235,.26,.52),'fur',j)
 puff((i*.32,-.54,.2),(.28,.35,.2),'snow',j)
 for t in [-1,0,1]:puff((i*.32+t*.135,-.76,.155),(.113,.15,.13),'fur',j)
for k in range(10):
 a=k*.265
 puff((.55+.57*m.sin(a),.37,.35+.41*(1-m.cos(a))),(.21,.22,.24-k*.009),'fur','Tail',a)
puff((0,-.04,1.425),(.61,.61,.15),'orange','Chest',0,32)
for y,r,c in [(-.65,.171,'gold'),(-.681,.144,'teal')]:puff((0,y,1.26),(r,.046,r),c,'Chest')
puff((0,-.73,1.23),(.062,.02,.05),'gold','Chest')
for k in range(4):puff(((k-1.5)*.047,-.73,1.30-.025*abs(k-1.5)),(.019,.016,.025),'gold','Chest')
puff((0,-.09,2.19),(.895,.764,.813),'fur','Head',0,40)
for i in [-1,1]:
 ear='Ear'+str(i)
 puff((i*.805,-.113,2.07),(.337,.448,.658),'cream',ear,-i*.28,24)
 for k in range(7):
  a=k*.46
  puff((i*(.788+.23*m.cos(a)),-.15-.30*m.sin(a),2.02+.045*m.sin(5*a)),(.15,.158,.53),'fur',ear,-i*.31)
 j='Eye'+str(i)
 for y,z,x,r,c in [(-.806,2.23,.317,.159,'black'),(-.835,2.224,.317,.142,'eye'),(-.883,2.241,.306,.108,'black'),(-.963,2.295,.278,.037,'snow'),(-.967,2.211,.348,.014,'snow')]:
  puff((i*x,y,z),(r,r*.73,r*1.09),c,j,0,24)
 for k in range(6):
  puff((i*(.45+.055*k),-.53+.045*k,1.982+.035*k),(.215,.19,.31),'fur','Head',-i*.65)
for k in range(9):
 x=(k-4)*.115
 puff((x,-.305,2.827-x*x*.6),(.169,.31,.237),'snow','Head',.55-x)
puff((0,-.835,1.875),(.293,.14,.176),'black')
puff((0,-.949,1.798),(.16,.132,.154),'pink')
for i in [-1,1]:puff((i*.178,-.817,2.002),(.287,.222,.192),'snow','Head',i*.17,28)
puff((0,-1.021,2.091),(.17,.112,.112),'black','Head',0,28)
b.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
b.context.view_layer.objects.active=parts[0]
b.ops.object.join()
mesh=b.context.object
mesh.name="Maltese coat"
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
mesh.modifiers.new("Skin","ARMATURE").object=rig
mesh.parent=rig
for f in range(0,145,2):
 t=f*m.tau/144
 for p in rig.pose.bones:
  n=p.name
  p.rotation_mode='XYZ'
  if n=='Head':p.rotation_euler=(.035*m.cos(2*t),.155*m.cos(t),-.16+.17*m.sin(t))
  elif n=='Chest':p.scale.z=1+.014*m.sin(2*t)
  elif n=='Tail':p.rotation_euler.x=.39*m.sin(6*t)
  elif n.startswith('Ear'):p.rotation_euler.y=.055*m.sin(3*t-.5)
  elif n.startswith('Eye'):p.scale.z=min(1,.065+min(abs(f-34),abs(f-108))*.32)
  else:continue
  p.keyframe_insert(data_path='scale' if n.startswith('Eye') or n=='Chest' else 'rotation_euler',frame=f)
rig.animation_data.action.name="Curious"
scene.frame_start=0
scene.frame_set(0)
b.ops.wm.save_as_mainfile(filepath=os.path.abspath("maltese.blend"))
b.ops.export_scene.gltf(filepath=os.path.abspath("../assets/maltese.glb"),export_format='GLB',export_animations=True,export_force_sampling=True)
