// Raw gameplay takes for the second trailer: player perspective, HUD on, every
// frame stepped and captured in order.
//   node trailer/gameplay.mjs                      record every missing take
//   node trailer/gameplay.mjs gp_launch --force    re-record one take
//   node trailer/gameplay.mjs preview gp_launch:20,110,130 gp_invade:80,110
// The preview mode stubs the renderer for every frame except the requested
// ones, so composition can be checked in seconds instead of minutes.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { openGame, steps, gameFrame, recordGame, writeFrame, GTAKES, GFRAMES } from './lib.mjs'

const KEYS = `pilot.keys.add('KeyW'); pilot.keys.add('ShiftLeft')`
const aimCore = `(() => { const s = pilot.state(), p = s.position, t = pilot.invasion.stats().towers[6];` +
  ` const dx = t.x - p[0], dy = (t.y + t.height * 0.85) - p[1], dz = t.z - p[2];` +
  ` pilot.look(Math.atan2(-dx, -dz), Math.atan2(dy, Math.hypot(dx, dz))) })()`

export const JOBS = {
  // Launch run: out of the spire tube (0-62), burst over the city (62-110) and a
  // long straight run across the skyline.
  gp_launch: {
    frames: 252,
    plan: [
      ['eval', `pilot.setLighting(false); pilot.play(); ${KEYS}`],
      ['step', 2],
    ],
  },
  // Invasion pass: run at the towers, then dive on the shielded core tower and
  // hold the repulsors on the shield shell. Fire 74-134, impact after ~136.
  gp_invade: {
    frames: 140,
    plan: [
      ['eval', `pilot.play(false, true, false, false, true); pilot.cinema.skip(); ${KEYS}`],
      ['step', 6],
    ],
    events: { 72: aimCore, 74: 'pilot.fire(true)', 134: 'pilot.fire(false)' },
  },
  // Invasion skyline run: straight flight under the ships, no trigger.
  gp_invade2: {
    frames: 112,
    plan: [
      ['eval', `pilot.play(false, true, false, false, true); pilot.cinema.skip(); ${KEYS}`],
      ['step', 30],
    ],
  },
}

const RES = +(process.env.RES || 40)
const args = process.argv.slice(2)

async function capture(name) {
  const job = JOBS[name]
  const events = job.events || {}
  const { browser, page, cdp } = await openGame({ resolution: RES })
  try {
    for (const [kind, arg] of job.plan) {
      if (kind === 'eval') await page.evaluate(arg)
      else await steps(page, arg)
    }
    await recordGame(page, cdp, name, { frames: job.frames, events })
  } finally { await browser.close() }
}

async function preview(name, frames) {
  const job = JOBS[name]
  const events = job.events || {}
  const want = new Set(frames)
  const { browser, page, cdp } = await openGame({ resolution: RES })
  // Stubbed frames cost ~20 ms; only the requested frame and its pre-roll are
  // actually rendered so the camera/bloom state settles first.
  const setRender = on => page.evaluate(on => {
    if (on) { if (window.__render) { pilot.view.render = window.__render; window.__render = null } }
    else if (!window.__render) { window.__render = pilot.view.render; pilot.view.render = () => {} }
  }, on)
  try {
    for (const [kind, arg] of job.plan) {
      if (kind === 'eval') await page.evaluate(arg)
      else { await setRender(false); await steps(page, arg) }
    }
    await setRender(false)
    for (let i = 0; i < job.frames; i++) {
      await setRender(want.has(i) || want.has(i + 1))
      const buf = await gameFrame(page, cdp, events[i] || null)
      if (want.has(i)) console.log('still', writeFrame(join(GFRAMES, `${name}_${String(i).padStart(3, '0')}.jpg`), buf))
    }
  } finally { await browser.close() }
}

if (args[0] === 'preview') {
  for (const spec of args.slice(1)) {
    const [name, list] = spec.split(':')
    if (!JOBS[name]) throw new Error('unknown take ' + name)
    await preview(name, list.split(',').map(Number))
  }
} else {
  const force = args.includes('--force')
  const names = args.filter(a => !a.startsWith('--'))
  for (const name of (names.length ? names : Object.keys(JOBS))) {
    if (!JOBS[name]) throw new Error('unknown take ' + name)
    if (!force && existsSync(join(GTAKES, name + '.mp4'))) { console.log('have', name); continue }
    await capture(name)
  }
}
