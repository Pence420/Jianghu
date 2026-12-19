# Opaque under-hood and folded face wrap. No portrait surface under the cloth.
for key in ('Portrait','Mask','Beard'):
 parts.pop(key,None)
group='Mask'
veil=mat('Night silk',(.009,.012,.022))
loft(smooth([(48,19,23,0,0),(68,32,39,0,1),(86,34,42,0,1),(103,31,40,0,3),(117,25,29,0,11),(131,19,21,0,14),(140,16,17,0,12)],3),None,48,veil)
def drape(x,y,z,a,j):
 f=max(0,cos(a))
 return x,y+f*(4*sin(a*2+j*.3)-6*f**3),z+f*(2*sin(j*1.5+a*3)+3*f**5)
loft([(99,34,44,0,2),(103,35,45,0,3),(107,34,43,0,5),(112,33,42,0,5),(119,31,39,0,7),(125,29,36,0,9),(134,28,31,0,10),(145,31,33,0,8),(155,34,36,0,6)],None,56,navy if not idx else accent,drape)
# Tapered raised edging.
for side in (-1,1):
 tube([(side*x,y,z,r) for x,y,z,r in [(1,94,54,.6),(11,98+side*2,49,.9),(22,102+side*3,39,.84),(31,104,22,.3)]],trim,6)
# Pleated trousers with extra rings around the bending knee.
for side,k in [(-1,'R'),(1,'L')]:
 group='Leg'+k
 parts.pop(group,None)
 def pant(x,y,z,a,j):
  fold=sin(9*a+y*.021)*2+cos(5*a+y*.09)*1.6
  return x+sin(a)*fold,y,z+cos(a)*fold
 loft([(365,35,44,side*35),(433,44,54,side*46),(509,43,49,side*55),(557,40,44,side*61),(580,39,43,side*64),(602,38,43,side*67),(624,40,44,side*69),(647,37,43,side*70),(657,35,37,side*71),(676,27,31,side*72)],None,32,navy if idx in (0,2) else veil,pant)
# Different shoulder slopes, sleeve taper and garment fall for each build.
build=[1,1.08,.97,.88,1.01,1.1,.99,1.13,.93,1.12,.96,.91][variant or idx]
for name,(verts,_,_,_) in parts.items():
 for i,(x,y,z) in enumerate(verts):
  if name.startswith(('Sleeve','Mantle')):
   side=1 if name.endswith('L') else -1
   u=min(1,max(0,(y-165)/150))
   axis=side*(80+u*59)
   x=axis+(x-axis)*(.89-.18*u)*build
   z*=build*(.93-.23*u)
   y+=max(0,abs(x)-79)*.24*(1-u)
  elif name=='Hanfu' and y<282:
   x*=1+(build-1)*exp(-((y-189)/70)**2)
   y+=max(0,abs(x)-54)*.16
   z*=1-.09*exp(-((y-250)/46)**2)
  elif name=='Hanfu' and y>350:
   # Raise the front folds to show the leading knee. Keep the trailing panels long.
   u=min(1,(y-350)/325)
   front=max(0,z/max(1,hypot(x,z)))
   y-=u*u*(35+front**5*[167,63,165,32,118,132,107][idx])
   x*=1-.16*u
   z-=u*u*(16+14*sin(x*.021))
  elif name.startswith('Boot'):
   x*=.96
  verts[i]=(x,y,z)
