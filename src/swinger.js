import * as THREE from 'three'

// Second playable character archetype: agile Acrobat / Web-Swinger.
// Self-contained articulated Three.js mesh, live taut silk tether line,
// and responsive pendulum web-swing / zip / dive / wall-run traversal solver.

function capsule(r,len,color,metalness=.08,roughness=.42){
  const g=new THREE.CapsuleGeometry(r,len,6,12)
  const m=new THREE.MeshStandardMaterial({color,metalness,roughness})
  return new THREE.Mesh(g,m)
}

function makeJoint(){
  return new THREE.Group()
}

export function createSwinger(scene){
  const root=new THREE.Group()
  root.name='WebSwinger'
  root.visible=false

  // Colors: classic sleek crimson + deep midnight blue + white optic lenses
  const red=0xc91a2e
  const blue=0x132654
  const dark=0x0d111a
  const white=0xf4f8ff

  const body=new THREE.Group()
  body.position.y=0
  root.add(body)

  // Pelvis / hips
  const hips=new THREE.Group()
  hips.position.y=0.94
  body.add(hips)

  const pelvisMesh=capsule(0.14,0.08,blue,.12,.45)
  pelvisMesh.rotation.z=Math.PI*.5
  pelvisMesh.scale.set(0.88,1.0,0.82)
  hips.add(pelvisMesh)

  // Waist belt accent
  const belt=new THREE.Mesh(
    new THREE.TorusGeometry(0.145,0.022,8,16),
    new THREE.MeshStandardMaterial({color:red,roughness:.35,metalness:.2})
  )
  belt.rotation.x=Math.PI*.5
  belt.position.y=0.07
  belt.scale.set(1.06,0.85,1)
  hips.add(belt)

  // Spine & torso
  const spine=new THREE.Group()
  spine.position.y=0.09
  hips.add(spine)

  const abs=capsule(0.135,0.16,blue,.1,.45)
  abs.position.y=0.14
  abs.scale.set(1.08,1,0.78)
  spine.add(abs)

  const chest=capsule(0.165,0.17,red,.14,.36)
  chest.position.y=0.33
  chest.scale.set(1.16,1,0.78)
  spine.add(chest)

  // Stylized chest chevron emblem (obsidian)
  const emblemMat=new THREE.MeshStandardMaterial({color:dark,roughness:.3,metalness:.55})
  const emblemCore=new THREE.Mesh(new THREE.OctahedronGeometry(0.055,0),emblemMat)
  emblemCore.scale.set(0.8,1.25,0.35)
  emblemCore.position.set(0,0.35,-0.135)
  spine.add(emblemCore)
  for(const side of [-1,1]){
    for(const ang of [0.35,0.85,-0.35,-0.85]){
      const leg=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.014,0.014),emblemMat)
      leg.position.set(side*0.075,0.35+ang*0.07,-0.132)
      leg.rotation.z=side*ang*0.7
      spine.add(leg)
    }
  }

  // Head & expressive angled white eye lenses
  const head=new THREE.Group()
  head.position.y=0.51
  spine.add(head)

  const neck=capsule(0.062,0.07,red,.12,.38)
  neck.position.y=0.02
  head.add(neck)

  const skull=new THREE.Mesh(
    new THREE.SphereGeometry(0.128,16,14),
    new THREE.MeshStandardMaterial({color:red,roughness:.32,metalness:.14})
  )
  skull.scale.set(0.92,1.09,1.02)
  skull.position.y=0.12
  head.add(skull)

  const lensMat=new THREE.MeshBasicMaterial({color:white})
  const rimMat=new THREE.MeshStandardMaterial({color:dark,roughness:.25,metalness:.65})
  for(const side of [-1,1]){
    const frame=new THREE.Mesh(new THREE.BoxGeometry(0.072,0.044,0.022),rimMat)
    frame.position.set(side*0.044,0.125,-0.112)
    frame.rotation.z=side*-0.34
    frame.rotation.y=side*0.32
    head.add(frame)

    const lens=new THREE.Mesh(new THREE.BoxGeometry(0.056,0.028,0.026),lensMat)
    lens.position.set(side*0.043,0.126,-0.116)
    lens.rotation.z=side*-0.34
    lens.rotation.y=side*0.32
    head.add(lens)
  }

  // Articulated arms
  const arms=[]
  const wrists=[]
  for(const side of [-1,1]){
    const shoulder=makeJoint()
    shoulder.position.set(side*0.23,0.42,0)
    spine.add(shoulder)

    const delt=new THREE.Mesh(
      new THREE.SphereGeometry(0.068,12,10),
      new THREE.MeshStandardMaterial({color:red,roughness:.35,metalness:.15})
    )
    shoulder.add(delt)

    const upperArm=capsule(0.048,0.23,blue,.1,.44)
    upperArm.position.y=-0.16
    shoulder.add(upperArm)

    const elbow=makeJoint()
    elbow.position.y=-0.30
    shoulder.add(elbow)

    const foreArm=capsule(0.042,0.22,red,.14,.34)
    foreArm.position.y=-0.14
    elbow.add(foreArm)

    const shooter=new THREE.Mesh(
      new THREE.CylinderGeometry(0.046,0.044,0.055,10),
      new THREE.MeshStandardMaterial({color:0xd8e0eb,metalness:.85,roughness:.24})
    )
    shooter.position.y=-0.24
    elbow.add(shooter)

    const wrist=makeJoint()
    wrist.position.y=-0.28
    elbow.add(wrist)

    const hand=new THREE.Mesh(
      new THREE.SphereGeometry(0.04,8,8),
      new THREE.MeshStandardMaterial({color:red,roughness:.32,metalness:.12})
    )
    wrist.add(hand)

    arms.push({shoulder,elbow,side})
    wrists.push(wrist)
  }

  // Articulated legs
  const legs=[]
  for(const side of [-1,1]){
    const hip=makeJoint()
    hip.position.set(side*0.105,-0.02,0)
    hips.add(hip)

    const thigh=capsule(0.072,0.34,blue,.1,.44)
    thigh.position.y=-0.22
    hip.add(thigh)

    const knee=makeJoint()
    knee.position.y=-0.44
    hip.add(knee)

    const shin=capsule(0.054,0.32,red,.14,.34)
    shin.position.y=-0.20
    knee.add(shin)

    const foot=new THREE.Mesh(
      new THREE.BoxGeometry(0.095,0.065,0.21),
      new THREE.MeshStandardMaterial({color:red,roughness:.34,metalness:.14})
    )
    foot.position.set(0,-0.40,-0.045)
    knee.add(foot)

    legs.push({hip,knee,side})
  }

  // Shadow-casting flags for grounded rooftop look
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})

  // Live silk tether line rendered in world space (added directly to scene)
  const ropePts=new Float32Array(12*3)
  const ropeGeo=new THREE.BufferGeometry()
  ropeGeo.setAttribute('position',new THREE.BufferAttribute(ropePts,3))
  const ropeMat=new THREE.LineBasicMaterial({color:0xf2f7ff,transparent:true,opacity:0.95})
  const rope=new THREE.Line(ropeGeo,ropeMat)
  rope.frustumCulled=false
  rope.visible=false
  scene.add(rope)

  // Secondary zip line for twin-web zip bursts
  const rope2Pts=new Float32Array(2*3)
  const rope2Geo=new THREE.BufferGeometry()
  rope2Geo.setAttribute('position',new THREE.BufferAttribute(rope2Pts,3))
  const rope2=new THREE.Line(rope2Geo,ropeMat)
  rope2.frustumCulled=false
  rope2.visible=false
  scene.add(rope2)

  // Anchor glint marker
  const anchorDot=new THREE.Mesh(
    new THREE.SphereGeometry(0.24,8,8),
    new THREE.MeshBasicMaterial({color:0xeaf6ff,toneMapped:false})
  )
  anchorDot.visible=false
  scene.add(anchorDot)

  // Traversal state
  let swinging=false
  let swingHand=1
  let ropeLength=24
  let swingAge=0
  let zipTimer=0
  let zipCD=0
  let diveCharge=0
  let stride=0
  let airWall=false
  const anchor=new THREE.Vector3()
  const zipTarget=new THREE.Vector3()
  const tmpA=new THREE.Vector3(),tmpB=new THREE.Vector3(),tmpC=new THREE.Vector3()

  function release(){
    swinging=false
    rope.visible=false
    anchorDot.visible=false
  }

  function findAnchor(pos,yaw,pitch,anchors){
    const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
    let best=null,bestScore=-1e9
    for(let i=0;i<anchors.length;i++){
      const b=anchors[i]
      const dx=b.x-pos.x,dz=b.z-pos.z
      const horiz=Math.hypot(dx,dz)
      if(horiz<6||horiz>135)continue
      const dot=(dx*fx+dz*fz)/horiz
      if(dot<0.12)continue
      // Pick upper edge facing the player
      const ex=b.x-dx/horiz*Math.min(b.w*.45,horiz*.5)
      const ez=b.z-dz/horiz*Math.min(b.d*.45,horiz*.5)
      const ay=Math.min(b.y+1.2,Math.max(pos.y+14,Math.min(b.y,pos.y+58)))
      if(ay<pos.y+4)continue
      const dist=Math.hypot(ex-pos.x,ay-pos.y,ez-pos.z)
      if(dist>115||dist<9)continue
      const score=dot*1.6-(dist/115)*0.9+(ay>pos.y+16?0.4:0)
      if(score>bestScore){
        bestScore=score
        best={x:ex,y:ay,z:ez,dist}
      }
    }
    if(best)return best
    // Over open harbor or wide boulevard: anchor onto an elevated sky-rig point ahead
    // so swinging always feels responsive anywhere on the map.
    const fallbackDist=36
    return {
      x:pos.x+fx*fallbackDist+Math.cos(yaw)*(swingHand?11:-11),
      y:Math.max(pos.y+28,56),
      z:pos.z+fz*fallbackDist-Math.sin(yaw)*(swingHand?11:-11),
      dist:42
    }
  }

  function startSwing(pos,yaw,pitch,vel,anchors){
    const pick=findAnchor(pos,yaw,pitch,anchors)
    if(!pick)return false
    swingHand=swingHand?0:1
    swinging=true
    swingAge=0
    anchor.set(pick.x,pick.y,pick.z)
    ropeLength=Math.max(14,Math.min(72,pick.dist*0.92))
    anchorDot.position.copy(anchor)
    anchorDot.visible=true
    // If launching from a dive or standstill, convert momentum cleanly forward
    if(diveCharge>0.15){
      const boost=18+diveCharge*28
      vel.x+=-Math.sin(yaw)*boost*0.75
      vel.z+=-Math.cos(yaw)*boost*0.75
      vel.y=Math.max(vel.y,-10)
      diveCharge=0
    }else if(Math.hypot(vel.x,vel.z)<14){
      vel.x+=-Math.sin(yaw)*16
      vel.z+=-Math.cos(yaw)*16
    }
    return true
  }

  function triggerZip(pos,yaw,pitch,vel,anchors){
    if(zipCD>0)return false
    const pick=findAnchor(pos,yaw,pitch,anchors)
    const fx=-Math.sin(yaw)*Math.cos(pitch)
    const fy=Math.sin(pitch)
    const fz=-Math.cos(yaw)*Math.cos(pitch)
    if(pick&&pick.dist<95){
      zipTarget.set(pick.x,pick.y,pick.z)
    }else{
      zipTarget.set(pos.x+fx*45,pos.y+Math.max(6,fy*30),pos.z+fz*45)
    }
    zipTimer=0.28
    zipCD=1.15
    release()
    const dir=tmpA.copy(zipTarget).sub(pos).normalize()
    vel.copy(dir).multiplyScalar(54)
    vel.y=Math.max(vel.y,11)
    return true
  }

  function stepPhysics(dt,{pos,vel,yaw,pitch,forward,side,holdSwing,dive,zipWant,landed,anchors,trace,groundY}){
    zipCD=Math.max(0,zipCD-dt)
    zipTimer=Math.max(0,zipTimer-dt)
    airWall=false

    const fx=-Math.sin(yaw),fz=-Math.cos(yaw)
    const rx=Math.cos(yaw),rz=-Math.sin(yaw)

    if(zipWant)triggerZip(pos,yaw,pitch,vel,anchors)

    if(holdSwing&&!swinging&&zipTimer<=0){
      startSwing(pos,yaw,pitch,vel,anchors)
    }else if(!holdSwing&&swinging){
      release()
      // Release boost gives an exhilarating upward arc launch!
      const hSpeed=Math.hypot(vel.x,vel.z)
      vel.y=Math.max(vel.y,12+Math.min(18,hSpeed*0.36))
      vel.x+=fx*Math.min(14,hSpeed*0.18+6)
      vel.z+=fz*Math.min(14,hSpeed*0.18+6)
    }

    if(swinging){
      swingAge+=dt
      // Gravity pulls along pendulum
      vel.y-=26*dt
      // Steering & pump momentum at bottom of arc
      vel.x+=(fx*forward+rx*side)*24*dt
      vel.z+=(fz*forward+rz*side)*24*dt
      if(forward>0.1&&vel.y>-6&&vel.y<14){
        const spd=Math.hypot(vel.x,vel.z)
        if(spd<52){
          vel.x+=fx*14*dt
          vel.z+=fz*14*dt
        }
      }
      // Enforce pendulum rope constraint
      tmpA.copy(pos).addScaledVector(vel,dt).sub(anchor)
      const dist=tmpA.length()
      if(dist>ropeLength&&dist>1e-4){
        tmpB.copy(tmpA).divideScalar(dist) // radial outward unit vector
        const radVel=vel.dot(tmpB)
        if(radVel>0)vel.addScaledVector(tmpB,-radVel)
        // Slight inward pull keeps the arc taut & silky
        const pull=(dist-ropeLength)*7.5
        vel.addScaledVector(tmpB,-pull*dt*6)
      }
      // Mild air reel-in so you don't drag along asphalt
      if(pos.y<groundY+4&&vel.y<0){
        vel.y+=32*dt
        ropeLength=Math.max(12,ropeLength-20*dt)
      }
    }else if(zipTimer>0){
      rope2.visible=true
    }else{
      rope2.visible=false
      if(landed){
        const moveSpd=forward<0?8:14
        const tx=(fx*forward+rx*side)*moveSpd
        const tz=(fz*forward+rz*side)*moveSpd
        vel.x+=(tx-vel.x)*Math.min(1,dt*12)
        vel.z+=(tz-vel.z)*Math.min(1,dt*12)
        vel.y=Math.max(0,vel.y)
        diveCharge=Math.max(0,diveCharge-dt*3)
      }else{
        // Mid-air agility & dive-bomb momentum!
        const horizAir=dive?8:18
        vel.x+=(fx*forward+rx*side)*horizAir*dt
        vel.z+=(fz*forward+rz*side)*horizAir*dt
        if(dive){
          vel.y=Math.max(-72,vel.y-58*dt)
          diveCharge=Math.min(1,diveCharge+dt*1.25)
        }else{
          vel.y=Math.max(-52,vel.y-25*dt)
          diveCharge=Math.max(0,diveCharge-dt*0.8)
        }
        // Subtle drag only at extreme speed
        const spd=Math.hypot(vel.x,vel.z)
        if(spd>62){
          const k=62/spd
          vel.x*=k;vel.z*=k
        }
      }
    }

    // Wall-run check: if pushing forward right next to a tall building wall
    if(!landed&&!swinging&&forward>0.2){
      tmpC.set(fx,0,fz)
      const hit=trace(tmpB.set(pos.x,pos.y+1.1,pos.z),tmpC,1.25,0.28,false,true)
      if(hit&&Math.abs(hit.normal.y)<0.35){
        airWall=true
        vel.y=Math.max(vel.y,17)
      }
    }

    return {
      swinging,
      zipping:zipTimer>0,
      diving:dive&&!swinging&&!landed,
      wallRun:airWall,
      diveCharge,
      label:swinging?'Web swing':zipTimer>0?'Web zip':airWall?'Wall run':dive&&!landed?'Dive':landed?'Sprint':'Airborne'
    }
  }

  function updatePose(dt,{time,pos,yaw,vel,landed,showcase=false,dive=false}){
    root.position.copy(pos)
    root.rotation.y=yaw
    const spd=Math.hypot(vel.x,vel.z)

    // Smooth reset rotations
    let bodyPitch=0,bodyRoll=0,hipsY=0.94
    let rShX=0,rShZ=-0.12,rElX=0.25
    let lShX=0,lShZ=0.12,lElX=0.25
    let rHipX=0,rKneeX=0,lHipX=0,lKneeX=0

    if(showcase){
      // Heroic rooftop crouch/ready stance on turntable
      hipsY=0.84+Math.sin(time*1.8)*0.015
      bodyPitch=-0.14
      rShX=-0.45;rShZ=-0.26;rElX=-0.85
      lShX=-0.65;lShZ=0.28;lElX=-0.6
      rHipX=-0.45;rKneeX=0.72
      lHipX=-0.22;lKneeX=0.38
    }else if(swinging){
      const tuck=Math.sin(Math.min(1,swingAge*2.4)*Math.PI*0.5)
      bodyPitch=THREE.MathUtils.clamp(-vel.y*0.024-0.38,-1.05,0.28)
      hipsY=0.90
      if(swingHand===1){
        rShX=-2.55;rShZ=-0.15;rElX=-0.18
        lShX=0.45;lShZ=0.52;lElX=-0.55
      }else{
        lShX=-2.55;lShZ=0.15;lElX=-0.18
        rShX=0.45;rShZ=-0.52;rElX=-0.55
      }
      rHipX=-0.72*tuck;rKneeX=1.22*tuck
      lHipX=-0.38*tuck;lKneeX=0.85*tuck
    }else if(zipTimer>0){
      bodyPitch=-1.18
      rShX=-2.2;rShZ=-0.2;rElX=-0.1
      lShX=-2.2;lShZ=0.2;lElX=-0.1
      rHipX=0.25;rKneeX=0.45
      lHipX=-0.15;lKneeX=0.65
    }else if(dive&&!landed){
      bodyPitch=-2.35
      rShX=0.4;rShZ=-0.65;rElX=-0.35
      lShX=0.4;lShZ=0.65;lElX=-0.35
      rHipX=-0.15;rKneeX=0.3
      lHipX=0.15;lKneeX=0.45
    }else if(airWall){
      bodyPitch=-0.75
      stride+=dt*14
      const s=Math.sin(stride)
      rShX=-0.8+s*0.9;lShX=-0.8-s*0.9
      rHipX=-0.6-s*0.9;rKneeX=0.9
      lHipX=-0.6+s*0.9;lKneeX=0.9
    }else if(!landed){
      // Dynamic mid-air Spider tumble/glide
      bodyPitch=THREE.MathUtils.clamp(-vel.y*0.02,-0.8,0.45)
      bodyRoll=Math.sin(time*1.4)*0.08
      rShX=-0.55;rShZ=-0.62;rElX=-0.5
      lShX=-0.35;lShZ=0.58;lElX=-0.4
      rHipX=-0.55;rKneeX=1.05
      lHipX=0.22;lKneeX=0.45
    }else if(spd>0.8){
      stride+=dt*(6+spd*0.65)
      const s=Math.sin(stride)
      hipsY=0.91+Math.abs(Math.cos(stride))*0.06
      bodyPitch=-0.18-Math.min(0.24,spd*0.015)
      rShX=s*0.88;lShX=-s*0.88
      rElX=-0.75;lElX=-0.75
      rHipX=-s*0.92;rKneeX=Math.max(0,s*0.95+0.25)
      lHipX=s*0.92;lKneeX=Math.max(0,-s*0.95+0.25)
    }else{
      hipsY=0.93+Math.sin(time*2.2)*0.012
      rShX=-0.08;lShX=-0.08
      rElX=-0.22;lElX=-0.22
    }

    const k=1-Math.exp(-dt*14)
    hips.position.y=THREE.MathUtils.lerp(hips.position.y,hipsY,k)
    body.rotation.x=THREE.MathUtils.lerp(body.rotation.x,bodyPitch,k)
    body.rotation.z=THREE.MathUtils.lerp(body.rotation.z,bodyRoll,k)
    head.rotation.x=THREE.MathUtils.lerp(head.rotation.x,-bodyPitch*0.65,k)

    const [aL,aR]=arms
    aL.shoulder.rotation.x=THREE.MathUtils.lerp(aL.shoulder.rotation.x,lShX,k)
    aL.shoulder.rotation.z=THREE.MathUtils.lerp(aL.shoulder.rotation.z,lShZ,k)
    aL.elbow.rotation.x=THREE.MathUtils.lerp(aL.elbow.rotation.x,lElX,k)

    aR.shoulder.rotation.x=THREE.MathUtils.lerp(aR.shoulder.rotation.x,rShX,k)
    aR.shoulder.rotation.z=THREE.MathUtils.lerp(aR.shoulder.rotation.z,rShZ,k)
    aR.elbow.rotation.x=THREE.MathUtils.lerp(aR.elbow.rotation.x,rElX,k)

    const [lL,lR]=legs
    lL.hip.rotation.x=THREE.MathUtils.lerp(lL.hip.rotation.x,lHipX,k)
    lL.knee.rotation.x=THREE.MathUtils.lerp(lL.knee.rotation.x,lKneeX,k)
    lR.hip.rotation.x=THREE.MathUtils.lerp(lR.hip.rotation.x,rHipX,k)
    lR.knee.rotation.x=THREE.MathUtils.lerp(lR.knee.rotation.x,rKneeX,k)

    // Update live curved silk line from active wrist emitter to anchor
    if(swinging){
      rope.visible=true
      wrists[swingHand].getWorldPosition(tmpA)
      const arr=ropeGeo.attributes.position.array
      for(let i=0;i<12;i++){
        const t=i/11
        const sag=Math.sin(t*Math.PI)*Math.max(0,1-swingAge*3.5)*1.8
        arr[i*3]=THREE.MathUtils.lerp(tmpA.x,anchor.x,t)
        arr[i*3+1]=THREE.MathUtils.lerp(tmpA.y,anchor.y,t)-sag
        arr[i*3+2]=THREE.MathUtils.lerp(tmpA.z,anchor.z,t)
      }
      ropeGeo.attributes.position.needsUpdate=true
    }else{
      rope.visible=false
      anchorDot.visible=false
    }

    if(zipTimer>0){
      wrists[1].getWorldPosition(tmpA)
      const arr=rope2Geo.attributes.position.array
      arr[0]=tmpA.x;arr[1]=tmpA.y;arr[2]=tmpA.z
      arr[3]=zipTarget.x;arr[4]=zipTarget.y;arr[5]=zipTarget.z
      rope2Geo.attributes.position.needsUpdate=true
    }else{
      rope2.visible=false
    }
  }

  return {
    root,
    spine,
    wrists,
    release,
    startSwing,
    triggerZip,
    stepPhysics,
    updatePose,
    get swinging(){return swinging},
    get zipping(){return zipTimer>0},
    get wallRun(){return airWall},
    get diveCharge(){return diveCharge},
    reset(){release();zipTimer=0;zipCD=0;diveCharge=0;airWall=false}
  }
}
