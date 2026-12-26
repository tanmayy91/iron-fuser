// Synthesises the trailer score: an original 96 BPM industrial blues stomp in
// D minor. 24 fps runs at 15 frames per beat, so every cut in edit.mjs lands
// on the grid this file is built from.
//   node trailer/score.mjs   -> trailer/out/score.wav
import { writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { OUT } from './lib.mjs'

const SR = 48000
const DUR = 65
const BEAT = 0.625          // 96 BPM
const BAR = BEAT * 4        // 2.5 s
const STEP = BEAT / 4       // 16th note
const N = Math.round(DUR * SR)

const mtof = m => 440 * 2 ** ((m - 69) / 12)
let seed = 0x5eed
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)

// ---------------------------------------------------------------- DSP bits
function bq(type, f, q = 0.707) {
  const w = 2 * Math.PI * f / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q)
  let b0, b1, b2
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2 }
  else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2 }
  else { b0 = al; b1 = 0; b2 = -al }
  const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return x => {
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0
    x2 = x1; x1 = x; y2 = y1; y1 = y
    return y
  }
}
// Topology-preserving state-variable filter: stable at any cutoff.
const svf = () => {
  let ic1 = 0, ic2 = 0
  return (x, g, k) => {
    const a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2
    const v3 = x - ic2, v1 = a1 * ic1 + a2 * v3, v2 = ic2 + a2 * ic1 + a3 * v3
    ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2
    return v2
  }
}
const cutoff = f => Math.tan(Math.PI * Math.min(f, 6000) / SR)
const drive = (x, amt) => Math.tanh(x * amt)

