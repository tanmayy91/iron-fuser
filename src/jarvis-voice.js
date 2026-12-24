// Offline J.A.R.V.I.S. voice controller (audio only — no subtitle banner).
// Prefers native Android TextToSpeech bridge inside the APK (window.AndroidTTS),
// falling back cleanly to Web Speech API with Chromium silent-drop/GC workarounds.
const STORAGE_KEY='ironfuser.voiceMuted.v1'

function pickVoice(){
  const synth=globalThis.speechSynthesis
  if(!synth||typeof synth.getVoices!=='function')return null
  const voices=synth.getVoices()||[]
  if(!voices.length)return null
  const male=/daniel|oliver|arthur|george|ryan|brian|james|william|charles|henry|david|mark|alex|male|guy/i
  const female=/samantha|victoria|serena|kate|karen|moira|tessa|fiona|susan|zira|hazel|libby|sonia|female|woman/i
  let best=null,bestScore=-1
  for(const v of voices){
    const lang=(v.lang||'').toLowerCase()
    const name=v.name||''
    if(!lang.startsWith('en'))continue
    let score=10
    if(lang==='en-gb'||lang.startsWith('en-gb'))score+=40
    else if(lang==='en-au'||lang==='en-ie')score+=18
    else if(lang==='en-us')score+=12
    if(male.test(name))score+=25
    if(female.test(name))score-=18
    if(/google uk english male/i.test(name))score+=45
    if(v.localService)score+=6
    if(score>bestScore){bestScore=score;best=v}
  }
  return best||voices[0]||null
}

function androidBridge(){
  const b=globalThis.AndroidTTS
  return b&&typeof b.speak==='function'?b:null
}

