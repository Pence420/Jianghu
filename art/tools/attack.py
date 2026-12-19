from mathutils import Quaternion
scene=bpy.context.scene
scene.render.fps=60
scene.frame_start=1;duration=[84,88,78,66,94,110,98][idx]
scene.frame_end=duration+1
rig=bpy.data.objects.new(slug,bpy.data.armatures.new(slug))
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def pos(x,y,z=0):return Vector((x*.0022,-z*.0022,(860-y)*.0022))
def bone(name,parent,head,tail):
 b=rig.data.edit_bones.new(name)
 b.head=pos(*head);b.tail=pos(*tail)
 if parent:b.parent=rig.data.edit_bones[parent]
bone('Root',None,(0,860),(0,800))
bone('Hips','Root',(0,390),(0,306))
bone('Chest','Hips',(0,306),(0,142))
bone('Head','Chest',(0,132),(0,44))
bone('Locks','Head',(0,94,-40),(0,261,-83))
bone('Tips','Locks',(0,205,-75),(0,313,-95))
bone('Cloth','Hips',(0,345),(0,668))
bone('Hem','Cloth',(0,532),(0,704))
for sign,k in [(-1,'R'),(1,'L')]:
 bone('Arm'+k,'Chest',(sign*80,182),(sign*141,303))
 bone('Forearm'+k,'Arm'+k,(sign*141,303),(sign*194,414))
 bone('Hand'+k,'Forearm'+k,(sign*194,414),(sign*201,438,15))
 bone('Thigh'+k,'Hips',(sign*41,390),(sign*67,598,18))
 bone('Shin'+k,'Thigh'+k,(sign*67,598,18),(sign*80,810))
 rig.data.edit_bones['Shin'+k].use_connect=True
 bone('Foot'+k,'Root',(sign*80,810),(sign*80,840,70))
bone('WeaponMount_R','HandR',(gx,gy,gz),(gx,gy-105,gz))
if idx==3:bone('WeaponMount_L','HandL',(201,438,15),(201,333,15))
bpy.ops.object.mode_set(mode='OBJECT')
for k in ('L','R'):
 ik=rig.pose.bones['Shin'+k].constraints.new('IK')
 ik.target=rig;ik.subtarget='Foot'+k;ik.chain_count=2;ik.use_stretch=False
def mix(a,b,value):
 f=max(0,min(1,value))
 return {a:1-f,b:f}
def weights(n,y):
 k=n[-1]
 if n=='DaggerL':return {'WeaponMount_L':1}
 if n in ('Mask','Crown','Beard'):return {'Head':1}
 if n.startswith(('Leg','Boot')):
  if y<455:return mix('Hips','Thigh'+k,(y-369)/86)
  if y<696:return mix('Thigh'+k,'Shin'+k,(y-556)/85)
  return mix('Shin'+k,'Foot'+k,(y-754)/64)
 if n.startswith('Mantle'):return mix('Chest','Arm'+k,(y-166)/101)
 if n.startswith('Sash'):return mix('Hips','Hem',(y-345)/230)
 if n=='Hanfu':
  if y>500:return mix('Cloth','Hem',(y-500)/166)
  if y<147:return mix("Head","Chest",(y-112)/35)
  if y<340:return mix('Chest','Hips',(y-245)/85)
  return mix('Hips','Cloth',(y-355)/247)
 if n=='Neck':return mix('Head','Chest',(y-112)/36)
 if n in ['Hair','Hat','Portrait']:return {'Head':1}
 if n=='Ponytail' and y>196:return mix('Locks','Tips',(y-196)/89)
 if n=='Ponytail':return mix('Head','Locks',(y-104)/89)
 if n.startswith('Sleeve'):
  if y<251:return mix('Chest','Arm'+k,(y-149)/65)
  return mix('Arm'+k,'Forearm'+k,(y-272)/87)
 if n.startswith('Bracer'):return mix('Arm'+k,'Forearm'+k,(y-283)/40)
 if n.startswith('Hand'):return {'Hand'+k:1}
 if n=='Sword':return {'WeaponMount_R':1}
for name in parts:
 obj=bpy.data.objects[name];obj.parent=rig
 mod=obj.modifiers.new('Deform','ARMATURE');mod.object=rig
 for v in obj.data.vertices:
  for key,w in weights(name,860-v.co.z/.0022).items():
   if w>0:
    vg=obj.vertex_groups.get(key) or obj.vertex_groups.new(name=key)
    vg.add([v.index],w,'REPLACE')
