// Story Mode campaign controller layered cleanly over City Patrol encounters.
// Designed around a declarative CHAPTERS registry so Chapters 2–5 can plug in cleanly later.
const STORAGE_KEY='ironfuser.story.v1'

export const CHAPTERS=[
  {
    id:'ch1',
    number:1,
    title:'Blackout Patrol',
    suitIndex:0,
    suitName:'Titan',
    dusk:true,
    nextTeaser:'Next signal traced above Northstar Pier.',
    intro:'Good evening, sir. A power surge has plunged the district into blackout, and raiders are weaponizing rift fragments. Titan armor is locked in with full tactical HUD. Clear the first squad.',
    victory:'District clear, well done, sir. Those scavenged cores match a transmission coming from Northstar Pier. We should prepare for Chapter Two.',
    beats:[
      {
        label:'First response',
        short:'SQUAD 1/3',
        clearsNeeded:1,
        line:''
      },
      {
        label:'Blackout wave',
        short:'SQUAD 2/3',
        clearsNeeded:2,
        line:'First squad neutralized. Detecting a second wave surging down the avenue. Stay airborne and use your beams or shoulder salvo.'
      },
      {
        label:'Signal leader',
        short:'LEADER 3/3',
        clearsNeeded:3,
        line:'Final hostile signal locked. Expect heavier armor, sir. Bring them down to secure the district grid.'
      }
    ]
  }
]

function formatTime(sec){
  const total=Math.max(0,Math.floor(sec))
  const m=Math.floor(total/60)
  const s=total%60
  return m+':'+String(s).padStart(2,'0')
}

