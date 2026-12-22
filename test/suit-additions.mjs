import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {suits,finishes} from '../src/suits.js'
import {flightShakeLoad} from '../src/flight-camera.js'
const mark47=suits.findIndex(s=>s.title==='Mark 47')
const mark85=suits.findIndex(s=>s.title==='Mark 85')
assert.equal(mark47,29)
assert.equal(mark85,30)
assert.notDeepEqual(finishes[mark47],finishes[mark85])
assert.ok(suits[mark47].throttle>suits[0].throttle)
assert.ok(suits[mark85].nano&&suits[mark85].guard<suits[0].guard)
const src=await readFile(new URL('../src/main.js',import.meta.url),'utf8')
assert.match(src,/k===\'KeyI\'/)
assert.doesNotMatch(src,/k===\'BracketRight\'/)
assert.match(src,/k===\'Home\'.*recallTower/s)
const manual=await readFile(new URL('../src/manual.js',import.meta.url),'utf8')
assert.match(manual,/\['I','Fire guided rocket pods/)
assert.match(manual,/Mark 47/)
assert.match(manual,/Mark 85/)
const low=flightShakeLoad({flying:true,speed:105,boost:1,drift:1,slip:1,roll:1,acceleration:100,aim:0})
assert.ok(low<=.24,'flight camera load is capped for a stable simulator-style view')
assert.equal(flightShakeLoad({flying:false,speed:200,boost:1}),0)
console.log('SUIT ADDITIONS OK', {mark47,mark85,cameraLoad:low})
