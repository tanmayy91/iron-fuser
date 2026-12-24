// Touch uses the normal game actions. Only movement & camera are analog.
// Each pointer owns a set of keys so the boost button and stick can overlap.
const glyphs={
 Pause:'M8 5v14M16 5v14',Lift:'M5 11l7-7 7 7M5 19l7-7 7 7',
 Lower:'M5 5l7 7 7-7M5 13l7 7 7-7',Boost:'M3 19 12 3l9 16-9-5zm9-16v11',
 Strike:'M4 13V7l4-1 1-3 4 1 4 2 3 3-3 6-4 5H7l-4-7 4-2 5 1M9 5l-1 5m5-6-1 6m5-4-1 5',
 Flip:'M6 17c-4-8 9-16 13-9 4 8-11 13-14 3M5 6v5h5',
 Loop:'M4 20c19-2 17-17 8-17-10 0-9 14 8 17m-3-5 3 5-5 1',
 Dash:'M7 5l7 7-7 7m7-14 7 7-7 7M2 12h5',Dive:'M5 4l7 16 7-16-7 4z',
 Drift:'M4 8q2-5 6-3l11 6-11 5q-5 3-6 0M3 12h11M3 20h8',
 Reverse:'M6 20v-9a6 6 0 0 1 12 0v5m-4-4 4 4 4-4',
 Dodge:'M7 7 3 12l4 5m10 0 4-5-4-5M3 12h18',
 Grab:'M5 11V5m4 5V3m4 7V4m4 7V6M5 9v5q1 7 7 7t9-10l-4 3',
 Pier:'M3 15h18M6 20l6-9 6 9M12 3a7 7 0 1 1-.01 0M12 3v7l6 3M6 13l6-3',
 Hud:'M3 6h5M3 18h5M16 6h5M16 18h5M3 6v4M21 6v4M3 14v4M21 14v4M8 12h8M12 8v8',
 Camo:'M12 4.5C6.5 4.5 2.5 12 2.5 12s4 7.5 9.5 7.5 9.5-7.5 9.5-7.5-4-7.5-9.5-7.5ZM4 4l16 16M9.5 9.5a3.5 3.5 0 0 0 5 5',
 Veronica:'M12 2v12m-5-5 5 5 5-5M4 17l2 4h12l2-4M6 17h12',
 Eject:'M12 20V7m-5 5 5-5 5 5M4 5h16M7 20h10',
 Repair:'M12 5v14M5 12h14',
 Meridian:'M5 5h4v4H5zm10 0h4v4h-4zM5 15h4v4H5zm10 0h4v4h-4zM9 7h6M9 17h6M7 9v6M17 9v6',
 Prev:'M15 5l-7 7 7 7',
 Next:'M9 5l7 7-7 7',
 Voice:'M3 9h4l5-4v14l-5-4H3zM15 8q4 4 0 8m3-11q7 7 0 14'
}
function button([action,label,icon=label,id='']){
 const graphic=glyphs[icon]?'<path d="'+glyphs[icon]+'"/>':'<use href="#i-'+icon+'"/>'
 return '<button type="button" aria-label="'+label+'" data-label="'+label+'" data-touch="'+action+'" data-meter="'+id+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+graphic+'</svg><span>'+label+'</span></button>'
}
function hasSpecialKit(kit){
 return !!(kit?.nano||kit?.modularPod||kit?.veronica||kit?.hulkbuster||kit?.heavySlam||kit?.rescueDrones||kit?.autoTurret||kit?.rotaryGun||kit?.stealthCamo||kit?.blades)
}
function suitButtons(kit,canEject){
 const list=[]
 if(kit?.nano||kit?.rotaryGun)list.push(['Digit7','Gun','gun','nanoGunSkill'])
 if(kit?.nano||kit?.modularPod)list.push(['KeyI',kit?.modularPod&&!kit?.nano?'Missiles':'Rockets','rockets','nanoRocketSkill'])
 if(kit?.nano||kit?.blades)list.push(['KeyY','Blades','blades','nanoBladeSkill'])
 if(kit?.nano||kit?.heavySlam)list.push(['Digit8',kit?.heavySlam?'Slam':'Hammer','shock','nanoHammerSkill'])
 if(kit?.nano||kit?.rescueDrones)list.push(['Digit9',kit?.rescueDrones?'Repair':'Shield',kit?.rescueDrones?'Repair':'field','nanoShieldSkill'])
 if(kit?.rescueDrones)list.push(['Digit0','Drones','swarm','crabSkill'])
 else if(kit?.autoTurret)list.push(['Digit0','Gatling','swarm','crabSkill'])
 else if(kit?.nano)list.push(['Digit0','Array','swarm','crabSkill'])
 if(kit?.stealthCamo)list.push(['Enter','Camo','Camo','dispSkill'])
 else if(kit?.hulkbuster)list.push(['Enter','Breaker','fracture','dispSkill'])
 else if(kit?.nano)list.push(['Enter','Displace','core','dispSkill'])
 else if(kit?.veronica)list.push(['Enter','Veronica','Veronica','dispSkill'])
 if(kit?.veronica&&kit?.nano)list.push(['Shift+Enter','Veronica','Veronica'])
 if(kit?.hulkbuster&&canEject)list.push(['Shift+Enter','Eject','Eject'])
 list.push(['@main','Back','x'])
 return list
}
const back=['@main','Back','x']
const banks={
 main:[
  ['ShiftLeft','Boost'],['KeyC','Lower'],['Space','Lift'],
  ['@moves','Moves','run'],['KeyJ','Strike'],['Laser','Beam','lasers'],
  ['@skills','Skills','all'],['KeyK','Guard','badge'],['Fire','Pulse','pulse']
 ],
 skills:[
  ['Digit1','Core','core','coreSkill'],['Digit2','Salvo','swarm','swarmSkill'],['Digit3','Flame','fire','burnSkill'],
  ['Digit4','Sweep','sweep','sweepSkill'],['Digit5','Shield','field','fieldSkill'],['Digit6','Tether','tether','tetherSkill'],
  back,['KeyQ','Shock','shock','burst'],['KeyX','Rift','fracture','rift']
 ],
 moves:[
  ['KeyU','Loop'],['KeyV','Flip'],['KeyZ','Reverse'],
  back,['KeyB','Dash'],['KeyE','Dive'],
  ['@tactics','Tactics','gate'],['AltLeft','Drift'],['KeyF','Flight','flight']
 ],
 tactics:[
  ['Home','Tower','home'],['KeyG','Pier'],['KeyT','Grab'],
  ['Tab','Focus','pulse'],['KeyL','Dodge'],['KeyJ','Strike'],
  back,['Alt+Digit7','Meridian','Meridian'],['@nano','Suit','core']
 ],
 nano:[]
}
function interface33(){
 const panel=document.createElement('section')
 panel.id='touch33'
 panel.setAttribute('aria-label','Touch controls')
 panel.innerHTML='<div id="stick33" hidden><i></i></div>'+button(['Pause','Pause'])+
   '<div id="touchQuick33" aria-label="Quick features">'+
   button(['ArrowLeft','Prev','Prev'])+
   button(['ArrowRight','Next','Next'])+
   button(['Voice','Voice','Voice'])+
   button(['F3','HUD','Hud'])+
   button(['CapsLock','Visor','zoom'])+
   button(['@nano','Suit','core'])+
   '</div>'+
   Object.entries(banks).map(([name,list])=>'<div data-bank="'+name+'">'+list.map(button).join('')+'</div>').join('')
 document.body.append(panel)
 return panel
}

