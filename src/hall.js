import * as T from 'three'

// Interactive Stark Workshop / Hall of Armor interior hub where the player
// roams on foot as Tony Stark, inspects armor bays, and launches game modes.
export function createHall({suits,finishes,onEquip,onLaunch,onExit,sound}){
  const scene=new T.Scene()
  scene.background=new T.Color(0x070d16)
  scene.fog=new T.FogExp2(0x070d16,.024)

  const camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.1,90)
  const room=new T.Group()
  scene.add(room)

  // Lighting
  scene.add(new T.HemisphereLight(0x8ec5ff,0x101824,1.15))
  const key=new T.DirectionalLight(0xdff4ff,1.6)
  key.position.set(6,12,5)
  scene.add(key)
  const rim=new T.PointLight(0x4fd8ff,2.4,24)
  rim.position.set(0,4.2,0)
  scene.add(rim)

  // Materials
  const floorMat=new T.MeshStandardMaterial({color:0x0f1722,metalness:.78,roughness:.28})
  const steelMat=new T.MeshStandardMaterial({color:0x222c3a,metalness:.84,roughness:.3})
  const trimMat=new T.MeshStandardMaterial({color:0x54d8ff,emissive:0x1b8fb8,emissiveIntensity:1.5,metalness:.2,roughness:.2})
  const goldMat=new T.MeshStandardMaterial({color:0xd8a84a,metalness:.88,roughness:.22})
  const glassMat=new T.MeshStandardMaterial({color:0x78c8e8,transparent:true,opacity:.14,metalness:.2,roughness:.1,side:T.DoubleSide})

  // Workshop floor & concentric tech rings
  const floor=new T.Mesh(new T.CylinderGeometry(16.5,16.5,.3,48),floorMat)
  floor.position.y=-.15;room.add(floor)
  for(const r of [3.4,7.5,11.8,15.6]){
    const ring=new T.Mesh(new T.RingGeometry(r-.04,r+.04,64),trimMat)
    ring.rotation.x=-Math.PI/2;ring.position.y=.008;room.add(ring)
  }

  // Ceiling dome & gantry beams
  const ceiling=new T.Mesh(new T.CylinderGeometry(16.5,16.5,.3,48),steelMat)
  ceiling.position.y=7.6;room.add(ceiling)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const beam=new T.Mesh(new T.BoxGeometry(.35,.32,32),steelMat)
    beam.position.set(0,7.3,0);beam.rotation.y=a;room.add(beam)
    const pillar=new T.Mesh(new T.BoxGeometry(.55,7.6,.55),steelMat)
    pillar.position.set(Math.sin(a)*15.6,3.8,Math.cos(a)*15.6);room.add(pillar)
    const strip=new T.Mesh(new T.BoxGeometry(.09,6.4,.09),trimMat)
    strip.position.set(Math.sin(a)*15.28,3.6,Math.cos(a)*15.28);room.add(strip)
  }

  // Central Holographic Mission Console
  const consoleGroup=new T.Group()
  const base=new T.Mesh(new T.CylinderGeometry(1.45,1.7,.92,24),steelMat)
  base.position.y=.46;consoleGroup.add(base)
  const collar=new T.Mesh(new T.TorusGeometry(1.45,.045,8,32),trimMat)
  collar.rotation.x=Math.PI/2;collar.position.y=.94;consoleGroup.add(collar)
  const holoGlobe=new T.Mesh(
    new T.IcosahedronGeometry(.62,1),
    new T.MeshBasicMaterial({color:0x66e6ff,wireframe:true,transparent:true,opacity:.75})
  )
  holoGlobe.position.y=1.95;consoleGroup.add(holoGlobe)
  const holoRing=new T.Mesh(new T.TorusGeometry(.92,.022,8,36),trimMat)
  holoRing.position.y=1.95;holoRing.rotation.x=Math.PI*.35;consoleGroup.add(holoRing)
  room.add(consoleGroup)

  // Armor Bays (12 featured bays in a grand semicircular arc, each cycling/displaying suits)
  const featured=[27,28,29,30,31,0,1,2,10,17,18,25].filter(i=>i<suits.length)
  const bays=[]
  const bayGeo=new T.CylinderGeometry(1.08,1.18,.22,20)
  const archGeo=new T.BoxGeometry(2.05,.18,1.75)
  const backGeo=new T.BoxGeometry(1.9,3.5,.16)
  const strutGeo=new T.BoxGeometry(.12,3.5,.12)
  const glassGeo=new T.PlaneGeometry(1.85,3.2)

  function makeSuitDisplay(suitIdx){
    const pal=finishes[suitIdx]||finishes[0]
    const g=new T.Group()
    const shell=new T.MeshStandardMaterial({color:pal[2],metalness:.82,roughness:.22})
    const accent=new T.MeshStandardMaterial({color:pal[4],metalness:.85,roughness:.2})
    const glow=new T.MeshStandardMaterial({color:pal[7],emissive:pal[7],emissiveIntensity:1.8,metalness:.2,roughness:.2})
    const torso=new T.Mesh(new T.BoxGeometry(.46,.58,.26),shell)
    torso.position.y=1.32;g.add(torso)
    const reactor=new T.Mesh(new T.CylinderGeometry(.07,.07,.05,12),glow)
    reactor.rotation.x=Math.PI/2;reactor.position.set(0,1.38,.13);g.add(reactor)
    const head=new T.Mesh(new T.BoxGeometry(.24,.28,.24),shell)
    head.position.y=1.78;g.add(head)
    const visor=new T.Mesh(new T.BoxGeometry(.18,.06,.04),glow)
    visor.position.set(0,1.8,.12);g.add(visor)
    for(const s of [-1,1]){
      const shoulder=new T.Mesh(new T.BoxGeometry(.16,.18,.22),accent)
      shoulder.position.set(s*.31,1.52,0);g.add(shoulder)
      const arm=new T.Mesh(new T.BoxGeometry(.13,.52,.15),shell)
      arm.position.set(s*.31,1.18,0);g.add(arm)
      const leg=new T.Mesh(new T.BoxGeometry(.16,.78,.18),shell)
      leg.position.set(s*.13,.62,0);g.add(leg)
    }
    return g
  }

  featured.forEach((suitIdx,i)=>{
    const angle=-Math.PI*.78+(i/(Math.max(1,featured.length-1)))*Math.PI*1.56
    const x=Math.sin(angle)*11.8, z=Math.cos(angle)*11.8
    const bay=new T.Group()
    bay.position.set(x,0,z)
    bay.lookAt(0,0,0)

    const plinth=new T.Mesh(bayGeo,steelMat);plinth.position.y=.11;bay.add(plinth)
    const cap=new T.Mesh(archGeo,steelMat);cap.position.y=3.62;bay.add(cap)
    const back=new T.Mesh(backGeo,steelMat);back.position.set(0,1.85,-.78);bay.add(back)
    for(const s of [-1,1]){
      const st=new T.Mesh(strutGeo,steelMat);st.position.set(s*.94,1.85,-.68);bay.add(st)
      const lite=new T.Mesh(new T.BoxGeometry(.05,3.2,.05),trimMat);lite.position.set(s*.84,1.85,-.65);bay.add(lite)
    }
    const glass=new T.Mesh(glassGeo,glassMat);glass.position.set(0,1.85,.62);bay.add(glass)
    const ring=new T.Mesh(new T.TorusGeometry(1.06,.03,8,28),trimMat)
    ring.rotation.x=Math.PI/2;ring.position.y=.23;bay.add(ring)

    const figure=makeSuitDisplay(suitIdx)
    figure.position.y=.22
    bay.add(figure)
    room.add(bay)
    bays.push({suitIdx,x,z,bay,figure,ring})
  })

  // Walkable Tony Stark character
  const stark=new T.Group()
  const jacketMat=new T.MeshStandardMaterial({color:0x1b212c,roughness:.65,metalness:.15})
  const shirtMat=new T.MeshStandardMaterial({color:0x11151d,roughness:.7})
  const pantsMat=new T.MeshStandardMaterial({color:0x232934,roughness:.75})
  const skinMat=new T.MeshStandardMaterial({color:0xd8a382,roughness:.55})
  const hairMat=new T.MeshStandardMaterial({color:0x1c1714,roughness:.8})
  const arcMat=new T.MeshBasicMaterial({color:0x7eeeff})

  const sTorso=new T.Mesh(new T.BoxGeometry(.42,.56,.24),jacketMat)
  sTorso.position.y=1.24;stark.add(sTorso)
  const sShirt=new T.Mesh(new T.BoxGeometry(.18,.48,.25),shirtMat)
  sShirt.position.y=1.24;stark.add(sShirt)
  const sArc=new T.Mesh(new T.CylinderGeometry(.045,.045,.03,14),arcMat)
  sArc.rotation.x=Math.PI/2;sArc.position.set(0,1.32,-.125);stark.add(sArc)
  const sHead=new T.Mesh(new T.BoxGeometry(.22,.25,.22),skinMat)
  sHead.position.y=1.68;stark.add(sHead)
  const sHair=new T.Mesh(new T.BoxGeometry(.23,.09,.24),hairMat)
  sHair.position.set(0,1.81,.01);stark.add(sHair)

  const legL=new T.Mesh(new T.BoxGeometry(.14,.74,.16),pantsMat);legL.position.set(-.11,.46,0);stark.add(legL)
  const legR=new T.Mesh(new T.BoxGeometry(.14,.74,.16),pantsMat);legR.position.set(.11,.46,0);stark.add(legR)
  const armL=new T.Mesh(new T.BoxGeometry(.12,.5,.14),jacketMat);armL.position.set(-.28,1.22,0);stark.add(armL)
  const armR=new T.Mesh(new T.BoxGeometry(.12,.5,.14),jacketMat);armR.position.set(.28,1.22,0);stark.add(armR)
  scene.add(stark)

  const keys=new Set()
  let active=false,px=0,pz=5.6,yaw=0,pitch=-.08,walkPhase=0,selectedSuit=0,nearBay=null,nearConsole=false,dragging=false

  function syncPrompt(){
    const prompt=document.getElementById('hallPrompt')
    const consoleUi=document.getElementById('hallConsole')
    if(!prompt||!consoleUi)return
    if(nearConsole){
      prompt.textContent='Mission Console — Press 1–6 or click a mode to launch'
      consoleUi.hidden=false
    }else if(nearBay){
      const s=suits[nearBay.suitIdx]
      prompt.textContent=`[E] Equip ${s.title} (${s.spec})  ·  ← / → Browse all suits`
      consoleUi.hidden=true
    }else{
      prompt.textContent='Tony Stark · Walk with WASD, drag or move mouse to look · Approach a suit bay or the central Mission Console'
      consoleUi.hidden=true
    }
  }

  function enter(currentSuit=0){
    active=true
    selectedSuit=currentSuit
    px=0;pz=5.8;yaw=0;pitch=-.08
    keys.clear()
    document.body.dataset.mode='hall'
    syncPrompt()
  }
  function exit(){
    if(!active)return
    active=false
    keys.clear()
    if(document.pointerLockElement)document.exitPointerLock()
    onExit()
  }

  function onKeyDown(e){
    if(!active)return
    const k=e.code
    keys.add(k)
    if(k==='Escape'){e.preventDefault();exit();return}
    if(k==='KeyE'&&nearBay){
      selectedSuit=nearBay.suitIdx
      onEquip(selectedSuit)
      sound?.click()
      syncPrompt()
      return
    }
    if(k==='ArrowLeft'||k==='ArrowRight'){
      e.preventDefault()
      selectedSuit=(selectedSuit+(k==='ArrowRight'?1:-1)+suits.length)%suits.length
      onEquip(selectedSuit)
      sound?.click()
      return
    }
    if(nearConsole&&/^Digit[1-6]$/.test(k)){
      const modes=['start','patrol','arena','invasion','course','pier']
      const m=modes[Number(k.slice(-1))-1]
      if(m){active=false;onLaunch(m)}
    }
  }
  function onKeyUp(e){keys.delete(e.code)}
  function onMouseDown(){dragging=true}
  function onMouseUp(){dragging=false}
  function onMouseMove(e){
    if(!active)return
    if(document.pointerLockElement||dragging){
      yaw-=e.movementX*.0026
      pitch=T.MathUtils.clamp(pitch-e.movementY*.0022,-.55,.45)
    }
  }

  window.addEventListener('keydown',onKeyDown)
  window.addEventListener('keyup',onKeyUp)
  window.addEventListener('mousedown',onMouseDown)
  window.addEventListener('mouseup',onMouseUp)
  window.addEventListener('mousemove',onMouseMove)

  function update(dt,renderer){
    if(!active)return
    holoGlobe.rotation.y+=dt*.65
    holoRing.rotation.z-=dt*.45

    const fwd=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)
    const str=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?6.4:4.0
    const len=Math.hypot(fwd,str)
    if(len>0){
      const nf=fwd/len,ns=str/len
      const sin=Math.sin(yaw),cos=Math.cos(yaw)
      px+=(-sin*nf+cos*ns)*speed*dt
      pz+=(-cos*nf-sin*ns)*speed*dt
      // Keep inside workshop bounds and outside central console pedestal
      const r=Math.hypot(px,pz)
      if(r>14.2){px*=14.2/r;pz*=14.2/r}
      if(r<2.05&&r>1e-4){px*=2.05/r;pz*=2.05/r}
      walkPhase+=dt*speed*2.3
    }else{
      walkPhase=0
    }

    stark.position.set(px,0,pz)
    stark.rotation.y=yaw
    const swing=len>0?Math.sin(walkPhase)*.45:0
    legL.rotation.x=swing;legR.rotation.x=-swing
    armL.rotation.x=-swing*.7;armR.rotation.x=swing*.7

    // Proximity checks
    nearConsole=Math.hypot(px,pz)<3.6
    nearBay=null
    let bestD=2.8
    for(const b of bays){
      const d=Math.hypot(px-b.x,pz-b.z)
      const hot=d<2.8||b.suitIdx===selectedSuit
      b.ring.material=hot?goldMat:trimMat
      b.figure.rotation.y+=dt*(b.suitIdx===selectedSuit?.6:.15)
      if(d<bestD){bestD=d;nearBay=b}
    }
    syncPrompt()

    // Third-person over-shoulder camera inside workshop
    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const camX=px+sin*3.2+cos*.55
    const camZ=pz+cos*3.2-sin*.55
    const camY=2.15-Math.sin(pitch)*1.6
    camera.position.set(camX,Math.max(.6,Math.min(6.6,camY)),camZ)
    camera.lookAt(px-sin*2.5,1.55+Math.sin(pitch)*2.2,pz-cos*2.5)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }

  function dispose(){
    window.removeEventListener('keydown',onKeyDown)
    window.removeEventListener('keyup',onKeyUp)
    window.removeEventListener('mousedown',onMouseDown)
    window.removeEventListener('mouseup',onMouseUp)
    window.removeEventListener('mousemove',onMouseMove)
  }

  return {enter,exit,update,dispose,get active(){return active}}
}