// ---------------------------------------------------------------- voices
function kick(level = 1) {
  const n = Math.round(0.45 * SR), out = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    ph += 2 * Math.PI * (44 + 130 * Math.exp(-t / 0.032)) / SR
    let v = Math.sin(ph) * Math.exp(-t / 0.14)
    if (t < 0.004) v += (rnd() * 2 - 1) * 0.6 * (1 - t / 0.004)
    out[i] = Math.tanh(v * 1.8) * level
  }
  return out
}
function snare(level = 1) {
  const n = Math.round(0.3 * SR), out = new Float32Array(n)
  const bp = bq('bp', 1850, 0.8), hp = bq('hp', 380, 0.7)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const noise = bp(hp(rnd() * 2 - 1))
    const tone = Math.sin(2 * Math.PI * 186 * t) * Math.exp(-t / 0.05) * 0.55
    out[i] = Math.tanh((noise * Math.exp(-t / 0.085) * 2.1 + tone) * 1.5) * level
  }
  return out
}
function hat(open = false, level = 1) {
  const dur = open ? 0.42 : 0.09, n = Math.round(dur * SR), out = new Float32Array(n)
  const hp = bq('hp', 7600, 0.8), hp2 = bq('hp', 6200, 0.7)
  const tau = open ? 0.14 : 0.022
  for (let i = 0; i < n; i++) {
    const t = i / SR
    out[i] = hp2(hp(rnd() * 2 - 1)) * Math.exp(-t / tau) * level
  }
  return out
}
function clap(level = 1) {
  const n = Math.round(0.26 * SR), out = new Float32Array(n)
  const bp = bq('bp', 1500, 0.9), hp = bq('hp', 700, 0.7)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    let e = 0
    for (const d of [0, 0.011, 0.024]) if (t >= d) e += Math.exp(-(t - d) / 0.016) * 0.9
    if (t > 0.024) e += Math.exp(-(t - 0.024) / 0.085)
    out[i] = bp(hp(rnd() * 2 - 1)) * Math.min(e, 1.6) * 1.5 * level
  }
  return out
}
function tom(freq = 92, level = 1) {
  const n = Math.round(0.4 * SR), out = new Float32Array(n)
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    ph += 2 * Math.PI * (freq * (0.72 + 0.55 * Math.exp(-t / 0.07))) / SR
    out[i] = Math.tanh(Math.sin(ph) * Math.exp(-t / 0.16) * 1.6) * level
  }
  return out
}
function crash(level = 1, dur = 2.6) {
  const n = Math.round(dur * SR), out = new Float32Array(n)
  const hp = bq('hp', 3600, 0.7), bp = bq('bp', 6200, 1.1)
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const e = Math.exp(-t / 0.75) + 0.25 * Math.exp(-t / 0.08)
    out[i] = (hp(rnd() * 2 - 1) * 0.75 + bp(rnd() * 2 - 1) * 0.5) * e * level
  }
  return out
}
function clank(level = 1) {
  const n = Math.round(1.1 * SR), out = new Float32Array(n)
  const hp = bq('hp', 2400, 0.8)
  const parts = [[318, 0.5, 0.42], [571, 0.34, 0.33], [937, 0.24, 0.24], [1481, 0.15, 0.16]]
  for (let i = 0; i < n; i++) {
    const t = i / SR
    let v = 0
    for (const [f, a, tau] of parts) v += Math.sin(2 * Math.PI * f * t) * a * Math.exp(-t / tau)
    out[i] = (v + hp(rnd() * 2 - 1) * Math.exp(-t / 0.012) * 1.2) * level
  }
  return out
}
// Gritty synth bass: two detuned saws + sub square through a driven resonant
// low-pass that closes over the note.
function bass(midi, dur, level = 1, { drive: dv = 3.4, open = 1500, close = 240 } = {}) {
  const f = mtof(midi), n = Math.round(dur * SR), out = new Float32Array(n)
  const filt = svf()
  let p1 = 0, p2 = 0, p3 = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    p1 = (p1 + f * 0.996 / SR) % 1
    p2 = (p2 + f * 1.005 / SR) % 1
    p3 = (p3 + f * 0.5 / SR) % 1
    let x = (p1 * 2 - 1) * 0.5 + (p2 * 2 - 1) * 0.5 + (p3 < 0.5 ? 0.55 : -0.55)
    x = drive(x, dv)
    const cut = close + (open - close) * Math.exp(-t / 0.085) + open * 0.22 * Math.max(0, 1 - t / 0.012)
    x = filt(x, cutoff(cut), 0.85)
    const rel = Math.min(1, (dur - t) / 0.035)
    const a = Math.min(1, t / 0.004) * rel * (0.72 + 0.28 * Math.exp(-t / 0.11))
    out[i] = drive(x * a, 1.25) * 0.5 * level
  }
  return out
}
function lead(midi, dur, level = 1, { open = 2600, close = 700, drive: dv = 4.5, bend = 0 } = {}) {
  const f = mtof(midi), n = Math.round(dur * SR), out = new Float32Array(n)
  const filt = svf()
  let p1 = 0, p2 = 0
  for (let i = 0; i < n; i++) {
    const t = i / SR
    const vib = 1 + 0.006 * Math.sin(2 * Math.PI * 5.5 * t) * Math.min(1, t / 0.25)
    const pitch = f * vib * (1 + bend * Math.max(0, 1 - t / 0.12))
    p1 = (p1 + pitch * 0.997 / SR) % 1
    p2 = (p2 + pitch * 1.004 / SR) % 1
    let x = drive((p1 * 2 - 1) + (p2 * 2 - 1), dv)
    const cut = close + (open - close) * Math.exp(-t / 0.3)
    x = filt(x, cutoff(cut), 0.62)
    const a = Math.min(1, t / 0.008) * Math.min(1, (dur - t) / 0.04) * (0.65 + 0.35 * Math.exp(-t / 0.2))
    out[i] = x * a * 0.42 * level
  }
  return out
}
// Karplus-Strong pluck for the breakdown.
function pluck(midi, dur, level = 1, bright = 0.52) {
  const f = mtof(midi), n = Math.round(dur * SR), out = new Float32Array(n)
  const M = Math.max(2, Math.round(SR / f - 0.5)), buf = new Float32Array(M)
  let mean = 0
  for (let i = 0; i < M; i++) { buf[i] = rnd() * 2 - 1; mean += buf[i] }
  mean /= M
  for (let i = 0; i < M; i++) buf[i] -= mean
  // Loop gain below one keeps the string decaying; `bright` blends the
  // one-sample low-pass that darkens each round trip.
  const g = 0.9962, s = 0.56 - 0.22 * bright
  let idx = 0
  for (let i = 0; i < n; i++) {
    const cur = buf[idx], nxt = buf[(idx + 1) % M]
    out[i] = cur * Math.min(1, i / 24) * Math.min(1, (n - i) / 900) * 0.6 * level
    buf[idx] = g * (cur * (1 - s) + nxt * s)
    idx = (idx + 1) % M
  }
  return out
}
function pad(midis, dur, level = 1, cut = 700) {
  const n = Math.round(dur * SR), out = new Float32Array(n)
  const filt = svf()
  const oscs = []
  for (const m of midis) for (const d of [0.996, 1, 1.0046]) oscs.push({ f: mtof(m) * d, p: rnd() })
  for (let i = 0; i < n; i++) {
    const t = i / SR
    let x = 0
    for (const o of oscs) { o.p = (o.p + o.f / SR) % 1; x += (o.p * 2 - 1) / oscs.length }
    const c = cut * (0.75 + 0.25 * Math.sin(2 * Math.PI * 0.11 * t))
    x = filt(x, cutoff(c), 0.8)
    const a = Math.min(1, t / 1.6) * Math.min(1, (dur - t) / 1.4)
    out[i] = x * a * 0.5 * level
  }
  return out
}
function riser(dur, level = 1, f0 = 260, f1 = 7200) {
  const n = Math.round(dur * SR), out = new Float32Array(n)
  let low = 0, band = 0
  for (let i = 0; i < n; i++) {
    const k = i / n, t = i / SR
    const f = f0 * (f1 / f0) ** (k * k)
    const g = Math.min(2 * Math.sin(Math.PI * f / SR), 1.2)
    low += g * band; const high = (rnd() * 2 - 1) - low - 0.55 * band; band += g * high
    const e = k ** 2.4
    out[i] = band * e * 0.5 * level
  }
  return out
}
function swoosh(dur, level = 1) {
  const n = Math.round(dur * SR), out = new Float32Array(n)
  let low = 0, band = 0
  for (let i = 0; i < n; i++) {
    const k = i / n, t = i / SR
    const f = 300 + 2400 * Math.sin(Math.PI * k) ** 2
    const g = Math.min(2 * Math.sin(Math.PI * f / SR), 1.2)
    low += g * band; const high = (rnd() * 2 - 1) - low - 0.5 * band; band += g * high
    out[i] = band * Math.sin(Math.PI * k) ** 1.6 * 0.5 * level
  }
  return out
}
function impact(level = 1) {
  const n = Math.round(3.6 * SR), out = new Float32Array(n)
  let ph = 0
  const filt = svf()
  for (let i = 0; i < n; i++) {
    const t = i / SR
    ph += 2 * Math.PI * (30 + 90 * Math.exp(-t / 0.16)) / SR
    const sub = Math.sin(ph) * Math.exp(-t / 0.85) * 1.15
    let br = 0
    for (const m of [26, 38, 45, 50]) br += Math.sin(2 * Math.PI * mtof(m) * t + Math.sin(t * 7) * 0.3)
    br = drive(br * 0.4, 5) * Math.exp(-t / 0.75)
    br = filt(br, cutoff(90 + 900 * Math.exp(-t / 0.5)), 0.8)
    const click = t < 0.02 ? (rnd() * 2 - 1) * (1 - t / 0.02) * 1.2 : 0
    out[i] = Math.tanh((sub + br * 0.75 + click) * 0.85) * level
  }
  return out
}
function whine(dur, level = 1) {
  const n = Math.round(dur * SR), out = new Float32Array(n)
  let ph = 0
  const bp = bq('bp', 1800, 2)
  for (let i = 0; i < n; i++) {
    const k = i / n, t = i / SR
    const f = 210 * (6.8) ** (k ** 1.6)
    ph += 2 * Math.PI * f / SR
    let x = Math.sin(ph) + 0.4 * Math.sin(ph * 2.01) + bp(rnd() * 2 - 1) * 0.5 * k
    out[i] = Math.tanh(x * 1.4) * k ** 2 * Math.min(1, (n - i) / 600) * 0.34 * level
  }
  return out
}

