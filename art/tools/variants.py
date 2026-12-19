# Alternate silhouettes and props for the second group of encounters.
if variant:
 iron=mat('Tempered steel',(.087,.094,.114),.55)
 jade=mat('Nephrite',(.02,.43,.26),.26)
 ruby=mat('Cinnabar',(.47,.008,.029),.23)
 light=mat('Core',(.018,.65,.37))
 light.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(.01,.78,.49,1)
 light.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=1.6
 def rod(a,b,r,m,n=12):
  fitting([(a,r,r),(b,r,r)],m,n)
 def orb(x,y,z,r,m):
  loft([(y+r*sin(a),r*cos(a),r*cos(a),x,z) for a in [-1.47,-1.2,-.8,-.4,0,.4,.8,1.2,1.47]],None,16,m)
 if variant==7:
  # Tonsure, prayer beads, gilded rings
  del parts['Hair'],parts['Ponytail'],parts['Beard']
  group='Hair'
  loft([(37,8,10),(41,19,22),(53,31,33),(69,35,40),(84,34,40),(96,32,34)],None,38,mat('Shaven',(.21,.152,.117)))
  group='Neck'
  for i in range(17):
   a=(i-8)*.18
   orb(51*sin(a),157+75*cos(a),14+54*cos(a),8,leather if i%4 else gold)
  group='Sword';rod(-244,402,9,iron)
  for d in [-244,-227,-210,324,341,358,375,392]:rod(d,d+8,13,gold)
  orb(gx,gy-413,gz,20,trim)
 elif variant==8:
  group='Hair'
  loft([(12,8,7,0,-20),(38,40,40,0,-9),(75,49,55),(127,54,51,0,-12),(168,64,48,0,-24)],None,40,iron,lambda x,y,z,a,j:(x,y-max(0,cos(a))**.45*max(0,y-55),z))
  group='Sword'
  rod(-68,175,12,leather)
  for d in (35,134,168):rod(d,d+5,15,iron)
  for sign in (-1,1):
   tube([(gx,gy-152,gz,11),(gx+sign*82,gy-137,gz,9),(gx+sign*145,gy-85,gz,4)],iron)
   tube([(gx+sign*145,gy-85,gz,1.1),(gx,gy-13,gz,1.1)],trim,5)
  tube([(gx,gy-22,gz+12,2),(gx,gy-205,gz+12,2)],jade)
  tube([(gx,gy-180,gz+12,8),(gx,gy-216,gz+12,.25)],light)
 elif variant==9:
  group='Hair'
  loft([(23,9,9),(43,33,34),(75,43,49),(84,47,51)],None,32,iron)
  tube([(0,28,0,7),(0,9,-11,13),(0,-6,-55,8),(0,23,-99,.2)],ruby)
  for sign in (-1,1):
   group='Mantle'+('R' if sign<0 else 'L')
   for j in range(3):
    tube([(sign*(110+13*j),114+j*16,0,.5),(sign*(92+10*j),174+j*16,0,17)],gold)
  group='Sword';rod(-98,61,9,iron);rod(44,59,28,gold)
  loft([(gy-d,w,h,gx+curve,gz) for d,w,h,curve in [(55,14,6,0),(155,24,7,0),(280,29,7,-17),(389,42,7,-42),(436,.2,.2,-106)]],None,6,ruby)
  for j in range(5):orb(gx+18-3*j,gy-110-29*j,gz,6,gold)
 elif variant==10:
  group='Mask'
  loft([(51,23,33),(70,34,42),(96,35,46),(119,24,42),(135,12,33)],None,10,jade)
  for sign in (-1,1):orb(sign*13,88,43,5,light)
  group='Sword';rod(-129,249,9,jade);rod(177,202,15,gold)
  orb(gx,gy-270,gz,34,light)
  for i in range(6):
   a=i*tau/6
   tube([(gx,gy-210,gz,5),(gx+43*sin(a),gy-262,gz+43*cos(a),6),(gx+26*sin(a),gy-318,gz+26*cos(a),1)],gold)
 elif variant==11:
  del parts['Mask']
  group='Crown'
  for i in range(-3,4):
   tube([(i*11,-3+abs(i)*5,5,.5),(i*7,22,5,5),(i*6,38,5,3)],gold)
  for k in (-1,1):
   group='Sword' if k<0 else 'DaggerL'
   for j in range(-6,7):
    a=j*.18
    tube([(k*201,gy+31,gz,3),(k*201+148*sin(a),gy-148*cos(a),gz,4),(k*201+190*sin(a),gy-190*cos(a),gz,.5)],gold,6)
    loft([(gy-r*cos(a),r*.115,2,k*201+r*sin(a),gz-2) for r in [57,130,163]],None,8,ruby)
