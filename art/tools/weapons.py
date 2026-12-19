def lightmat(n,c):
 m=mat(n,c,.25);p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=2.6
 return m
venom=lightmat('Jade venom',(.28,.84,.025))
qi=lightmat('Qi',(.77,.01,.018) if idx==4 else (1,.56,.085))
def blade(rows,m,n=6):
 loft([(gy-d,w,h,gx+curve,gz) for d,w,h,curve in rows],None,n,m)
def band(d,r,m):fitting([(d-3,r-1,r-1),(d,r,r),(d+3,r-1,r-1)],m)
if idx==2:
 fitting([(-249,5,5),(478,6,6)],accent)
 for d in [-244,-228,425,441,465,476]:band(d,9,trim)
 blade([(471,6,6,0),(492,18,6,0),(503,10,6,0),(562,.4,.4,0)],steel,4)
 blade([(-242,8,5,0),(-265,10,5,0),(-300,.4,.4,0)],steel,4)
 red=mat('Vermilion',(.37,.012,.013))
 for i in range(9):
  a=i*tau/9
  tube([(gx+7*sin(a),gy-452,gz+7*cos(a),2.8),(gx+13*sin(a),gy-435,gz+13*cos(a),3),(gx+18*sin(a),gy-402,gz+18*cos(a),2),(gx+26*sin(a),gy-366+7*sin(i),gz+22*cos(a),.21)],red,6)
else:
 for k in (['R','L'] if idx==3 else ['R']):
  group='Sword' if k=='R' else 'DaggerL'
  gx=-201 if k=='R' else 201
  start={1:-81,3:-44,4:-96,5:-112,6:-80}[idx]
  fitting([(start,8,8),(48,8,8)],leather)
  for d in range(start+4,43,13):band(d,9,accent)
  band(start,12,trim)
  fitting([(39,11,9),(47,19,12),(52,33 if idx!=3 else 20,12),(58,25,9),(67,14,7)],trim)
  if idx==1:
   blade([(57,12,4,0),(115,19,5,0),(242,24,5,-4),(308,31,5,-19),(344,36,4,-37),(374,1,1,-85)],steel)
  if idx==3:
   blade([(56,13,6,0),(74,18,6,0),(109,9,4,8),(166,.3,.3,-12)],leather)
   blade([(68,6,7,0),(103,4,6,7),(167,.4,.4,-12)],venom)
  if idx==4:
   blade([(54,13,7,0),(93,29,7,0),(118,16,7,0),(273,20,7,-6),(386,15,5,-16),(466,.6,.6,-51)],leather)
   blade([(62,4,9,0),(295,3,8,-7),(398,2,6,-21),(467,.3,.3,-51)],qi)
  if idx==5:
   blade([(56,29,9,0),(98,34,10,0),(397,31,9,0),(446,27,7,0),(483,1,1,18)],leather)
   for side in [-1,1]:blade([(61,4,4,side*27),(120,5,5,side*31),(401,5,4,side*29),(446,4,3,side*25),(477+side*2,.46,.45,17+side*4)],steel)
  if idx==6:
   blade([(55,14,5,0),(92,16,5,0),(406,8,3,0),(478,.35,.35,0)],trim,4)
   blade([(63,4,7,0),(403,2,5,0),(477,.25,.24,0)],qi,4)
  if idx in (4,6):
   for i in range(3):
    rows=[]
    for j in range(42):
     a=i*tau/3+j*.23
     r=7+min(j,5)*2+sin(j*pi/41)*24
     rows.append((gx+r*sin(a),gy-61-j*8,gz+r*cos(a),.22+.95*sin(j*pi/41)))
    tube(rows,qi,5)
 gx=-201
