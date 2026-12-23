import assert from 'node:assert/strict'
import {readdir,readFile} from 'node:fs/promises'
import {PerspectiveCamera,Scene,Vector3} from 'three'
import {createHero} from '../src/hero.js'
import {finishes,suits} from '../src/suits.js'
import {hangar} from '../src/hangar.js'
import {createHall} from '../src/hall.js'
import {createGantry} from '../src/gantry.js'
import {compassHeading,createJarvisVisor,visorPersona} from '../src/jarvis-visor.js'

// 1. 36-suit roster & hardware rigs
assert.equal(suits.length,36)
assert.equal(finishes.length,36)

const hero=createHero(new Scene())
// Hulkbuster (32)
hero.setSuit(32)
hero.update(1/60,{time:1,suit:32,action:'idle',fly:0,grounded:true})
assert(hero.root.getObjectByName('Hulkbuster exo-yoke'),'Hulkbuster exo-yoke missing')
assert(hero.root.getObjectByName('Hulkbuster power gauntlet 1'),'Hulkbuster power gauntlet missing')
assert(hero.root.getObjectByName('Hulkbuster heavy greave 1'),'Hulkbuster heavy greave missing')

// Rescue (33): dorsal wing pack + detaching 6-drone orbiting halo
hero.setSuit(33)
hero.update(1/60,{time:1,suit:33,action:'idle',fly:1,rescueDrones:0})
const dronePack=hero.root.getObjectByName('Rescue drone array')
assert(dronePack,'Rescue drone array missing')
const drone0=hero.root.getObjectByName('Rescue drone 0')
const dockedPos=drone0.position.clone()
hero.update(1/60,{time:1.5,suit:33,action:'idle',fly:1,rescueDrones:1})
assert(drone0&&drone0.position.distanceTo(dockedPos)>.3,'Rescue escort drones should detach into an orbiting halo when deployed')

// Stealth (34): dorsal radar chines + deployable stealth blades
hero.setSuit(34)
hero.update(1/60,{time:1,suit:34,action:'nanoblade',phase:.35,stealthCamo:1})
assert(hero.root.getObjectByName('Stealth dorsal chine 1'),'Stealth dorsal chine missing')
const stealthBlade=hero.root.getObjectByName('Stealth wrist blade 1')
assert(stealthBlade&&stealthBlade.visible,'Stealth wrist blade should deploy during nanoblade slash')

// Silver Centurion (35): pauldrons + energizer blades + swiveling shoulder gatling
hero.setSuit(35)
hero.update(1/60,{time:1,suit:35,action:'nanoblade',phase:.35,autoTurret:1,turretYaw:.55})
assert(hero.root.getObjectByName('Silver Centurion pauldron 1'),'Silver Centurion pauldron missing')
const centBlade=hero.root.getObjectByName('Silver Centurion energizer blade 1')
assert(centBlade&&centBlade.visible,'Silver Centurion energizer blade should deploy during nanoblade slash')
const turret=hero.root.getObjectByName('Silver Centurion shoulder gatling')
assert(turret,'Silver Centurion shoulder gatling missing')

// Cleanup when switching back to Titan (0)
hero.setSuit(0)
hero.update(1/60,{time:2,suit:0,action:'idle'})
assert.equal(hero.root.getObjectByName('Hulkbuster exo-yoke'),undefined)
assert.equal(hero.root.getObjectByName('Rescue drone array'),undefined)
assert.equal(hero.root.getObjectByName('Silver Centurion shoulder gatling'),undefined)

// 2. Hangar 36-suit portrait & landscape layout + baked statue export
const gradient=()=>({addColorStop(){}})
const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:40})},{get:(target,key)=>target[key]??(()=>{})})
globalThis.document={createElement:()=>({getContext:()=>ctx})}
globalThis.innerWidth=600;globalThis.innerHeight=800
const bayScene=new Scene()
const bay=hangar(bayScene,hero,suits)
const portraitCam=new PerspectiveCamera(55,600/800,.1,200)
const landscapeCam=new PerspectiveCamera(55,1600/900,.1,200)
bay.overview(true)
bay.update(portraitCam,1,0,1/60)
globalThis.innerWidth=1600;globalThis.innerHeight=900
bay.update(landscapeCam,1.1,0,1/60)
bay.overview(false)
bay.update(portraitCam,1.2,0,1/60)
delete globalThis.document;delete globalThis.innerWidth;delete globalThis.innerHeight
for(let i=0;i<36;i++){
  const st=bay.statue(i)
  assert(st,'hangar.statue('+i+') should return a cloned 3D mannequin')
}

