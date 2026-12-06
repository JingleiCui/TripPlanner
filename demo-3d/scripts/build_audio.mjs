import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;
const DURATION = 58.0; // Exact 116 beats (29 bars) at 120.0 BPM
const TOTAL_FRAMES = Math.floor(SR * DURATION);
const SFX_DIR = '/Users/cuijinglei/.gemini/config/skills/video-shotcraft/template/public/audio';
const OUT_DIR = path.resolve('/Users/cuijinglei/PycharmProjects/trip-planner/demo-3d/public/assets/audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Measured peak onset offsets (in seconds) per sound-design.md §4.6
const PEAK_OFFSET = {
  'click-camera.mp3': 0.19,
  'impact-cine.mp3': 0.55,
  'pop.mp3': 0.03,
  'riser-cine.mp3': 1.02,
  'sparkle.mp3': 1.47,
  'swoosh-quick.mp3': 0.33,
  'transition-snap.mp3': 0.11,
  'transition-soft.mp3': 0.45,
  'whoosh-big.mp3': 0.71,
  'whoosh-fast.mp3': 0.72,
};

function loadSfxStereo(filename) {
  const filePath = path.join(SFX_DIR, filename);
  const buf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}

const sfxCache = {};
for (const name of Object.keys(PEAK_OFFSET)) {
  sfxCache[name] = loadSfxStereo(name);
}

const bgmBuf = new Float32Array(TOTAL_FRAMES * 2);
const sfxBuf = new Float32Array(TOTAL_FRAMES * 2);
const duckEnv = new Float32Array(TOTAL_FRAMES).fill(1.0);
const cueLog = [];

function triggerDuck(timeSec, depth = 0.45, holdSec = 0.22, releaseSec = 0.55) {
  const start = Math.max(0, Math.floor((timeSec - 0.035) * SR));
  const attackEnd = Math.min(TOTAL_FRAMES, Math.floor(timeSec * SR));
  const holdEnd = Math.min(TOTAL_FRAMES, Math.floor((timeSec + holdSec) * SR));
  const relEnd = Math.min(TOTAL_FRAMES, Math.floor((timeSec + holdSec + releaseSec) * SR));

  for (let i = start; i < attackEnd; i++) {
    const u = (i - start) / Math.max(1, attackEnd - start);
    duckEnv[i] = Math.min(duckEnv[i], 1.0 - (1.0 - depth) * u);
  }
  for (let i = attackEnd; i < holdEnd; i++) {
    duckEnv[i] = Math.min(duckEnv[i], depth);
  }
  for (let i = holdEnd; i < relEnd; i++) {
    const u = (i - holdEnd) / Math.max(1, relEnd - holdEnd);
    const val = depth + (1.0 - depth) * (1 - Math.pow(1 - u, 2));
    duckEnv[i] = Math.min(duckEnv[i], val);
  }
}

function placeSfx(name, targetPeakSec, gain = 0.5, maxDurSec = null, pan = 0.0, duck = false, note = '') {
  const clip = sfxCache[name];
  if (!clip) return;
  const offset = PEAK_OFFSET[name] ?? 0;
  const startSec = targetPeakSec - offset;
  const startFrame = Math.round(startSec * SR);
  const clipFrames = Math.min(
    clip.length / 2,
    maxDurSec ? Math.floor(maxDurSec * SR) : clip.length / 2
  );
  const panL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = gain * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let f = 0; f < clipFrames; f++) {
    const dst = startFrame + f;
    if (dst < 0 || dst >= TOTAL_FRAMES) continue;
    let env = 1.0;
    if (maxDurSec && clipFrames - f < SR * 0.04) {
      env = (clipFrames - f) / (SR * 0.04);
    }
    sfxBuf[dst * 2] += clip[f * 2] * panL * env;
    sfxBuf[dst * 2 + 1] += clip[f * 2 + 1] * panR * env;
  }
  if (duck) triggerDuck(targetPeakSec, 0.38, 0.20, 0.52);
  cueLog.push({ targetPeakSec: Number(targetPeakSec.toFixed(3)), src: name, gain, pan: Number(pan.toFixed(2)), note });
}