def rot(axis,angle):return Quaternion(Vector(axis),radians(angle))
def turn(a):return rot((0,0,1),a)
def bow(a):return rot((1,0,0),a)
# Coordinates in Blender world axes: X right, -Y forward, Z up.
guard=(0,0,0,(-.46,-.15,-1),(-.22,-.65,-1),(.86,-.32,-1),0,0,0)
poses=[
 (1,guard),
 (7,(-12,-2,6,(-.85,-.19,-.73),(-.6,-.88,-.04),(.08,-1,-.18),-8,1,0)),
 (14,(-36,-5,13,(-1,.03,-.33),(-.37,-.5,.9),(-.86,.25,.75),-19,6,0)),
 (17,(-24,0,19,(-.93,-.34,-.2),(-.25,-.86,.65),(-.96,-.3,.89),-26,9,4)),
 (20,(9,8,32,(-.47,-.95,-.24),(.16,-1,.15),(-.45,-1,.44),-14,12,19)),
 (22,(29,13,37,(.08,-1,-.42),(.56,-1,-.24),(.75,-1,-.32),10,18,28)),
 (25,(44,16,41,(.56,-1,-.65),(.96,-.65,-.5),(1,-.03,-.82),37,20,28)),
 (29,(39,14,34,(.45,-1,-.72),(.87,-.83,-.63),(.83,.01,-1),51,14,24)),
 (35,(15,6,15,(-.2,-.65,-1),(.44,-.9,-.89),(.37,-.25,-1),29,4,9)),
 (40,(-2,0,1,(-.42,-.2,-1),(-.2,-.72,-1),(.81,-.35,-1),-4,-2,0)),
 (43,guard)]
# Cubic time interpolation in world space before solving the local joints.
def sample(t):
 t=max(1,min(t,43))
 k=next(i for i in range(len(poses)-1) if t<=poses[i+1][0])
 a,b,c,d=[poses[max(0,min(j,len(poses)-1))] for j in (k-1,k,k+1,k+2)]
 span=c[0]-b[0];u=(t-b[0])/span
 def interp(x,y,z,w):
  if isinstance(y,tuple):return tuple(interp(*row) for row in zip(x,y,z,w))
  v0=(z-x)*span/(c[0]-a[0]) if k else 0
  v1=(w-y)*span/(d[0]-b[0]) if k<len(poses)-2 else 0
  return y+(z-y)*(3-2*u)*u*u+u*(1-u)*((1-u)*v0-u*v1)
 return interp(a[1],b[1],c[1],d[1])
