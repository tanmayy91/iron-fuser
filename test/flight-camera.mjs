import assert from 'node:assert/strict'
import {flightShakeLoad} from '../src/flight-camera.js'
assert.equal(flightShakeLoad({flying:false,speed:120,boost:1}),0)
const hover=flightShakeLoad({flying:true,speed:0})
const fast=flightShakeLoad({flying:true,speed:130})
const boost=flightShakeLoad({flying:true,speed:130,boost:1,drift:.4,slip:.3,roll:.5})
const aimed=flightShakeLoad({flying:true,speed:130,boost:1,aim:1})
assert(fast>hover,'camera vibration should increase with flight speed')
assert(boost>fast,'boost and turbulence should intensify camera vibration')
assert(aimed<boost,'aiming should damp vibration without disabling flight feel')
console.log('FLIGHT CAMERA LOAD OK',{hover,fast,boost,aimed})
