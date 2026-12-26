// Assembles the finished trailer from the takes, cards and score.
//   node trailer/edit.mjs            -> trailer/out/iron-fuser-trailer.mp4 (+ poster)
//   TRAILER_EDL=./edl.gameplay.mjs node trailer/edit.mjs -> the raw gameplay trailer
//   node trailer/edit.mjs --clean    rebuild intermediate clips too
// Stages: 1) per-shot clips (2.39:1 inside 1920x1080, 24 fps), caption / title
//             cards baked in on top
//         2) concat -> film_raw.mp4
//         3) grade, grain, flashes, loudness + mux score -> final mp4
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, existsSync, rmSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { OUT, TAKES, STILLS, FPS } from './lib.mjs'
// TRAILER_EDL lets a smoke test swap in a short edit list (see edl.test.mjs), and
// points the editor at the raw gameplay EDL (edl.gameplay.mjs).
const EDL = await import(process.env.TRAILER_EDL || './edl.mjs')
const { SHOTS, CARDS, FLASHES, TOTAL, W, H, PH, PY } = EDL
// Optional EDL fields: NAME (output basename), TAKES_DIR, SCORE, POSTER_AT,
// CRF and AAC (master encode quality).
const NAME = EDL.NAME || 'iron-fuser-trailer'
const TAKE_DIR = EDL.TAKES_DIR || TAKES
const POSTER_AT = EDL.POSTER_AT ?? 1494
const CRF = EDL.CRF ?? 19
const AAC = EDL.AAC || '256k'

const BUILD = join(OUT, NAME === 'iron-fuser-trailer' ? 'build' : 'build-' + NAME)
const CARDS_DIR = join(OUT, 'cards')
const FINAL = join(OUT, NAME + '.mp4')
const POSTER = join(OUT, NAME === 'iron-fuser-trailer' ? 'poster.jpg' : NAME + '-poster.jpg')
const clean = process.argv.includes('--clean')
const tc = f => (f / FPS).toFixed(3)

const ff = args => {
  try { execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'inherit', 'inherit'] }) }
  catch { console.error('ffmpeg failed:', args.slice(0, 8).join(' ')); process.exit(1) }
}
mkdirSync(BUILD, { recursive: true })

// ---- 1. clips -------------------------------------------------------------
// Containers are verified to cover the timeline exactly once.
const sorted = [...SHOTS].sort((a, b) => a.at - b.at)
let cursor = 0
for (const s of sorted) {
  if (s.at !== cursor) throw new Error(`timeline gap/overlap at frame ${cursor} -> next shot ${s.at} (${s.src})`)
  cursor += s.dur
}
if (cursor !== TOTAL) throw new Error(`timeline ends at ${cursor}, expected ${TOTAL}`)