function touchHelp(enabled){
 const dialog=document.createElement('dialog')
 dialog.id='touchHelp33'
 dialog.setAttribute('aria-labelledby','touchTitle33')
 dialog.innerHTML='<form method="dialog"><button aria-label="Close" value="close"><svg><use href="#i-x"/></svg></button>'+
   '<h2 id="touchTitle33">Touch controls</h2>'+
   '<p><b>Move</b> Drag anywhere on the left. Push straight up past the ring and hold to launch from the tower. Ease off to stop boosting.</p>'+
   '<p><b>Aim</b> Swipe on the right, or drag directly on an attack while firing. Hold Lift to take off. Hold Lower to land.</p>'+
   '<p><b>Suit powers</b> When a specialty suit is equipped, tap the glowing Suit button above the controls for its weapons, drones, camo, Veronica drop, or eject.</p>'+
   '<p><b>Visor &amp; HUD</b> Tap Visor for the helmet view or HUD for the tactical AR overlay. On the Stark Gantry pad, tap Prev/Next to swap suits.</p>'+
   '<p><b>Skills</b> Tap for eight powers. Keep Flame or Tether pressed. Back returns to your primary attacks.</p>'+
   '<p><b>Moves</b> Steer sideways and tap Flip for a barrel roll. Tap Loop with enough altitude. Open Tactics for focus, dodges, grabs, Meridian and Pier.</p>'+
   '<p><b>Invasion</b> Destroy six relays. At 50% the core restores its shield. Break three new relays, then finish the core.</p>'+
   '<p><b>Hangar &amp; pier</b> Drag to rotate your suit. Tap a suit in the hangar to select it. At a ride entrance, tap the prompt to board or leave.</p>'+
   '<button value="manual">Flight manual &amp; practice <svg><use href="#i-chev"/></svg></button></form>'
 document.body.append(dialog)
 const help=document.getElementById('help')
 // Keep the existing practice menu available even in touch layout.
 help.addEventListener('click',e=>{
   if(!enabled()||!e.isTrusted)return
   e.stopImmediatePropagation()
   dialog.returnValue=''
   dialog.showModal()
 },true)
 dialog.addEventListener('close',()=>{if(dialog.returnValue==='manual')help.click()})
}

