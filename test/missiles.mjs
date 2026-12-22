import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {guidedMissiles} from '../src/missiles.js'

const scene=new Scene(),events=[]
const missiles=guidedMissiles(scene,(origin,dir,max)=>{
  const distance=Math.min(0.24,max*.5)
  return max>0.01?{distance,point:origin.clone().addScaledVector(dir,distance),normal:new Vector3(0,1,0)}:null
},(...args)=>events.push(args),{capacity:2,speed:30,turnRate:3})
assert.equal(missiles.launch(new Vector3(0,2,0),new Vector3(0,2,-30),1.4),true)
assert.equal(missiles.stats().active,1)
for(let i=0;i<20&&missiles.stats().active;i++)missiles.update(1/30)
assert.equal(missiles.stats().impacts,1,'a missile must invoke its impact callback on collision')
assert.equal(events.length,1)
assert(events[0][0] instanceof Vector3)
assert.equal(events[0][2],1.4)
missiles.launch(new Vector3(0,2,0),new Vector3(0,2,-30),1)
missiles.clear()
assert.equal(missiles.stats().active,0,'reset must clear every live missile')
missiles.dispose()
console.log('GUIDED MISSILES OK')