const PIC = `scale=${W}:${PH}:flags=lanczos,pad=${W}:${H}:0:${PY}:black,setsar=1,format=yuv420p`
for (let i = 0; i < sorted.length; i++) {
  const s = sorted[i]
  const clip = join(BUILD, `clip_${String(i).padStart(2, '0')}_${s.src.replace(/\//g, '-')}.mp4`)
  if (existsSync(clip) && !clean) continue
  // Each card is baked into the shot it sits inside, so every overlay chain stays at
  // most a few inputs deep and a few seconds long (one chain over the whole film with
  // fifteen looped PNG inputs runs the sandbox out of memory).
  const cards = CARDS.filter(c => c.at >= s.at && c.out <= s.at + s.dur)
  const args = []
  const parts = []
  if (s.src === 'black') {
    args.push('-f', 'lavfi', '-t', tc(s.dur), '-i', `color=c=black:s=${W}x${H}:r=${FPS}`)
    parts.push(`[0:v]trim=end_frame=${s.dur},setpts=PTS-STARTPTS,format=yuv420p[m0]`)
  } else if (s.still) {
    const stillPath = s.src.startsWith('stills/') ? join(STILLS, s.src.slice(7) + '.png') : join(CARDS_DIR, s.src + '.png')
    args.push('-loop', '1', '-framerate', String(FPS), '-t', tc(s.dur), '-i', stillPath)
    parts.push(`[0:v]${PIC},trim=end_frame=${s.dur},setpts=PTS-STARTPTS[m0]`)
  } else {
    // trim on decoded frame indexes so cuts are frame-exact regardless of keyframes
    args.push('-i', join(TAKE_DIR, s.src + '.mp4'))
    parts.push(`[0:v]trim=start_frame=${s.from}:end_frame=${s.from + s.dur},setpts=PTS-STARTPTS,${PIC}[m0]`)
  }
  cards.forEach((c, k) => {
    // -re holds each looped card PNG at real time so it cannot buffer the whole shot
    args.push('-re', '-loop', '1', '-framerate', String(FPS), '-t', tc(c.out - c.at + 2), '-i', join(CARDS_DIR, c.card + '.png'))
    parts.push(`[${k + 1}:v]format=rgba,fade=t=in:st=0:d=${c.fi}:alpha=1,fade=t=out:st=${((c.out - c.fo * FPS - c.at) / FPS).toFixed(3)}:d=${c.fo}:alpha=1[c${k}]`)
    parts.push(`[m${k}][c${k}]overlay=0:0:enable='between(t,${tc(c.at - s.at)},${tc(c.out - s.at)})'[m${k + 1}]`)
  })
  parts.push(`[m${cards.length}]format=yuv420p[vout]`)
  args.push('-filter_complex', parts.join(';'), '-map', '[vout]',
    '-frames:v', String(s.dur), '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '10', '-g', '24', '-pix_fmt', 'yuv420p', clip)
  ff(args)
  console.log('clip', s.src, s.at, '+', s.dur, ...(cards.length ? [`+${cards.length} card`] : []))
}

// ---- 2. concat --------------------------------------------------------------
const list = join(BUILD, 'concat.txt')
writeFileSync(list, sorted.map((s, i) => `file '${join(BUILD, `clip_${String(i).padStart(2, '0')}_${s.src.replace(/\//g, '-')}.mp4`)}'`).join('\n') + '\n')
const RAW = join(BUILD, 'film_raw.mp4')
ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', RAW])

// ---- 3. finish ----------------------------------------------------------------
{
  const args = ['-i', RAW, '-i', join(OUT, EDL.SCORE || 'score.wav'),
    '-f', 'lavfi', '-i', `color=c=0xf2f7ff:s=${W}x${H}:r=${FPS}:d=${tc(TOTAL)}`]
  const parts = []
  // Picture: light contrast lift, grain, vignette, fade from black, fade to black.
  let v = '0:v'
  parts.push(`[${v}]eq=contrast=1.045:saturation=1.06,noise=alls=3:allf=t,vignette=angle=PI/5.2,fade=t=in:st=0:d=0.6,fade=t=out:st=${tc(TOTAL - 26)}:d=1.0[v0]`)
  v = 'v0'
  FLASHES.forEach(([a, b], k) => {
    parts.push(`[${v}][2:v]overlay=enable='between(t,${tc(a)},${tc(b)})'[v${k + 1}]`)
    v = `v${k + 1}`
  })
  parts.push(`[${v}]format=yuv420p[vout]`)
  parts.push(`[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=out:st=${tc(TOTAL - 14)}:d=0.55[aout]`)
  args.push('-filter_complex', parts.join(';'), '-map', '[vout]', '-map', '[aout]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(CRF), '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p', '-g', '48',
    '-c:a', 'aac', '-b:a', AAC, '-ar', '48000', '-movflags', '+faststart', '-shortest', '-t', tc(TOTAL), FINAL)
  ff(args)
}
console.log('wrote', FINAL)

// Poster frame from the title card.
ff(['-ss', tc(Math.min(TOTAL - 30, POSTER_AT)), '-i', FINAL, '-frames:v', '1', '-q:v', '2', POSTER])