export function makeStory({incidents,voice,notify,sound,onBeatClear,onChapterClear,storage}={}){
  let store=null
  try{store=storage===undefined?globalThis.localStorage:storage}catch{}

  let completed={},bestTimes={}
  function load(){
    if(!store)return
    try{
      const raw=JSON.parse(store.getItem(STORAGE_KEY)||'null')
      if(raw?.completed&&typeof raw.completed==='object')completed=raw.completed
      if(raw?.bestTimes&&typeof raw.bestTimes==='object')bestTimes=raw.bestTimes
    }catch{}
  }
  function save(){
    if(!store)return
    try{store.setItem(STORAGE_KEY,JSON.stringify({completed,bestTimes}))}catch{}
    syncMenuBadge()
  }
  function syncMenuBadge(){
    if(typeof document==='undefined')return
    const sub=document.querySelector('#story small')
    if(!sub)return
    const ch=CHAPTERS[0]
    if(completed[ch.id]&&Number.isFinite(bestTimes[ch.id])){
      sub.textContent='Ch. 01 cleared · '+formatTime(bestTimes[ch.id])
    }else{
      sub.textContent='Ch. 01 · '+ch.title
    }
  }
  load()
  syncMenuBadge()

  let active=false,finished=false,chapterIndex=0,beatIndex=0
  let elapsed=0,lastKills=0,lastClears=0,respawnDelay=0
  let lowHpCD=0,lowPowerCD=0,lockNoticeCD=0,savedSuit=-1

  function chapter(){return CHAPTERS[chapterIndex]||CHAPTERS[0]}

  function syncHud(){
    if(typeof document==='undefined')return
    const el=document.getElementById('race')
    if(!el)return
    if(!active){
      if(el.dataset.owner==='story'){el.textContent='';delete el.dataset.owner}
      return
    }
    el.dataset.owner='story'
    const ch=chapter()
    const beat=ch.beats[Math.min(beatIndex,ch.beats.length-1)]
    const next=finished
      ?`CH ${String(ch.number).padStart(2,'0')} COMPLETE   ·   ${formatTime(elapsed)}`
      :`CH ${String(ch.number).padStart(2,'0')} · ${beat.short}   ·   ${formatTime(elapsed)}`
    if(el.textContent!==next)el.textContent=next
  }

  function start(pos,yaw,{alreadyStarted=false,priorSuit=savedSuit,index=0}={}){
    chapterIndex=Math.max(0,Math.min(CHAPTERS.length-1,index))
    const ch=chapter()
    if(priorSuit>=0)savedSuit=priorSuit
    active=true;finished=false;beatIndex=0;elapsed=0;respawnDelay=0
    lowHpCD=8;lowPowerCD=10;lockNoticeCD=0
    if(!alreadyStarted)incidents.start(pos,yaw)
    const s=incidents.stats()
    lastKills=s.kills||0;lastClears=s.clears||0
    if(typeof document!=='undefined'){
      document.body.classList.add('story-active')
      const modal=document.getElementById('storyDebrief')
      if(modal)modal.hidden=true
    }
    syncHud()
    notify?.(`CH ${String(ch.number).padStart(2,'0')}   /   ${ch.title}`,1.6)
    voice?.speak(ch.intro,{priority:true})
  }

  function finish(){
    if(finished)return
    finished=true
    const ch=chapter()
    completed[ch.id]=true
    if(!Number.isFinite(bestTimes[ch.id])||elapsed<bestTimes[ch.id]){
      bestTimes[ch.id]=elapsed
    }
    save()
    syncHud()
    sound?.click?.()
    voice?.speak(ch.victory,{priority:true})
    onChapterClear?.({chapter:ch,elapsed,kills:lastKills,best:bestTimes[ch.id]})
  }

  function clear({resetSavedSuit=true}={}){
    const was=active
    active=false;finished=false;beatIndex=0;elapsed=0;respawnDelay=0
    lastKills=lastClears=0;lowHpCD=lowPowerCD=lockNoticeCD=0
    if(resetSavedSuit)savedSuit=-1
    if(typeof document!=='undefined'){
      document.body.classList.remove('story-active')
      const modal=document.getElementById('storyDebrief')
      if(modal)modal.hidden=true
    }
    voice?.stop?.()
    if(was)syncHud()
  }

  function blockSwap(){
    if(!active||lockNoticeCD>0)return
    lockNoticeCD=4.5
    const ch=chapter()
    notify?.(`${ch.suitName} armor locked for Chapter ${ch.number}`,1.4)
    voice?.speak(`Protocol lock active, sir. Chapter ${ch.number} requires the ${ch.suitName} armor.`)
  }

  function update(dt,pos,yaw,hp=100,power=1){
    if(!active||finished)return
    elapsed+=dt
    lowHpCD=Math.max(0,lowHpCD-dt)
    lowPowerCD=Math.max(0,lowPowerCD-dt)
    lockNoticeCD=Math.max(0,lockNoticeCD-dt)

    const s=incidents.stats()
    if(s.kills<lastKills)lastKills=s.kills
    if(s.clears<lastClears)lastClears=s.clears
    if(s.kills>lastKills)lastKills=s.kills

    const ch=chapter()
    if(s.clears>lastClears){
      lastClears=s.clears
      const nextIndex=beatIndex+1
      if(nextIndex>=ch.beats.length){
        finish()
        return
      }
      beatIndex=nextIndex
      respawnDelay=2.0
      onBeatClear?.(beatIndex)
      const beat=ch.beats[beatIndex]
      notify?.(`Beat ${beatIndex+1}/${ch.beats.length}   /   ${beat.label}   ·   Armor repaired`,1.6)
      if(beat.line)voice?.speak(beat.line,{priority:true})
    }

    if(respawnDelay>0){
      respawnDelay=Math.max(0,respawnDelay-dt)
      if(respawnDelay===0){
        incidents.start(pos,yaw)
        const fresh=incidents.stats()
        lastClears=fresh.clears
        lastKills=Math.max(lastKills,fresh.kills)
        sound?.click?.()
      }
    }

    if(hp<40&&lowHpCD<=0){
      lowHpCD=30
      voice?.speak('Armor integrity below forty percent, sir. Hold guard, raise your shield, or fall back to the Stark Gantry pad for repairs.')
    }else if(power<.2&&lowPowerCD<=0){
      lowPowerCD=28
      voice?.speak('Power reserves are running low. Ease off the thrusters for a moment to recharge.')
    }

    syncHud()
  }

  return {
    get active(){return active},
    get finished(){return finished},
    get chapter(){return chapter()},
    get savedSuit(){return savedSuit},
    get elapsed(){return elapsed},
    get kills(){return lastKills},
    get bestTime(){return bestTimes[chapter().id]??null},
    start,
    update,
    clear,
    blockSwap,
    syncMenuBadge,
    formatTime
  }
}