export function createJarvisVoice({isGameMuted=()=>false,storage}={}){
  let store=null
  try{store=storage===undefined?globalThis.localStorage:storage}catch{}
  let muted=false
  try{muted=store?.getItem(STORAGE_KEY)==='1'}catch{}

  const synth=globalThis.speechSynthesis||null
  let chosenVoice=null
  let muteBtn=null
  let speaking=false,activePriority=false,audioCtx=null
  let activeUtterance=null,speakTimer=null,primed=false
  const onMuteListeners=[]

  function loadVoice(){chosenVoice=pickVoice()}
  if(synth){
    loadVoice()
    try{synth.addEventListener?.('voiceschanged',loadVoice)}catch{}
  }

  function chime(){
    if(muted||isGameMuted())return
    const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Ctx)return
    try{
      if(!audioCtx)audioCtx=new Ctx()
      if(audioCtx.state==='suspended')audioCtx.resume?.().catch?.(()=>{})
      const now=audioCtx.currentTime
      const osc=audioCtx.createOscillator(),gain=audioCtx.createGain()
      osc.type='sine'
      osc.frequency.setValueAtTime(840,now)
      osc.frequency.exponentialRampToValueAtTime(1180,now+.085)
      gain.gain.setValueAtTime(.0001,now)
      gain.gain.exponentialRampToValueAtTime(.042,now+.018)
      gain.gain.exponentialRampToValueAtTime(.0001,now+.16)
      osc.connect(gain);gain.connect(audioCtx.destination)
      osc.start(now);osc.stop(now+.17)
    }catch{}
  }

  function mountMuteButton(){
    if(muteBtn||typeof document==='undefined')return
    const host=document.getElementById('hud')||document.body
    muteBtn=document.createElement('button')
    muteBtn.type='button'
    muteBtn.id='jarvisVoiceBtn'
    muteBtn.addEventListener('click',e=>{e.stopPropagation();toggleMute()})
    host.append(muteBtn)
    paintMute()
  }

  function paintMute(){
    if(!muteBtn)return
    muteBtn.setAttribute('aria-pressed',String(!muted))
    muteBtn.setAttribute('aria-label',muted?'Unmute J.A.R.V.I.S. voice':'Mute J.A.R.V.I.S. voice')
    muteBtn.title=muted?'Unmute J.A.R.V.I.S. voice':'Mute J.A.R.V.I.S. voice'
    muteBtn.classList.toggle('muted',muted)
    muteBtn.innerHTML=muted
      ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M16 9l6 6m0-6-6 6"/></svg><span>Voice off</span>'
      :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/></svg><span>Voice</span>'
  }

  function clearTimer(){
    if(speakTimer!==null){clearTimeout(speakTimer);speakTimer=null}
  }

  function cancelSpeech(){
    clearTimer()
    const bridge=androidBridge()
    if(bridge){
      try{bridge.stop?.()}catch{}
    }
    if(synth){
      try{if(synth.speaking||synth.pending)synth.cancel()}catch{}
    }
    activeUtterance=null
    speaking=false
    activePriority=false
  }

  // Call inside a user click/pointerdown gesture to unlock Web Speech & AudioContext.
  function prime(){
    mountMuteButton()
    if(primed)return
    primed=true
    const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext
    if(Ctx){
      try{
        if(!audioCtx)audioCtx=new Ctx()
        if(audioCtx.state==='suspended')audioCtx.resume?.().catch?.(()=>{})
      }catch{}
    }
    if(!androidBridge()&&synth&&typeof SpeechSynthesisUtterance!=='undefined'){
      try{
        loadVoice()
        synth.resume?.()
        const warm=new SpeechSynthesisUtterance(' ')
        warm.volume=0
        synth.speak(warm)
      }catch{}
    }
  }

  function setMuted(next){
    muted=!!next
    try{store?.setItem(STORAGE_KEY,muted?'1':'0')}catch{}
    if(muted)cancelSpeech()
    paintMute()
    for(const fn of onMuteListeners)fn(muted)
    return muted
  }

  function toggleMute(){return setMuted(!muted)}

  function speakWeb(text,priority){
    if(!synth||typeof SpeechSynthesisUtterance==='undefined')return
    const needCancel=synth.speaking||synth.pending
    if(needCancel){
      try{synth.cancel()}catch{}
    }
    const launch=()=>{
      if(muted)return
      try{
        if(!chosenVoice)loadVoice()
        synth.resume?.()
        const u=new SpeechSynthesisUtterance(text)
        activeUtterance=u
        if(chosenVoice)u.voice=chosenVoice
        u.lang=chosenVoice?.lang||'en-GB'
        u.rate=.98
        u.pitch=.92
        u.volume=1
        u.onstart=()=>{if(activeUtterance===u)speaking=true}
        u.onend=()=>{
          if(activeUtterance===u){
            activeUtterance=null;speaking=false;activePriority=false
          }
        }
        u.onerror=()=>{
          if(activeUtterance===u){
            activeUtterance=null;speaking=false;activePriority=false
          }
        }
        speaking=true
        activePriority=priority
        synth.speak(u)
      }catch{
        activeUtterance=null;speaking=false;activePriority=false
      }
    }
    clearTimer()
    if(needCancel)speakTimer=setTimeout(()=>{speakTimer=null;launch()},75)
    else launch()
  }

  function speak(text,{priority=false}={}){
    if(!text)return
    if(!priority&&speaking&&activePriority)return
    mountMuteButton()
    if(muted)return
    chime()
    const bridge=androidBridge()
    if(bridge){
      try{
        speaking=true;activePriority=priority
        bridge.speak(text,!!priority)
        clearTimer()
        const words=text.trim().split(/\s+/).filter(Boolean).length
        speakTimer=setTimeout(()=>{speakTimer=null;speaking=false;activePriority=false},Math.max(2500,words*380))
        return
      }catch{}
    }
    speakWeb(text,priority)
  }

  function update(){}
  function pause(){cancelSpeech()}
  function stop(){cancelSpeech()}

  return {
    speak,
    stop,
    pause,
    update,
    prime,
    toggleMute,
    setMuted,
    onMuteChange(fn){onMuteListeners.push(fn)},
    get muted(){return muted},
    get speaking(){return speaking}
  }
}
