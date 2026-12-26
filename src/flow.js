// Combat flow state: hit markers, a kill chain ("Fuser chain") that builds
// Overdrive, score credit and the reticle-adjacent HUD readout. Works across
// City Patrol, Combat Sim and Invasion by watching the existing kill counters.
import {Vector3 as V} from 'three'

const CHAIN_WINDOW=6.5
const OVERDRIVE_TIME=9
const OVERDRIVE_KILLS=5

export function combatFlow({getPos,fx,sound,notify}={}){
  const root=document.createElement('div')
  root.id='flow'
  root.innerHTML=`
   <div class="flow-mark" aria-hidden="true"><i></i></div>
   <div class="flow-pop" aria-hidden="true"><b></b><span></span></div>
   <div class="flow-state">
    <div class="flow-chain"><span>Fuser chain</span><b>&times;1</b><i></i></div>
    <div class="flow-over"><span>Overdrive</span><i></i></div>
   </div>`
  ;(document.getElementById('hud')||document.body).appendChild(root)
  const mark=root.querySelector('.flow-mark'),pop=root.querySelector('.flow-pop')
  const popTitle=pop.querySelector('b'),popSub=pop.querySelector('span')
  const chainEl=root.querySelector('.flow-chain'),chainValue=chainEl.querySelector('b'),chainBar=chainEl.querySelector('i')
  const overEl=root.querySelector('.flow-over'),overBar=overEl.querySelector('i')

  let chain=0,chainTimer=0,overdrive=0,score=0,kills=0
  let hitPulse=0,hurtPulse=0,popTime=9,popDur=1.6
  let lastIncidentKills=0,lastInvasionKills=0

  function showPop(title,sub,duration=1.6){
    popTitle.textContent=title
    popSub.textContent=sub||''
    popTime=0;popDur=duration
  }

  function hit(kind='hit'){
    hitPulse=1
    mark.dataset.kind=kind
  }

  function hurt(){
    if(chain>0)showPop('CHAIN BROKEN','Stay on target',1.2)
    chain=0;chainTimer=0
    hurtPulse=1
  }

  function kill(kind='hostile',wave=1){
    chain++
    chainTimer=CHAIN_WINDOW
    kills++
    const base=kind==='relay'?250:100+Math.max(0,wave-1)*25
    score+=Math.round(base*(1+(chain-1)*.1))
    if(chain%OVERDRIVE_KILLS===0){
      overdrive=OVERDRIVE_TIME
      const p=getPos?.()
      if(p){
        const c=p.clone();c.y+=1.1
        fx?.wave?.(c,7)
        fx?.flash?.(c,0xffb347,2.8,.22)
      }
      sound?.combat?.('field')
      notify?.('OVERDRIVE   /   Fuser chain ×'+chain+' — systems overclocked',1.7)
      showPop('OVERDRIVE','Chain ×'+chain+'  ·  armor regenerating',2.0)
      return
    }
    const label=kind==='relay'?'RELAY DOWN':'HOSTILE DOWN'
    showPop(label,'+'+base+'  ·  chain ×'+chain)
  }

  function relay(wave=1){
    kill('relay',wave)
  }

  function update(dt,{incidents,invasion}={}){
    if(chainTimer>0){
      chainTimer=Math.max(0,chainTimer-dt)
      if(chainTimer===0)chain=0
    }
    if(overdrive>0){
      overdrive=Math.max(0,overdrive-dt)
      if(overdrive===0)showPop('OVERDRIVE ENDED','Systems nominal',1.2)
    }
    hitPulse=Math.max(0,hitPulse-dt*5.4)
    hurtPulse=Math.max(0,hurtPulse-dt*2.8)

    // Kill counters are owned by Patrol incidents and Invasion. Resync when a
    // fight ends or restarts so a reset never fakes a burst of kills.
    if(incidents){
      const k=incidents.kills||0
      if(!incidents.active||k<lastIncidentKills)lastIncidentKills=k
      else if(k>lastIncidentKills){
        const gained=k-lastIncidentKills
        lastIncidentKills=k
        for(let i=0;i<gained;i++)kill('hostile',incidents.wave||1)
      }
    }
    if(invasion){
      const k=invasion.kills||0
      if(!invasion.active||k<lastInvasionKills)lastInvasionKills=k
      else if(k>lastInvasionKills){
        const gained=k-lastInvasionKills
        lastInvasionKills=k
        for(let i=0;i<gained;i++)kill('hostile',invasion.wave||1)
      }
    }

    mark.style.opacity=hitPulse.toFixed(2)
    mark.style.transform='scale('+(1+hitPulse*.75).toFixed(2)+')'
    mark.classList.toggle('hot',overdrive>0)

    const showChain=chain>0||overdrive>0
    chainEl.classList.toggle('on',showChain)
    chainEl.classList.toggle('hot',overdrive>0)
    chainValue.textContent='×'+Math.max(1,chain)
    chainBar.style.transform='scaleX('+(chainTimer/CHAIN_WINDOW).toFixed(3)+')'
    overEl.classList.toggle('on',overdrive>0)
    overBar.style.transform='scaleX('+Math.max(0,overdrive/OVERDRIVE_TIME).toFixed(3)+')'

    if(popTime<popDur){
      popTime+=dt
      const k=Math.min(1,popTime/popDur)
      pop.style.opacity=String(Math.min(1,(1-k)*2.4))
      pop.style.transform='translate(-50%,'+(-6-26*k).toFixed(1)+'px)'
    }else pop.style.opacity='0'
    root.dataset.hurt=String(hurtPulse>.35)
  }

  function reset(){
    chain=0;chainTimer=0;overdrive=0;score=0;kills=0
    hitPulse=0;hurtPulse=0;popTime=9
    lastIncidentKills=0;lastInvasionKills=0
    chainEl.classList.remove('on','hot')
    overEl.classList.remove('on')
    mark.style.opacity='0'
    pop.style.opacity='0'
    root.dataset.hurt='false'
  }
  reset()

  return {
    hit,hurt,kill,relay,update,reset,
    get overdrive(){return overdrive>0},
    // Overdrive: boost cells last longer, the palm cannons cycle faster and
    // armor trickles back while the chain is live.
    get drain(){return overdrive>0?.45:1},
    get fire(){return overdrive>0?.76:1},
    get regen(){return overdrive>0?2.6:0},
    get chain(){return chain},
    get score(){return score},
    get kills(){return kills},
  }
}