// ---------------------------------------------------------------- mixdown
const L = new Float32Array(N), R = new Float32Array(N)
function put(samples, t, gain = 1, pan = 0, send = 0.22) {
  const i0 = Math.round(t * SR)
  const gl = Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2 * gain
  const gr = Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2 * gain
  for (let i = 0; i < samples.length; i++) {
    const j = i0 + i
    if (j < 0 || j >= N) continue
    const v = samples[i]
    L[j] += v * gl
    R[j] += v * gr
  }
}

const K = kick(), S = snare(), H = hat(false), HO = hat(true), CP = clap(), CR = crash()
const T1 = tom(78), T2 = tom(104), IMM = impact()

// Note names used by the riffs (D minor / blues).
const NOTES = { D: 38, Eb: 39, E: 40, F: 41, G: 43, A: 45, Bb: 46, C: 48, D3: 50, Eb3: 51, F3: 53, G3: 55, A3: 57, C4: 60, D4: 62, Eb4: 63, F4: 65 }

// 16-step riff charts: [step, lengthInSteps, note, accent]
const RIFF_A = [
  [0, 2, 'D', 1], [3, 1, 'D', 0], [4, 2, 'F', 1], [7, 1, 'G', 0],
  [8, 2, 'D', 1], [10, 1, 'D', 0], [11, 1, 'Eb', 0], [12, 2, 'F', 1], [14, 2, 'D', 0],
]
const RIFF_A2 = [
  [0, 2, 'D', 1], [3, 1, 'D', 0], [4, 2, 'F', 1], [7, 1, 'G', 0],
  [8, 2, 'D', 1], [10, 1, 'A', 0], [11, 1, 'G', 0], [12, 2, 'F', 1], [14, 1, 'Eb', 1], [15, 1, 'D', 0],
]
const RIFF_B = [
  [0, 3, 'D', 1], [4, 2, 'D', 0], [6, 1, 'F', 0], [8, 2, 'G', 1], [10, 1, 'A', 0],
  [12, 2, 'F', 1], [14, 1, 'Eb', 0], [15, 1, 'D', 0],
]

