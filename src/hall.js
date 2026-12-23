import * as T from 'three'

// Interactive Stark Workshop / Hall of Armor interior hub where the player
// roams on foot as Tony Stark (or suited up!), browses all 36 armors across
// three workshop wings using real baked 3D suit statues, triggers an animated
// gantry suit-up sequence, and launches missions from the holographic console.
export function createHall({suits,finishes,statue,environment,onEnter,onEquip,onLaunch,onExit,sound}){
  const scene=new T.Scene()
  scene.background=new T.Color(0x070d16)
  scene.fog=new T.FogExp2(0x070d16,.021)
  if(environment){
    scene.environment=environment
    scene.environmentIntensity=.52
  }

  const camera=new T.PerspectiveCamera(62,1,.1,95)
  const room=new T.Group()
  scene.add(room)

  // Lighting
  scene.add(new T.HemisphereLight(0xa4d4ff,0x141e2d,1.35))
  const key=new T.DirectionalLight(0xe6f6ff,2.2)
  key.position.set(6,13,6)
  scene.add(key)
  const fill=new T.DirectionalLight(0xffd7a8,1.15)
  fill.position.set(-7,8,-5)
  scene.add(fill)
  const rim=new T.PointLight(0x52dcff,2.8,28)
  rim.position.set(0,4.5,0)
  scene.add(rim)

  // Shared Workshop Materials
  const floorMat=new T.MeshStandardMaterial({color:0x0f1722,metalness:.78,roughness:.26})
  const steelMat=new T.MeshStandardMaterial({color:0x222c3a,metalness:.84,roughness:.3})
  const trimMat=new T.MeshStandardMaterial({color:0x54d8ff,emissive:0x1b8fb8,emissiveIntensity:1.5,metalness:.2,roughness:.2})
  const goldMat=new T.MeshStandardMaterial({color:0xffc85e,emissive:0x8c5610,emissiveIntensity:1.2,metalness:.82,roughness:.2})
  const glassMat=new T.MeshStandardMaterial({color:0x78c8e8,transparent:true,opacity:.12,metalness:.2,roughness:.1,side:T.DoubleSide,depthWrite:false})

  // Workshop floor & concentric tech rings
  const floor=new T.Mesh(new T.CylinderGeometry(17.2,17.2,.3,56),floorMat)
  floor.position.y=-.15;room.add(floor)
  for(const r of [3.4,7.5,12.1,16.2]){
    const ring=new T.Mesh(new T.RingGeometry(r-.045,r+.045,64),trimMat)
    ring.rotation.x=-Math.PI/2;ring.position.y=.008;room.add(ring)
  }

  // Ceiling dome & radial gantry ribs
  const ceiling=new T.Mesh(new T.CylinderGeometry(17.2,17.2,.3,56),steelMat)
  ceiling.position.y=7.8;room.add(ceiling)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const beam=new T.Mesh(new T.BoxGeometry(.35,.32,33.5),steelMat)
    beam.position.set(0,7.48,0);beam.rotation.y=a;room.add(beam)
    const pillar=new T.Mesh(new T.BoxGeometry(.55,7.8,.55),steelMat)
    pillar.position.set(Math.sin(a)*16.2,3.9,Math.cos(a)*16.2);room.add(pillar)
    const strip=new T.Mesh(new T.BoxGeometry(.09,6.6,.09),trimMat)
    strip.position.set(Math.sin(a)*15.86,3.7,Math.cos(a)*15.86);room.add(strip)
  }

  // Central Holographic Mission Console
  const consoleGroup=new T.Group()
  const base=new T.Mesh(new T.CylinderGeometry(1.45,1.7,.92,28),steelMat)
  base.position.y=.46;consoleGroup.add(base)
  const collar=new T.Mesh(new T.TorusGeometry(1.45,.045,8,36),trimMat)
  collar.rotation.x=Math.PI/2;collar.position.y=.94;consoleGroup.add(collar)
  const holoGlobe=new T.Mesh(
    new T.IcosahedronGeometry(.64,1),
    new T.MeshBasicMaterial({color:0x66e6ff,wireframe:true,transparent:true,opacity:.78})
  )
  holoGlobe.position.y=1.98;consoleGroup.add(holoGlobe)
  const holoRing=new T.Mesh(new T.TorusGeometry(.96,.024,8,40),trimMat)
  holoRing.position.y=1.98;holoRing.rotation.x=Math.PI*.35;consoleGroup.add(holoRing)
  room.add(consoleGroup)

  // Three browsable 12-bay wings cover all 36 armors cleanly.
  const wingTitles=[
    'Wing I · Classic AEGIS (01–12)',
    'Wing II · Tactical & Flight (13–24)',
    'Wing III · Stark & Specialty (25–36)'
  ]
  const bayCount=12
  const bays=[]
  const bayGeo=new T.CylinderGeometry(1.1,1.2,.22,24)
  const archGeo=new T.BoxGeometry(2.1,.18,1.78)
  const backGeo=new T.BoxGeometry(1.94,3.6,.16)
  const strutGeo=new T.BoxGeometry(.12,3.6,.12)
  const glassGeo=new T.PlaneGeometry(1.88,3.26)
  const plaqueGeo=new T.PlaneGeometry(1.52,.31)

  function makeFallbackFigure(suitIdx){
    const pal=finishes[suitIdx]||finishes[0]
    const g=new T.Group()
    const shell=new T.MeshStandardMaterial({color:pal[2],metalness:.82,roughness:.22})
    const accent=new T.MeshStandardMaterial({color:pal[4],metalness:.85,roughness:.2})
    const glow=new T.MeshStandardMaterial({color:pal[7],emissive:pal[7],emissiveIntensity:1.8,metalness:.2,roughness:.2})
    const torso=new T.Mesh(new T.BoxGeometry(.46,.58,.26),shell);torso.position.y=1.28;g.add(torso)
    const reactor=new T.Mesh(new T.CylinderGeometry(.07,.07,.05,12),glow)
    reactor.rotation.x=Math.PI/2;reactor.position.set(0,1.34,-.135);g.add(reactor)
    const head=new T.Mesh(new T.BoxGeometry(.24,.28,.24),shell);head.position.y=1.74;g.add(head)
    const visor=new T.Mesh(new T.BoxGeometry(.18,.06,.04),glow);visor.position.set(0,1.76,-.125);g.add(visor)
    for(const s of [-1,1]){
      const shoulder=new T.Mesh(new T.BoxGeometry(.16,.18,.22),accent);shoulder.position.set(s*.31,1.48,0);g.add(shoulder)
      const arm=new T.Mesh(new T.BoxGeometry(.13,.52,.15),shell);arm.position.set(s*.31,1.14,0);g.add(arm)
      const leg=new T.Mesh(new T.BoxGeometry(.16,.78,.18),shell);leg.position.set(s*.13,.56,0);g.add(leg)
    }
    return g
  }

  function makeSuitFigure(suitIdx){
    const built=statue?.(suitIdx)
    if(built){
      // Titan faces local -Z; rotate to face +Z (out of the bay toward the center).
      const holder=new T.Group()
      built.rotation.y=Math.PI
      holder.add(built)
      return holder
    }
    const fb=makeFallbackFigure(suitIdx)
    fb.rotation.y=Math.PI
    return fb
  }

  function makeBayPlaque(){
    if(typeof document==='undefined')return {mesh:new T.Group(),paint(){}}
    const canvas=document.createElement('canvas')
    canvas.width=384;canvas.height=80
    const ctx=canvas.getContext('2d')
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    const mat=new T.MeshBasicMaterial({map:tex})
    const mesh=new T.Mesh(plaqueGeo,mat)
    let key=''
    function paint(suitIdx,selected){
      const next=suitIdx+':'+(selected?1:0)
      if(key===next)return
      key=next
      const s=suits[suitIdx]||suits[0]
      ctx.fillStyle=selected?'#ffc75f':'#071322'
      ctx.fillRect(0,0,384,80)
      ctx.fillStyle=selected?'#1b1206':'#68e4ff'
      ctx.fillRect(0,0,10,80)
      ctx.font='700 26px monospace'
      ctx.fillStyle=selected?'#4d2e08':'#9ec9e6'
      ctx.fillText(String(suitIdx+1).padStart(2,'0'),22,50)
      ctx.font='800 30px Arial, sans-serif'
      ctx.fillStyle=selected?'#1a1106':'#f2f9ff'
      ctx.fillText(s.title.toUpperCase(),74,51,294)
      tex.needsUpdate=true
    }
    return {mesh,paint}
  }

  for(let i=0;i<bayCount;i++){
    const angle=-Math.PI*.8+(i/(bayCount-1))*Math.PI*1.6
    const x=Math.sin(angle)*12.2,z=Math.cos(angle)*12.2
    const bay=new T.Group()
    bay.position.set(x,0,z)
    bay.lookAt(0,0,0)

    const plinth=new T.Mesh(bayGeo,steelMat);plinth.position.y=.11;bay.add(plinth)
    const cap=new T.Mesh(archGeo,steelMat);cap.position.y=3.72;bay.add(cap)
    const back=new T.Mesh(backGeo,steelMat);back.position.set(0,1.9,-.78);bay.add(back)
    for(const s of [-1,1]){
      const st=new T.Mesh(strutGeo,steelMat);st.position.set(s*.95,1.9,-.68);bay.add(st)
      const lite=new T.Mesh(new T.BoxGeometry(.05,3.3,.05),trimMat);lite.position.set(s*.85,1.9,-.65);bay.add(lite)
    }
    const glass=new T.Mesh(glassGeo,glassMat);glass.position.set(0,1.9,.64);bay.add(glass)
    const ring=new T.Mesh(new T.TorusGeometry(1.08,.032,8,32),trimMat)
    ring.rotation.x=Math.PI/2;ring.position.y=.23;bay.add(ring)
    const baySpot=new T.PointLight(0x7be8ff,.85,5.5)
    baySpot.position.set(0,3.2,.35);bay.add(baySpot)

    const plaque=makeBayPlaque()
    plaque.mesh.position.set(0,3.46,.72)
    bay.add(plaque.mesh)

    const mount=new T.Group()
    mount.position.y=.23
    bay.add(mount)
    room.add(bay)
    bays.push({slot:i,suitIdx:i,x,z,bay,mount,figure:null,ring,plaque})
  }

  // Walkable Tony Stark character + live Gantry Suit-Up overlay
  const player=new T.Group()
  const civilian=new T.Group()
  const armoredHolder=new T.Group()
  armoredHolder.visible=false
  player.add(civilian,armoredHolder)

  const jacketMat=new T.MeshStandardMaterial({color:0x1b212c,roughness:.62,metalness:.18})
  const shirtMat=new T.MeshStandardMaterial({color:0x11151d,roughness:.7})
  const pantsMat=new T.MeshStandardMaterial({color:0x232934,roughness:.75})
  const skinMat=new T.MeshStandardMaterial({color:0xd8a382,roughness:.55})
  const hairMat=new T.MeshStandardMaterial({color:0x1c1714,roughness:.8})
  const arcMat=new T.MeshBasicMaterial({color:0x7eeeff})

  const sTorso=new T.Mesh(new T.BoxGeometry(.42,.56,.24),jacketMat);sTorso.position.y=1.24;civilian.add(sTorso)
  const sShirt=new T.Mesh(new T.BoxGeometry(.18,.48,.25),shirtMat);sShirt.position.y=1.24;civilian.add(sShirt)
  const sArc=new T.Mesh(new T.CylinderGeometry(.045,.045,.03,14),arcMat)
  sArc.rotation.x=Math.PI/2;sArc.position.set(0,1.32,-.126);civilian.add(sArc)
  const sHead=new T.Mesh(new T.BoxGeometry(.22,.25,.22),skinMat);sHead.position.y=1.68;civilian.add(sHead)
  const sHair=new T.Mesh(new T.BoxGeometry(.23,.09,.24),hairMat);sHair.position.set(0,1.81,.01);civilian.add(sHair)
  const legL=new T.Mesh(new T.BoxGeometry(.14,.74,.16),pantsMat);legL.position.set(-.11,.46,0);civilian.add(legL)
  const legR=new T.Mesh(new T.BoxGeometry(.14,.74,.16),pantsMat);legR.position.set(.11,.46,0);civilian.add(legR)
  const armL=new T.Mesh(new T.BoxGeometry(.12,.5,.14),jacketMat);armL.position.set(-.28,1.22,0);civilian.add(armL)
  const armR=new T.Mesh(new T.BoxGeometry(.12,.5,.14),jacketMat);armR.position.set(.28,1.22,0);civilian.add(armR)

  // Holographic Gantry Assembly Rings around the player during Suit-Up
  const gantryRingA=new T.Mesh(new T.TorusGeometry(.82,.028,8,36),goldMat)
  const gantryRingB=new T.Mesh(new T.TorusGeometry(.64,.022,8,36),trimMat)
  gantryRingA.rotation.x=gantryRingB.rotation.x=Math.PI/2
  gantryRingA.visible=gantryRingB.visible=false
  player.add(gantryRingA,gantryRingB)
  scene.add(player)

  const keys=new Set()
  const statueCache=new Map()
  let active=false,wing=2,px=0,pz=5.8,yaw=0,pitch=-.08,walkPhase=0
  let selectedSuit=0,wearingSuit=false,suitUpTimer=0,latchStep=0
  let nearBay=null,nearConsole=false,dragging=false,toast='',toastTimer=0

  function cachedFigure(suitIdx){
    if(!statueCache.has(suitIdx))statueCache.set(suitIdx,makeSuitFigure(suitIdx))
    return statueCache.get(suitIdx).clone()
  }

  function populateWing(w){
    const count=Math.max(1,Math.ceil(suits.length/bayCount))
    wing=((w%count)+count)%count
    const start=wing*bayCount
    for(let i=0;i<bayCount;i++){
      const b=bays[i],idx=start+i
      b.mount.clear()
      if(idx<suits.length){
        b.bay.visible=true
        b.suitIdx=idx
        b.figure=cachedFigure(idx)
        b.mount.add(b.figure)
        b.plaque.paint(idx,idx===selectedSuit)
      }else{
        b.bay.visible=false
        b.suitIdx=-1
        b.figure=null
      }
    }
    syncWingTabs()
    syncPrompt()
  }

  function syncPlayerArmor(){
    armoredHolder.clear()
    if(wearingSuit){
      const worn=cachedFigure(selectedSuit)
      // Player faces -Z in walk coordinates; cachedFigure faces +Z, so flip PI.
      worn.rotation.y=Math.PI
      armoredHolder.add(worn)
    }
    civilian.visible=!wearingSuit
    armoredHolder.visible=wearingSuit
  }

  function triggerSuitUp(idx){
    selectedSuit=(idx+suits.length)%suits.length
    onEquip(selectedSuit)
    wearingSuit=true
    suitUpTimer=1.05
    latchStep=0
    syncPlayerArmor()
    const targetWing=Math.floor(selectedSuit/bayCount)
    if(targetWing!==wing)populateWing(targetWing)
    else for(const b of bays)if(b.suitIdx>=0)b.plaque.paint(b.suitIdx,b.suitIdx===selectedSuit)
    const s=suits[selectedSuit]
    announce(`Gantry assembly · Equipped ${s.title} (${s.spec})`,2.2)
    sound?.click?.()
    syncPrompt()
  }

  function stepOutOfArmor(){
    if(!wearingSuit)return
    wearingSuit=false
    suitUpTimer=0
    gantryRingA.visible=gantryRingB.visible=false
    syncPlayerArmor()
    announce('Stepped out of armor · Tony Stark workshop mode',1.6)
    sound?.click?.()
    syncPrompt()
  }

  function announce(msg,seconds=1.8){
    toast=msg;toastTimer=seconds
    syncStatus()
  }

  function syncWingTabs(){
    if(typeof document==='undefined')return
    for(const btn of document.querySelectorAll('[data-hall-wing]')){
      const w=Number(btn.dataset.hallWing)
      btn.setAttribute('aria-pressed',String(w===wing))
    }
  }

  function syncStatus(){
    if(typeof document==='undefined')return
    const statusEl=document.getElementById('hallStatus')
    if(!statusEl)return
    const s=suits[selectedSuit]||suits[0]
    const base=`Equipped: ${String(selectedSuit+1).padStart(2,'0')}/${suits.length} ${s.title} · ${wingTitles[wing]||('Wing '+(wing+1))}`
    statusEl.textContent=toastTimer>0&&toast?`${toast}   —   ${base}`:base
  }

  function syncPrompt(){
    if(typeof document==='undefined')return
    const prompt=document.getElementById('hallPrompt')
    const consoleUi=document.getElementById('hallConsole')
    if(!prompt||!consoleUi)return
    if(nearConsole){
      prompt.textContent='Mission Console — Press 1–6 or click a mission to deploy in '+suits[selectedSuit].title
      consoleUi.hidden=false
    }else if(nearBay&&nearBay.suitIdx>=0){
      const s=suits[nearBay.suitIdx]
      prompt.textContent=`[E] Suit up in ${s.title} (${s.spec})  ·  ← / → Browse 36 armors  ·  [Tab] Switch Wing`+(wearingSuit?'  ·  [X] Step out':'')
      consoleUi.hidden=true
    }else{
      prompt.textContent=(wearingSuit?`${suits[selectedSuit].title} active`:'Tony Stark')+
        ' · Walk with WASD, drag mouse to look · [Tab] Switch Wing · ← / → Browse armors'+(wearingSuit?' · [X] Step out':'')
      consoleUi.hidden=true
    }
    syncStatus()
  }

  function enter(currentSuit=0){
    active=true
    selectedSuit=(currentSuit+suits.length)%suits.length
    wearingSuit=false
    suitUpTimer=0
    px=0;pz=5.8;yaw=0;pitch=-.08
    keys.clear();dragging=false
    syncPlayerArmor()
    populateWing(Math.floor(selectedSuit/bayCount))
    onEnter?.()
    if(typeof document!=='undefined')document.body.dataset.mode='hall'
    announce(`Welcome to the Hall of Armor · ${suits.length} bays online`,2.0)
    syncPrompt()
  }

  function exit(){
    if(!active)return
    active=false
    keys.clear();dragging=false
    gantryRingA.visible=gantryRingB.visible=false
    if(typeof document!=='undefined'&&document.pointerLockElement)document.exitPointerLock()
    onExit?.()
  }

  function setWing(w){
    populateWing(w)
    sound?.click?.()
    announce(wingTitles[wing]||('Wing '+(wing+1)),1.4)
  }

  function onKeyDown(e){
    if(!active)return
    const k=e.code
    if(['Escape','KeyE','KeyX','Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(k))e.preventDefault()
    e.stopImmediatePropagation()
    keys.add(k)
    if(e.repeat)return
    if(k==='Escape'){exit();return}
    if(k==='Tab'){setWing(wing+1);return}
    if(k==='KeyX'&&wearingSuit){stepOutOfArmor();return}
    if((k==='KeyE'||k==='Enter')&&nearBay&&nearBay.suitIdx>=0){
      triggerSuitUp(nearBay.suitIdx)
      return
    }
    if(k==='KeyY'){
      triggerSuitUp(nearBay?.suitIdx>=0?nearBay.suitIdx:selectedSuit)
      return
    }
    if(k==='ArrowLeft'||k==='ArrowRight'){
      selectedSuit=(selectedSuit+(k==='ArrowRight'?1:-1)+suits.length)%suits.length
      onEquip(selectedSuit)
      if(wearingSuit)syncPlayerArmor()
      const targetWing=Math.floor(selectedSuit/bayCount)
      if(targetWing!==wing)populateWing(targetWing)
      else for(const b of bays)if(b.suitIdx>=0)b.plaque.paint(b.suitIdx,b.suitIdx===selectedSuit)
      const s=suits[selectedSuit]
      announce(`${s.title} (${s.spec})`,1.5)
      sound?.click?.()
      syncPrompt()
      return
    }
    if(nearConsole&&/^Digit[1-6]$/.test(k)){
      const modes=['start','patrol','arena','invasion','course','pier']
      const m=modes[Number(k.slice(-1))-1]
      if(m){
        active=false;keys.clear();dragging=false
        onLaunch(m)
      }
    }
  }
  function onKeyUp(e){
    if(!active)return
    keys.delete(e.code)
  }
  function onMouseDown(){if(active)dragging=true}
  function onMouseUp(){dragging=false}
  function onMouseMove(e){
    if(!active)return
    if((typeof document!=='undefined'&&document.pointerLockElement)||dragging){
      yaw-=e.movementX*.0026
      pitch=T.MathUtils.clamp(pitch-e.movementY*.0022,-.55,.45)
    }
  }

  if(typeof window!=='undefined'){
    window.addEventListener('keydown',onKeyDown,true)
    window.addEventListener('keyup',onKeyUp,true)
    window.addEventListener('mousedown',onMouseDown)
    window.addEventListener('mouseup',onMouseUp)
    window.addEventListener('mousemove',onMouseMove)
  }

  function update(dt,renderer){
    if(!active)return
    holoGlobe.rotation.y+=dt*.65
    holoRing.rotation.z-=dt*.45
    if(toastTimer>0){
      toastTimer=Math.max(0,toastTimer-dt)
      if(toastTimer===0)syncStatus()
    }

    if(suitUpTimer>0){
      suitUpTimer=Math.max(0,suitUpTimer-dt)
      const u=1-suitUpTimer/1.05
      gantryRingA.visible=gantryRingB.visible=suitUpTimer>0
      gantryRingA.position.y=.18+u*1.85
      gantryRingB.position.y=1.95-u*1.7
      gantryRingA.scale.setScalar(.85+.3*Math.sin(u*Math.PI))
      gantryRingB.scale.setScalar(1.1-.25*Math.sin(u*Math.PI))
      const step=Math.floor(u*5)
      if(step>latchStep){latchStep=step;sound?.latch?.(step%4)}
      armoredHolder.scale.setScalar(.92+.08*T.MathUtils.smoothstep(u,0,.55))
    }

    const fwd=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)
    const str=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)
    const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?6.6:4.2
    const len=Math.hypot(fwd,str)
    if(len>0){
      const nf=fwd/len,ns=str/len
      const sin=Math.sin(yaw),cos=Math.cos(yaw)
      px+=(-sin*nf+cos*ns)*speed*dt
      pz+=(-cos*nf-sin*ns)*speed*dt
      const r=Math.hypot(px,pz)
      if(r>14.6){px*=14.6/r;pz*=14.6/r}
      if(r<2.08&&r>1e-4){px*=2.08/r;pz*=2.08/r}
      walkPhase+=dt*speed*2.3
    }else{
      walkPhase=0
    }

    player.position.set(px,0,pz)
    player.rotation.y=yaw
    const swing=len>0?Math.sin(walkPhase)*.45:0
    legL.rotation.x=swing;legR.rotation.x=-swing
    armL.rotation.x=-swing*.7;armR.rotation.x=swing*.7
    if(wearingSuit)armoredHolder.position.y=len>0?Math.abs(Math.sin(walkPhase))*.035:0

    nearConsole=Math.hypot(px,pz)<3.6
    nearBay=null
    let bestD=2.85
    for(const b of bays){
      if(!b.bay.visible||b.suitIdx<0)continue
      const d=Math.hypot(px-b.x,pz-b.z)
      const hot=d<2.85||b.suitIdx===selectedSuit
      b.ring.material=hot?goldMat:trimMat
      if(b.figure){
        const hideInBay=wearingSuit&&b.suitIdx===selectedSuit
        b.figure.visible=!hideInBay
        if(!hideInBay)b.figure.rotation.y=b.suitIdx===selectedSuit?Math.sin(performance.now()*.0015)*.18:0
      }
      if(d<bestD){bestD=d;nearBay=b}
    }
    syncPrompt()

    const sin=Math.sin(yaw),cos=Math.cos(yaw)
    const camX=px+sin*3.25+cos*.55
    const camZ=pz+cos*3.25-sin*.55
    const camY=2.18-Math.sin(pitch)*1.6
    camera.position.set(camX,Math.max(.6,Math.min(6.6,camY)),camZ)
    camera.lookAt(px-sin*2.5,1.55+Math.sin(pitch)*2.2,pz-cos*2.5)
    const w=typeof innerWidth==='number'?innerWidth:1280,h=typeof innerHeight==='number'?innerHeight:720
    camera.aspect=w/Math.max(1,h)
    camera.updateProjectionMatrix()
    renderer?.render(scene,camera)
  }

  function dispose(){
    if(typeof window!=='undefined'){
      window.removeEventListener('keydown',onKeyDown,true)
      window.removeEventListener('keyup',onKeyUp,true)
      window.removeEventListener('mousedown',onMouseDown)
      window.removeEventListener('mouseup',onMouseUp)
      window.removeEventListener('mousemove',onMouseMove)
    }
  }

  return {
    enter,exit,update,dispose,setWing,triggerSuitUp,stepOutOfArmor,
    get active(){return active},
    get wing(){return wing},
    get selectedSuit(){return selectedSuit},
    get wearingSuit(){return wearingSuit},
    stats:()=>({active,wing,selectedSuit,wearingSuit,bays:bays.filter(b=>b.bay.visible).map(b=>b.suitIdx)})
  }
}
