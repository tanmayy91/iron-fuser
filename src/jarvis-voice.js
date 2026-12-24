// Offline J.A.R.V.I.S. voice & radio subtitle controller.
// Uses built-in Web Speech API (works offline in browsers and Android WebView)
// paired with a soft radio chime and timed subtitle fallback when muted/unavailable.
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

export function createJarvisVoice({isGameMuted=()=>false,storage}={}){
  let store=null
  try{store=storage===undefined?globalThis.localStorage:storage}catch{}
  let muted=false
  try{muted=store?.getItem(STORAGE_KEY)==='1'}catch{}

  const synth=globalThis.speechSynthesis||null
  let chosenVoice=null
  let banner=null,tagEl=null,textEl=null,muteBtn=null
  let speaking=false,activePriority=false,visibleTimer=0,audioCtx=null
  let currentText='',onMuteListeners=[]

  function loadVoice(){
    chosenVoice=pickVoice()
  }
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
      gain.gain.exponentialRampToValueAtTime(.045,now+.018)
      gain.gain.exponentialRampToValueAtTime(.0001,now+.16)
      osc.connect(gain);gain.connect(audioCtx.destination)
      osc.start(now);osc.stop(now+.17)
    }catch{}
  }

  function mount(){
    if(banner||typeof document==='undefined')return
    const host=document.getElementById('hud')||document.body
    banner=document.createElement('aside')
    banner.id='jarvisBanner'
    banner.hidden=true
    banner.setAttribute('role','status')
    banner.setAttribute('aria-live','polite')
    banner.innerHTML=
      '<div class="jv-head">'+
        '<span class="jv-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'+
        '<strong class="jv-tag">J.A.R.V.I.S.</strong>'+
        '<button type="button" id="jarvisMute" aria-label="Mute J.A.R.V.I.S. voice" title="Mute voice"></button>'+
      '</div>'+
      '<p class="jv-text"></p>'
    host.append(banner)
    tagEl=banner.querySelector('.jv-tag')
    textEl=banner.querySelector('.jv-text')
    muteBtn=banner.querySelector('#jarvisMute')
    muteBtn.addEventListener('click',e=>{
      e.stopPropagation()
      toggleMute()
    })
    paintMute()
  }

  function paintMute(){
    if(muteBtn){
      muteBtn.setAttribute('aria-pressed',String(!muted))
      muteBtn.setAttribute('aria-label',muted?'Unmute J.A.R.V.I.S. voice':'Mute J.A.R.V.I.S. voice')
      muteBtn.title=muted?'Unmute voice':'Mute voice'
      muteBtn.innerHTML=muted
        ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M16 9l6 6m0-6-6 6"/></svg>'
        :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/></svg>'
    }
    banner?.classList.toggle('muted',muted)
  }

  function setSpeakingUI(on){
    speaking=on
    banner?.classList.toggle('speaking',on&&!muted)
  }

  function cancelSpeech(){
    if(synth){
      try{synth.cancel()}catch{}
    }
    setSpeakingUI(false)
    activePriority=false
  }

  function hideBanner(){
    if(banner){
      banner.hidden=true
      banner.classList.remove('speaking')
    }
    currentText=''
    visibleTimer=0
  }

  function setMuted(next){
    muted=!!next
    try{store?.setItem(STORAGE_KEY,muted?'1':'0')}catch{}
    if(muted)cancelSpeech()
    paintMute()
    for(const fn of onMuteListeners)fn(muted)
    return muted
  }

  function toggleMute(){
    return setMuted(!muted)
  }

  function readDuration(text){
    const words=text.trim().split(/\s+/).filter(Boolean).length
    return Math.max(3.6,Math.min(9.5,words*.34+1.6))
  }

  function speak(text,{priority=false,tag='J.A.R.V.I.S.'}={}){
    if(!text)return
    if(!priority&&speaking&&activePriority)return
    mount()
    cancelSpeech()
    currentText=text
    activePriority=priority
    if(tagEl)tagEl.textContent=tag
    if(textEl)textEl.textContent=text
    if(banner)banner.hidden=false
    visibleTimer=readDuration(text)
    paintMute()
    chime()
    if(muted||!synth||typeof SpeechSynthesisUtterance==='undefined'){
      setSpeakingUI(false)
      return
    }
    try{
      if(!chosenVoice)loadVoice()
      const u=new SpeechSynthesisUtterance(text)
      if(chosenVoice)u.voice=chosenVoice
      u.lang=chosenVoice?.lang||'en-GB'
      u.rate=.98
      u.pitch=.92
      u.volume=.95
      u.onstart=()=>{if(currentText===text)setSpeakingUI(true)}
      u.onend=()=>{
        if(currentText===text){
          setSpeakingUI(false)
          activePriority=false
          visibleTimer=Math.min(visibleTimer,1.15)
        }
      }
      u.onerror=()=>{
        if(currentText===text){
          setSpeakingUI(false)
          activePriority=false
        }
      }
      setSpeakingUI(true)
      synth.speak(u)
    }catch{
      setSpeakingUI(false)
    }
  }

  function update(dt){
    if(!banner||banner.hidden)return
    if(!speaking){
      visibleTimer=Math.max(0,visibleTimer-dt)
      if(visibleTimer<=0)hideBanner()
    }
  }

  function pause(){
    cancelSpeech()
  }

  function stop(){
    cancelSpeech()
    hideBanner()
  }

  return {
    speak,
    stop,
    pause,
    update,
    toggleMute,
    setMuted,
    onMuteChange(fn){onMuteListeners.push(fn)},
    get muted(){return muted},
    get speaking(){return speaking}
  }
}
