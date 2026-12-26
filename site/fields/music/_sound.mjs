// Sound for the Music pages. Nothing sounds until the reader presses the button, and what sounds is what the drawing shows:
// the same notes, the same ratio, the same beat, from the same numbers, while the page scrolls and while a grip is pulled.
//
//   audioLabel: "Hear both strings",
//   audio(ac, out) {
//     const v = voices(ac, out, 2), pick = plucks(ac, out), on = steps(ac);
//     return {
//       update(s, env) {                      // called at every frame while the sound is on
//         v.set(0, 220, 1); v.set(1, 220 * s.ratio, s.two);     // tones that hold and glide
//         on("a", s.rate * clock(ac, env), s.rate, (when) => pick(220, { when }));   // something that happens again and again
//       },
//       stop() { v.stop(); },
//     };
//   }
//
// node site/listen.mjs music/<page> says what can be heard at each step, for a builder who has no ears.
import { clamp, mod } from "../../engine/math.mjs";

/** The note k semitones above A4 (440 Hz). note(-9) is middle C. */
export const note = (k) => 440 * 2 ** (k / 12);
/** Seconds that run with the drawing. With reduced motion the drawing stands still, and the sound keeps its own time. */
export const clock = (ac, env) => (env.still ? ac.currentTime : env.t ?? ac.currentTime);

// How strong each overtone is, from the first up. "pure" is a tuning fork, "soft" a flute, "string" a bowed string, "reed" a clarinet (odd ones only).
const TONES = { pure: [1], soft: [1, 0.28, 0.1, 0.04], string: [1, 0.55, 0.36, 0.24, 0.17, 0.12, 0.09, 0.07, 0.05, 0.04], reed: [1, 0.02, 0.5, 0.02, 0.26, 0.02, 0.14, 0.02, 0.07], brass: [0.7, 1, 0.8, 0.6, 0.42, 0.3, 0.2, 0.13, 0.08] };

/** n tones that hold. set(i, hz, loud) moves tone i there without a click; loud runs from 0 to 1. kind: a name from TONES or your own list of overtones. */
export function voices(ac, out, n = 2, kind = "soft") {
  const wave = (list) => { const top = list.reduce((a, b) => a + b, 0), im = new Float32Array(list.length + 1); list.forEach((a, i) => (im[i + 1] = a / top)); return ac.createPeriodicWave(new Float32Array(im.length), im, { disableNormalization: true }); };
  const W = wave(TONES[kind] ?? kind), all = Array.from({ length: n }, () => { const o = ac.createOscillator(), g = ac.createGain(); o.setPeriodicWave(W); o.frequency.value = 220; g.gain.value = 0; o.connect(g).connect(out); o.start(); return { o, g, hz: 0 }; });
  return {
    set(i, hz, loud = 1) { const v = all[i], now = ac.currentTime; if (!v || !(hz > 0)) return; if (!v.hz) v.o.frequency.setValueAtTime(hz, now); else if (hz !== v.hz) v.o.frequency.setTargetAtTime(hz, now, 0.018); v.hz = hz; v.g.gain.setTargetAtTime(clamp(loud) * (0.5 / Math.sqrt(n)), now, 0.03); },
    /** Overtones can change too: shape(i, [1, 0.5, 0, …]). */
    shape(i, list) { const v = all[i], id = list.map((a) => a.toFixed(2)).join(); if (v && v.id !== id) { v.id = id; v.o.setPeriodicWave(wave(list.some((a) => a > 0) ? list : [1e-6])); } },
    stop() { for (const v of all) v.o.stop(); },
  };
}

