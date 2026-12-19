import bpy,bmesh,os,sys,json
from math import *
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name,col=None,metal=0):
 m=bpy.data.materials.new(name); m.use_nodes=True
 t=m.node_tree; p=t.nodes.get('Principled BSDF')
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=.46 if metal else .82
 if col: p.inputs['Base Color'].default_value=(*col,1)
 else:
  tex=t.nodes.new('ShaderNodeTexImage')
  tex.image=bpy.data.images.load(os.path.abspath('references/lin-feng/'+name+'.png'))
  t.links.new(tex.outputs[0],p.inputs['Base Color'])
 return m
detail=mat('face');base=mat('base');gear=mat('equipped');gold=mat('Antique brass',(.39,.229,.099),.66)
hair=mat('Ink',(.018,.014,.015)); navy=mat('Silk',(.023,.03,.055)); leather=mat('Hide',(.043,.029,.023))
skin=mat('Hands',(.61,.39,.29)); cane=mat('Bamboo',(.18,.112,.067))
exec(open('tools/palette.py').read())
if not idx:
 atlas=mat('moon-silk')
 def silk(u,v):return (1774*u/4096,887*v/4096)
parts={}
def loft(rows,uv,n=24,M=base,warp=None):
 # Rows: vertical position, horizontal and depth radii, horizontal and depth offsets
 if idx and M in (base,detail):
  M=ref;uv=remap
 # Longitudinal lock UVs and row-based embroidery along scalloped hems.
 robe=not idx and M==base and (group.startswith('Sleeve') or (group=='Hanfu' and rows[0][0]>320))
 if not idx and M==detail and group in ('Hair','Ponytail'):
  M=atlas
  uv=lambda x,y,z,t,a:silk(2076+960*t/tau,30+min(1970,y*5.2))
 if not idx and M==detail and group=='Portrait' and n>40:
  M=atlas
  uv=lambda x,y,z,t,a:silk(1024+26*x if cos(a)>0 else 180, max(20,1000+22*(y-90)))
 if not idx and M==base and (group=='Neck' or (group=='Hanfu' and rows[0][0]==98)):
  M=atlas
  def uv(x,y,z,t,a):
   if cos(a)<0:return silk(3420-2*x,650+min(1100,(y-100)*6)) if group=='Neck' else silk(460+3*x,2110+(y-95)*4)
   return silk(3584+4.7*x,min(1970,50+9.6*(y-98)))
 if robe:M=atlas
 V,F,U,I=parts.setdefault(group,([],[],[],[]))
 start=len(V)
 def face(ids,angles):
  F.append(ids);I.append(M)
  a=sum(angles)/len(angles)
  coords=[uv(*V[k],t,a) if uv else (20+20*t,200+V[k][1]*.6) for k,t in zip(ids,angles)]
  if robe:
   span=2000 if group.startswith('Sleeve') else 4060
   coords=[silk(18+span*t/tau,2064+2000*((k-start)//n)/(len(rows)-1)) for k,t in zip(ids,angles)]
  if len(ids)==3 or not uv or abs(sum(u*coords[(k+1)%len(ids)][1]-v*coords[(k+1)%len(ids)][0] for k,(u,v) in enumerate(coords)))<.001 or len(set(coords))<4 or len(set(q[1] for q in coords))==1:
   cx,cy=coords[-1]
   if robe:cx,cy=silk(225,2140)
   coords=[(cx+2*cos(tau*i/len(ids)),cy+2*sin(tau*i/len(ids))) for i in range(len(ids))]
  if group.startswith('Sleeve') and len(ids)==3 and V[ids[-1]][1]>250:
   I[-1]=navy
  U.extend(coords)
 for j,row in enumerate(rows):
  y,w,d,x,z=(*row,*[0]*(5-len(row)))
  for i in range(n):
   a=tau*i/n
   pt=(x+w*sin(a),y,z+d*cos(a))
   X,Y,Z=warp(*pt,a,j) if warp else pt
   if group=='Hanfu' and y>=350:
    b=(y-350)/360
    ripple=1+b*(.046*sin(15*a+y*.009)+.024*sin(27*a-y*.015))
    X*=ripple;Z*=ripple
    if idx in (1,3):
     Y=350+(Y-350)*(.52 if idx==3 else .71)+b*(32*sin(11*a)+13*sin(25*a))
     X*=1-b*.35;Z*=1-b*.27
    if idx in (4,5,6):Y+=b*(64+12*cos(8*a))
   if group.startswith('Sleeve'):
    f=max(0,(y-190)/155)
    Y+=f*(sin(a*7)*6+[4,-28,32,-26,55,17,49][idx])
    Z*=1+f*(.062*cos(12*a)+[0,-.22,.07,-.35,.19,.04,.14][idx])
   if group=='Ponytail' and idx in (2,4,6) and n<12:
    X=x+.81*(X-x);Z=z+.81*(Z-z)
   if group=='Ponytail':
    b=max(0,(Y-100)/230)
    X+=b*(11*sin(.055*Y+X*.05)+6*cos(.04*Y+Z*.08))
    Y+=b*[25,-57,25,34,25,5,25][idx]
    Z-=b*[8,0,8,10,8,0,8][idx]

   if group=='Portrait' and idx in (1,5):X*=1.09
   if group=='Ponytail' and idx in [2,4,6]:
    if idx==4:Z-=max(0,90-Y)*.113
    Y=83+(Y-83)*{2:.34,4:1.38,6:1.56}[idx]
    Z-=max(0,Y-95)*({2:-.24,4:.086,6:.093}[idx])
   V.append((X,Y,Z))
 for j in range(len(rows)-1):
  for i in range(n):
   k=start+j*n+i;l=start+j*n+(i+1)%n
   a,b=tau*i/n,tau*(i+1)/n
   face((k,l,l+n,k+n),(a,b,b,a))
 for j in [0,len(rows)-1]:
  k=start+j*n
  V.append(tuple(sum(p[r] for p in V[k:k+n])/n for r in range(3)))
  if V[-1][1]<859:
   xx,yy,zz=V[-1];V[-1]=(xx,yy+(.63 if j else -.63),zz)
  for i in range(n):
   a,b=tau*i/n,tau*(i+1)/n
   face((k+i,k+(i+1)%n,len(V)-1),(a,b,(a+b)/2))
def tube(points,M,n=10):
 loft([(y,r,r,x,z) for x,y,z,r in points],None,n,M)
def proj(x,y,z,t,a):
 return (285+x*.956 if cos(a)>0 else 1138-x*.95,y)
def fold(x,y,z,a,j):
 f=(sin(13*a+.006*y)+.55*sin(23*a-.004*y))*min(5,(y-320)*.018)
 return x+sin(a)*f,y,z+cos(a)*f
group='Hanfu'
def neckline(x,y,z,t,a):
 if y>=156:return proj(x,y,z,t,a)
 if cos(a)<0:return (1138+x*.52,max(92,y))
 return (285+x*(.28+.68*max(0,(y-133)/23)),max(129+(y-110)*.18,y))
loft([(98,17,18,0,-4),(113,20,21,0,-3),(125,19,21,0,-2),(135,19,22,0,0),(142,24,27,0,0),(149,40,32,0,0),(156,61,41,0,0),(163,76,47,0,0),(172,87,53,0,0),(181,97,58,0,0),(211,86,62,0,0),(242,76,60,0,0),(270,66,51,0,0),(283,59,47,0,0),(301,54,46,0,0),(345,57,49,0,0)],neckline,64,warp=lambda x,y,z,a,j:(x,y,z+sin(a*11+y*.05)*min(1.6,max(0,y-146)*.06)))
loft([(282,57,49),(289,59,50),(303,58,49),(315,57,50),(328,60,51),(339,64,53),(348,65,53)],proj,56)
# Overlapping skirt layers with separate scalloped hems
def skirt(x,y,z,t,a):
 if abs(sin(a))>.87:
  return (692-z*.68,480+(y-330)*.48)
 return proj(x,min(y,665 if cos(a)>0 else 697),z,t,a)
loft([(329,56,47),(370,76,62),(414,87,69),(480,106,81),(542,123,93),(605,144,105),(655,152,113),(686,159,119),(708,160,121)],lambda x,y,z,t,a:(1138-x*.22,min(707,y)),96,warp=lambda x,y,z,a,j:fold(x,y+max(0,j-5)*(4-6*cos(a)+2*sin(17*a)),z,a,j))
def hem(x,y,z,a,j):
 X,Y,Z=fold(x,y,z,a,j)
 return X,Y+max(j-5,0)*(-21*abs(sin(a))**4-6*cos(a)+4*sin(9*a)+2*cos(21*a)),Z
loft([(331,58,49),(352,70,60),(390,86,70),(460,109,84),(528,138,99),(587,161,114),(632,175,124),(686,183,131)],skirt,96,warp=hem)
for s in (-1,1):
 suffix='R' if s<0 else 'L'
 group='Sleeve'+suffix
 def arm(x,y,z,t,a):
  if abs(sin(a))>.73:return (699-z*.48,max(196,min(301,y)))
  u=81+(y-168)*.32+sin(t)*s*min(17,(y-153)*.25)
  y=max(194,min(300,y))
  return (285+s*u if cos(a)>0 else 1138-s*u,y)
 loft([(164,10,18,s*77),(178,32,39,s*85),(203,39,47,s*94),(246,44,52,s*107),(286,48,58,s*121),(345,53,64,s*135)],arm,40,warp=lambda x,y,z,a,j:(x,y-(s*sin(a)*([46,24,46,22,46,42,46][idx]) if j==5 else 0),z+sin(9*a)*2))
 group="Bracer"+suffix
 loft([(277,23,29,s*137),(311,29,31,s*152),(326,27,29,s*157),(340,24,26,s*163),(368,21,23,s*174),(393,17,19,s*186),(408,18,20,s*192),(419,20,20,s*194)],lambda x,y,z,t,a:(285+s*((y-320)*.42+154+sin(t)*13),min(410,y)),28)
 group="Hand"+suffix
 if s<0 or idx in (2,3):
  loft([(407,13,14,-194,0),(422,15,16,-198,3),(438,16,18,-201,6),(450,13,14,-202,7)],None,22,skin)
  for i in range(4):
   x=-213+i*7.6
   tube([(x,428+i*.38,12,4.2),(x,434,23,4.4),(x,442,22,4.2),(x,449,12,3.3)],skin)
  tube([(-188,422,9,6),(-188,429,19,6),(-199,435,24,4)],skin)
 else:
  loft([(407,12,15,s*195),(424,11,16,s*198),(439,10,19,s*201),(449,8,17,s*204)],lambda x,y,z,t,a:(285+s*(199+sin(t)*3),min(438,max(y,426))),16)
  for i in range(4):
   z=12-i*8
   tube([(s*204,442+i,z,3.85),(s*205,456,z,3.91),(s*203,465-i, z+1,3.6),(s*199,474-[2,0,4,10][i],z+2,2)],skin)
  tube([(s*194,428,10,6),(s*189,439,15,5),(s*188,451,17,3)],skin)
 if s>0 and idx in (2,3):
  hand=parts[group][0]; hand[:]=[(-x,y,z) for x,y,z in hand]
 group='Boot'+suffix
 # boots
 def boot(x,y,z,t,a):
  if y>742 and abs(sin(a))>.74:return (204-z*.12,max(765,min(842,y)))
  return (204+sin(t)*11-max(0,y-795)*.15,max(720,min(y,850)))
 loft([(598,46,49,s*69),(680,46,49,s*72),(710,40,42,s*75),(730,32,35,s*76),(742,33,34,s*76),(757,29,33,s*77),(778,26,30,s*78),(795,23,28,s*79),(810,26,32,s*80,4),(822,27,46,s*81,17),(833,30,59,s*82,29),(848,31,62,s*82,30),(856,31,62,s*82,30),(860,29,60,s*82,30)],boot,32)
group='Neck'
# Crossed silk collar tucks under the jaw and follows the shoulders
def collar(x,y,z,a,j):
 f=max(0,cos(a))
 return x,y+12+f**3*(42-j*6),z+f**2*(21-j*3)
loft([(118,23,24),(120,26,26),(129,30,30),(142,39,36),(157,52,41),(171,62,48),(184,68,54)],lambda x,y,z,t,a:(273+sin(t)*5,187+(y-166)*.24),56,base,collar)
group='Portrait'
# Rounded section curves with a separate jaw angle and sculpted facial planes
def smooth(rows,steps):
 out=[]
 for i in range(len(rows)-1):
  for j in range(steps):
   t=j/steps
   out.append(tuple(b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a))) for a,b,c,d in zip(rows[max(i-1,0)],rows[i],rows[i+1],rows[min(i+2,len(rows)-1)])))
 return out+[rows[-1]]