function groove(barStart, riff, { drums = 1, kickPat = [0, 8, 11], openAt = 10, clapOn = false, drive = 3.4, bassLevel = 1 } = {}) {
  const t0 = barStart * BAR
  if (drums) {
    for (const s of kickPat) put(K, t0 + s * STEP, 0.92, 0)
    for (const s of [4, 12]) { put(S, t0 + s * STEP, 0.52, 0.05); if (clapOn) put(CP, t0 + s * STEP, 0.26, -0.1) }
    for (let s = 0; s < 16; s += 2) {
      if (s === openAt) put(HO, t0 + s * STEP, 0.15, 0.3)
      else put(H, t0 + s * STEP, s % 4 === 0 ? 0.17 : 0.11, 0.35)
    }
  }
  for (const [step, len, name, acc] of riff) {
    const midi = NOTES[name] + (acc ? 0 : 0)
    put(bass(midi, len * STEP * 0.92, bassLevel * (acc ? 1.0 : 0.78), { drive }), t0 + step * STEP, 0.62, 0, 0.1)
  }
}

// --- A. Cold open (bars 1-4: 0.0 - 10.0) -----------------------------------
put(pad([26, 33, 38, 45], 11.2, 0.5, 420), 0, 0.42, 0, 0)
{
  const filt = svf()
  let ph = 0
  const sub = new Float32Array(Math.round(11 * SR))
  for (let i = 0; i < sub.length; i++) {
    const t = i / SR
    ph += 2 * Math.PI * 36.7 / SR
    let x = Math.sin(ph) * 0.7 + Math.sin(ph * 2) * 0.2
    x = filt(x, 0.02, 0.9)
    sub[i] = x * Math.min(1, t / 2.2) * Math.min(1, (11 - t) / 1.6) * 0.5
  }
  put(sub, 0, 0.5, 0, 0)
}
for (const [t, lv, pan] of [[0.45, 0.3, -0.4], [2.1, 0.2, 0.5], [3.4, 0.28, -0.2], [4.9, 0.24, 0.3], [6.3, 0.3, 0.05]]) put(clank(lv), t, 0.7, pan, 0.5)
for (const [t, m, dur] of [[0.9, 'D', 2.2], [2.9, 'F', 1.8], [4.6, 'C', 2.0], [6.6, 'D', 2.0]]) {
  put(pluck(NOTES[m] - 12, dur, 0.9, 0.5), t, 0.5, (rnd() - 0.5) * 0.5, 0.5)
  put(bass(NOTES[m] - 12, dur, 0.5, { drive: 1.4, open: 420, close: 110 }), t, 0.32, 0, 0.2)
}
put(pad([62, 65, 69, 74], 4.2, 0.44, 1500), 5.6, 0.34, 0, 0.35)
put(riser(3.6, 0.42), 6.4, 0.5, 0, 0.3)
put(whine(1.6, 0.8), 8.35, 0.5, 0, 0.2)
put(swoosh(0.9, 0.8), 9.45, 0.4, 0, 0.1)