// Crystalline harmonic glass chime for precise pitch escalations
function placeCrystalChime(timeSec, freqHz, gain = 0.14, durSec = 0.55, pan = 0.0) {
  const start = Math.floor(timeSec * SR);
  const frames = Math.floor(durSec * SR);
  const panL = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < frames; i++) {
    const dst = start + i;
    if (dst < 0 || dst >= TOTAL_FRAMES) continue;
    const t = i / SR;
    const attack = Math.min(1, t / 0.005);
    const decay = Math.exp(-t * 7.8);
    const sig =
      (Math.sin(2 * Math.PI * freqHz * t) * 0.72 +
        Math.sin(2 * Math.PI * freqHz * 2.0 * t) * 0.22 +
        Math.sin(2 * Math.PI * freqHz * 3.005 * t) * 0.06) *
      attack *
      decay;
    sfxBuf[dst * 2] += sig * panL;
    sfxBuf[dst * 2 + 1] += sig * panR;
  }
}

// Silky stereo shimmer sweep (for Act 03 Orb gliding across "Trip Planner" & Act 05 EXIF scan!)
function placeSilkySweep(startSec, durSec, fStart, fEnd, gain = 0.11) {
  const start = Math.floor(startSec * SR);
  const frames = Math.floor(durSec * SR);
  let phase = 0;
  for (let i = 0; i < frames; i++) {
    const dst = start + i;
    if (dst < 0 || dst >= TOTAL_FRAMES) continue;
    const u = i / frames;
    const env = Math.sin(u * Math.PI);
    const hz = fStart + (fEnd - fStart) * (u * u * (3 - 2 * u));
    phase += (2 * Math.PI * hz) / SR;
    const pan = -0.45 + 0.90 * u;
    const panL = Math.cos(((pan + 1) * Math.PI) / 4);
    const panR = Math.sin(((pan + 1) * Math.PI) / 4);
    const sig = (Math.sin(phase) * 0.65 + Math.sin(phase * 1.5) * 0.35) * env * gain;
    sfxBuf[dst * 2] += sig * panL;
    sfxBuf[dst * 2 + 1] += sig * panR;
  }
}

// Low tension halt sub-drop pulse (for Act 06 20-year laser split & Act 08 HALT Hexagon impact!)
function placeAlertStopPulse(timeSec, gain = 0.28, duckDepth = 0.25) {
  const start = Math.floor(timeSec * SR);
  const frames = Math.floor(0.52 * SR);
  for (let i = 0; i < frames; i++) {
    const dst = start + i;
    if (dst < 0 || dst >= TOTAL_FRAMES) continue;
    const t = i / SR;
    const phase = 2 * Math.PI * (54 * t + (135 / 10) * (1 - Math.exp(-10 * t)));
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 6.2);
    const sig = Math.tanh(Math.sin(phase) * 1.75) * env * gain;
    sfxBuf[dst * 2] += sig;
    sfxBuf[dst * 2 + 1] += sig;
  }
  triggerDuck(timeSec, duckDepth, 0.24, 0.50);
}

// =============================================================================
// 1. PIN ALL VISUAL ACTION SFX TO EXACT 58.0s CHOREOGRAPHY TIMESTAMPS
// =============================================================================

// Act 01 (0.0 – 4.5s): NAS Awaken + Bay 01 Pop at 0.95s + 5 Polaroids Fan Out
placeSfx('transition-soft.mp3', 0.35, 0.28, null, 0.25, false, 'Orb enters studio');
placeSfx('click-camera.mp3', 0.95, 0.68, null, -0.18, true, 'Bay 01 pops open');
[1.22, 1.32, 1.42, 1.52, 1.62].forEach((ts, idx) => {
  placeSfx('pop.mp3', ts, 0.24 - idx * 0.018, 0.22, -0.34 + idx * 0.17, false, `Polaroid ${idx + 1}`);
});

