// Smoke test for edit.mjs: a 10 s cut using only the first two takes.
//   TRAILER_EDL=./edl.test.mjs node trailer/edit.mjs
export { FPS, W, H, PH, PY } from './edl.mjs'
export const TOTAL = 240
export const SHOTS = [
  { at: 0, dur: 60, src: 'hall', from: 0 },
  { at: 60, dur: 56, src: 'bay', from: 0 },
  { at: 116, dur: 15, src: 'word_fly', still: true },
  { at: 131, dur: 15, src: 'stills/suit_01', still: true },
  { at: 146, dur: 94, src: 'black' },
]
export const CARDS = [
  { card: 'card_hall', at: 10, out: 56, fi: 0.34, fo: 0.34 },
  { card: 'suit_01', at: 132, out: 145.5, fi: 0.06, fo: 0.1 },
  { card: 'end_glow', at: 146, out: 236, fi: 0.4, fo: 0.5 },
  { card: 'end_logo', at: 146, out: 236, fi: 0.1, fo: 0.5 },
  { card: 'end_tagline', at: 158, out: 236, fi: 0.35, fo: 0.5 },
  { card: 'end_cta', at: 176, out: 236, fi: 0.4, fo: 0.5 },
]
export const FLASHES = [[116, 117.99]]