def face(x,y,z,a,j):
 f=max(0,cos(a))
 # lift jaw towards ears
 y-=min(1,max(0,(y-105)/23))*(abs(x)/25)**2*6
 if f>0:
  q=abs(x)
  g=lambda u,v,w,h:exp(-((q-u)/w)**2-((y-v)/h)**2)
  z+=f*(2.3*g(14,84,10,4)-2.2*g(12,90,8,3.4)+2.4*g(17,96,11,6)
        +4.4*g(0,96,4.1,10)+6.2*g(0,104,4.4,3.6)+2*g(4,105,2,2)
        +1.15*g(0,113,8,1.4)+1.45*g(0,116,7,1.8)-.9*g(0,119,7,2)
        +1.2*g(0,124,8,4)+.9*g(11,90,5,1.9))
  if not idx:
   z-=f*(1.2*g(14,84,10,4)-1.6*g(12,90,8,3.4)+1.1*g(17,96,11,6)+2.5*g(0,104,5,4))
   x*=1-.08*g(20,115,16,11)
 return x,y,z
def portrait(x,y,z,t,a):
 if cos(a)<0:return (845+sin(t)*43,682+y*.38) if y>108 else (289+sin(t)*18,224+y)
 return ((627+x*14.55)*1774/1254,max(8,525+(y-90)*16.4)*887/1254)