// --- B. Drop (bars 5-8: 10.0 - 20.0) ---------------------------------------
put(CR, 10.0, 0.34, 0, 0.3)
put(K, 10.0, 1.0, 0, 0)
groove(4, RIFF_A, { kickPat: [0, 8, 11] })
groove(5, RIFF_A2, { kickPat: [0, 8, 11], openAt: 10 })
groove(6, RIFF_A, { kickPat: [0, 8, 11, 14] })
groove(7, RIFF_A2, { kickPat: [0, 8, 11] })
{ // bar end fill
  for (let s = 12; s < 16; s++) put(S, 7 * BAR + s * STEP, 0.22 + (s - 12) * 0.1, 0.05)
  put(T1, 7 * BAR + 14 * STEP, 0.34, -0.3); put(T2, 7 * BAR + 15 * STEP, 0.36, 0.3)
}
put(lead(62, 0.3, 0.8, { bend: 0.1 }), 14.6875, 0.5, -0.25)
put(lead(65, 0.62, 0.8), 15.0, 0.5, -0.25)
put(lead(63, 0.3, 0.8), 15.625, 0.5, 0.25)

// --- C. Invasion groove (bars 9-16: 20.0 - 40.0) ---------------------------
put(CR, 20.0, 0.3, 0, 0.3)
groove(8, RIFF_B, { kickPat: [0, 6, 8, 14], openAt: 6 })
groove(9, RIFF_B, { kickPat: [0, 6, 8, 14], openAt: 6 })
groove(10, RIFF_A2, { kickPat: [0, 8, 11] })
groove(11, RIFF_A, { kickPat: [0, 8, 11, 14] })
for (const [s, m, l] of [[12, 69, 2], [14, 67, 1], [15, 65, 1]]) put(lead(m, l * STEP, 0.9), 10 * BAR + s * STEP, 0.55, -0.2)
for (const [s, m, l] of [[0, 65, 2], [2, 67, 1], [3, 69, 1], [6, 70, 2], [10, 69, 1], [11, 67, 1], [12, 65, 3]]) put(lead(m, l * STEP, 0.9), 11 * BAR + s * STEP, 0.55, 0.2)
{ // fill out of bar 12
  for (let s = 10; s < 16; s++) put(S, 11 * BAR + s * STEP, 0.18 + (s - 10) * 0.075, 0.05)
}
// Bar 13 (30.0): FLY. / FIGHT. / DESTROY. slams on beats 1-3, groove returns on beat 4.
put(CR, 12 * BAR, 0.4, 0, 0.35)
for (const [b, m] of [[0, 'D'], [1, 'F'], [2, 'Eb']]) {
  const t = 12 * BAR + b * BEAT
  put(K, t, 1.0, 0); put(S, t, 0.5, 0); put(CP, t, 0.3, -0.1)
  put(bass(NOTES[m], BEAT * 0.9, 1.15, { drive: 4.6, open: 1900, close: 300 }), t, 0.62, 0, 0.18)
  put(impact(0.4), t, 0.35, 0, 0.2)
}
for (const [step, len, name, acc] of RIFF_A) if (step >= 12) put(bass(NOTES[name], len * STEP * 0.92, 0.9), 12 * BAR + step * STEP, 0.62, 0, 0.1)
for (const s of [12, 14]) put(H, 12 * BAR + s * STEP, 0.14, 0.35)
put(K, 12 * BAR + 12 * STEP, 0.92, 0)
groove(13, RIFF_A2, { kickPat: [0, 8, 11], clapOn: true })
groove(14, RIFF_A, { kickPat: [0, 8, 11, 14], clapOn: true, openAt: 6 })
{ // bar 16 (37.5): drums build, bass pedal, snare roll into the breakdown
  const t0 = 15 * BAR
  for (const s of [0, 8, 11]) put(K, t0 + s * STEP, 0.9, 0)
  for (const s of [4, 12]) { put(S, t0 + s * STEP, 0.52, 0.05); put(CP, t0 + s * STEP, 0.26, -0.1) }
  put(bass(NOTES.D, BAR * 0.95, 0.95, { drive: 3.4 }), t0, 0.6, 0, 0.12)
  for (let s = 8; s < 16; s++) put(S, t0 + s * STEP, 0.14 + (s - 8) * 0.055, (s % 2 ? 0.2 : -0.2))
  put(T1, t0 + 14 * STEP, 0.36, -0.35); put(T2, t0 + 15 * STEP, 0.4, 0.35)
}
put(CR, 37.5, 0.3, 0.1, 0.3)

