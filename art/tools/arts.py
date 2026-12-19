# Individual weapon and martial-art actions for Lin Feng. The armature solver
# in attack.py converts these world-space directions into local bone keys.
techniques = {
    'dao_cleave': 52, 'qiang_drive': 42,
    'crescent_sword_qi': 48, 'thunder_palm': 44, 'crimson_lotus': 62,
    'shadow_blade': 48, 'flowing_water': 52, 'azure_dragon_slash': 64,
    'jade_frost_needle': 40, 'venom_mist_palm': 54, 'iron_mountain_shoulder': 44,
    'blood_moon_flurry': 70, 'heavenly_gale_thrust': 50, 'solstice_thunder_arc': 68,
}

def blend_direction(a,b,t):
    return Vector(a).lerp(Vector(b),t).normalized()

for technique, frames in techniques.items():
    rig.animation_data.action=None
    last={}
    for frame in range(1,frames+2):
        u=(frame-1)/frames
        w=sin(pi*u)**2
        # A drawn-back guard and a quick acceleration through the contact pose.
        coil=sin(tau*u)*w
        cut=tanh((u-.46)*11)
        pulse=exp(-((u-.50)/.138)**2)
        extension=1-.8*cut*cut
        yaw=28*cut
        lean=12
        sink=25
        rise=0
        side=0
        reach=39
        upper=(-.55,-.78,-.4)
        lower=(.36,-1,.02)
        blade=(cut,-extension,-.45*cut)
        free=(.76,.25,-.6)
        palm=(.7,.3,-.6)
        if technique in ('thunder_palm','venom_mist_palm'):
            # Drive the empty palm through the centre, sword chambered behind.
            mist=technique=='venom_mist_palm'
            sweep=sin(2*pi*u) if mist else 0
            yaw=-38*cut
            sink=44 if mist else 22
            lean=21*pulse
            upper=(-.77,.53,-.36)
            lower=(-.79,.24,-.47)
            blade=(-.85,.38,.26)
            free=(.52-.35*pulse,-.34-.8*pulse,-.64+.62*pulse)
            palm=(sweep-.22,-.45-pulse,.86-.82*pulse)
            side=29*sweep
        elif technique=='iron_mountain_shoulder':
            yaw=64*cut
            lean=26
            sink=60
            reach=68
            upper=(-.66,-.8,-.2)
            lower=(.92,-.28,.65)
            blade=(.95,.23,.17)
            free=(.53,.64,-.86)
            palm=(-.43,-.68,.39)
        elif technique in ('qiang_drive','heavenly_gale_thrust'):
            high=technique=='heavenly_gale_thrust'
            yaw=35*cut
            reach=74
            sink=6 if high else 52
            lean=22*pulse
            upper=(-.35,.57-1.55*pulse,-.77+.62*pulse)
            lower=(.21,-1,.42-.33*pulse)
            blade=(.17-.15*pulse,-1,.52*(1-pulse)+(.14 if high else -.08))
            free=(.21,-.8,-.45)
            palm=(-.52,-.92,.25)
        elif technique=='jade_frost_needle':
            yaw=-21*cut
            lean=-9+18*pulse
            upper=(-.8,.04,-.7)
            lower=(-.3,.28,-.74)
            blade=(-.5,.8,-.45)
            free=(.75,-.82,.26)
            palm=(-.54,-.28-pulse,1.25-1.2*pulse)
        elif technique=='flowing_water':
            yaw=36*sin(tau*u)
            lean=-7
            sink=40
            reach=0
            upper=(-.83,-.54,-.24)
            lower=(.52,-.67,.52)
            blade=(.81,-.24,.65*sin(tau*u)+.37)
            free=(.84,-.44,.36)
            palm=(-.7,-.41,-.65*sin(tau*u))
        elif technique in ('dao_cleave','solstice_thunder_arc'):
            leap=technique=='solstice_thunder_arc'
            yaw=19*cut
            rise=158*exp(-((u-.34)/.15)**2) if leap else 0
            sink=54*max(0,cut)
            lean=8+27*cut
            upper=(-.4,-.81,.36-.84*cut)
            lower=(.12,-.78,.3-.78*cut)
            blade=(.18,-extension,-1.65*cut)
            free=(.48,-.58,.14-.74*cut)
            palm=(-.8,-.57,.12-.64*cut)
        elif technique=='azure_dragon_slash':
            yaw=48*cut
            lean=5-18*cut
            rise=94*max(0,cut)
            sink=52*max(0,-cut)
            upper=(-.63,-.87,.77*cut)
            lower=(.12,-.85,.76*cut)
            blade=(.42*cut,-extension,1.38*cut)
            free=(.9,.55,-.21)
        elif technique=='crescent_sword_qi':
            yaw=65*cut
            upper=(cut,-extension,.12)
            lower=(cut,-extension,.11)
            blade=(1.6*cut,-extension,.13)
            free=(.43,.72,.17)
        else:
            count=3 if technique=='blood_moon_flurry' else 2
            sweep=-cos(count*pi*u)
            low=technique=='shadow_blade'
            yaw=55*sweep
            side=55*sin(tau*u)
            lean=26 if low else 9
            sink=88 if low else 29
            rise=47*sin(pi*u) if technique=='crimson_lotus' else 0
            upper=(sweep*.83,-.8,-.3)
            lower=(sweep,-.82,.65*sin(count*pi*u))
            blade=(1.35*sweep,-.8,.88*sin(count*pi*u))
            free=(.86,.46,-.33)

        world={}
        pose('Root',Quaternion(),(0,0,rise*w))
        pose('Hips',turn(yaw*w*.44),(side*w,-reach*w,-sink*w))
        pose('Chest',turn(yaw*w)@bow(lean*w))
        pose('Head',turn(yaw*w*.14)@bow(-lean*w*.18))
        pose('Locks',turn(yaw*w*.36-20*coil)@bow(-22*w))
        pose('Tips',turn(yaw*w*.22-36*coil)@bow(-35*w))
        pose('Cloth',turn(yaw*w*.25)@bow(-9*w))
        pose('Hem',turn(-29*coil)@bow(-17*w))
        for key,arm,fore in [('R',upper,lower),('L',free,palm)]:
            sign=-1 if key=='R' else 1
            arm_dir=blend_direction((sign*.46,-.15,-1),arm,w)
            fore_dir=blend_direction((sign*.22,-.65,-1),fore,w)
            if technique=='qiang_drive' and key=='L' and w>.12:
                # Reach back down the shaft with the left hand as the right extends.
                bpy.context.view_layer.update()
                axis=blend_direction((.86,-.32,-1),blade,w)
                offset=bones['WeaponMount_R'].head-bones['ArmL'].head
                grip=offset-axis*max(.18,min(.53,offset.dot(axis)))
                direction=grip.normalized()
                reach=max(.08,min(.568,grip.length))
                pole=Vector((1,0,-1))
                pole=(pole-direction*direction.dot(pole)).normalized()
                mid=(reach**2+.298**2-.271**2)/(2*reach)
                elbow=direction*mid+pole*sqrt(max(0,.298**2-mid**2))
                weight=min(1,(w-.12)/.5)
                arm_dir=blend_direction(arm_dir,elbow.normalized(),weight)
                fore_dir=blend_direction(fore_dir,(grip-elbow).normalized(),weight)
            pose('Arm'+key,point('Arm'+key,arm_dir))
            pose('Forearm'+key,point('Forearm'+key,fore_dir))
            pose('Hand'+key,world['Forearm'+key])
        pose('WeaponMount_R',point('WeaponMount_R',blend_direction((.86,-.32,-1),blade,w)))
        pose('FootL',turn(8),(0,0,16*w if rise>20 else 0))
        pose('FootR',turn(-10-yaw*w*.22),(side*w,-1.65*reach*w,19*abs(coil)))
    action=rig.animation_data.action
    action.name=technique
    action.use_fake_user=True
rig.animation_data.action=strike
scene.frame_set(1)
