// Trailer edit decision list. Frame numbers are at 24 fps; 96 BPM puts every
// beat 15 frames apart, so cuts and cards below sit on the score's grid.
//   beat = 15 f   bar = 60 f
export const FPS = 24
export const TOTAL = 65 * FPS // 1560
export const W = 1920
export const H = 1080
export const PH = 804 // 2.39:1 picture area inside the 16:9 frame
export const PY = (H - PH) / 2

// Timeline shots: `at` = first frame on the timeline, `src` = take name,
// `from` = first frame of the take, `dur` = length in frames.
export const SHOTS = [
  // ---- COLD OPEN (0 - 10.0 s) -------------------------------------------
  { at: 0, dur: 60, src: 'hall', from: 0 },
  { at: 60, dur: 56, src: 'bay', from: 0 },
  { at: 116, dur: 84, src: 'vista', from: 0 },
  { at: 200, dur: 40, src: 'tunnel', from: 6 },      // launch ignition, dark tube
  // ---- ACT 2 · DROP (10.0 - 30.0 s) --------------------------------------
  { at: 240, dur: 26, src: 'tunnel', from: 46 },     // daylight aperture, out over the city
  { at: 266, dur: 90, src: 'chase', from: 0 },
  { at: 356, dur: 72, src: 'approach', from: 0 },
  { at: 428, dur: 156, src: 'swing', from: 0 },      // clouds > descent past the A tower
  { at: 584, dur: 78, src: 'core', from: 0 },        // shielded core tower over the river
  { at: 662, dur: 58, src: 'combat', from: 0 },      // repulsors on the shield dome
  // ---- ACT 3 · FLY. FIGHT. DESTROY. (30.0 - 40.0 s) ----------------------
  { at: 720, dur: 15, src: 'word_fly', still: true },
  { at: 735, dur: 15, src: 'word_fight', still: true },
  { at: 750, dur: 15, src: 'word_destroy', still: true },
  // suit lookbook: 9 cuts on the beat, 765 - 900
  ...[1, 3, 8, 12, 16, 27, 31, 32, 35].map((n, i) => ({ at: 765 + i * 15, dur: 15, src: 'stills/suit_' + String(n).padStart(2, '0'), still: true })),
  { at: 900, dur: 60, src: 'rift', from: 0 },
  // ---- ACT 4 · BREAKDOWN (40.0 - 50.0 s) ---------------------------------
  { at: 960, dur: 150, src: 'dusk', from: 0 },       // sunset cruise over the skyline
  { at: 1110, dur: 72, src: 'hero', from: 0 },       // hover over the city, orbit to the tower
  { at: 1182, dur: 18, src: 'rift', from: 60 },      // the rift ship looms
  // ---- ACT 5 · FINALE (50.0 - 60.0 s) ------------------------------------
  { at: 1200, dur: 45, src: 'combat', from: 58 },    // skim the water, tear down the street
  { at: 1245, dur: 30, src: 'breachw', from: 0 },    // wide: the ring over the city
  { at: 1275, dur: 30, src: 'combat', from: 103 },   // low run past the traffic
  // rapid recall: the film's key images, 8 frames each
  ...[['swing', 34], ['combat', 8], ['combat', 36], ['swing', 130], ['rift', 34]]
    .map(([src, from], i) => ({ at: 1305 + i * 8, dur: 8, src, from })),
  { at: 1345, dur: 42, src: 'breachw', from: 30 },   // the ring and the beam, held breath
  // second recall, faster: 7-frame flashes into the last street frames
  ...[['tunnel', 14, 7], ['chase', 22, 7], ['core', 22, 7], ['approach', 46, 7], ['swing', 142, 7], ['combat', 132, 8]]
    .map(([src, from, dur], i) => ({ at: 1387 + i * 7, dur, src, from })),
  { at: 1430, dur: 10, src: 'rift', from: 78 },      // the rift, then black
  // ---- TITLE CARD (60.0 - 65.0 s) ----------------------------------------
  { at: 1440, dur: 120, src: 'black' },
]

// Overlay cards: [frame in, frame out, fade in seconds, fade out seconds]
const SUITS = [1, 3, 8, 12, 16, 27, 31, 32, 35]
export const CARDS = [
  { card: 'card_hall', at: 10, out: 56, fi: 0.34, fo: 0.34 },
  { card: 'card_chapter', at: 130, out: 196, fi: 0.34, fo: 0.34 },
  ...SUITS.map((n, i) => ({
    card: 'suit_' + String(n).padStart(2, '0'),
    at: 765 + i * 15 + 1, out: 765 + i * 15 + 14.5, fi: 0.06, fo: 0.1,
  })),
  { card: 'card_break', at: 1002, out: 1100, fi: 0.34, fo: 0.4 },
  // end card, over black from 1440
  { card: 'end_glow', at: 1440, out: 1548, fi: 0.4, fo: 0.5 },
  { card: 'end_logo', at: 1440, out: 1548, fi: 0.1, fo: 0.5 },
  { card: 'end_tagline', at: 1455, out: 1548, fi: 0.35, fo: 0.5 },
  { card: 'end_cta', at: 1482, out: 1548, fi: 0.4, fo: 0.5 },
]

// Two-frame white flashes: first frame of the FLY / FIGHT / DESTROY slams.
export const FLASHES = [
  [720, 721.99],
  [735, 736.99],
  [750, 751.99],
]
