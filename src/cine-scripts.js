// Story scripts for the real-time cutscenes. Each shot receives normalised
// time t, the live world context from main.js and an output buffer holding
// camera position, look target, fov and screen fade/flash levels.
import {Vector3 as V, MathUtils} from 'three'
import {ease} from './cinema.js'

const clamp=MathUtils.clamp

// The rift sits at the ceiling over the river. Shared with the invasion art.
export const RIFT=new V(-62,535,0)

// Chapter One opening: city establishing shot → rift → shielded core tower →
// suit close-up → swing behind the pilot straight into the chase camera.
export function introScript(){
  const tmp=new V(),tmp2=new V()
  return {
    id:'intro',
    skippable:true,
    skipAt:1.2,
    titles:[
      {at:.85,dur:4.1,kicker:'STARK CITY  ·  18:42',title:'The Broken Sky',sub:'Chapter One — Invasion',tone:'amber'},
    ],
    subs:[
      {at:2.5,dur:2.8,who:'DISPATCH',text:'All units, breach over the river. We have craft coming through.'},
      {at:5.0,dur:3.2,who:'J.A.R.V.I.S.',text:'The rift is holding open above the bay. Six relays feed its shield.'},
      {at:9.0,dur:3.2,who:'J.A.R.V.I.S.',text:'Break the relays and the core falls exposed.'},
      {at:12.9,dur:2.5,who:'J.A.R.V.I.S.',text:'All systems green. Suit sealed.'},
      {at:16.0,dur:2.2,who:'J.A.R.V.I.S.',text:'Pilot, you are cleared for launch.'},
    ],
    shots:[
      {dur:4.4,fov:[47,42],fovEase:'out',
       run(t,world,out){
         const k=ease.smooth(t)
         out.pos.set(300,330,690).lerp(tmp.set(140,300,520),k)
         out.look.set(-62,285,0).lerp(tmp2.set(-62,322,0),k)
         out.fade=1-ease.smooth(clamp(t/.22,0,1))
       }},
      {dur:3.9,fov:[52,42],fovEase:'inOut',
       run(t,world,out){
         const k=ease.inOut(t),s=ease.smooth(t)
         out.pos.set(-12,504,240).lerp(tmp.set(-52,531,142),k)
         out.look.copy(RIFT).add(tmp2.set(0,-7,0))
         out.look.lerp(tmp.set(0,0,0).add(RIFT),s)
       }},
      {dur:4,fov:[46,40],fovEase:'inOut',
       run(t,world,out){
         const k=ease.inOut(t),s=ease.smooth(t)
         out.pos.set(128,96,190).lerp(tmp.set(30,134,198),k)
         out.look.set(-62,52,0).lerp(tmp2.set(-62,72,0),s)
       }},
      {dur:3.3,fov:[38,34],fovEase:'inOut',
       run(t,world,out){
         const p=world.pos,h=world.heading,l=world.lateral
         tmp.copy(p).addScaledVector(h,5.8).addScaledVector(l,1.5);tmp.y-=1.4
         tmp2.copy(p).addScaledVector(h,3.9).addScaledVector(l,2.1);tmp2.y+=.2
         out.pos.lerpVectors(tmp,tmp2,ease.out(t))
         out.look.copy(p);out.look.y+=1.0
       }},
      {dur:2.9,fov:[34,61],fovEase:'inOut',
       onEnter(world){world.launch?.()},
       run(t,world,out){
         const p=world.pos,h=world.heading,l=world.lateral
         // Reuse out.look as scratch for the camera-up vector (lateral × heading).
         const v=out.look.crossVectors(l,h)
         // Start: front-high on the hovering suit.
         const sx=p.x+h.x*4.6+l.x*2.6,sy=p.y+h.y*4.6+2.4,sz=p.z+h.z*4.6+l.z*2.6
         // End: the exact chase-camera pose gameplay picks up from.
         const ex=p.x-h.x*5.3+l.x*.8+v.x*.48,ey=p.y-h.y*5.3+1.34+v.y*.48,ez=p.z-h.z*5.3+l.z*.8+v.z*.48
         // Control point: the camera swings wide around the pilot's flank.
         const cx=p.x+h.x*1.4+l.x*7.4,cy=p.y+h.y*1.4+4.4,cz=p.z+h.z*1.4+l.z*7.4
         const k=ease.inOut(t),inv=1-k
         out.pos.set(
           sx*inv*inv+cx*2*inv*k+ex*k*k,
           sy*inv*inv+cy*2*inv*k+ey*k*k,
           sz*inv*inv+cz*2*inv*k+ez*k*k
         )
         tmp.copy(p);tmp.y+=1
         tmp2.set(ex,ey,ez).addScaledVector(h,12)
         out.look.lerpVectors(tmp,tmp2,ease.smooth(clamp((t-.16)/.84,0,1)))
         out.flash=Math.max(0,.5*(1-t/.15))
       }},
    ],
  }
}

