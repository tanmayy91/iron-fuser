import * as T from 'three'
import {barrageVisuals} from './gear32.js'

// Only the segment travelled this tick can hit. The Blender geometry is
// independent of this pool, so it never participates in a collision query.
export function arcs(scene,trace,impact){
  const root=new T.Group()
  root.name='Barrage / pulse capsules'
  scene.add(root)
  const next=new T.Vector3(),axis=new T.Vector3(),normal=new T.Vector3()
  const pool=Array.from({length:10},()=>({
    p:new T.Vector3(),v:new T.Vector3(),tint:new T.Color(),active:false,seed:0,age:0
  }))
  let hits=0,launched=0,fx=null
  function visuals(){
    return fx??=barrageVisuals(root,scene)
  }
  function launch(from,target,scale,color=0xff9d55){
    const s=pool.find(s=>!s.active)
    if(!s)return false
    // Solve the launch velocity for the actual flight time. Short/medium
    // ranges keep the 92 m/s grenade arc while long-range shots fly faster
    // so they reach distant targets before expiring.
    const range=from.distanceTo(target)
    const speed=range>190?245:92
    const span=T.MathUtils.clamp(range/speed,.085,3.65)
    s.v.subVectors(target,from).multiplyScalar(1/span)
    s.v.y+=19*span // compensate for half of the 38 m/s² gravity step below
    s.p.copy(from);s.active=true
    s.age=0;s.scale=scale;s.tint.set(color);s.seed=launched++*2.39996323
    visuals().spark(s.p,s.v,s.tint,false,true)
    fx.draw(pool)
    return true
  }
  // Shoulder contacts stay synchronous. Only their light accumulates age.
  function volley(from,to,n,color,hit,emitter){
    if(emitter)emitter.userData.cast=emitter.userData.poseTime
    visuals().volley(from,to,n,color,hit)
    fx.draw(pool)
  }
  function update(dt){
    if(!(dt>0)||!fx?.active)return
    fx.tick(dt)
    for(const s of pool){
      if(!s.active)continue
      const {p,v}=s
      for(let left=dt;left>1e-7;){
        const h=Math.min(left,1/30)
        left-=h;s.age+=h
        next.copy(p).addScaledVector(v,h);next.y-=19*h*h
        v.y-=38*h
        axis.subVectors(next,p)
        const len=axis.length()
        const hit=len>0&&trace(p,axis.normalize(),len,.13,true)
        if(hit||s.age>=4.2||next.y< -14){
          s.active=false
          if(hit){
            fx.spark(hit.point,hit.normal??normal.copy(axis).negate(),s.tint,true,true)
            hits++
            impact(hit,axis,s.scale)
          }
          break
        }
        p.copy(next)
      }
    }
    fx.draw(pool)
  }
  function clear(){
    hits=launched=0
    for(const s of pool)s.active=false
    fx?.clear()
  }
  return {launch,volley,update,clear,stats:()=>({launched,hits,positions:pool.filter(s=>s.active).map(s=>s.p.toArray())})}
}

