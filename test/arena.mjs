import assert from 'node:assert/strict'
import {makeArena} from '../src/arena.js'

let kills=0,clears=0,starts=0,clicks=0,waveClears=0
const notices=[]
const mem=new Map()
const storage={
  getItem:k=>mem.get(k)??null,
  setItem:(k,v)=>mem.set(k,String(v))
}
const incidents={
  start(){starts++},
  stats:()=>({kills,clears})
}
const arena=makeArena({
  incidents,
  notify:m=>notices.push(m),
  sound:{click:()=>clicks++},
  onWaveClear:()=>waveClears++,
  storage
})

assert.equal(arena.active,false)
arena.start({x:0,y:0,z:0},0)
assert.equal(arena.active,true)
assert.equal(starts,1)
assert.equal(arena.stats().wave,1)
assert.equal(arena.stats().combo,1)

// 3 kills build combo: 125*1.00 + round(125*1.25)=156 + round(125*1.50)=188 = 469, combo -> 1.75
kills=3
arena.update(0.1,{x:0,y:0,z:0},0)
assert.equal(arena.stats().score,469)
assert.equal(arena.stats().combo,1.75)

// Wave 1 clear adds round(250 * 1 * 1.75) = 438 -> 907 and invokes onWaveClear
clears=1
arena.update(0.1,{x:0,y:0,z:0},0)
assert.equal(arena.stats().score,907)
assert.equal(waveClears,1)

// Taking damage resets combo streak to 1.0
arena.onHurt()
assert.equal(arena.stats().combo,1)

// After 1.8s intermission, Wave 2 launches automatically
arena.update(2.0,{x:0,y:0,z:0},0)
assert.equal(arena.stats().wave,2)
assert.equal(starts,2)
assert.equal(clicks,1)
assert.equal(arena.stats().bestWave,2)
assert.equal(arena.stats().bestScore,907)

// External incident counter reset (e.g. death/retry) resyncs cleanly
kills=0;clears=0
arena.update(0.1,{x:0,y:0,z:0},0)
kills=1
arena.update(0.1,{x:0,y:0,z:0},0)
assert.equal(arena.stats().score,907+150)

// High scores persist in storage across fresh arena instances
const reloaded=makeArena({incidents,notify(){},storage})
assert.equal(reloaded.stats().bestWave,2)
assert.equal(reloaded.stats().bestScore,1057)

arena.clear()
assert.equal(arena.active,false)
assert.equal(arena.stats().wave,0)
console.log('ARENA OK',{notices:notices.length,best:reloaded.stats()})