// Act 02 (4.5 – 9.2s): C∞ 5-Sheet Wave (5.05..7.25s) + Portal Zoom-Through into 9.20s Drop!
placeSfx('whoosh-fast.mp3', 4.72, 0.40, null, 0.20, false, 'NAS rotates & sheets deal');
const sheetNotes = [739.99, 880.0, 987.77, 1108.73, 1479.98]; // F#5, A5, B5, C#6, F#6!
[5.05, 5.60, 6.15, 6.70, 7.25].forEach((ts, idx) => {
  const pan = -0.38 + idx * 0.19;
  placeSfx('pop.mp3', ts, 0.20, 0.20, pan, false, `Sheet 0${idx + 1} crest`);
  placeCrystalChime(ts, sheetNotes[idx], 0.13, 0.58, pan);
});
placeSfx('riser-cine.mp3', 9.16, 0.38, 2.0, 0.0, false, 'Portal zoom-through riser');
placeSfx('whoosh-big.mp3', 9.08, 0.44, null, 0.0, false, 'Portal rush');

// Act 03 (9.2 – 13.8s): THE DROP (9.20s) + Orb sweeps "Trip Planner" (9.58–10.38s) + 5 Calm Chips!
placeSfx('impact-cine.mp3', 9.20, 0.60, null, 0.0, true, 'Portal punch-out Brand Slam');
placeCrystalChime(9.20, 739.99, 0.16, 1.3, -0.15);
placeCrystalChime(9.22, 1108.73, 0.13, 1.3, 0.15);
// Orb sweeps directly across "Trip Planner" wordmark!
placeSfx('transition-soft.mp3', 9.95, 0.32, null, 0.0, false, 'Orb sweeps Trip Planner');
placeSilkySweep(9.56, 0.84, 554.37, 1108.73, 0.095);
// 5 Minimal Input Chips light up calmly every 0.45s (10.90 -> 12.70s)
const chipNotes = [659.25, 739.99, 880.0, 987.77, 1108.73];
[10.90, 11.35, 11.80, 12.25, 12.70].forEach((ts, idx) => {
  const pan = -0.36 + idx * 0.18;
  placeSfx('pop.mp3', ts, 0.22 - idx * 0.012, 0.22, pan, false, `Chip 0${idx + 1}`);
  placeCrystalChime(ts, chipNotes[idx], 0.10, 0.42, pan);
});

// Act 04 (13.8 – 21.0s): Station 01 · 3-Tier Optical Router Matrix
placeSfx('swoosh-quick.mp3', 13.85, 0.35, null, -0.15, false, 'Station 01 intro');
placeSfx('transition-soft.mp3', 15.10, 0.30, null, -0.1, false, 'Router dolly-in');
placeSfx('transition-snap.mp3', 16.35, 0.46, null, 0.05, false, 'Route 01 Trigger lock');
placeCrystalChime(16.35, 880.0, 0.13, 0.50, 0.20);
placeSfx('click-camera.mp3', 18.00, 0.50, null, 0.05, false, 'Route 02 Confirm lock');
placeCrystalChime(18.00, 739.99, 0.12, 0.48, 0.20);
placeSfx('swoosh-quick.mp3', 19.65, 0.32, null, 0.10, false, 'Route 03 Bypass pass');
placeSfx('pop.mp3', 19.65, 0.20, 0.20, 0.25, false, 'Route 03 check');

