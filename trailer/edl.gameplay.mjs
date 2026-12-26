// Raw gameplay trailer EDL. Same 96 BPM grid as the film (beat = 15 f, bar = 60 f),
// but the frame is the game at 16:9 with its HUD: no letterbox, no captions.
//   TOTAL 600 f = 25 s: bars 9-16 of the score (20 s) + the title hit (5 s)
import { GTAKES } from './lib.mjs'

export const FPS = 24
export const TOTAL = 25 * FPS // 600
export const W = 1920
export const H = 1080
export const PH = 1080 // full frame
export const PY = 0
export const NAME = 'iron-fuser-gameplay'
export const TAKES_DIR = GTAKES
export const SCORE = 'score-gameplay.wav'
export const POSTER_AT = 252 // the dive on the shielded core tower
// The gameplay cut is mastered from native 1080p Ultra frames, so the final
// H.264 pass gets a higher bitrate than the film's.
export const CRF = 15
export const AAC = '320k'

// gp_launch  gp_launch    tube 0-62, out over the skyline 62-110, city runs 190-250
// gp_invade  gp_invade    invasion pass 0-70, dive on the core tower 72-132
// gp_invade2 gp_invade2   history: invasion skyline 0-95, recovers 200+
export const SHOTS = [
  // ---- LAUNCH (bars 1-2, 0 - 5.0 s) --------------------------------------
  { at: 0, dur: 60, src: 'gp_launch', from: 0 },       // spire tube, 346 km/h
  { at: 60, dur: 60, src: 'gp_launch', from: 58 },     // daylight, out over the city
  // ---- THE INVASION (bars 3-5, 5.0 - 12.5 s) -----------------------------
  { at: 120, dur: 60, src: 'gp_invade2', from: 0 },    // ships overhead, DESTROY RELAYS
  { at: 180, dur: 60, src: 'gp_invade', from: 8 },     // run at the towers
  { at: 240, dur: 60, src: 'gp_invade', from: 72 },    // dive: CORE SHIELDED, the shield
  // ---- FULL THROTTLE (bars 6-7, 12.5 - 17.5 s) ---------------------------
  { at: 300, dur: 30, src: 'gp_launch', from: 190 },   // 359 km/h over the rooftops
  { at: 330, dur: 30, src: 'gp_launch', from: 96 },    // 367 km/h, straight down the avenue
  { at: 360, dur: 60, src: 'gp_invade2', from: 30 },   // under the ships again (hits glass at ~92)
  // ---- RAMP (bar 8, 17.5 - 20.0 s): four beats, then the title ------------
  { at: 420, dur: 15, src: 'gp_launch', from: 200 },   // 360 km/h over the rooftops
  { at: 435, dur: 15, src: 'gp_invade2', from: 88 },   // 367 to 82: slammed into the glass tower
  { at: 450, dur: 15, src: 'gp_invade', from: 84 },    // repulsors on the shield
  { at: 465, dur: 15, src: 'gp_invade', from: 114 },   // bridge cables, then the bay
  // ---- TITLE CARD (20.0 - 25.0 s) ---------------------------------------
  { at: 480, dur: 120, src: 'black' },
]

// End card, same layout as the film's, shifted onto the title hit at 480.
export const CARDS = [
  { card: 'end_glow', at: 480, out: 588, fi: 0.4, fo: 0.5 },
  { card: 'end_logo', at: 480, out: 588, fi: 0.1, fo: 0.5 },
  { card: 'end_tagline', at: 495, out: 588, fi: 0.35, fo: 0.5 },
  { card: 'end_cta', at: 522, out: 588, fi: 0.4, fo: 0.5 },
]

// Two-frame white accents: the cut to the dive, and the title hit.
export const FLASHES = [
  [240, 241.99],
  [480, 481.99],
]
