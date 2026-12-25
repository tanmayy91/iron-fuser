// Real-time in-engine cutscenes: letterboxed camera shots, chapter titles,
// radio subtitles, mission debrief cards and a non-blocking mission card.
// Scripts are plain data (see cine-scripts.js); each shot writes camera
// position, look target, fov and fade level for its normalised time.
import {Vector3 as V, MathUtils} from 'three'

const clamp=MathUtils.clamp

export const ease={
  linear:t=>t,
  smooth:t=>t*t*(3-2*t),
  out:t=>1-(1-t)**3,
  outQuint:t=>1-(1-t)**5,
  in:t=>t*t*t,
  inOut:t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,
  inOutSine:t=>-(Math.cos(Math.PI*t)-1)/2,
}

export function createCinema({camera,onState}={}){
  const root=document.createElement('div')
  root.id='cinema'
  root.hidden=true
  root.setAttribute('aria-hidden','true')
  root.innerHTML=`
   <div class="cine-bar top"></div>
   <div class="cine-bar bottom"></div>
   <div class="cine-fade"></div>
   <div class="cine-flash"></div>
   <div class="cine-title"><small></small><h2></h2><p></p></div>
   <div class="cine-card"><small></small><strong></strong><span></span></div>
   <div class="cine-sub"><b></b><span></span></div>
   <div class="cine-skip"><kbd>Esc</kbd> skip</div>
   <div class="cine-debrief">
    <div class="deb-head"><small>Mission debrief</small><h3>Breach sealed</h3></div>
    <div class="deb-rank"><b>S</b><span>Rank</span></div>
    <dl></dl>
    <p class="deb-foot">Enter, click or wait to continue</p>
   </div>`
  document.body.appendChild(root)

  const fadeEl=root.querySelector('.cine-fade'),flashEl=root.querySelector('.cine-flash')
  const titleEl=root.querySelector('.cine-title'),titleK=titleEl.querySelector('small'),titleH=titleEl.querySelector('h2'),titleP=titleEl.querySelector('p')
  const cardEl=root.querySelector('.cine-card'),cardK=cardEl.querySelector('small'),cardTitle=cardEl.querySelector('strong'),cardS=cardEl.querySelector('span')
  const subEl=root.querySelector('.cine-sub'),subWho=subEl.querySelector('b'),subText=subEl.querySelector('span')
  const skipEl=root.querySelector('.cine-skip')
  const debEl=root.querySelector('.cine-debrief'),debRank=debEl.querySelector('.deb-rank b'),debList=debEl.querySelector('dl'),debTitle=debEl.querySelector('h3')

  const out={pos:new V(),look:new V(),fov:61,fade:0,flash:0}
  let script=null,world=null,active=false,elapsed=0,total=0
  let starts=[],shotIndex=-1,shownTitle=null,shownSub=null,debriefOn=false
  let bars=0,pulse=0,fade=0,flash=0,cardTime=9,cardDur=3

  function setTitles(list,at){
    let next=null
    if(list)for(const ti of list){
      if(at>=ti.at&&at<ti.at+ti.dur){next=ti;break}
    }
    if(next===shownTitle)return
    shownTitle=next
    if(!next){titleEl.classList.remove('show');return}
    titleK.textContent=next.kicker||''
    titleH.textContent=next.title||''
    titleP.textContent=next.sub||''
    titleEl.dataset.tone=next.tone||''
    titleEl.classList.remove('show')
    // Restart the reveal animation when a new title takes over.
    void titleEl.offsetWidth
    titleEl.classList.add('show')
  }
  function setSub(list,at){
    let next=null
    if(list)for(const s of list){
      if(at>=s.at&&at<s.at+s.dur){next=s;break}
    }
    if(next===shownSub)return
    shownSub=next
    if(!next){subEl.hidden=true;return}
    subWho.textContent=next.who||''
    subText.textContent=next.text||''
    subEl.hidden=false
  }
  function showDebrief(data){
    if(!data)return
    debTitle.textContent=data.title||'Breach sealed'
    debRank.textContent=data.rank||'A'
    debEl.dataset.rank=data.rank||'A'
    debList.textContent=''
    for(const [label,value] of data.rows||[]){
      const row=document.createElement('div')
      const dt=document.createElement('dt');dt.textContent=label
      const dd=document.createElement('dd');dd.textContent=String(value)
      row.append(dt,dd);debList.append(row)
    }
    debriefOn=true
    debEl.classList.add('show')
  }

  function play(next,context){
    if(active)cancel()
    if(!next||!next.shots?.length)return
    script=next;world=context;active=true;elapsed=0;shotIndex=-1
    shownTitle=null;shownSub=null;debriefOn=false
    starts=[];total=0
    for(const shot of next.shots){starts.push(total);total+=shot.dur}
    fade=flash=0
    cardTime=cardDur
    cardEl.classList.remove('show')
    titleEl.classList.remove('show')
    subEl.hidden=true
    debEl.classList.remove('show')
    skipEl.classList.remove('show')
    root.hidden=false
    document.body.classList.add('cinematic')
    onState?.(true,{id:next.id})
    next.onStart?.(context)
  }
  function finish(skipped){
    if(!active)return
    const done=script,ctx=world
    active=false;script=null;world=null
    shownTitle=null;shownSub=null;debriefOn=false
    titleEl.classList.remove('show')
    subEl.hidden=true
    skipEl.classList.remove('show')
    debEl.classList.remove('show')
    document.body.classList.remove('cinematic')
    onState?.(false,{id:done?.id,skipped:!!skipped})
    done?.onEnd?.(ctx,{skipped:!!skipped})
  }
  function cancel(){
    const was=active,id=script?.id
    active=false;script=null;world=null
    shownTitle=null;shownSub=null;debriefOn=false
    titleEl.classList.remove('show')
    subEl.hidden=true
    skipEl.classList.remove('show')
    debEl.classList.remove('show')
    document.body.classList.remove('cinematic')
    if(was)onState?.(false,{id,cancelled:true})
  }
  function skip(){
    if(!active||script?.skippable===false)return
    finish(true)
  }
  // Short, non-blocking chapter card used when a mission starts. Gameplay
  // stays live; the letterbox bars only pulse in for a moment.
  function card(info){
    if(!info)return
    cardK.textContent=info.tag||''
    cardTitle.textContent=info.title||''
    cardS.textContent=info.sub||''
    cardEl.dataset.tone=info.tone||''
    cardEl.classList.remove('show')
    void cardEl.offsetWidth
    cardEl.classList.add('show')
    cardTime=0
    pulse=Math.max(pulse,.85)
  }

  function tick(dt){
    dt=Math.min(.1,Math.max(0,dt))
    if(active&&script){
      elapsed+=dt
      let idx=0
      for(let i=0;i<script.shots.length;i++){
        if(elapsed<starts[i]+script.shots[i].dur||i===script.shots.length-1){idx=i;break}
      }
      if(idx!==shotIndex){
        shotIndex=idx
        script.shots[idx].onEnter?.(world,out)
      }
      const shot=script.shots[idx]
      const t=clamp((elapsed-starts[idx])/shot.dur,0,1)
      out.fade=0;out.flash=0
      shot.run(t,world,out)
      const f=shot.fov
      if(Array.isArray(f)){
        const e=shot.fovEase?(typeof shot.fovEase==='function'?shot.fovEase(t):ease[shot.fovEase](t)):t
        out.fov=f[0]+(f[1]-f[0])*e
      }else if(typeof f==='number')out.fov=f
      camera.position.copy(out.pos)
      camera.up.set(0,1,0)
      camera.lookAt(out.look)
      camera.fov=out.fov
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      fade=out.fade;flash=out.flash
      setTitles(script.titles,elapsed)
      setSub(script.subs,elapsed)
      if(script.debrief&&elapsed>=script.debrief.at&&!debriefOn)showDebrief(script.debrief.data)
      skipEl.classList.toggle('show',script.skippable!==false&&elapsed>=(script.skipAt??1.1))
      if(elapsed>=total)finish(false)
    }else{
      fade=Math.max(0,fade-dt*3.4)
      flash=Math.max(0,flash-dt*4.2)
      if(!active){
        setTitles(null,0)
        setSub(null,0)
      }
    }
    bars+=((active?1:0)-bars)*(1-Math.exp(-dt*10))
    if(Math.abs((active?1:0)-bars)<.002)bars=active?1:0
    pulse=Math.max(0,pulse-dt*1.5)
    if(cardTime<cardDur){
      cardTime+=dt
      if(cardTime>=cardDur)cardEl.classList.remove('show')
    }
    root.style.setProperty('--bars',Math.max(bars,pulse*.5).toFixed(3))
    fadeEl.style.opacity=fade.toFixed(3)
    flashEl.style.opacity=flash.toFixed(3)
    const visible=active||bars>.004||pulse>.004||cardTime<cardDur||fade>.004||flash>.004||debriefOn
    if(root.hidden===visible)root.hidden=!visible
  }

  // Jump to a moment in the active script without skipping its shot entry
  // hooks. Capture tooling uses this to record any beat without replaying
  // everything before it.
  function seek(to){
    if(!active||!script)return
    elapsed=clamp(to,0,total)
    let idx=0
    for(let i=0;i<script.shots.length;i++){
      if(elapsed<starts[i]+script.shots[i].dur||i===script.shots.length-1){idx=i;break}
    }
    if(idx!==shotIndex){shotIndex=idx;script.shots[idx].onEnter?.(world,out,{seeked:true})}
  }

  return {
    play,tick,skip,cancel,card,seek,
    get active(){return active},
    get id(){return script?.id||''},
    get time(){return elapsed},
    get duration(){return total},
  }
}