loft(smooth([(40,9,12,0,-4),(49,24,28,0,-3),(63,32,37,0,-1),(77,33,40,0,-1),(86,32,39,0,0),(92,32,38,0,0),(99,31,37,0,1),(106,29,35,0,2),(114,26,29,0,8),(119,23,23,0,13),(124,17,17,0,19),(129,10,10,0,24),(131,4,4,0,26)],5),portrait,88,detail,warp=face)
for s in (-1,1):
 loft(smooth([(86,2,3,s*30,1),(89,3,7,s*31,0),(97,3,6,s*31,1),(105,2,3,s*30,3)],3),lambda x,y,z,t,a:((626+s*(481-z*5))*1774/1254,(488+(y-86)*11)*887/1254),16,detail)
group='Hair'
def strand(x,y,z,t,a):
 return ((202+sin(t)*31+sin(y*.037)*6)*1774/1254,(176+y*1.26)*887/1254)
# dome follows skull with a swept hairline
def cap(x,y,z,a,j):
 f=max(0,cos(a))
 return x,y-max(0,y-44)*f**.85*.78,z+.85*cos(23*a+y*.064)
loft(smooth([(36,9,11,0,-9),(41,23,29,0,-6),(51,32,37,0,-2),(65,36,42,0,-2),(83,37,41,0,-4),(106,34,36,0,-9)],4),strand,72,detail,cap)
if idx!=6:
 loft(smooth([(13,4,5,0,-16),(16,14,15,0,-16),(23,18,18,0,-16),(32,16,17,0,-16),(41,13,15,0,-16)],3),strand,40,detail,lambda x,y,z,a,j:(x,y,z+.36*sin(11*a+y*.17)))
 loft([(31,17,18,0,-16),(33,18,19,0,-16),(36,16,17,0,-16)],None,28,gold)