// Act 05 (21.0 – 30.0s): Station 02 · Uliya Multi-Agent Workbench
placeSfx('swoosh-quick.mp3', 21.05, 0.35, null, -0.15, false, 'Station 02 intro');
placeSilkySweep(22.40, 0.85, 440.0, 880.0, 0.08);
placeSfx('click-camera.mp3', 23.25, 0.52, null, -0.18, false, 'photo-agent 8-pick-2 lift');
placeCrystalChime(23.25, 987.77, 0.12, 0.50, -0.12);
placeSfx('click-camera.mp3', 25.80, 0.58, null, -0.08, false, 'file-agent confirm click');
placeSfx('pop.mp3', 25.90, 0.24, 0.20, 0.28, false, 'file-agent check');
placeSfx('transition-snap.mp3', 27.85, 0.50, null, -0.18, true, 'document-agent 6-Bay shield lock');
placeSfx('sparkle.mp3', 28.05, 0.28, 1.9, -0.10, false, 'Shield shimmer');

// Act 06 (30.0 – 37.0s): Station 03 · 20-Year Date Conflict + Crimson Laser Strike at 32.92s!
placeSfx('swoosh-quick.mp3', 30.05, 0.35, null, -0.15, false, 'Station 03 intro');
placeSfx('pop.mp3', 31.55, 0.22, 0.20, -0.28, false, 'Loupe 2011 EXIF');
placeSfx('pop.mp3', 32.45, 0.22, 0.20, -0.05, false, 'Loupe 1991 Doc');
placeAlertStopPulse(32.92, 0.32, 0.30);
placeSfx('transition-snap.mp3', 32.92, 0.56, null, -0.15, false, 'Crimson Laser Strike');
placeSfx('pop.mp3', 34.20, 0.22, 0.20, 0.28, false, 'Guardrail Check 3');

// Act 07 (37.0 – 44.8s): Station 04 · Controlled Variable A/B Light-Ruler 3D Flip!
placeSfx('swoosh-quick.mp3', 37.05, 0.35, null, -0.15, false, 'Station 04 intro');
placeSfx('riser-cine.mp3', 40.55, 0.28, 1.6, 0.0, false, 'Light-ruler buildup');
placeSfx('whoosh-big.mp3', 40.90, 0.44, null, 0.0, false, 'Light-ruler sweep');
placeSfx('transition-snap.mp3', 40.70, 0.58, null, -0.26, true, 'Left card flip');
placeSfx('transition-snap.mp3', 41.10, 0.58, null, 0.26, true, 'Right card flip');
placeCrystalChime(41.15, 880.0, 0.14, 0.75, 0.20);

// Act 08 (44.8 – 54.6s): Orb-Guided 4-Module Assembly + Crimson HALT Shield Impact at 51.35s!
placeSfx('swoosh-quick.mp3', 44.85, 0.35, null, -0.15, false, 'Act 08 intro');
const bpNotes = [659.25, 739.99, 880.0, 1108.73];
[46.35, 47.10, 47.85, 48.65].forEach((ts, idx) => {
  const pan = -0.25 + idx * 0.12;
  placeSfx(idx % 2 === 0 ? 'transition-snap.mp3' : 'pop.mp3', ts, 0.32 - idx * 0.015, 0.26, pan, false, `Module ${idx + 1} snap`);
  placeCrystalChime(ts, bpNotes[idx], 0.10, 0.45, pan);
});
// 51.35s: Heavy Crimson Probe impact into HALT Hexagon Shield!
placeAlertStopPulse(51.35, 0.36, 0.18);
placeSfx('impact-cine.mp3', 51.35, 0.48, null, -0.22, false, 'HALT Shield impact');
placeSfx('click-camera.mp3', 51.35, 0.45, null, -0.22, false, 'HALT breaker trip');
placeCrystalChime(53.25, 880.0, 0.11, 0.55, -0.05); // Safe green verification beside locked folders