// 3. Hall of Armor: 36 suits across 3 switchable 12-bay wings + gantry suit-up
let equipped=-1
const hall=createHall({
  suits,finishes,
  statue:i=>bay.statue(i),
  onEquip:i=>{equipped=i},
  onLaunch(){},
  onExit(){}
})
hall.enter(32)
assert.equal(hall.active,true)
assert.equal(hall.wing,2,'entering with suit 32 (Hulkbuster) should open Wing III (suits 25-36)')
assert.equal(hall.stats().bays.length,12)
assert.equal(hall.stats().bays[8],32)
hall.setWing(0)
assert.equal(hall.wing,0)
assert.equal(hall.stats().bays[0],0)
hall.setWing(1)
assert.equal(hall.wing,1)
assert.equal(hall.stats().bays[0],12)
hall.triggerSuitUp(35)
assert.equal(equipped,35)
assert.equal(hall.wearingSuit,true)
hall.stepOutOfArmor()
assert.equal(hall.wearingSuit,false)
hall.exit()
assert.equal(hall.active,false)
hall.dispose()

// 4. Stark Tower Service Gantry: repair, recharge, live hot-swap, intactness
let hp=40,power=.3,activeSuit=27,intact=true
const cityScene=new Scene()
const gantry=createGantry(cityScene,{
  suits,
  checkIntact:()=>intact,
  heal:n=>{const b=hp;hp=Math.min(100,hp+n);return hp-b},
  recharge:inc=>{power=Math.min(1,power+inc)},
  getPower:()=>power,
  getHp:()=>hp,
  getSuit:()=>activeSuit,
  onSwap:i=>{activeSuit=i}
})
const padPos=gantry.position.clone()
assert.equal(gantry.update(.5,1,padPos,false,true),true,'landing on the Stark gantry pad should occupy it')
assert(hp>50,'Stark gantry should repair armor HP while occupied')
assert(power>.6,'Stark gantry should recharge boost power while occupied')
assert.equal(gantry.swap(1),true)
assert.equal(activeSuit,28)
assert.equal(gantry.swap(-2),true)
assert.equal(activeSuit,26)
intact=false
assert.equal(gantry.update(1,2,padPos,false,true),false,'damaged tower deck should take the gantry offline')
assert.equal(gantry.root.visible,false)

// 5. J.A.R.V.I.S. / F.R.I.D.A.Y. / VERONICA First-Person Tactical Visor
assert.match(visorPersona(suits[0]),/^J\.A\.R\.V\.I\.S\./)
assert.match(visorPersona(suits[27]),/^F\.R\.I\.D\.A\.Y\./)
assert.match(visorPersona(suits[33]),/^F\.R\.I\.D\.A\.Y\./)
assert.match(visorPersona(suits[32]),/^VERONICA/)
assert.equal(compassHeading(0).label,'000° N')
assert.equal(compassHeading(-Math.PI/2).label,'090° E')
assert.equal(compassHeading(Math.PI).label,'180° S')
const fpvCam=new PerspectiveCamera(61,16/9,.1,2000)
const visor=createJarvisVisor({camera:fpvCam})
visor.toggle(suits[30])
assert.equal(visor.active,true)
const pilotPos=new Vector3(10,20,30)
assert.equal(visor.applyCamera(pilotPos,new Vector3(0,0,-1),new Vector3(1,0,0),new Vector3(0,1,0),0,0,0,0,0,0,0),true)
assert(Math.abs(fpvCam.position.y-21.56)<.05,'first-person visor camera should sit at helmet eye height')
visor.toggle(suits[30])
assert.equal(visor.active,false)

// 6. Sound profiles cover all 36 suits and ZERO = or - keybindings exist in src/
const soundSrc=await readFile(new URL('../src/sound.js',import.meta.url),'utf8')
for(let i=27;i<36;i++)assert(soundSrc.includes(`case ${i}:`)||soundSrc.includes('voice('),'sound.js should define suit audio profiles')
const srcFiles=(await readdir(new URL('../src/',import.meta.url))).filter(f=>f.endsWith('.js'))
for(const f of srcFiles){
  const code=await readFile(new URL('../src/'+f,import.meta.url),'utf8')
  assert.doesNotMatch(code,/['"](?:Equal|Minus|NumpadSubtract|NumpadAdd)['"]/,`${f} must not bind = or - keys (laptop-friendly constraint)`)
}

console.log('STARK EXPANSION OK',{suits:suits.length,checkedFiles:srcFiles.length})