# tapered, asymmetrical locks
import random
rng=random.Random(38)
def lock(rows,n=8):
 phase=rng.random()*tau
 def wave(x,y,z,a,j):
  r=min(1,(4*(len(rows)-1)-j)*.28)*min(1,rows[1][1]/2)
  return x+.62*r*cos(a+phase+j*.22),y,z+.83*r*sin(phase-a+j*.28)
 loft(smooth(rows,4),strand,n,detail,wave)
for s in (-1,1):
 for i in range(7):
  u=i/6; h=rng.uniform(-1,1);q=h*3
  end=115+u*31+q*6
  lock([(42+i*.7,1.8,2,s*(2+u*16),23-u*17),(50+i*.77,3.45,3.0,s*(9+u*17),34-u*23+q),(64+q,3.5,4.1,s*(19+u*15),36-u*25+q),(78+q,2.8,3.2,s*(24+u*13),29-u*26+q),(96+q,1.65,1.6,s*(28+u*10+q),23-u*25+q),(end,.17,.23,s*(20+u*16+q*2),24-u*19+q)])
 for i in range(9):
  h=rng.uniform(-1,1);u=i/8
  lock([(45+i*.86,1,1,s*(4+u*12),25),(56+4*h,1.2,1.3,s*(11+u*11),38-u*5),(70+h*3,.82,.85,s*(16+u*14+h),39-u*8),(87+h*6,.55,.6,s*(18+u*14+h*4),36-u*7),(98+24*u+h*8,.12,.16,s*(17+u*11+h*7),36-u*7)],6)
