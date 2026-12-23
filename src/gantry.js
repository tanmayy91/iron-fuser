import * as T from 'three'
import {runway} from './runway.js'

// Mechanical Stark Auto-Repair & Hot-Swap Gantry mounted on Aegis Tower's open
// rear apron (behind the runway launch point so runway takeoff stays clear).
// Landing on the pad repairs Armor HP, recharges Boost, and enables live field
// suit hot-swapping with Left/Right arrows without resetting city state.
export function createGantry(scene,{suits,checkIntact,heal,recharge,getPower,getHp,getSuit,onSwap,notify,sound,fx}={}){
  const padX=runway.x,padY=runway.top+.185,padZ=184.5
  const root=new T.Group()
  root.name='Stark Tower Service Gantry'
  root.position.set(padX,padY,padZ)
  scene.add(root)

  const steel=new T.MeshStandardMaterial({color:0x1e2938,metalness:.84,roughness:.28})
  const gold=new T.MeshStandardMaterial({color:0xe4b352,metalness:.88,roughness:.22})
  const cyan=new T.MeshStandardMaterial({color:0x66e8ff,emissive:0x1994c2,emissiveIntensity:1.8,metalness:.25,roughness:.2})
  const warm=new T.MeshStandardMaterial({color:0xffc766,emissive:0xb86b14,emissiveIntensity:1.6,metalness:.3,roughness:.2})

  const base=new T.Mesh(new T.CylinderGeometry(3.85,4.15,.12,36),steel)
  base.position.y=.06;base.receiveShadow=true;root.add(base)

  const outerRing=new T.Mesh(new T.TorusGeometry(3.55,.055,8,48),cyan)
  outerRing.rotation.x=Math.PI/2;outerRing.position.y=.13;root.add(outerRing)
  const innerRing=new T.Mesh(new T.TorusGeometry(2.15,.04,8,36),gold)
  innerRing.rotation.x=Math.PI/2;innerRing.position.y=.135;root.add(innerRing)

  const scanRing=new T.Mesh(new T.TorusGeometry(1.45,.032,8,36),cyan)
  scanRing.rotation.x=Math.PI/2;scanRing.visible=false;root.add(scanRing)

  const arms=[]
  for(let i=0;i<4;i++){
    const angle=Math.PI/4+i*Math.PI/2
    const post=new T.Group()
    post.position.set(Math.sin(angle)*3.45,.12,Math.cos(angle)*3.45)
    post.rotation.y=angle+Math.PI
    const baseBox=new T.Mesh(new T.BoxGeometry(.36,.28,.42),steel)
    baseBox.position.y=.14;post.add(baseBox)
    const lower=new T.Group();lower.position.y=.26;post.add(lower)
    const strut=new T.Mesh(new T.BoxGeometry(.16,1.45,.18),steel)
    strut.position.y=.72;strut.castShadow=true;lower.add(strut)
    const trim=new T.Mesh(new T.BoxGeometry(.18,.22,.2),gold)
    trim.position.y=1.35;lower.add(trim)
    const upper=new T.Group();upper.position.y=1.42;lower.add(upper)
    const boom=new T.Mesh(new T.BoxGeometry(.12,.12,1.15),steel)
    boom.position.z=.52;upper.add(boom)
    const head=new T.Mesh(new T.CylinderGeometry(.075,.095,.16,12),cyan)
    head.rotation.x=Math.PI/2;head.position.z=1.1;upper.add(head)
    root.add(post)
    arms.push({post,lower,upper,head})
  }

  let occupied=false,deploy=0,sparkTimer=0,intactTimer=0,intact=true,announced=false
  const sparkPos=new T.Vector3()

  function atPad(pos,flying,landed){
    if(!intact||flying||!landed)return false
    const dx=pos.x-padX,dz=pos.z-padZ,dy=Math.abs(pos.y-padY)
    return dx*dx+dz*dz<=3.9*3.9&&dy<1.6
  }

  function update(dt,time,pos,flying,landed){
    intactTimer-=dt
    if(intactTimer<=0){
      intactTimer=.8
      intact=checkIntact?!!checkIntact():true
      root.visible=intact
    }
    if(!intact){occupied=false;return false}

    const inside=atPad(pos,flying,landed)
    if(inside&&!occupied){
      occupied=true;announced=false
      sound?.click?.()
    }else if(!inside&&occupied){
      occupied=false;announced=false
    }

    deploy+=(+(occupied?1:0)-deploy)*(1-Math.exp(-dt*7.5))
    outerRing.material=occupied?warm:cyan
    for(let i=0;i<arms.length;i++){
      const a=arms[i]
      a.lower.rotation.x=-.48*(1-deploy)+.12*deploy
      a.upper.rotation.x=.78*(1-deploy)+(.18+.08*Math.sin(time*3.2+i))*deploy
    }

    scanRing.visible=deploy>.08
    if(scanRing.visible){
      const sweep=.5+.5*Math.sin(time*3.4)
      scanRing.position.y=.24+sweep*1.65*deploy
      scanRing.scale.setScalar(.72+.34*deploy)
    }

    if(occupied){
      const healed=heal?heal(32*dt):0
      recharge?.(.9*dt)
      const hp=getHp?getHp():100,pwr=getPower?getPower():1
      const repairing=healed>.001||pwr<.995
      sparkTimer-=dt
      if(repairing&&sparkTimer<=0){
        sparkTimer=.16
        const a=time*4.5
        sparkPos.set(padX+Math.cos(a)*1.1,padY+.9+.4*Math.sin(time*6),padZ+Math.sin(a)*1.1)
        fx?.flash?.(sparkPos,0x7beeff,1.35,.08)
      }
      const suitIdx=getSuit?getSuit():0
      const title=suits?.[suitIdx]?.title||'Suit'
      if(!announced||repairing){
        announced=true
        const stateText=hp<99.5?`Repairing armor ${Math.ceil(hp)}%`:'Systems 100%'
        notify?.(`Stark Gantry · ${title} · ${stateText} · ← / → Hot-swap armor`,.45)
      }
    }
    return occupied
  }

  function swap(delta){
    if(!occupied||!suits?.length)return false
    const next=((getSuit?getSuit():0)+delta+suits.length)%suits.length
    onSwap?.(next)
    sparkPos.set(padX,padY+1.1,padZ)
    fx?.flash?.(sparkPos,0xffcf6e,2.4,.14)
    fx?.wave?.(sparkPos,4.2)
    sound?.latch?.(Math.abs(next)%4)
    notify?.(`Stark Gantry   /   Hot-swapped to ${suits[next].title}`,1.35)
    return true
  }

  return {
    root,update,swap,
    position:new T.Vector3(padX,padY,padZ),
    get occupied(){return occupied},
    get intact(){return intact}
  }
}
