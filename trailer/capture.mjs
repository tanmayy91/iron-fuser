// Records every gameplay / cutscene take the trailer is cut from.
//   node trailer/capture.mjs            record missing takes
//   node trailer/capture.mjs --force    re-record everything
//   node trailer/capture.mjs swing rift record only the named jobs
// Requires a built diagnostics page (npm run build:test).
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { open, step, record, still, TAKES, STILLS } from './lib.mjs'

const F = 1 / 24
// Home hangar suits for the "36 suits" montage: distinct silhouettes and palettes.
const SUITS = [0, 1, 3, 8, 12, 16, 27, 31, 32, 35]

// Invasion starts with the chapter-one intro; skip() jumps straight into the
// chase camera while the cutscene plays in the campaign.
const startInvasion = () => {
  pilot.play(false, true, false, false, true)
  pilot.cinema.skip()
}

const jobs = {
  stills: async page => {
    await step(page, 24 * F)
    for (const n of SUITS) {
      await page.evaluate(n => pilot.setSuit(n), n)
      await step(page, 6 * F)
      await still(page, `suit_${String(n).padStart(2, '0')}`)
    }
  },

  // Cold open: Hall of Armor, AEGIS bay hero push-in, chapter-one city vista.
  hall: async page => {
    await page.evaluate(() => pilot.hall.enter(0))
    await step(page, 24 * F)
    await record(page, 'hall', { frames: 66 })
  },
  bay: async page => {
    await page.evaluate(() => { pilot.playBeat('core-exposed'); pilot.cinema.seek(0.45) })
    await step(page, 6 * F)
    await record(page, 'bay', { frames: 56 })
  },
  vista: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.startIntro(); pilot.cinema.seek(0.85) })
    await step(page, 1 * F)
    await record(page, 'vista', { frames: 84 })
  },

  // The launch: tunnel run out of the AEGIS spire, then the cutscene swing.
  tunnel: async page => {
    await page.evaluate(() => { pilot.setLighting(false); pilot.play(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 2 * F)
    await record(page, 'tunnel', { frames: 72 })
  },
  swing: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.startIntro(); pilot.cinema.seek(12.6) })
    await step(page, 1 * F)
    await record(page, 'swing', { frames: 156 })
  },
  chase: async page => {
    await page.evaluate(() => { pilot.setLighting(false); pilot.play(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 58 * F)
    await record(page, 'chase', { frames: 90 })
  },

  // Invasion: tower pass, core tower, rift, shield firing, quiet hero orbits.
  approach: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 4 * F)
    await record(page, 'approach', { frames: 72 })
  },
  core: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip() })
    await step(page, 12 * F)
    await page.evaluate(() => { pilot.playBeat('core-exposed'); pilot.cinema.seek(0.25) })
    await record(page, 'core', { frames: 80 })
  },
  rift: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip() })
    await step(page, 12 * F)
    await page.evaluate(() => { pilot.playBeat('shield-restored'); pilot.cinema.seek(0.4) })
    await record(page, 'rift', { frames: 88 })
  },
  // One continuous combat pass: fire into the core tower's shield shell, then
  // level out and skim the bridge and river. Later frames are the glide.
  combat: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 3.2)
    await page.evaluate(() => {
      const s = pilot.state(), p = s.position, t = pilot.invasion.stats().towers[6]
      const dx = t.x - p[0], dy = (t.y + t.height * 0.85) - p[1], dz = t.z - p[2]
      pilot.look(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)))
    })
    await step(page, 2 * F)
    await page.evaluate(() => pilot.fire(true))
    await record(page, 'combat', {
      frames: 140,
      events: {
        60: 'pilot.fire(false)',
        66: 'pilot.keys.delete("ShiftLeft"); pilot.look(pilot.state().yaw, -0.22)',
      },
    })
  },
  hero: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip() })
    await step(page, 12 * F)
    await page.evaluate(() => { pilot.playBeat('breach-sealed'); pilot.cinema.seek(0.8) })
    await record(page, 'hero', { frames: 72 })
  },
  breachw: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip() })
    await step(page, 12 * F)
    await page.evaluate(() => { pilot.playBeat('breach-sealed'); pilot.cinema.seek(5.25) })
    await record(page, 'breachw', { frames: 72 })
  },

  // Breakdown: sunset cruise over the skyline. dusk_b picks the flight up
  // where dusk ends so both cuts read as one continuous cruise.
  dusk: async page => {
    await page.evaluate(() => { pilot.setLighting(true); pilot.play(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 70 * F)
    await record(page, 'dusk', { frames: 150 })
  },
  dusk_b: async page => {
    await page.evaluate(() => { pilot.setLighting(true); pilot.play(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 220 * F)
    await record(page, 'dusk_b', { frames: 48 })
  },

  // Finale: a longer combat pass — dive on the core, hold the trigger for
  // 64 frames, then skim the bridge and river (the glide).
  combat_b: async page => {
    await page.evaluate(() => { pilot.play(false, true, false, false, true); pilot.cinema.skip(); pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft') })
    await step(page, 3.0)
    await page.evaluate(() => {
      const s = pilot.state(), p = s.position, t = pilot.invasion.stats().towers[6]
      const dx = t.x - p[0], dy = (t.y + t.height * 0.85) - p[1], dz = t.z - p[2]
      pilot.look(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz)))
    })
    await step(page, 2 * F)
    await page.evaluate(() => pilot.fire(true))
    await record(page, 'combat_b', {
      frames: 140,
      events: { 134: 'pilot.fire(false)' },
    })
  },
}

const args = process.argv.slice(2)
const force = args.includes('--force')
const wanted = args.filter(a => !a.startsWith('--'))
const names = wanted.length ? wanted : Object.keys(jobs)

for (const name of names) {
  const job = jobs[name]
  if (!job) { console.error('unknown job ' + name); process.exitCode = 1; continue }
  const done = name === 'stills'
    ? SUITS.every(n => existsSync(join(STILLS, `suit_${String(n).padStart(2, '0')}.png`)))
    : existsSync(join(TAKES, name + '.mp4'))
  if (done && !force) { console.log(`[${name}] already recorded`); continue }
  console.log(`[${name}] recording`)
  const { browser, page } = await open()
  try { await job(page) } catch (e) { console.error(`[${name}] FAILED:`, e.message); process.exitCode = 1 }
  await browser.close()
}