if not idx:
 for s in (-1,1):
  for i in range(3):
   k=3*i+2*s
   lock([(43,1,1,s*4,26),(57,3,3,s*(9+k),39),(68,2.7,3,s*(13+k),42),(79,1.5,1.9,s*(9+k),41),(85+i*2,.08,.09,s*(6+k),42)],10)
 lock([(43,1,2,4,26),(56,3,3,6,40),(67,2.3,2,1,43),(76,1,1,-2,43),(80,.1,.12,-1,43)],10)
 lock([(44,1,2,-4,26),(55,2,3,-3,40),(64,1.6,2,-5,43),(71,.1,.1,-4,43)],9)
state=rng.getstate()
for s in (-1,1):
 for i in (0,3):
  lock([(44+i*.64,1.7,2.4,s*(1+i*1.3),27+i*.75),(52+i,2.7,2.8,s*(6+i*1.65),38+i*.56),(61+i,2.6,3.5,s*(15+i*1.8),39-i*1.2),(75+i,1.7,1.6,s*(22+i*1.3),31-i*1.3),(94+i*3,.14,.19,s*(23+i*.68),25-i)],7)
rng.setstate(state)
group='Ponytail'; rng.seed(230+idx) if idx in (2,4,6) else None
loft(smooth([(55,24,20,0,-23),(85,34,24,0,-28),(116,35,24,0,-37),(163,39,20,0,-55),(213,43,19,0,-73),(253,29,11,3,-79),(286,9,5,9,-83)],4),strand,36,detail)
for i in range(19):
 if idx in (2,4,6) and i%2:continue
 u=(i-9)/9; h=rng.uniform(-1,1);l=rng.uniform(245,330); r=rng.uniform(3,6) if idx not in (2,4,6) else rng.uniform(2.1,4.5)
 lock([(56+7*h,3,4,22*u,-27),(87+3*h,5,5,33*u,-41+h*7),(125+6*h,5,r,35*u+h*3,-52+h*7),(160+8*h,r,r,41*u+h*5,-70+h*9),(205-8*h,r,r,46*u+h*8,-87+h*12),(234-7*h,3,4,43*u+h*6,-88+h*12),(l,.2,.22,31*u+h*18+10,-90+h*17)],7)
exec(open('tools/details.py').read())
exec(open('tools/finery.py').read())
if not idx:
 group='Hat'
 loft([(30,18,18,0,-9),(35,32,32,0,-8),(43,58,58,0,-6),(55,85,85,0,-4),(70,116,116),(74,117,117),(76,113,113),(69,109,109),(46,50,50),(39,18,18,0,-9)],lambda x,y,z,t,a:(257+x*.76, min(72,y+4)),80,gear)
 for i in range(30):
  a=i*tau/30
  tube([(sin(a)*r,y,cos(a)*r+o,1.25) for y,r,o in [(31,18,-9),(42,58,-6),(54,85,-4),(71,118,0),(76,116,0)]],cane,6)
 for s in [-1,1]:
  tube([(s*47,51,9,1.1),(s*35,101,14,1.1),(s*24,120,25,1.1),(s*3,136,32,1.2),(s*6,154,44,.65)],leather,7)
