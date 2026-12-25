// Shared capture helpers for the trailer pipeline. Every take drives the
// diagnostics build in #capture mode, where the real-time loop is off and
// pilot.step() renders each frame on demand, so footage is frame-accurate and
// independent of how fast the machine renders.
import { chromium } from 'playwright-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { spawn, execFileSync } from 'node:child_process'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { join } from 'node:path'

export const ROOT = fileURLToPath(new URL('../', import.meta.url))
export const OUT = join(ROOT, 'trailer/out')
export const TAKES = join(OUT, 'takes')
export const STILLS = join(OUT, 'stills')
export const CHROME = process.env.STEEL_BROWSER || '/usr/bin/google-chrome'

// 2.39:1 frame. The output is letterboxed into 1920x1080 by edit.mjs.
export const W = 1152
export const H = 482
export const FPS = 24

// The desktop "High" composition without the two settings a software GPU
// cannot afford: no MSAA and small shadow maps. Bloom, reduced reflections and
// the hero/scene quality tier stay on, so the look matches a desktop player.
export const LOOK = {
  resolution: 100, aa: 0, shadows: 1, reflections: 1, clouds: 0, occlusion: false,
  bloom: true, adaptive: false, meter: false,
}

export async function open({ width = W, height = H } = {}) {
  const browser = await chromium.launch({
    executablePath: CHROME, headless: true,
    args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
      '--enable-webgl', '--use-gl=angle', '--disable-dev-shm-usage', '--mute-audio', '--allow-file-access-from-files'],
  })
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  page.on('pageerror', e => console.log('PAGEERROR:', e.message))
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE ERR:', m.text().slice(0, 200)) })
  await page.goto(pathToFileURL(join(ROOT, 'test/diagnostics.html')).href + '#capture')
  await page.waitForFunction(() => window.pilot && document.body.dataset.mode !== 'boot', null, { timeout: 120000 })
  await page.evaluate(look => {
    // Hide every DOM overlay so only the rendered frame reaches the encoder.
    for (const sel of ['#hud', '#cinema', '#overlay', '#notice', '#toast', '#flow', '#hover', '#menu']) {
      const el = document.querySelector(sel)
      if (el) el.style.display = 'none'
    }
    document.body.classList.remove('cinematic')
    pilot.view.configure({ ...pilot.options.video, ...look })
  }, LOOK)
  return { browser, page }
}

export function step(page, seconds, dt = 1 / FPS) {
  const n = Math.max(1, Math.round(seconds / dt))
  return page.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) pilot.step(dt) }, [n, dt])
}

// Steps and returns the rendered frame as base64 RGBA (bottom-up).
function readFrame(page, dt, code) {
  return page.evaluate(([dt, code]) => {
    if (code) (0, eval)(code)
    pilot.step(dt)
    const gl = document.getElementById('game').getContext('webgl2')
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
    const buf = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    let s = ''
    for (let k = 0; k < buf.length; k += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(k, k + 0x8000))
    return btoa(s)
  }, [dt, code])
}

// Records `frames` frames into an H.264 take. `events` maps frame indexes to
// snippets run in the page just before that frame (fire, aim, release...).
export async function record(page, name, { frames, dt = 1 / FPS, events = {} }) {
  mkdirSync(TAKES, { recursive: true })
  const file = join(TAKES, name + '.mp4')
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'fast', '-crf', '12', '-pix_fmt', 'yuv420p', file],
    { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((resolve, reject) => ff.on('close', c => c ? reject(new Error('ffmpeg exited ' + c)) : resolve()))
  const t0 = Date.now()
  for (let i = 0; i < frames; i++) {
    const data = await readFrame(page, dt, events[i] || null)
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r))
    if (i % 12 === 0) console.log(`  [${name}] ${i}/${frames} ${((Date.now() - t0) / 1000).toFixed(0)}s`)
  }
  ff.stdin.end()
  await done
  console.log(`  [${name}] done ${frames}f in ${((Date.now() - t0) / 1000).toFixed(0)}s`)
  return file
}

export async function still(page, name) {
  mkdirSync(STILLS, { recursive: true })
  const data = await readFrame(page, 0, null)
  const raw = Buffer.from(data, 'base64')
  const header = Buffer.from(`P6\n${W} ${H}\n255\n`)
  const row = W * 3
  const img = Buffer.allocUnsafe(row * H)
  for (let y = 0; y < H; y++) {
    const src = (H - 1 - y) * W * 4
    for (let x = 0; x < W; x++) {
      img[y * row + x * 3] = raw[src + x * 4]
      img[y * row + x * 3 + 1] = raw[src + x * 4 + 1]
      img[y * row + x * 3 + 2] = raw[src + x * 4 + 2]
    }
  }
  const ppm = join(STILLS, name + '.ppm')
  writeFileSync(ppm, Buffer.concat([header, img]))
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', ppm, '-frames:v', '1', join(STILLS, name + '.png')])
  execFileSync('rm', ['-f', ppm])
  return join(STILLS, name + '.png')
}