last={}
# The same foot targets anchor idle, attacks and transitions. Deltas use model units.
stance=variant or idx
lead=-1 if stance in (2,6,10) else 1
stride=[58,66,76,85,48,69,37,68,75,80,50,60][stance]
for frame in range(1,duration+2):
 t=1+42*(frame-1)/duration
 twist,lean,shift,upper,lower,blade,lag,flare,step=sample(t)
 delayed=sample(t-2.8)
 power=sin((t-1)*pi/42)**2
 if idx==0:
  shift*=1.24;twist*=1.13;flare*=1.25;step*=1.19
  lean+=power*3
  blade=Vector(blade)+Vector((0,-.14*power,-.23*exp(-((t-15)/4)**2)))
 if idx==1:
  twist*=1.4;lean+=power*9;blade=(blade[0],blade[1]-.22,blade[2]*.48)
 if idx==2 and not variant:
  thrust=exp(-((t-22)/4.2)**2)
  twist=9*power;lean=thrust*16;step=thrust*35;shift=thrust*49
  upper=(-.55,-.24-.67*thrust,-1+.4*thrust)
  lower=(-.25,-.76,-.65+.65*thrust)
  blade=(1-.66*thrust,-.26-.74*thrust,.42-.35*thrust)
 if idx==3:
  shift*=1.48;lean+=8*power;step*=1.3;twist*=.88
  blade=(blade[0],blade[1]-.5,blade[2]*.6)
 if idx==4:
  twist*=.89;flare*=1.38;lean-=8*power
 if idx==5:
  lean+=power*13;step*=1.25;upper=(upper[0]*.48,upper[1]-.46,upper[2]);lower=(lower[0]*.35,lower[1],lower[2])
  blade=(blade[0]*.49,blade[1]-.47,blade[2]*.88)
 if idx==6:
  lean*=.4;shift*=.65;twist*=.78;flare*=1.55
  blade=(blade[0],blade[1]-.28,blade[2]*.64)
 if variant==8:
  upper=(-.42,-.56-power,-1+power*.8);lower=(.15,-1,-.78+.88*power);blade=(.28,-1,-.55+.68*power)
 if variant==10:
  blade=(-.29,-.28,1);lower=(-.15,-1,.25+.34*power);twist*=.4
 if variant==11:
  blade=(-.95,-.25,.1+power);lean*=.5
 world={}
 def pose(name,q,delta=None):
  if name in ('FootR','FootL'):
   side=1 if name=='FootL' else -1
   delta=Vector(delta or (0,0,0))+Vector((side*19,side*lead*stride,0))
   q=turn(side*(16 if side*lead>0 else 2))@q
  pb=rig.pose.bones[name];rest=pb.bone.matrix_local.to_quaternion()
  parent=world[pb.parent.name] if pb.parent else Quaternion()
  local=rest.inverted()@parent.inverted()@q@rest
  if name in last and local.dot(last[name])<0:local.negate()
  last[name]=local.copy()
  pb.rotation_quaternion=local;pb.keyframe_insert('rotation_quaternion',frame=frame)
  if delta is not None:
   pb.location=rest.inverted()@Vector(delta)*.0022;pb.keyframe_insert('location',frame=frame)
  world[name]=q
 def point(name,direction):
  b=rig.data.bones[name];vec=(b.tail_local-b.head_local).normalized()
  return vec.rotation_difference(Vector(direction).normalized())
 pose('Root',Quaternion())
 pose('Hips',turn(twist*.38),(shift*.34,-shift,-shift*.28))
 pose('Chest',turn(twist)@bow(lean))
 pose('Head',turn(twist*.12)@bow(-lean*.24))
 pose('Locks',turn(lag*.66)@bow(-flare))
 pose('Tips',turn(delayed[6]*.89)@bow(-delayed[7]*1.42)@rot((0,1,0),-lag*.28))
 pose('Cloth',turn(lag*.36)@bow(-flare*.27))
 pose('Hem',turn(delayed[6]*.49)@bow(-delayed[7]*.4)@rot((0,1,0),lag*.11))
 pose('ArmR',point('ArmR',upper))
 pose('ForearmR',point('ForearmR',lower))
 pose('HandR',world['ForearmR'])
 swordrot=point('WeaponMount_R',blade)
 if idx in (1,3,4,5,6):
  swordrot=swordrot@turn({1:9,3:22,4:32,5:58,6:23}[idx])
 pose('WeaponMount_R',swordrot)
 if idx==2 and not variant:
  # Place second hand on shaft with a two-link reach solution.
  bpy.context.view_layer.update()
  start=rig.pose.bones['ArmL'].head
  grip=rig.pose.bones['WeaponMount_R'].head
  axis=Vector(blade).normalized()
  length=min(.73,max(.28,(start-grip).dot(axis)+.19))
  target=grip+axis*length-start
  direction=target.normalized();reach=min(.595,target.length)
  pole=Vector((1,0,-1));pole=(pole-direction*direction.dot(pole)).normalized()
  mid=(reach**2+.298**2-.329**2)/(2*reach)
  elbow=direction*mid+pole*sqrt(max(0,.298**2-mid**2))
  pose('ArmL',point('ArmL',elbow))
  pose('ForearmL',point('ForearmL',target-elbow))
 else:
  pose('ArmL',point('ArmL',(.45+shift*.014,twist*.012,-1+power*.69)))
  pose('ForearmL',point('ForearmL',(.36-power*.6,-.56+twist*.015,-1+shift*.009+power*.7)))
 pose('HandL',world['ForearmL'])
 if idx==3:pose('WeaponMount_L',point('WeaponMount_L',(-.65*power+.64,-.45-1.1*power,-1+power*1.48)))
 pose('FootL',turn(8))
 pose('FootR',turn(-10-step*.2),(-step*.26,-step*3,17*exp(-((t-18.7)/2.4)**2)+12*exp(-((t-34)/2.7)**2)))
rig.animation_data.action.name=clipname
for f,title in [(1,'Guard'),(14,'Wind up'),(21,'Strike'),(26,'Follow through'),(43,'Recover')]:scene.timeline_markers.new(title,frame=1+round((f-1)*duration/42))
scene.frame_set(1)
bpy.context.view_layer.update()
