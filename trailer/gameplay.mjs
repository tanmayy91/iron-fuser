// Raw gameplay takes for the second trailer, at the game's highest settings:
// player perspective, HUD on, 1920x1080, Ultra preset at 100% render scale.
//
// Software GL needs ~12 s per frame, far more than one command may run, so
// capture is resumable: rendered frames are written to
// trailer/out/gameplay-hq/<take>/f_XXXX.png and a re-run continues from the
// first missing one. Only the frames the EDL cuts are rendered; the rest of the
// timeline is stepped with the renderer stubbed (see openGame for the seeded
// Math.random that keeps a resumed session identical to a straight-through one).
//
//   node trailer/gameplay.mjs [take ...] [--budget 500] [--force]
//   node trailer/gameplay.mjs encode           PNG frames -> trailer/out/gameplay/*.mp4
//   node trailer/gameplay.mjs preview gp_invade:80,120   stills for composition checks
import { existsSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { openGame, steps, stub, stepStubbed, gameFrame, writeFrame, GTAKES, GHQ, GFRAMES, FPS } from './lib.mjs'
import { SHOTS } from './edl.gameplay.mjs'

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

const frameFile = (name, i) => join(GHQ, name, `f_${String(i).padStart(4, '0')}.png`)

// Frames of a take the EDL cuts, merged into spans.
function usedFrames(name) {
  const spans = SHOTS.filter(s => s.src === name && s.dur).map(s => [s.from, s.from + s.dur]).sort((a, b) => a[0] - b[0])
  const out = []
  for (const [a, b] of spans) {
    const last = out[out.length - 1]
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else out.push([a, b])
  }
  return out
}

function missing(name) {
  const job = JOBS[name], out = []
  for (const [a, b] of usedFrames(name)) {
    for (let i = a; i < b && i < job.frames; i++) if (!existsSync(frameFile(name, i))) out.push(i)
  }
  return out
}

async function capture(name, budget) {
  const job = JOBS[name], events = job.events || {}
  const pending = missing(name)
  if (!pending.length) return { name, left: 0, rendered: 0, seconds: 0 }
  const todo = new Set(pending)
  mkdirSync(join(GHQ, name), { recursive: true })
  const { browser, page, cdp } = await openGame()
  const t0 = Date.now()
  let rendered = 0, stubbed = false
  const set = async on => { if (stubbed !== on) { await stub(page, on); stubbed = on } }
  try {
    await set(true)
    for (const [kind, arg] of job.plan) {
      if (kind === 'eval') await page.evaluate(arg)
      else await steps(page, arg)
    }
    for (let f = 0; f < job.frames; f++) {
      if ((Date.now() - t0) / 1000 > budget) break
      const code = events[f] || null
      const needed = todo.has(f)
      // A frame just before a rendered one is drawn too, so shadows, reflections
      // and weather settle exactly as they would during continuous playback.
      if (!needed && !todo.has(f + 1)) { await set(true); await stepStubbed(page, code); continue }
      await set(false)
      const buf = await gameFrame(page, cdp, code)
      rendered++
      if (needed) {
        writeFrame(frameFile(name, f), buf)
        todo.delete(f)
        console.log(`  [${name}] ${pending.length - todo.size}/${pending.length} f${f} ${((Date.now() - t0) / 1000).toFixed(0)}s`)
      }
    }
  } finally { await browser.close() }
  return { name, left: todo.size, rendered, seconds: (Date.now() - t0) / 1000 }
}

// Frames the EDL never cuts are filled with the nearest captured frame so each
// take keeps its exact frame numbering; the editor trims on frame indexes.
function encode(name) {
  const job = JOBS[name]
  const left = missing(name)
  if (left.length) throw new Error(`${name}: ${left.length} frames missing (first f${left[0]})`)
  const seq = join(GHQ, name, 'seq')
  rmSync(seq, { recursive: true, force: true })
  mkdirSync(seq, { recursive: true })
  for (let i = 0; i < job.frames; i++) {
    let src = frameFile(name, i), d = 1
    while (!existsSync(src)) {
      const before = i - d
      src = frameFile(name, before >= 0 ? before : i + d)
      d++
    }
    symlinkSync(src, join(seq, `f_${String(i).padStart(4, '0')}.png`))
  }
  mkdirSync(GTAKES, { recursive: true })
  const out = join(GTAKES, name + '.mp4')
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(FPS),
    '-i', join(seq, 'f_%04d.png'), '-frames:v', String(job.frames),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '8', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', out], { stdio: 'inherit' })
  rmSync(seq, { recursive: true, force: true })
  console.log('encoded', name, job.frames + 'f')
}

async function preview(name, frames) {
  const job = JOBS[name], events = job.events || {}, want = new Set(frames)
  const { browser, page, cdp } = await openGame()
  try {
    await stub(page, true)
    for (const [kind, arg] of job.plan) {
      if (kind === 'eval') await page.evaluate(arg)
      else await steps(page, arg)
    }
    for (let i = 0; i < job.frames; i++) {
      const code = events[i] || null
      await stub(page, !(want.has(i) || want.has(i + 1)))
      if (want.has(i)) {
        const buf = await gameFrame(page, cdp, code)
        console.log('still', writeFrame(join(GFRAMES, `${name}_${String(i).padStart(3, '0')}.png`), buf))
      } else await stepStubbed(page, code)
    }
  } finally { await browser.close() }
}

const args = process.argv.slice(2)
const opt = flag => { const i = args.indexOf(flag); return i < 0 ? undefined : args.splice(i, 2)[1] }
const budget = +(opt('--budget') || 500)
const names = args.filter(a => !a.startsWith('--'))

if (args[0] === 'preview') {
  for (const spec of args.slice(1)) {
    const [name, list] = spec.split(':')
    if (!JOBS[name]) throw new Error('unknown take ' + name)
    await preview(name, list.split(',').map(Number))
  }
} else if (args[0] === 'encode') {
  const takes = args.slice(1).filter(a => !a.startsWith('--'))
  for (const name of (takes.length ? takes : Object.keys(JOBS))) encode(name)
} else {
  if (args.includes('--force')) for (const name of (names.length ? names : Object.keys(JOBS))) {
    rmSync(join(GHQ, name), { recursive: true, force: true })
    rmSync(join(GTAKES, name + '.mp4'), { force: true })
  }
  let left = budget
  for (const name of (names.length ? names : Object.keys(JOBS))) {
    if (!JOBS[name]) throw new Error('unknown take ' + name)
    if (left <= 0) { console.log('budget spent; run again to continue'); break }
    const r = await capture(name, left)
    left -= r.seconds
    console.log(r.left ? `${name}: ${r.left} frames left (${r.rendered} drawn in ${r.seconds.toFixed(0)}s)` : `${name}: complete`)
  }
}