group='Sword'
steel=mat('Steel',(.64,.7,.77),.38)
# Blade lies along local Z in bind space. Rotate into a cross-body guard.
gx,gy,gz=-201,438,15
def fitting(rows,m,n=16):
 loft([(gy-d,w,h,gx,gz) for d,w,h in rows],None,n,m)
if variant:exec(open('tools/variants.py').read())
elif not idx:
 fitting([(-50,6,6),(-45,7,7),(49,7,7),(55,6,6)],leather)
 for i in range(9):
  d=-44+i*10
  fitting([(d,7.2,7.2),(d+2,7.6,7.6),(d+3,7.1,7.1)],navy)
 fitting([(-61,6,5),(-57,11,9),(-52,10,9),(-47,8,7)],gold)
 fitting([(42,9,8),(47,13,10),(51,23,11),(55,27,10),(59,24,9),(63,12,7)],gold)
 fitting([(60,11,3.6),(75,11,3.8),(340,7.5,2.6),(390,6,2),(433,.25,.3)],steel,4)
 fitting([(59,13,6),(68,12,5),(72,11.5,4)],leather)
else:exec(open('tools/weapons.py').read())
exec(open('tools/stance.py').read())
for name,(v,f,u,mats) in parts.items():
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([(x*.0022,-z*.0022,(860-y)*.0022) for x,y,z in v],[],f)
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
 materials=list(dict.fromkeys(mats))
 for m in materials:mesh.materials.append(m)
 uv=mesh.uv_layers.new()
 for i,(x,y) in enumerate(u):uv.data[i].uv=(x/1774,1-y/887)
 for p,m in zip(mesh.polygons,mats):p.material_index=materials.index(m);p.use_smooth=True
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.faces.ensure_lookup_table()
 remaining=set(bm.faces)
 while remaining:
  island=[];queue=[remaining.pop()]
  while queue:
   f=queue.pop();island.append(f)
   for edge in f.edges:
    for adj in edge.link_faces:
     if adj in remaining:remaining.remove(adj);queue.append(adj)
  if sum(f.calc_center_median().dot(f.normal)*f.calc_area() for f in island)<0:
   bmesh.ops.reverse_faces(bm,faces=island)
 bm.to_mesh(mesh);bm.free()
 mesh.update()
bpy.context.view_layer.update()
exec(open('tools/attack.py').read())
exec(open('tools/actions.py').read())
if idx==0:exec(open('tools/arts.py').read())
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   space=area.spaces.active
   space.overlay.show_overlays=False
   space.shading.type='MATERIAL'
   space.shading.studio_light='studio.exr'
   space.shading.studiolight_background_alpha=0
   region=space.region_3d
   region.view_location=(0,0,1.02)
   region.view_distance=3.65
   region.view_rotation=Vector((-.33,1,-.06)).to_track_quat('-Z','Y')
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
if '--blend' in sys.argv:bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('roster/'+slug+'.blend'))
for ob in scene.objects:
 if ob.type=='MESH' and len(ob.data.vertices)>130:
  bpy.context.view_layer.objects.active=ob
  mod=ob.modifiers.new('Web LOD','DECIMATE')
  mod.ratio=.72 if ob.name in ('Hair','Ponytail') else .96

  bpy.ops.object.modifier_move_to_index(modifier=mod.name,index=0)
  bpy.ops.object.modifier_apply(modifier=mod.name)
path=os.path.abspath('../public/assets/models/'+slug+'.glb')
bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=98,export_animation_mode='ACTIONS',export_force_sampling=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=path)
for o in bpy.context.scene.objects:
 if o.type=='MESH':print(o.name,len(o.data.loop_triangles),o.dimensions[:])