// --- D. Breakdown (bars 17-20: 40.0 - 50.0) --------------------------------
put(pad([26, 38, 45, 50, 57, 64], 10.4, 0.5, 620), 39.8, 0.38, 0, 0.3)
{
  const sub = new Float32Array(Math.round(10.2 * SR))
  for (let i = 0; i < sub.length; i++) {
    const t = i / SR
    const a = Math.min(1, t / 0.5) * Math.min(1, (10.2 - t) / 0.4)
    sub[i] = (Math.sin(2 * Math.PI * 36.7 * t) * 0.8 + Math.sin(2 * Math.PI * 73.4 * t) * 0.2) * a
  }
  put(sub, 39.9, 0.3, 0, 0)
}
for (const [bar, notes] of [
  [16, ['D4', 'A3', 'F3', 'D3']], [17, ['A3', 'D4', 'G3', 'E3']], [18, ['F3', 'A3', 'C4', 'D4']], [19, ['D4', 'A3', 'F3', 'A3']],
]) {
  const seq = notes === null ? [] : notes
  seq.forEach((nm, i) => {
    const t = bar * BAR + i * BEAT
    put(pluck(NOTES[nm] ?? 62, 1.9, 0.85, 0.56), t, 0.42, i % 2 ? 0.4 : -0.4, 0.55)
  })
}
for (const bar of [16, 17, 18]) {
  put(K, bar * BAR, 0.75, 0); put(K, bar * BAR + 8 * STEP, 0.55, 0)
  for (const s of [4, 12]) put(H, bar * BAR + s * STEP, 0.22, 0.3)
  put(bass(NOTES.D, BEAT * 1.8, 0.6, { drive: 1.6, open: 500, close: 120 }), bar * BAR, 0.4, 0, 0.2)
}
{ // bar 20 (47.5): the engine spins back up
  const t0 = 19 * BAR
  for (const s of [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15]) put(K, t0 + s * STEP, 0.4 + (s / 15) * 0.42, 0)
  for (let s = 0; s < 16; s += 2) put(H, t0 + s * STEP, 0.14 + (s / 15) * 0.12, 0.35)
  for (let s = 8; s < 16; s++) put(S, t0 + s * STEP, 0.12 + (s - 8) * 0.06, 0.05)
  put(bass(NOTES.D, BAR * 0.96, 1.0, { drive: 3.6 }), t0, 0.58, 0, 0.12)
  put(riser(2.5, 0.3), 47.5, 0.5, 0, 0.3)
  put(riser(1.25, 0.34, 500, 9000), 48.75, 0.5, 0, 0.3)
}

