# Secondary layers and windswept wisps
group='Ponytail'
for i in range(14):
 s=(-1)**i;u=(i//2)/7;w=sin(5*i);h=cos(11*i)
 lock([(64+i*.8,1,1,s*(21+u*7),-29),(109+h*6,1.9,1.8,s*(32+u*13),-32-w*9),(146+5*w,2,2,s*(40+16*u),-48-15*h),(186+7*h,1.3,1.5,s*(47+u*22+8*w),-64-7*w),(232+21*w,.65,.67,s*(48+u*17),-84-12*h),(277+22*h,.12,.13,s*(29+u*28+13*w),-87-12*w)],6)
if idx in (1,3):
 for s in (-1,1):
  group='Leg'+('R' if s<0 else 'L')
  loft([(363,35,44,s*38),(430,49,62,s*44),(498,52,59,s*57),(555,55,62,s*67),(622,47,47,s*72),(666,42,44,s*74)],remap,30,warp=lambda x,y,z,a,j:(x+2*sin(9*a+y*.03),y,z+3*sin(7*a-y*.05)))
if idx==3:
 group='Mask'
 loft([(96,33,42),(101,33,44),(114,30,40,0,4),(126,25,34,0,7),(139,17,23,0,10)],remap,40,warp=lambda x,y,z,a,j:(x,y+cos(a)*2,z+sin(y*.47)*1.5))
if idx:
 for s in [-1,1]:
  group='Mantle'+('R' if s<0 else 'L')
  w=at([1.14,.89,.81,1.09,1.17,.99])
  for layer in range(2 if idx in (1,4,5) else 1):
   loft([(150+layer*23,15,27,s*70),(159+layer*23,37*w,46,s*77),(180+layer*23,46*w,56,s*84),(210+layer*23,47*w,58,s*95)],remap,36,warp=lambda x,y,z,a,j:(x,y+j*(4*sin(7*a)+3*cos(11*a))*(1 if idx in (1,5) else .23),z))
  tube([(s*68,154,28,4),(s*74,169,46,4),(s*80,191,55,3),(s*84,204,56,2)],trim)
 if idx==4:
  group='Crown'
  for i in range(7):
   a=i*tau/7
   tube([(24*sin(a),-5+9*cos(a),-12+25*cos(a),.45),(19*sin(a),18,-12+19*cos(a),5),(15*sin(a),32,-12+15*cos(a),4)],leather)
  tube([(0,11,8,1),(0,18,9,7),(0,29,9,2)],accent)
 if idx==5:
  group='Beard'
  for i in range(-5,6):
   tube([(i*3.42,119,34-abs(i)*1.8,3.5),(i*3,130,33-abs(i)*1.2,4),(i*1.73,156-3*abs(i)+sin(i)*4,28,.2)],leather,7)
# Flowing narrow sashes, metal fittings and plaited cord
for side in (-1,1):
 group='Sash'+('R' if side<0 else 'L')
 length=[210,255,189,246,332,234,324][idx]
 def ribbon(x,y,z,a,j):
  u=j/14
  return x+u*(16*sin(6*u+side)+side*50),y,z+u*(9*sin(u*8)+13)
 loft([(331+length*i/14,9+i*.33,2.7,side*(32+i*.65),46+i*length*.022) for i in range(15)],None,12,accent,ribbon)
 for k in range(3):
  tube([(side*32,325+8*k,48,3),(side*32,329+8*k,48+k,4.5),(side*32,332+8*k,48+k,3)],trim,8)
 tube([(side*34,343,51,2),(side*35,358,62,3),(side*36,368,65,8),(side*36,378,65,2)],trim)
 tube([(side*36,376,65,2),(side*37,383,66,4),(side*41,433+13*side,82,7)],accent)
