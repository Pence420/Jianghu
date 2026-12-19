# Author secondary clips around each rig's own guard. Root motion stays in the scene engine.
strike=rig.animation_data.action
strike.name='basic_sword_attack';strike.use_fake_user=True
scene.frame_set(1)
bones=rig.pose.bones
basePose={p.name:(p.rotation_quaternion.copy(),p.location.copy()) for p in bones}
for name,seconds in [('combat_idle', [3.5,2.8,3.2,2.45,4,3.7,4.5][idx]),('forward_dash',.42),('heavy_sword_attack',.84),('martial_arts_casting',.72),('dodge',.48),('parry',.43),('counterattack',.55),('hit_reaction',.32),('stagger',1.12),('death',1.1),('victory',2.1)]:
 samples=[]
 for i in range(25):
  u=i/24
  if name in ('heavy_sword_attack','counterattack'):
   rig.animation_data.action=strike
   t=u**(1.18 if name=='heavy_sword_attack' else .72)
   scene.frame_set(round(1+duration*t))
   samples.append({p.name:(p.rotation_quaternion.copy(),p.location.copy()) for p in bones})
  else:samples.append(basePose)
 rig.animation_data.action=None
 for i,baseKeys in enumerate(samples):
  u=i/24;f=1+round(u*seconds*60);w=sin(pi*u)**2;v=sin(tau*u);c=1-cos(tau*u)
  for p in bones:
   p.rotation_quaternion,p.location=baseKeys[p.name]
  def bend(n,x=0,y=0,z=0):
   p=bones[n];r=p.bone.matrix_local.to_quaternion()
   p.rotation_quaternion=r.inverted()@bow(x)@rot((0,1,0),y)@turn(z)@r@p.rotation_quaternion
  def move(n,x=0,y=0,z=0):
   p=bones[n];p.location+=p.bone.matrix_local.to_quaternion().inverted()@Vector((x,y,z))
  if name=='combat_idle':
   # Asymmetric guard with planted feet, a shift of balance and delayed cloth motion.
   stance=variant or idx
   yaw=[-14,-22,20,-25,-9,-18,12,17,-23,-26,15,-14][stance]
   depth=[.04,.08,.055,.125,.035,.07,.015,.08,.095,.085,.025,.055][stance]
   guardLift=[22,15,27,33,14,12,9,22,39,20,35,31][stance]
   breath=sin(tau*u-.55)
   sway=sin(tau*u-1.15)
   move('Hips',.026*v+.018*sin(radians(yaw)),.012*breath,-depth+.014*breath)
   bend('Hips',0,2*v,yaw*.34+2*v)
   bend('Chest',depth*75+3*breath,-2.5*v,yaw*.66+3*sway)
   bend('Head',-depth*54-2*breath,1.6*sway,-yaw*.88-4*v)
   bend('ArmR',(-guardLift*.55 if idx else 15)+3*sway,-7+2*breath,7+4*v)
   bend('ForearmR',(-guardLift*.86 if idx else -3)+4*breath,0,12+3*sway)
   bend('HandR',-4*v,4*sway,3*breath)
   bend('ArmL',-6-guardLift*.22-3*breath,9, -11-4*v)
   if not idx: bend('ForearmL',-18,10,-20)
   bend('ForearmL',-15-guardLift*.48+4*sway,0,-17+3*v)
   if not idx:
    # Keep the blade clear of the leading knee as the wrist follows the breath.
    bpy.context.view_layer.update()
    mount=bones['WeaponMount_R']
    hand=bones['HandR']
    aim=Vector((-.27+.04*sway,-1,-.5+.06*breath)).normalized()
    correction=(mount.tail-mount.head).normalized().rotation_difference(aim)
    basis=hand.matrix.to_quaternion()
    hand.rotation_quaternion=hand.rotation_quaternion@basis.inverted()@correction@basis
   bend('Locks',-6+4*sway,4*breath,-3*v)
   bend('Cloth',-3+2*sway,2*v,-yaw*.26-3*breath)
   bend('Hem',-3+3*breath,2*sway,4*v)
  elif name=='forward_dash':
   bend('Chest',22+3*v);bend('Head',-14);bend('ArmR',-22+9*v);bend('ArmL',-26-8*v);bend('Cloth',-12);bend('Locks',-29)
   for sign,k in [(-1,'L'),(1,'R')]:move('Foot'+k,0,.16*v*sign,.11*max(0,sign*cos(tau*u)))
   move('Hips',z=-.09+.03*v)
  elif name=='heavy_sword_attack':
   bend('Chest',9*w,0,-12*v);move('Hips',z=-.08*w);bend('ArmR',11*w)
  elif name=='counterattack':
   bend('Chest',6*w,0,19*v);move('Hips',0,-.14*w,-.05*w)
  elif name=='martial_arts_casting':
   bend('ArmL',84*w,0,23*v);bend('ForearmL',24*w);bend('Chest',-7*v,0,-24*w);bend('ArmR',53*w);bend('Head',7*w)
  elif name=='dodge':
   bend('Chest',24*w,-28*w,32*w);bend('ArmR',-28*w);bend('ArmL',33*w);move('Hips',-.16*w,0,-.23*w)
  elif name=='parry':
   bend('ArmR',62*w,12*w,46*w);bend('ForearmR',31*w);bend('Chest',6*w,0,19*w);bend('ArmL',-24*w);move('Hips',z=-.09*w)
  elif name=='hit_reaction':
   bend('Chest',-24*w,6*w,-17*w);bend('Head',-13*w);bend('ArmL',-18*w);move('Hips',0,.12*w,-.08*w)
  elif name=='stagger':
   bend('Chest',32+6*v);bend('Head',16+3*v);move('Hips',.04*v,0,-.18);bend('ArmR',-24)
  elif name=='death':
   fall=u*u*(3-2*u);bend('Root',-85*fall,0,12*fall);move('Root',z=.15*fall);bend('Chest',11*w);bend('Head',21*w);bend('ArmR',-31*fall)
  else:
   bend('ArmR',65+6*v,0,24*v);bend('Chest',-5,0,-18+4*v);bend('Head',-7+2*v);bend('ArmL',-18)
  bend('Tips',3*v,6*v);bend('Hem',0,-2*v,3*v)
  for p in bones:
   p.keyframe_insert('rotation_quaternion',frame=f)
   p.keyframe_insert('location',frame=f)
 act=rig.animation_data.action;act.name=name;act.use_fake_user=True
rig.animation_data.action=strike
scene.frame_set(1)