export function touch33({canvas,mode,aim,shoot,pause,riding,dead,options,suit,gantry,eject,storyActive,voiceMuted,toggleVoice}){
 const body=document.body, panel=interface33(),stick=panel.querySelector('#stick33')
 const quick=panel.querySelector('#touchQuick33')
 const suitBtn=quick.querySelector('[data-touch="@nano"]')
 const prevBtn=quick.querySelector('[data-touch="ArrowLeft"]')
 const nextBtn=quick.querySelector('[data-touch="ArrowRight"]')
 const voiceBtn=quick.querySelector('[data-touch="Voice"]')
 const nanoBank=panel.querySelector('[data-bank="nano"]')
 const pointers=new Map(),held=new Map(),hardware=new Set()
 let side=0,forward=0,enabled=false,stickPointer=null,currentBank='main',lastKitKey=''
 function enable(value){
   if(enabled===value)return
   enabled=value
   body.classList.toggle('touch33',value)
   if(!value)clear()
 }
 enable(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(hover:hover)').matches)
 touchHelp(()=>enabled)
 let controls=[]
 const meters=new MutationObserver(refresh)
 function collectControls(){
   controls=[...panel.querySelectorAll('[data-meter]:not([data-meter=""])')].map(b=>[b,document.getElementById(b.dataset.meter)]).filter(([,src])=>src)
 }
 function refresh(){
   for(const [b,src] of controls){
     const val=src.lastElementChild.textContent
     const caption=(val.includes('.')||val==='ON')?val:b.dataset.label||b.getAttribute('aria-label')
     if(b.lastElementChild.textContent!==caption)b.lastElementChild.textContent=caption
     b.classList.toggle('charged',src.classList.contains('hot'))
   }
 }
 function sync(){
   const kit=suit?.(),special=hasSpecialKit(kit),canEject=!!eject?.(),inStory=!!storyActive?.(),onGantry=!!gantry?.()&&!inStory
   suitBtn.hidden=!special
   suitBtn.classList.toggle('suit-ready',special)
   prevBtn.hidden=!onGantry
   nextBtn.hidden=!onGantry
   if(voiceBtn){
     const muted=!!voiceMuted?.()
     voiceBtn.hidden=!inStory
     voiceBtn.classList.toggle('voice-muted',muted)
     voiceBtn.setAttribute('aria-pressed',String(!muted))
     voiceBtn.lastElementChild.textContent=muted?'Muted':'Voice'
   }
   const tacticsNano=panel.querySelector('[data-bank="tactics"] [data-touch="@nano"]')
   if(tacticsNano)tacticsNano.hidden=!special
   const key=(kit?.title||'')+'|'+(canEject?1:0)+'|'+(special?1:0)
   if(key!==lastKitKey){
     lastKitKey=key
     const list=special?suitButtons(kit,canEject):[['Alt+Digit7','Meridian','Meridian'],['KeyG','Pier'],['Home','Tower','home'],['@main','Back','x']]
     nanoBank.innerHTML=list.map(button).join('')
     nanoBank.dataset.count=String(list.length)
     collectControls()
     if(currentBank==='nano'&&!special)bank('main')
     else if(currentBank==='nano')bank('nano')
   }
 }
 function bank(name){
   currentBank=name
   meters.disconnect()
   for(const el of panel.querySelectorAll('[data-bank]'))el.hidden=el.dataset.bank!==name
   suitBtn.classList.toggle('active',name==='nano')
   if(name==='skills'||name==='nano'){
     for(const [,src] of controls)meters.observe(src,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
     refresh()
   }
 }
 collectControls()
 sync()
 bank('main')
 function send(action,on){
   if(action==='Fire'||action==='Laser'){shoot(action==='Fire'?0:2,on);return}
   const parts=action.split('+')
   const code=parts[parts.length-1]
   if(hardware.has(code))return
   const shiftKey=parts.includes('Shift'),altKey=parts.includes('Alt'),ctrlKey=parts.includes('Control')
   window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code,shiftKey,altKey,ctrlKey,bubbles:true,cancelable:true}))
 }
 function key(p,code,on){
   if(p.codes.has(code)===on)return
   const count=held.get(code)||0
   if(on){
     p.codes.add(code);held.set(code,count+1)
     if(!count)send(code,true)
   }else{
     p.codes.delete(code)
     if(count>1)held.set(code,count-1)
     else{held.delete(code);send(code,false)}
   }
 }
 function release(id){
   const p=pointers.get(id)
   if(!p)return
   pointers.delete(id)
   if(p===stickPointer){stickPointer=null;side=forward=0;stick.hidden=true}
   for(const code of p.codes)key(p,code,false)
   if(p.button&&![...pointers.values()].some(other=>other.button===p.button))p.button.classList.remove('held')
 }
 function clear(){
   for(const id of pointers.keys())release(id)
   bank('main')
 }
 function moveStick(p,dx,dy){
   const d=Math.hypot(dx,dy),reach=Math.min(1,d/p.radius)
   const strength=Math.max(0,(reach-.13)/.87)/(d||1)
   side=dx*strength;forward=-dy*strength
   const k=reach*p.radius/(d||1)
   stick.firstElementChild.style.transform='translate('+dx*k+'px,'+dy*k+'px)'
   for(const [code,value] of [['KeyA',-side],['KeyD',side],['KeyW',forward],['KeyS',-forward]]){
     key(p,code,value>(p.codes.has(code)?.15:.28))
   }
   const boost=forward>.65&&d>p.radius*(p.codes.has('ShiftLeft')?1:1.27)
   stick.classList.toggle('boost',boost)
   key(p,'ShiftLeft',boost)
 }
 function down(e){
   if(e.pointerType==='mouse'){
     if(e.isTrusted&&!pointers.size)enable(false)
     return
   }
   if(e.pointerType!=='touch'&&e.pointerType!=='pen')return
   enable(true)
   if(mode()!=='play'||dead())return
   const target=e.target
   const button=target.closest('#touch33 button')
   const ride=target.closest('#ride')
   if(!button&&!ride&&target!==canvas)return
   e.preventDefault()
   const action=button?.dataset.touch
   const node=button||ride||canvas
   if(action==='Pause'){pause();return}
   if(action==='Voice'){toggleVoice?.();sync();return}
   if(action?.startsWith('@')){const next=action.slice(1);bank(next==='nano'&&currentBank==='nano'?'main':next);return}
   if(ride){
     const code=target.closest('#rideChoice')?'KeyY':'Enter'
     send(code,true);send(code,false)
     return
   }
   const p={x:e.clientX,y:e.clientY,button,codes:new Set()}
   pointers.set(e.pointerId,p)
   node.setPointerCapture(e.pointerId)
   if(action){
     button.classList.add('held')
     key(p,action,true)
   }else if(!riding()&&p.x<innerWidth*.5&&!stickPointer){
     stickPointer=p
     stick.style.left=p.x+'px';stick.style.top=p.y+'px'
     stick.hidden=false
     p.radius=stick.offsetWidth*.5
     moveStick(p,0,0)
   }
 }
 function move(e){
   const p=pointers.get(e.pointerId)
   if(!p)return
   if(mode()!=='play'||dead()){clear();return}
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(p===stickPointer){moveStick(p,dx,dy);return}
   p.x=e.clientX;p.y=e.clientY
   const opts=options(),scale=Math.min(3.9,2200/innerWidth)*(opts.sensitivity||1)
   aim(dx*scale,dy*scale*(opts.invertY?-1:1))
 }
 window.addEventListener('pointerdown',down,{capture:true,passive:false})
 window.addEventListener('pointermove',move,true)
 for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,e=>release(e.pointerId),true)
 window.addEventListener('keydown',e=>{if(e.isTrusted)hardware.add(e.code)},true)
 window.addEventListener('keyup',e=>{if(e.isTrusted)hardware.delete(e.code)},true)
 window.addEventListener('resize',clear)
 window.addEventListener('orientationchange',clear)
 window.addEventListener('blur',()=>{hardware.clear();clear()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){hardware.clear();clear()}})
 // Prevent touch-generated mouse fallback from firing a second shot or turning the view.
 for(const type of ['mousemove','mousedown','mouseup']){
   window.addEventListener(type,e=>{if(enabled&&e.sourceCapabilities?.firesTouchEvents&&mode()==='play')e.stopImmediatePropagation()},true)
 }
 return {get side(){return side},get forward(){return forward},get enabled(){return enabled},down:code=>held.has(code),clear,sync}
}