// --- E. Finale (bars 21-24: 50.0 - 60.0) -----------------------------------
put(CR, 20 * BAR, 0.4, -0.1, 0.35)
groove(20, RIFF_A, { kickPat: [0, 8, 11], clapOn: true, bassLevel: 1.08 })
groove(21, RIFF_A2, { kickPat: [0, 8, 11, 14], clapOn: true, openAt: 6, bassLevel: 1.08 })
groove(22, RIFF_B, { kickPat: [0, 6, 8, 14], clapOn: true, openAt: 6, bassLevel: 1.08 })
for (const [s, m, l] of [[0, 69, 2], [2, 70, 1], [3, 69, 1], [6, 65, 2], [8, 67, 1], [9, 69, 1], [10, 70, 2], [12, 72, 2], [14, 69, 2]]) put(lead(m, l * STEP, 1.0), 21 * BAR + s * STEP, 0.55, 0.22)
{ // bar 24 (57.5): riff, then a held breath before the title hit at 60.0
  const t0 = 23 * BAR
  for (const s of [0, 3, 8]) put(K, t0 + s * STEP, 0.95, 0)
  for (const s of [4, 12]) { put(S, t0 + s * STEP, 0.52, 0.05); put(CP, t0 + s * STEP, 0.26, -0.1) }
  for (let s = 0; s < 12; s += 2) put(s === 10 ? HO : H, t0 + s * STEP, s === 10 ? 0.15 : 0.14, 0.35)
  for (const [step, len, name] of [[0, 2, 'D'], [3, 1, 'D'], [4, 2, 'F'], [7, 1, 'G'], [8, 2, 'D'], [10, 1, 'A'], [11, 1, 'G']]) {
    put(bass(NOTES[name], len * STEP * 0.92, 1.05, { drive: 4 }), t0 + step * STEP, 0.62, 0, 0.12)
  }
  for (let s = 8; s < 16; s++) put(S, t0 + s * STEP, 0.1 + (s - 8) * 0.05, s % 2 ? 0.2 : -0.2)
  put(T1, t0 + 12 * STEP, 0.42, -0.35); put(T1, t0 + 13 * STEP, 0.5, -0.2); put(T2, t0 + 14 * STEP, 0.58, 0.2); put(T2, t0 + 15 * STEP, 0.62, 0.35)
  put(lead(NOTES.D3 + 12, 1.4, 0.8, { open: 2200, close: 500, bend: 0.06 }), t0 + 12 * STEP, 0.42, 0.1)
  put(riser(1.4, 0.55, 300, 8000), 58.6, 0.42, 0, 0.3)
}

// --- F. Title (60.0 - 65.0) ------------------------------------------------
put(IMM, 60.0, 0.95, 0, 0.45)
put(CR, 60.0, 0.4, 0.1, 0.5)
put(K, 60.0, 0.9, 0, 0)
put(bass(NOTES.D, 2.7, 1.0, { drive: 4.2, open: 1500, close: 180 }), 60.0, 0.55, 0, 0.3)
put(lead(NOTES.D3, 2.9, 0.85, { open: 2400, close: 420, bend: 0.05 }), 60.0, 0.5, -0.15)
put(lead(NOTES.A3, 2.9, 0.75, { open: 2100, close: 400 }), 60.0, 0.5, 0.2)
put(lead(NOTES.F4, 2.9, 0.7, { open: 2000, close: 380 }), 60.0, 0.42, 0.05)
put(pad([26, 38, 45, 50, 62], 4.4, 0.5, 900), 60.0, 0.34, 0, 0.4)
for (const [t, m] of [[62.5, 'D3'], [62.8125, 'A3'], [63.125, 'D4'], [63.4375, 'F4']]) put(pluck(NOTES[m], 2.4, 0.9, 0.52), t, 0.85, (rnd() - 0.5) * 0.6, 0.7)
put(pad([50, 57, 62], 3.6, 0.5, 800), 60.6, 0.3, 0, 0.5)
put(riser(1.2, 0.22, 900, 6000), 60.4, 0.4, 0, 0.5)