// Act 09 (54.6 – 58.0s): Finale — Bay 01 Flush Click (55.35s) + STATIC-PASS Lock (55.90s)!
placeSfx('riser-cine.mp3', 55.85, 0.32, 1.6, 0.0, false, 'Finale dock riser');
placeSfx('click-camera.mp3', 55.35, 0.62, null, -0.15, false, 'Bay 01 clicks flush closed');
placeSfx('impact-cine.mp3', 55.90, 0.52, null, 0.10, true, 'STATIC-PASS lock');
placeSfx('sparkle.mp3', 56.05, 0.40, 2.2, 0.12, false, 'STATIC-PASS ring bloom');
placeCrystalChime(55.90, 739.99, 0.15, 1.9, -0.15);
placeCrystalChime(55.94, 1108.73, 0.13, 1.9, 0.18);

// =============================================================================
// 2. SYNTHESIZE MODERN 120.0 BPM TECH-MINIMAL ELECTRONIC BGM (F#m9 -> Dmaj9 -> Bm9 -> C#7sus4)
// =============================================================================
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// 4-bar loop (2.0s per bar = 8.0s per progression cycle)
const BASS_NOTES = [42, 38, 35, 37]; // F#2, D2, B1, C#2
const ARP_PATTERNS = [
  [66, 69, 73, 76, 80, 76, 73, 69, 66, 73, 76, 81, 76, 73, 69, 66], // F#m9 (16th notes!)
  [62, 66, 69, 73, 76, 73, 69, 66, 62, 69, 73, 78, 73, 69, 66, 62], // Dmaj9
  [59, 62, 66, 69, 73, 69, 66, 62, 59, 66, 69, 74, 69, 66, 62, 59], // Bm9
  [61, 66, 68, 73, 76, 73, 68, 66, 61, 68, 73, 78, 73, 68, 66, 61], // C#7sus4
];
const HAT_ACCENTS = [0.20, 0.45, 0.95, 0.40, 0.25, 0.50, 0.95, 0.55];

let rngState = 24681357;
function nextNoise() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 2147483648 - 1.0;
}

function bgmEnergyAt(sec) {
  if (sec < 1.2) return 0.22 + 0.30 * (sec / 1.2);
  if (sec < 4.5) return 0.52;
  if (sec < 8.4) return 0.65 + 0.22 * ((sec - 4.5) / 3.9);
  // Pre-drop 0.8s breathable tension vacuum (8.4s -> 9.2s) so 9.20s Brand Drop hits super clean!
  if (sec < 9.20) return 0.35 * (1 - 0.55 * ((sec - 8.4) / 0.8));
  if (sec < 13.8) return 0.88;
  if (sec < 37.0) return 0.82;
  if (sec < 44.8) return 0.96; // Peak groove during A/B Light-Ruler Flip!
  if (sec < 55.9) return 0.80;
  if (sec < 57.95) return 0.68 * Math.pow(Math.max(0, 1 - (sec - 55.9) / 2.05), 1.5);
  return 0.0;
}

let lpL = 0;
let lpR = 0;
let bpClap = 0;