// Triggered when the last relay falls and the core shield collapses.
export function coreExposedScript(){
  const tmp=new V(),tmp2=new V()
  return {
    id:'core-exposed',
    skippable:true,
    skipAt:.8,
    titles:[
      {at:.15,dur:3.1,kicker:'Relays offline',title:'Core Exposed',sub:'The shield has collapsed — bring the tower down',tone:'amber'},
    ],
    subs:[
      {at:.4,dur:3.0,who:'DISPATCH',text:"Shield's down! Core's wide open — hit it now!"},
    ],
    shots:[
      {dur:3.6,fov:[46,38],fovEase:'out',
       run(t,world,out){
         const c=world.core(),k=ease.out(t)
         out.pos.set(c.x+152,c.y+116,c.z+172).lerp(tmp.set(c.x+52,c.y+62,c.z+128),k)
         out.look.set(c.x,c.y+56,c.z)
         out.flash=Math.max(0,.16*(1-t/.12))
       }},
    ],
  }
}

// Triggered when the core reaches half health and reroutes power through the rift.
export function shieldRestoredScript(){
  const tmp=new V(),tmp2=new V()
  return {
    id:'shield-restored',
    skippable:true,
    skipAt:.9,
    titles:[
      {at:.2,dur:3.2,kicker:'Core at 50%',title:'Shield Restoring',sub:'Three fresh relays inbound from the rift',tone:'cyan'},
    ],
    subs:[
      {at:.5,dur:3.0,who:'DISPATCH',text:"It's rerouting power through the rift — three new relays inbound!"},
    ],
    shots:[
      {dur:3.8,fov:[50,40],fovEase:'inOut',
       run(t,world,out){
         const k=ease.inOut(t)
         out.pos.copy(RIFT).add(tmp.set(206,-58,236).lerp(tmp2.set(92,-12,132),k))
         out.look.copy(RIFT);out.look.y-=20
         out.flash=Math.max(0,.12*(1-t/.12))
       }},
    ],
  }
}

// Victory: orbit the pilot, then a wide skyline shot while the debrief card
// tallies the mission and awards a rank.
export function breachSealedScript({kills=0,time=0,damage=0,cityHits=0,rank='A'}={}){
  const tmp=new V(),tmp2=new V(),dir=new V()
  const minutes=Math.floor(time/60),seconds=Math.floor(time%60)
  return {
    id:'breach-sealed',
    skippable:true,
    skipAt:1.4,
    titles:[
      {at:.35,dur:3.9,kicker:'Invasion',title:'Breach Sealed',sub:'The rift over Stark City has closed',tone:'cyan'},
    ],
    subs:[
      {at:1.0,dur:3.1,who:'DISPATCH',text:'Breach is sealed. Stark City is in your debt.'},
    ],
    debrief:{
      at:5.1,
      data:{
        title:'Breach sealed',
        rank,
        rows:[
          ['Mission time',minutes+':'+String(seconds).padStart(2,'0')],
          ['Hostiles eliminated',kills],
          ['Armor lost',Math.round(damage)+'%'],
          ['Collateral reports',cityHits],
        ],
      },
    },
    shots:[
      {dur:4.6,fov:[42,40],fovEase:'inOut',
       run(t,world,out){
         const p=world.pos
         const angle=world.yaw()+Math.PI+.35+2.35*ease.inOut(t)
         dir.set(Math.sin(angle),0,Math.cos(angle))
         let radius=7.6-2.2*ease.smooth(t)
         if(world.clearance)radius=Math.min(radius,world.clearance(p,dir,radius))
         out.pos.copy(p).addScaledVector(dir,radius)
         out.pos.y+=.35+2.4*ease.smooth(t)
         out.look.copy(p);out.look.y+=1.05
       }},
      {dur:5,fov:[52,46],fovEase:'out',
       run(t,world,out){
         const k=ease.out(t),s=ease.smooth(t)
         out.pos.set(108,168,300).lerp(tmp.set(6,214,436),k)
         out.look.set(-62,300,0).lerp(tmp2.set(-62,420,0),s)
       }},
    ],
  }
}
