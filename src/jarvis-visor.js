import * as T from 'three'

const cardinals=['N','NE','E','SE','S','SW','W','NW']

export function visorPersona(kit,mode='fpv'){
  const suffix=mode==='third'?'TACTICAL HUD':'HELMET HUD'
  if(kit?.hulkbuster)return mode==='third'?'VERONICA // EXO-HUD':'VERONICA // EXO-LINK'
  if(kit?.nano||kit?.rescueDrones||kit?.title==='Mark 47')return `F.R.I.D.A.Y. // ${mode==='third'?'TACTICAL HUD':'TACTICAL OS'}`
  return `J.A.R.V.I.S. // ${suffix}`
}

export function compassHeading(yaw){
  // Pilot faces (-sin(yaw), 0, -cos(yaw)); yaw=0 is North (-Z), yaw=-PI/2 is East (+X).
  const deg=((Math.round(-yaw*180/Math.PI)%360)+360)%360
  const dir=cardinals[Math.round(deg/45)%8]
  return {deg,dir,label:`${String(deg).padStart(3,'0')}° ${dir}`}
}

export function createJarvisVisor({camera,sound,notify}={}){
  // viewMode is 'off' | 'fpv' | 'third'
  let viewMode='off'
  const proj=new T.Vector3(),camDir=new T.Vector3(),delta=new T.Vector3()
  let root=null,personaEl=null,headingEl=null,telemetryEl=null,ladderEl=null,systemEl=null
  let leftWingEl=null,rightWingEl=null,haloEl=null,haloTagEl=null
  const boxes=[]

  let hullValEl=null,hullBarEl=null,arcValEl=null,arcBarEl=null,altValEl=null,suitEl=null
  let speedValEl=null,machValEl=null,gValEl=null,flightValEl=null,threatValEl=null
  let tMachEl=null,tGEl=null,tPitchEl=null,tTrackEl=null

  function makeWingRow(label,valId,barColor){
    const row=document.createElement('div')
    row.className='vw-row'
    const head=document.createElement('div')
    head.className='vw-head'
    const dt=document.createElement('span')
    dt.className='vw-k'
    dt.textContent=label
    const val=document.createElement('b')
    val.className='vw-v'
    val.id=valId
    head.append(dt,val)
    row.append(head)
    let bar=null
    if(barColor){
      const track=document.createElement('div')
      track.className='vw-track'
      bar=document.createElement('i')
      bar.style.setProperty('--bar-c',barColor)
      track.append(bar)
      row.append(track)
    }
    return {row,val,bar}
  }

  function mount(){
    if(root||typeof document==='undefined')return
    const host=document.getElementById('hud')||document.body
    root=document.createElement('div')
    root.id='visorHud'
    root.hidden=true
    root.innerHTML=`
      <div class="visor-vignette" aria-hidden="true"></div>
      <div class="visor-frame" aria-hidden="true">
        <svg class="visor-arcs" viewBox="0 0 1000 560" preserveAspectRatio="none">
          <path class="va-edge" d="M22,126 Q10,280 22,434"/>
          <path class="va-edge" d="M978,126 Q990,280 978,434"/>
          <path class="va-soft" d="M46,158 Q36,280 46,402"/>
          <path class="va-soft" d="M954,158 Q964,280 954,402"/>
          <path class="va-brow" d="M180,22 Q500,48 820,22"/>
          <path class="va-chin" d="M260,544 Q500,522 740,544"/>
          <line class="va-tick" x1="16" y1="280" x2="34" y2="280"/>
          <line class="va-tick" x1="966" y1="280" x2="984" y2="280"/>
          <line class="va-tick" x1="20" y1="210" x2="30" y2="210"/>
          <line class="va-tick" x1="970" y1="210" x2="980" y2="210"/>
          <line class="va-tick" x1="20" y1="350" x2="30" y2="350"/>
          <line class="va-tick" x1="970" y1="350" x2="980" y2="350"/>
        </svg>
      </div>
      <div class="visor-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="visor-top">
        <span class="visor-ai" id="visorPersona">J.A.R.V.I.S. // HELMET HUD</span>
        <span class="visor-compass" id="visorHeading">000° N</span>
        <span class="visor-sys" id="visorSystem">OPTICS NOMINAL</span>
      </div>
      <div class="visor-telemetry" id="visorTelemetry">
        <span><small>PTCH</small><b id="vtPitch">+0°</b></span>
        <span><small>MACH</small><b id="vtMach">0.00</b></span>
        <span><small>LOAD</small><b id="vtG">1.0G</b></span>
        <span><small>TRK</small><b id="vtTrack">0</b></span>
      </div>
      <div class="visor-wing visor-wing-l" id="visorWingL"></div>
      <div class="visor-wing visor-wing-r" id="visorWingR"></div>
      <div class="visor-halo" id="visorHalo" hidden>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle class="vh-ring" cx="60" cy="60" r="50" stroke-dasharray="48 16 12 16"/>
          <circle class="vh-arc" cx="60" cy="60" r="42" stroke-dasharray="86 46 28 46"/>
        </svg>
        <span id="visorHaloTag"></span>
      </div>
      <div class="visor-ladder" id="visorLadder" aria-hidden="true">
        <svg viewBox="0 0 260 140">
          <path d="M18,22 H84 V28 M176,22 H242 V28" class="vl-minor"/>
          <path d="M44,46 H92 M168,46 H216" class="vl-minor"/>
          <path d="M6,70 H96 L104,78 M254,70 H164 L156,78" class="vl-main"/>
          <path d="M122,70 H138 M130,62 V78" class="vl-center"/>
          <path d="M44,94 H92 M168,94 H216" class="vl-minor"/>
          <path d="M18,118 H84 V112 M176,118 H242 V112" class="vl-minor"/>
        </svg>
      </div>
      <div class="visor-locks" id="visorLocks"></div>
    `
    host.prepend(root)
    personaEl=root.querySelector('#visorPersona')
    headingEl=root.querySelector('#visorHeading')
    systemEl=root.querySelector('#visorSystem')
    leftWingEl=root.querySelector('#visorWingL')
    rightWingEl=root.querySelector('#visorWingR')
    haloEl=root.querySelector('#visorHalo')
    haloTagEl=root.querySelector('#visorHaloTag')
    ladderEl=root.querySelector('#visorLadder')
    telemetryEl=root.querySelector('#visorTelemetry')
    tPitchEl=root.querySelector('#vtPitch')
    tMachEl=root.querySelector('#vtMach')
    tGEl=root.querySelector('#vtG')
    tTrackEl=root.querySelector('#vtTrack')

    // Build structured Left Tactical Wing
    suitEl=document.createElement('div')
    suitEl.className='vw-title'
    suitEl.textContent='ARMOR'
    const hullRow=makeWingRow('HULL','vwHull','var(--vs-amber,#ffb84d)')
    const arcRow=makeWingRow('ARC CORE','vwArc','var(--visor-tint)')
    const altRow=makeWingRow('ALTITUDE','vwAlt',null)
    hullValEl=hullRow.val; hullBarEl=hullRow.bar
    arcValEl=arcRow.val; arcBarEl=arcRow.bar
    altValEl=altRow.val
    leftWingEl.append(suitEl,hullRow.row,arcRow.row,altRow.row)

    // Build structured Right Tactical Wing
    const rTitle=document.createElement('div')
    rTitle.className='vw-title'
    rTitle.textContent='FLIGHT'
    const spdRow=makeWingRow('AIRSPEED','vwSpd',null)
    const machRow=makeWingRow('MACH','vwMach',null)
    const gRow=makeWingRow('G-LOAD','vwG',null)
    const fltRow=makeWingRow('MODE','vwMode',null)
    const thrRow=makeWingRow('SECTOR','vwSector',null)
    speedValEl=spdRow.val; machValEl=machRow.val; gValEl=gRow.val
    flightValEl=fltRow.val; threatValEl=thrRow.val
    rightWingEl.append(rTitle,spdRow.row,machRow.row,gRow.row,fltRow.row,thrRow.row)

    const locks=root.querySelector('#visorLocks')
    for(let i=0;i<8;i++){
      const b=document.createElement('div')
      b.className='visor-lock'
      b.hidden=true
      const corners=document.createElement('span')
      corners.className='vl-brackets'
      corners.innerHTML='<i></i><i></i><i></i><i></i>'
      const title=document.createElement('b')
      const dist=document.createElement('small')
      b.append(corners,title,dist)
      locks.append(b)
      boxes.push({el:b,title,dist})
    }
  }

  function applyMode(next,silent=false,kit=null){
    viewMode=next==='fpv'||next==='third'?next:'off'
    mount()
    if(root){
      root.hidden=viewMode==='off'
      root.dataset.view=viewMode
    }
    if(typeof document!=='undefined'){
      document.body.classList.toggle('visor-fpv',viewMode==='fpv')
      document.body.classList.toggle('visor-tp',viewMode==='third')
    }
    if(!silent){
      sound?.click?.()
      const ai=visorPersona(kit,viewMode==='third'?'third':'fpv').split(' ')[0]
      const label=viewMode==='fpv'?'First-person helmet visor':viewMode==='third'?'Third-person tactical HUD':'HUD overlay off'
      notify?.(`${ai} tactical link   /   ${label}`,1.1)
    }
    return viewMode!=='off'
  }

  function set(on,silent=false,kit=null){
    return applyMode(on?'fpv':'off',silent,kit)
  }

  function setThird(on,silent=false,kit=null){
    return applyMode(on?'third':'off',silent,kit)
  }

  function toggle(kit=null){
    return applyMode(viewMode==='fpv'?'off':'fpv',false,kit)
  }

  function toggleThird(kit=null){
    return applyMode(viewMode==='third'?'off':'third',false,kit)
  }

  function applyCamera(pos,heading,lateral,up,yaw,pitch,roll,boost,aim){
    if(viewMode!=='fpv'||!camera)return false
    const desiredFov=74+boost*9-aim*16
    camera.fov+=(desiredFov-camera.fov)*.22
    camera.position.copy(pos).addScaledVector(up,1.56).addScaledVector(heading,.16)
    camera.rotation.set(pitch,yaw,roll*.25,'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    return true
  }

  function update({kit,pos,yaw,pitch,roll=0,speed=0,accel=0,hp=100,power=1,flying=false,camo=false,drones=false,turret=false,targets=[]}){
    if(viewMode==='off')return
    mount()
    if(!root)return
    const hex='#'+new T.Color(kit?.color??0x7ae2ff).getHexString()
    if(root.dataset.tint!==hex){
      root.dataset.tint=hex
      root.style.setProperty('--visor-tint',hex)
    }
    const ai=visorPersona(kit,viewMode)
    if(personaEl.textContent!==ai)personaEl.textContent=ai
    const hdg=compassHeading(yaw).label
    if(headingEl.textContent!==hdg)headingEl.textContent=hdg

    const sys=camo?'CLOAK ACTIVE':drones?'DRONES ORBITING':turret?'AUTO-TURRET LIVE':kit?.highAltitude&&pos.y>120?'SUB-ORBITAL':flying?'AIRBORNE':'OPTICS NOMINAL'
    if(systemEl.textContent!==sys)systemEl.textContent=sys

    const mach=(speed/343).toFixed(2)
    const kmh=Math.round(speed*3.6)
    const gLoad=(1+Math.abs(accel)/9.81).toFixed(1)
    const pitchDeg=Math.round(pitch*180/Math.PI)
    const alt=Math.max(0,Math.round(pos?.y??0))
    const pTxt=(pitchDeg>=0?'+':'')+pitchDeg+'°'
    if(tPitchEl&&tPitchEl.textContent!==pTxt)tPitchEl.textContent=pTxt
    if(tMachEl&&tMachEl.textContent!==mach)tMachEl.textContent=mach
    const gTxt=gLoad+'G'
    if(tGEl&&tGEl.textContent!==gTxt)tGEl.textContent=gTxt
    const trkTxt=String(targets.length)
    if(tTrackEl&&tTrackEl.textContent!==trkTxt)tTrackEl.textContent=trkTxt

    if(viewMode==='third'&&suitEl){
      const suitTitle=(kit?.title||'AEGIS').toUpperCase()
      const hpPct=Math.max(0,Math.min(100,Math.round(hp)))
      const pwrPct=Math.max(0,Math.min(100,Math.round(power*100)))
      if(suitEl.textContent!==suitTitle)suitEl.textContent=suitTitle
      const hpStr=hpPct+'%'
      if(hullValEl.textContent!==hpStr)hullValEl.textContent=hpStr
      hullBarEl.style.transform=`scaleX(${(hpPct/100).toFixed(3)})`
      const pwrStr=pwrPct+'%'
      if(arcValEl.textContent!==pwrStr)arcValEl.textContent=pwrStr
      arcBarEl.style.transform=`scaleX(${(pwrPct/100).toFixed(3)})`
      const altStr=alt+' M'
      if(altValEl.textContent!==altStr)altValEl.textContent=altStr

      const spdStr=kmh+' KM/H'
      if(speedValEl.textContent!==spdStr)speedValEl.textContent=spdStr
      if(machValEl.textContent!==mach)machValEl.textContent=mach
      if(gValEl.textContent!==gTxt)gValEl.textContent=gTxt
      const modeStr=flying?'FLIGHT':'GROUND'
      if(flightValEl.textContent!==modeStr)flightValEl.textContent=modeStr

      let nearest=0
      if(pos&&targets.length){
        let best=Infinity
        for(const t of targets){
          const d=Math.hypot(t.x-pos.x,t.y-pos.y,t.z-pos.z)
          if(d<best)best=d
        }
        if(Number.isFinite(best))nearest=Math.round(best)
      }
      const secStr=targets.length?`${nearest} M`:'CLEAR'
      if(threatValEl.textContent!==secStr)threatValEl.textContent=secStr
    }

    const shiftY=T.MathUtils.clamp(pitch*110,-68,68)
    const rotDeg=(-roll*180/Math.PI).toFixed(1)
    ladderEl.style.transform=`translate(-50%,calc(-50% + ${shiftY.toFixed(1)}px)) rotate(${rotDeg}deg)`

    if(!camera)return
    camera.getWorldDirection(camDir)

    if(haloEl){
      if(viewMode==='third'&&pos){
        proj.set(pos.x,pos.y+1.05,pos.z).project(camera)
        const onScreen=proj.z<1&&Math.abs(proj.x)<.92&&Math.abs(proj.y)<.88
        haloEl.hidden=!onScreen
        if(onScreen){
          haloEl.style.left=((proj.x*.5+.5)*100).toFixed(2)+'%'
          haloEl.style.top=((-proj.y*.5+.5)*100).toFixed(2)+'%'
          haloEl.style.transform=`translate(-50%,-50%) rotate(${(-roll*45).toFixed(1)}deg)`
          const tag=`ARC ${Math.round(power*100)}% · ${alt}M`
          if(haloTagEl.textContent!==tag)haloTagEl.textContent=tag
        }
      }else{
        haloEl.hidden=true
      }
    }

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
    set,setThird,toggle,toggleThird,applyCamera,update,
    get active(){return viewMode!=='off'},
    get fpv(){return viewMode==='fpv'},
    get thirdPerson(){return viewMode==='third'},
    get mode(){return viewMode}
  }
}