for (let i = 0; i < TOTAL_FRAMES; i++) {
  const sec = i / SR;
  const energy = bgmEnergyAt(sec);
  if (energy <= 0.0001) continue;

  const barIdx = Math.floor(sec / 2.0);
  const chordIdx = barIdx % 4;
  const inMainGroove = sec >= 9.20 && sec < 55.5;
  const inIntroPulse = sec >= 1.0 && sec < 8.4;

  const beatFrac = (sec % 0.5) / 0.5;
  const sixteenthIdx = Math.floor((sec % 2.0) / 0.125); // 0..15
  const sixteenthTime = sec % 0.125;

  let sigL = 0;
  let sigR = 0;

  // A. Warm Sub-Bass + Upper Harmonic with Crisp Sidechain Pump
  const bassHz = midiToHz(BASS_NOTES[chordIdx]);
  const sidechain = inMainGroove ? 0.24 + 0.76 * Math.min(1, beatFrac * 2.6) : 0.84;
  const sub =
    (Math.sin(2 * Math.PI * bassHz * sec) * 0.76 +
      Math.tanh(Math.sin(2 * Math.PI * bassHz * 2 * sec) * 1.4) * 0.24) *
    0.22 *
    sidechain *
    energy;
  sigL += sub;
  sigR += sub;

  // B. Tight Analog Electronic Kick (0.500s quarter-note grid)
  if (inMainGroove || (inIntroPulse && sec >= 4.5)) {
    const kt = sec % 0.5;
    if (kt < 0.17) {
      const kPhase = 2 * Math.PI * (48 * kt + (128 / 46) * (1 - Math.exp(-46 * kt)));
      const kEnv = Math.exp(-kt * 20);
      const clickTrans = kt < 0.008 ? Math.sin(2 * Math.PI * 1650 * kt) * Math.exp(-kt * 350) * 0.18 : 0;
      const kickGain = inMainGroove ? 0.36 : 0.18;
      const kick = (Math.sin(kPhase) * kEnv + clickTrans) * kickGain * energy;
      sigL += kick;
      sigR += kick;
    }
  }

  // C. Crisp Backbeat Rim-Clap (at 0.50s and 1.50s of each 2.0s bar) + 16th Stereo Hi-Hat Groove
  if (inMainGroove) {
    const barPos = sec % 2.0;
    const clapT = barPos >= 1.5 ? barPos - 1.5 : barPos >= 0.5 && barPos < 1.0 ? barPos - 0.5 : -1;
    if (clapT >= 0 && clapT < 0.095) {
      const multiBurst = clapT < 0.018 ? 0.85 : Math.exp(-(clapT - 0.018) * 42);
      const rawClap = nextNoise() * multiBurst * 0.11 * energy;
      bpClap += 0.38 * (rawClap - bpClap);
      const hpClap = rawClap - bpClap;
      const bodyTone = Math.sin(2 * Math.PI * 920 * clapT) * Math.exp(-clapT * 95) * 0.05 * energy;
      sigL += (hpClap + bodyTone) * 1.06;
      sigR += (hpClap * 0.94 + bodyTone) * 1.06;
    }

    // 16th-note brushed precision shaker/hi-hat
    if (sixteenthTime < 0.042) {
      const accent = HAT_ACCENTS[sixteenthIdx % 8];
      const hEnv = Math.exp(-sixteenthTime * 95) * 0.042 * accent * energy;
      const n = nextNoise() * hEnv;
      const pan = sixteenthIdx % 2 === 0 ? 1.15 : 0.85;
      sigL += n * pan;
      sigR += n * (2.0 - pan);
    }
  }

  // D. Stereo Filtered Synth Pluck Arpeggio (16th-note modern tech pattern)
  if (sec < 56.2) {
    const arpMidi = ARP_PATTERNS[chordIdx][sixteenthIdx];
    const arpHz = midiToHz(arpMidi);
    const pAttack = Math.min(1, sixteenthTime / 0.003);
    const pDecay = Math.exp(-sixteenthTime * 16.5);
    const vel = sixteenthIdx % 4 === 0 ? 1.0 : sixteenthIdx % 2 === 0 ? 0.72 : 0.48;
    const rawPluck =
      (Math.sin(2 * Math.PI * arpHz * sixteenthTime) * 0.62 +
        Math.sin(2 * Math.PI * arpHz * 2.0 * sixteenthTime) * 0.28 +
        Math.sin(2 * Math.PI * arpHz * 3.0 * sixteenthTime) * 0.10) *
      pAttack *
      pDecay *
      vel *
      0.135 *
      energy;

    const panShift = (sixteenthIdx % 2 === 0 ? -1 : 1) * 0.26;
    const cutoff = 0.18 + 0.30 * energy;
    lpL += cutoff * (rawPluck * (1 - panShift) - lpL);
    lpR += cutoff * (rawPluck * (1 + panShift) - lpR);
    sigL += lpL;
    sigR += lpR;
  }

  // E. Warm Stereo Silk Pad in Intro (0–5s) & Finale (54.4–58.0s: F#m9 / Dmaj9 warm resolution)
  if (sec < 5.2 || sec >= 54.4) {
    let padEnv = 0;
    if (sec < 5.2) {
      padEnv = Math.min(1, sec / 0.9) * Math.max(0, 1 - Math.max(0, sec - 3.6) / 1.6) * 0.036;
    } else {
      const padIn = Math.min(1, (sec - 54.4) / 1.1);
      const padOut = Math.pow(Math.max(0, 1 - Math.max(0, sec - 56.0) / 1.98), 1.4);
      padEnv = padIn * padOut * 0.048;
    }
    const padNotes = [54, 57, 61, 64, 68]; // F#3, A3, C#4, E4, G#4 (F#m9)
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < padNotes.length; k++) {
      const hz = midiToHz(padNotes[k]);
      padL += Math.sin(2 * Math.PI * (hz - 0.16) * sec);
      padR += Math.sin(2 * Math.PI * (hz + 0.16) * sec);
    }
    sigL += padL * padEnv;
    sigR += padR * padEnv;
  }

  bgmBuf[i * 2] += sigL;
  bgmBuf[i * 2 + 1] += sigR;
}

