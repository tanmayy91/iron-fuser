import assert from 'node:assert/strict'
import {makeArena} from '../src/arena.js'

let kills=0,clears=0,starts=0,clicks=0
const notices=[]
const incidents={
  start(){starts++},
  stats:()=>({kills,clears})
}
const arena=makeArena({
  incidents,
  notify:m=>notices.push(m),
  sound:{click:()=>clicks++}
})

assert.equal(arena.active,false)
arena.start({x:0,y:0,z:0},0)
assert.equal(arena.active,true)
assert.equal(starts,1)
assert.equal(arena.stats().wave,1)

kills=3
arena.update(0.1,{x:0,y:0,z:0},0)
assert.equal(arena.stats().score,3*(100+25))

clears=1
arena.update(0.1,{x:0,y:0,z:0},0)
assert.equal(arena.stats().score,3*125+250)

arena.update(2.0,{x:0,y:0,z:0},0)
assert.equal(arena.stats().wave,2)
assert.equal(starts,2)
assert.equal(clicks,1)

arena.clear()
assert.equal(arena.active,false)
assert.equal(arena.stats().wave,0)
console.log('ARENA OK',notices.length)