/** A plucked string. pick(hz, { when, loud, long }) lets go of it once. long: seconds until it has nearly died away. */
export function plucks(ac, out) {
  const made = new Map();
  const string = (hz, long) => { // the shape of a string pulled aside at a fifth of its length, with a little of the finger's scratch, goes around a loop and is smoothed a little on every trip (after Karplus and Strong, 1983)
    const R = ac.sampleRate, N = Math.max(2, Math.round(R / hz)), len = Math.floor(R * long), buf = ac.createBuffer(1, len, R), d = buf.getChannelData(0), keep = 0.001 ** (1 / (hz * long)); let q = 11, last = 0, soft = 0; const dull = clamp(1 - hz / 900, 0.35, 0.88); // a thumb on a low string wakes few of the high overtones
    for (let i = 0; i < N; i++) { q = (q * 16807) % 2147483647; last = last * dull + (q / 1073741823.5 - 1) * (1 - dull); soft = soft * dull + last * (1 - dull); const x = i / N; d[i] = (x < 0.2 ? x / 0.2 : (1 - x) / 0.8) + 0.5 * soft; }
    const mean = d.slice(0, N).reduce((a, b) => a + b, 0) / N; for (let i = 0; i < N; i++) d[i] -= mean;
    for (let i = N; i < len; i++) d[i] = keep * (0.5 * d[i - N] + 0.5 * d[Math.max(0, i - N - 1)]);
    let top = 0; for (let i = 0; i < N * 4 && i < len; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] *= (0.8 / (top || 1)) * Math.min(1, i / 40) * Math.min(1, (len - i) / 400); return { buf, true: R / (N + 0.5) };
  };
  return (hz, { when = ac.currentTime, loud = 1, long = 5 } = {}) => {
    const id = hz.toFixed(1) + "/" + long; if (!made.has(id)) made.set(id, string(hz, long)); const { buf, true: real } = made.get(id), b = ac.createBufferSource(), g = ac.createGain();
    b.buffer = buf; b.playbackRate.value = hz / real; g.gain.value = clamp(loud) * 0.8; b.connect(g).connect(out); b.start(Math.max(when, ac.currentTime));
  };
}

/** A short dry sound: a stick on wood. tap({ hz, when, loud, soft }) hz: 300 is a low block, 1600 a high one. soft: 0 a stick, 1 a felt mallet. */
export function taps(ac, out) {
  const R = ac.sampleRate, len = Math.floor(R * 0.02), noise = ac.createBuffer(1, len, R), d = noise.getChannelData(0); let q = 3; for (let i = 0; i < len; i++) { q = (q * 16807) % 2147483647; d[i] = (q / 1073741823.5 - 1) * Math.exp(-i / (R * 0.003)); }
  return ({ hz = 800, when = ac.currentTime, loud = 1, soft = 0 } = {}) => {
    const at = Math.max(when, ac.currentTime), o = ac.createOscillator(), g = ac.createGain(), fall = 0.05 + 0.12 * soft; o.frequency.setValueAtTime(hz * 1.08, at); o.frequency.exponentialRampToValueAtTime(hz, at + 0.02);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(clamp(loud) * 0.8, at + 0.001 + 0.006 * soft); g.gain.exponentialRampToValueAtTime(0.0005, at + fall * 3); o.connect(g).connect(out); o.start(at); o.stop(at + fall * 3 + 0.02);
    if (soft < 0.9) { const b = ac.createBufferSource(), e = ac.createGain(); b.buffer = noise; e.gain.value = clamp(loud) * 0.35 * (1 - soft); b.connect(e).connect(out); b.start(at); }
  };
}

/** For things that happen again and again. on(id, count, rate, make): count is how many have happened so far, with its fraction (3.8 means the
 *  fourth comes soon), rate is how many come each second. make(when, k) is called once for each, just before its time, with its number. */
export function steps(ac) {
  const last = new Map();
  return (id, count, rate, make) => {
    if (!(rate > 0.02) || !Number.isFinite(count)) return; const k = Math.floor(count) + 1, wait = (k - count) / rate; if (wait > 0.11) return;
    const seen = last.get(id); if (seen && (seen.k === k || ac.currentTime + wait - seen.at < 0.45 / rate)) return; last.set(id, { k, at: ac.currentTime + wait }); make(ac.currentTime + wait, k);
  };
}
/** For something that happens once, when a number of the drawing passes a mark on the way up, such as a hammer that reaches its string. */
export function when(make) { let was = null; return (x, mark = 0.5) => { if (was != null && was < mark && x >= mark) make(); was = x; }; }
export { mod };
