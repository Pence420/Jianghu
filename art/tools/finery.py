# Raised double piping follows the original sleeve and skirt deformation.
for side, suffix in [(-1,'R'),(1,'L')]:
 group='Sleeve'+suffix
 drop=[46,24,46,22,46,42,46][idx]
 def edge(x,y,z,a,j):
  return x,y-side*sin(a)*drop,z+sin(9*a)*2
 for y,width,material in [(337,5,accent),(343,1.35,trim),(330,1,trim)]:
  loft([(y+d,54+d*.05,65+d*.05,side*135) for d in [-width,width]],None,64,material,edge)
 group='Bracer'+suffix
 for y,x,r,d in [(327,157,28,30),(393,186,18,20),(407,192,19,21)]:
  loft([(y+h,r+offset,d+offset,side*(x+h*.43)) for h,offset in [(-3,0),(-2,1),(2,1),(3,0)]],None,32,trim)
group='Hanfu'
for y,rx,rz in [(294,60,51),(319,60,52),(340,65,54)]:
 loft([(y+h,rx+offset,rz+offset) for h,offset in [(-2,0),(0,1),(2,0)]],None,60,trim)
for y,w,material in [(677,4,accent),(682,1,trim),(668,1.3,trim)]:
 def edging(x,y,z,a,j):
  return hem(x,y,z,a,7)
 loft([(y+h,184+(y-686)*.14,132+(y-686)*.12) for h in [-w,w]],None,96,material,edging)
# Faceted clasp and suspended beads.
loft([(303,4,3,0,52),(316,16,6,0,54),(329,4,3,0,54)],None,8,trim)
loft([(308,1,2,0,59),(316,8,4,0,60),(324,1,2,0,59)],None,8,accent)
for side in [-1,1]:
 group='Sash'+('R' if side<0 else 'L')
 for k in range(8):
  x=side*(13+k*6)
  y=322+9*sin(k*pi/7)
  z=55*sqrt(1-(x/67)**2)+4
  tube([(x,y-3,z,1),(x,y,z,3),(x,y+3,z,1)],trim,8)
