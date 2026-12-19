# Reference coordinates are in pixels, with the origin at the upper left.
idx=int(sys.argv[sys.argv.index('--')+1])
variant=idx if idx>=7 else 0
if variant:idx=[5,3,1,2,3][variant-7]
slug=['lin_feng_swordsman','bandit_swordsman','spear_disciple','poison_assassin','demonic_cultivator','fallen_martial_master','nameless_sword_saint'][idx]
clipname=['basic_sword_attack','cleaver_slash','spear_thrust','venom_cross','blood_moon','heavy_sword_attack','golden_qi'][idx]
if variant:slug=['iron_monk','shadow_archer','blood_blade_general','jade_puppet_master','crimson_empress'][variant-7]
if idx:
 ref=mat('../enemies/'+['','99a91cd0','42b38adb','76369f31','6b3fe86a','8d2c4a91','ba63d04f'][idx])
accent=mat('Silk piping',[(.032,.043,.068),(.146,.024,.02),(.041,.105,.079),(.062,.029,.094),(.24,.004,.013),(.087,.068,.054),(.012,.011,.012)][idx])
trim=mat('Trim',[(.45,.28,.11),(.21,.13,.08),(.48,.52,.49),(.27,.21,.31),(.18,.14,.15),(.30,.21,.13),(.71,.41,.105)][idx],.54)
def at(items):return items[idx-1]
def pixels(u,v):return u*1774/1024,v*887/1024
def remap(x,y,z,t,a):
 f=sin(t);d=cos(a)
 if group=='Portrait':
  cx,eye,rx,ry=at([(510,124,1.26,1.28),(471,132,1.12,1.24),(517,193,1.88,1.98),(518,124,1.05,1.02),(512,117,1.2,1.47),(517,80,.97,1.11)])
  return pixels(cx+x*rx,eye+(y-90)*ry)
 if group=='Mask':return pixels(517+x*1.5,210+(y-96)*1.55)
 if group in ('Hair','Ponytail'):
  x0,y0=at([(507,68),(463,76),(515,110),(518,75),(517,60),(491,46)])
  return pixels(x0+f*16+3*sin(y*.04),y0+14*sin(y*.009))
 if group=='Neck':return pixels(*at([(525+f*8,242),(432+f*8,241),(494+f*10,333),(546+f*8,240),(504+f*9,235),(530+f*9,186)]))
 if group.startswith('Sleeve'):
  u,v,w,h=at([(392,237,27,62),(566,277,26,48),(373,253,33,39),(427,251,31,46),(635,321,27,92),(383,250,34,69)])
  return pixels(u+f*w,v+h*(y-244)/140)
 if group.startswith('Bracer'):
  u,v=at([(323,453),(600,382),(260,279),(369,424),(647,376),(366,348)])
  return pixels(u+f*14-(y-371)*.23,v+(y-371)*.32)
 if group.startswith('Boot'):
  u,v=at([(339,920),(235,844),(194,831),(389,957),(366,918),(400,938)])
  return pixels(u+f*10-(max(y,755)-790)*.12,v+(max(755,y)-808)*.30)
 if group.startswith('Mantle'):
  u,v=at([(408,226),(539,214),(613,302),(447,211),(418,220),(452,176)])
  return pixels(u+f*37,v+(y-190)*.69)
 if group.startswith('Leg'):return pixels(*at([(426+f*22,680+(y-480)*.18),(257+f*24,651),(293+f*37,588+(y-480)*.28),(476+f*34,778),(542+f*30,782),(496+f*38,718)]))
 if group=='Hanfu':
  if y<138:
   return pixels(*at([(530+6*f,182),(454+4*f,180),(510+9*f,246),(521+7*f,170),(525+6*f,186),(525+6*f,135)]))
  if y<282:
   u,v,w,h=at([(534,188,1,1.2),(447,180,.84,1.19),(517,270,1.07,1.19),(536,176,.92,1.02),(529,179,1,1.08),(525,137,.91,1.03)])
   yy=v+(y-138)*h
   if idx==2 and yy>282:yy=282+(yy-282)*.28
   return pixels(u+x*w,yy)
  if y<350:
   u,v,w=at([(552,366,1.47),(421,359,.96),(521,443,1.38),(558,320,1.13),(538,339,1.18),(534,284,1.05)])
   return pixels(u+w*x,v+(y-282)*.91)
  u,v,w,h=at([(542,446,1.02,.82),(451,433,.76,1.12),(520,516,.61,1.04),(540,392,1.04,1.42),(524,410,1,1.32),(545,345,1,1.55)])
  if idx>=4 and y>634:
   y=634+(y-634)*.39
   x*=.9
  if idx==2:u-=max(0,520-y)*.15
  return pixels(u+w*x-(y-350)*(.1 if idx in [2,5] else 0),v+(y-350)*h)
 return pixels(505+f*14,256+y*.2)
