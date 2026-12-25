// QA helper: tile 6 sample frames of each take into a contact sheet.
//   node trailer/sheet.mjs [take ...]  -> .trailer-tmp/sheets/<take>.jpg
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, TAKES } from './lib.mjs'

const SHEETS = join(ROOT, '.trailer-tmp/sheets')
mkdirSync(SHEETS, { recursive: true })
const names = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(TAKES).filter(f => f.endsWith('.mp4')).map(f => f.replace(/\.mp4$/, ''))

for (const name of names) {
  const file = join(TAKES, name + '.mp4')
  if (!existsSync(file)) { console.log('missing', name); continue }
  const frames = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file]).toString().trim())
  const picks = [0.02, 0.2, 0.38, 0.56, 0.76, 0.97].map(p => Math.min(frames - 1, Math.round(p * (frames - 1))))
  const out = join(SHEETS, name + '.jpg')
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file, '-vf',
    `select='${picks.map(n => `eq(n\\,${n})`).join('+')}',scale=576:-2,tile=3x2`, '-frames:v', '1', '-q:v', '3', out])
  console.log(out, frames + 'f')
}
