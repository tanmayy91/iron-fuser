import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const suits=await readFile(new URL('../src/suits.js',import.meta.url),'utf8')
const gear=await readFile(new URL('../src/gear30.js',import.meta.url),'utf8')
const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8')
const manual=await readFile(new URL('../src/manual.js',import.meta.url),'utf8')

assert.match(suits,/\['Mark 85','Endgame nanotech'/, 'Mark 85 suit profile should exist')
assert.match(suits,/'Mark 85':\{guard:\.055,nano:true/, 'Mark 85 hardware profile should enable nanotech')
assert.match(gear,/Mark 85 lightning refocuser/, 'Mark 85 should include the dorsal Lightning Refocuser array')
assert.match(gear,/if\(id===29\)mark50Modules/, 'rig30 should mount Mark 85 nanotech modules')
assert.match(main,/suit===27\|\|suit===28\|\|suit===29/, 'Mark 85 should be enabled in nanotech weapon handlers')
assert.match(main,/refocuser:refocuserPose/, 'refocuser state should reach the suit rig')
assert.match(main,/camLagX=damp/, 'dynamic flight camera lag should be active')
assert.match(main,/diveRush=/, 'dynamic flight camera should react to fast dives')
assert.match(main,/turnLead=/, 'dynamic flight camera should lead into turns')
assert.match(manual,/Browse 30 suits/, 'manual should reflect 30 total suits')
console.log('MARK 85 + DYNAMIC CAMERA CHECK OK')
