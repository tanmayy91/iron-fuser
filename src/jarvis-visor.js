import * as T from 'three'

const cardinals=['N','NE','E','SE','S','SW','W','NW']

export function visorPersona(kit){
  if(kit?.hulkbuster)return 'VERONICA // EXO-LINK'
  if(kit?.nano||kit?.rescueDrones||kit?.title==='Mark 47')return 'F.R.I.D.A.Y. // TACTICAL OS'
  return 'J.A.R.V.I.S. // HELMET HUD'
}

export function compassHeading(yaw){
  // Pilot faces (-sin(yaw), 0, -cos(yaw)); yaw=0 is North (-Z), yaw=-PI/2 is East (+X).
  const deg=((Math.round(-yaw*180/Math.PI)%360)+360)%360
  const dir=cardinals[Math.round(deg/45)%8]
  return {deg,dir,label:`${String(deg).padStart(3,'0')}° ${dir}`}
}

export function createJarvisVisor({camera,sound,notify}={}){
  let active=false
  const proj=new T.Vector3(),camDir=new T.Vector3(),delta=new T.Vector3()
  let root=null,personaEl=null,headingEl=null,telemetryEl=null,ladderEl=null,systemEl=null
  const boxes=[]

  function mount(){
    if(root||typeof document==='undefined')return
    const host=document.getElementById('hud')||document.body
    root=document.createElement('div')
    root.id='visorHud'
    root.hidden=true
    root.innerHTML=`
      <div class="visor-frame"></div>
      <div class="visor-top">
        <span class="visor-ai" id="visorPersona">J.A.R.V.I.S. // HELMET HUD</span>
        <span class="visor-compass" id="visorHeading">000° N</span>
        <span class="visor-sys" id="visorSystem">OPTICS NOMINAL</span>
      </div>
      <div class="visor-ladder" id="visorLadder">
        <i></i><i></i><i></i>
      </div>
      <div class="visor-telemetry" id="visorTelemetry">MACH 0.00 · G 1.0 · THREATS 0</div>
      <div class="visor-locks" id="visorLocks"></div>
    `
    host.prepend(root)
    personaEl=root.querySelector('#visorPersona')
    headingEl=root.querySelector('#visorHeading')
    systemEl=root.querySelector('#visorSystem')
    ladderEl=root.querySelector('#visorLadder')
    telemetryEl=root.querySelector('#visorTelemetry')
    const locks=root.querySelector('#visorLocks')
    for(let i=0;i<8;i++){
      const b=document.createElement('div')
      b.className='visor-lock'
      b.hidden=true
      b.innerHTML='<b></b><small></small>'
      locks.append(b)
      boxes.push({el:b,title:b.firstElementChild,dist:b.lastElementChild})
    }
  }

  function set(on,silent=false,kit=null){
    active=!!on
    mount()
    if(root)root.hidden=!active
    if(typeof document!=='undefined')document.body.classList.toggle('visor-fpv',active)
    if(!silent){
      sound?.click?.()
      const ai=visorPersona(kit).split(' ')[0]
      notify?.(`${ai} tactical visor   /   ${active?'First-person HUD':'Third-person view'}`,1.1)
    }
    return active
  }

  function toggle(kit=null){
    return set(!active,false,kit)
  }

  function applyCamera(pos,heading,lateral,up,yaw,pitch,roll,boost,aim,vibX,vibY){
    if(!active||!camera)return false
    const desiredFov=74+boost*9-aim*16
    camera.fov+=(desiredFov-camera.fov)*.22
    camera.position.copy(pos).addScaledVector(up,1.56).addScaledVector(heading,.16)
    camera.position.addScaledVector(lateral,vibX*.4).addScaledVector(up,vibY*.4)
    camera.rotation.set(pitch+vibY*.4,yaw+vibX*.4,roll*.85,'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return true
  }

  function update({kit,pos,yaw,pitch,roll=0,speed=0,accel=0,camo=false,drones=false,turret=false,targets=[]}){
    if(!active)return
    mount()
    if(!root)return
    const hex='#'+new T.Color(kit?.color??0x7ae2ff).getHexString()
    if(root.dataset.tint!==hex){
      root.dataset.tint=hex
      root.style.setProperty('--visor-tint',hex)
    }
    const ai=visorPersona(kit)
    if(personaEl.textContent!==ai)personaEl.textContent=ai
    const hdg=compassHeading(yaw).label
    if(headingEl.textContent!==hdg)headingEl.textContent=hdg

    const sys=camo?'STEALTH CLOAK ACTIVE':drones?'RESCUE DRONES ORBITING':turret?'AUTO-GATLING TRACKING':kit?.highAltitude&&pos.y>120?'SUB-ORBITAL RECHARGE':'OPTICS NOMINAL'
    if(systemEl.textContent!==sys)systemEl.textContent=sys

    const mach=(speed/343).toFixed(2)
    const gLoad=(1+Math.abs(accel)/9.81).toFixed(1)
    const pitchDeg=Math.round(pitch*180/Math.PI)
    const telem=`PITCH ${pitchDeg>=0?'+'+pitchDeg:pitchDeg}°   ·   MACH ${mach}   ·   ${gLoad} G   ·   CONTACTS ${targets.length}`
    if(telemetryEl.textContent!==telem)telemetryEl.textContent=telem

    const shiftY=T.MathUtils.clamp(pitch*110,-68,68)
    const rotDeg=(-roll*180/Math.PI).toFixed(1)
    ladderEl.style.transform=`translate(-50%,calc(-50% + ${shiftY.toFixed(1)}px)) rotate(${rotDeg}deg)`

    if(!camera)return
    camera.getWorldDirection(camDir)
    let shown=0
    for(let i=0;i<targets.length&&shown<boxes.length;i++){
      const t=targets[i]
      delta.set(t.x-camera.position.x,t.y-camera.position.y,t.z-camera.position.z)
      const dist=delta.length()
      if(dist<1.5||dist>1450||delta.dot(camDir)<=0)continue
      proj.set(t.x,t.y,t.z).project(camera)
      if(proj.z>1||Math.abs(proj.x)>.93||Math.abs(proj.y)>.88)continue
      const box=boxes[shown++]
      box.el.hidden=false
      box.el.dataset.kind=t.kind||'hostile'
      box.el.style.left=((proj.x*.5+.5)*100).toFixed(2)+'%'
      box.el.style.top=((-proj.y*.5+.5)*100).toFixed(2)+'%'
      if(box.title.textContent!==t.label)box.title.textContent=t.label
      const dText=Math.round(dist)+' M'
      if(box.dist.textContent!==dText)box.dist.textContent=dText
    }
    for(let i=shown;i<boxes.length;i++)boxes[i].el.hidden=true
  }

  return {
    set,toggle,applyCamera,update,
    get active(){return active}
  }
}
