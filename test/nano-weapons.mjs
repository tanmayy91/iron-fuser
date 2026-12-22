import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const main=await readFile(new URL('../src/main.js',import.meta.url),'utf8')
const gear=await readFile(new URL('../src/gear30.js',import.meta.url),'utf8')
assert.match(main,/k==='KeyZ'/,'Z should deploy the Mark 50 rotary gun')
assert.match(main,/k==='KeyI'/,'I should fire rockets while C remains the descend control')
assert.match(main,/nanoGun:nanoGunPose,nanoRockets:nanoRocketPose/,'weapon deployment state should reach the suit rig')
assert.match(main,/missiles\.launch\(origin,end,kit\.damage\*1\.65\)/,'rocket skill should use the guided missile simulation')
assert.match(main,/const extra=.*invasion\.damage\(p,r,d,contact\)/s,'the shared impact router should apply damage to Invasion targets')
assert.match(main,/pressed\('KeyC','ControlLeft'\)/,'C must remain the descend control')
assert.match(main,/rounds\.launch\(origin,target,kit\.damage,0\.0018\)/,'rotary gun should fire physical ballistic rounds')
assert.match(main,/rounds\.update\(dt\)/,'ballistic rounds should advance in the simulation loop')
assert.match(gear,/retractable rotary gun/,'Mark 50 should have a retractable rotary gun mesh')
assert.match(gear,/retractable rocket rack/,'Mark 50 should have a retractable rocket rack mesh')
assert.match(gear,/state\.nanoGun/,'rotary gun mesh should animate from its skill state')
assert.match(gear,/state\.nanoRockets/,'rocket rack mesh should animate from its skill state')
console.log('NANOTECH WEAPONS OK')