// ---------------------------------------------------------------- reverb
// Stereo feedback-delay network with damped feedback and a touch of width.
function reverb(inL, inR, { tape = 0.86, damp = 0.3 } = {}) {
  const dl = [1933, 2111, 2389, 2741, 3083, 3499, 3889, 4201]
  const outL = new Float32Array(N), outR = new Float32Array(N)
  const bufs = dl.map(l => new Float32Array(l))
  const idx = new Array(dl.length).fill(0), lp = new Float32Array(dl.length)
  for (let i = 0; i < N; i++) {
    let l = 0, r = 0
    for (let d = 0; d < dl.length; d++) {
      const b = bufs[d], j = idx[d]
      const y = b[j]
      lp[d] += (y - lp[d]) * (1 - damp)
      b[j] = (inL[i] + inR[i]) * 0.5 * (d % 2 ? 0.034 : -0.034) + lp[d] * tape * (d % 2 ? 0.997 : 0.996)
      idx[d] = (j + 1) % b.length
      if (d % 2 === 0) l += y; else r += y
    }
    outL[i] = l * 0.25 + inL[i]; outR[i] = r * 0.25 + inR[i]
  }
  return { outL, outR }
}
// Pre-mix reverb send: feed a copy of the dry mix through the network.
const WET = 0.34
const sendL = L.map(v => v * WET), sendR = R.map(v => v * WET)
const rv = reverb(sendL, sendR)
// High-pass the return so the low end stays punchy.
const hl = bq('hp', 180, 0.7), hr = bq('hp', 180, 0.7)
const mixL = new Float32Array(N), mixR = new Float32Array(N)
for (let i = 0; i < N; i++) {
  mixL[i] = L[i] * (1 - WET * 0.5) + hl(rv.outL[i])
  mixR[i] = R[i] * (1 - WET * 0.5) + hr(rv.outR[i])
}

// ---------------------------------------------------------------- master
// Pre-gain into the soft clipper sets the loudness; the tanh keeps the
// peaks round, then the result is trimmed to -1 dBFS.
let rawPeak = 0
for (let i = 0; i < N; i++) rawPeak = Math.max(rawPeak, Math.abs(mixL[i]), Math.abs(mixR[i]))
const PRE = 0.95 / rawPeak
let peak = 0
for (let i = 0; i < N; i++) {
  const t = i / SR
  let fade = 1
  if (t < 0.25) fade = t / 0.25
  if (t > 64.2) fade = Math.max(0, 1 - (t - 64.2) / 0.75)
  mixL[i] = drive(mixL[i] * PRE, 1.15) * fade
  mixR[i] = drive(mixR[i] * PRE, 1.15) * fade
  peak = Math.max(peak, Math.abs(mixL[i]), Math.abs(mixR[i]))
}
const norm = 0.89 / peak
mkdirSync(OUT, { recursive: true })
const wav = Buffer.alloc(44 + N * 4)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write('WAVE', 8)
wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22)
wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34)
wav.write('data', 36); wav.writeUInt32LE(N * 4, 40)
for (let i = 0; i < N; i++) {
  wav.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(mixL[i] * norm * 32767))), 44 + i * 4)
  wav.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(mixR[i] * norm * 32767))), 46 + i * 4)
}
const file = join(OUT, 'score.wav')
writeFileSync(file, wav)
console.log('wrote', file, (wav.length / 1e6).toFixed(1) + 'MB', 'peak', peak.toFixed(2))