// Dotted-eighth (0.375s) stereo ping-pong delay on BGM for spacious studio depth
const delayFrames = Math.floor(0.375 * SR);
for (let i = delayFrames; i < TOTAL_FRAMES; i++) {
  const prevL = bgmBuf[(i - delayFrames) * 2];
  const prevR = bgmBuf[(i - delayFrames) * 2 + 1];
  bgmBuf[i * 2] += prevR * 0.20;
  bgmBuf[i * 2 + 1] += prevL * 0.20;
}

// =============================================================================
// 3. MASTER & ENCODE BOTH VERSIONS + MANIFEST
// =============================================================================
function encodeMp3(outName, includeBgm) {
  const outBuf = new Float32Array(TOTAL_FRAMES * 2);
  let peak = 0;
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    const d = duckEnv[i];
    const bL = includeBgm ? bgmBuf[i * 2] * d * 0.80 : 0;
    const bR = includeBgm ? bgmBuf[i * 2 + 1] * d * 0.80 : 0;
    const l = Math.tanh((bL + sfxBuf[i * 2]) * 1.38) * 0.94;
    const r = Math.tanh((bR + sfxBuf[i * 2 + 1]) * 1.38) * 0.94;
    outBuf[i * 2] = l;
    outBuf[i * 2 + 1] = r;
    const m = Math.max(Math.abs(l), Math.abs(r));
    if (m > peak) peak = m;
  }

  const outPath = path.join(OUT_DIR, outName);
  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-f',
      'f32le',
      '-ac',
      '2',
      '-ar',
      String(SR),
      '-i',
      'pipe:0',
      '-c:a',
      'libmp3lame',
      '-b:a',
      '192k',
      outPath,
    ],
    {
      input: Buffer.from(outBuf.buffer),
      maxBuffer: 32 * 1024 * 1024,
    }
  );
  if (res.status !== 0) {
    throw new Error(`ffmpeg failed for ${outName}: ${res.stderr?.toString()}`);
  }
  const stat = fs.statSync(outPath);
  console.log(`Wrote ${outName} (${(stat.size / 1024).toFixed(0)} KB, peak=${peak.toFixed(3)})`);
}

encodeMp3('promo-full.mp3', true);
encodeMp3('promo-sfx-only.mp3', false);

fs.writeFileSync(
  path.join(OUT_DIR, 'audio-manifest.json'),
  JSON.stringify(
    {
      bpm: 120.0,
      durationSec: DURATION,
      sampleRate: SR,
      tracks: {
        full: '/assets/audio/promo-full.mp3',
        sfxOnly: '/assets/audio/promo-sfx-only.mp3',
      },
      peakOffsetsSec: PEAK_OFFSET,
      cues: cueLog,
    },
    null,
    2
  )
);
console.log(`Wrote audio-manifest.json with ${cueLog.length} sample-accurate SFX cues.`);
