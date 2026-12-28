// Turns a study (a primitive) or a film (a field page) into pictures.
// A study is plain data: numbers for each beat, a frame that must be visible, and a pure draw function.
import { G } from "./draw.mjs";
import { clamp, lerp, part, smooth } from "./math.mjs";

/** How long the exercise stays in place before the page goes on, in screens. A normal flick from the step before lands up to a quarter of a screen too far, and its words would be gone. */
export const STAY = 0.25;
/** The list of poses: the title screen, every beat, and the free stage at the end if there is something to move. */
export function poses(study) {
  const open = study.opening ?? {}, list = [], hands = !study.flow && (study.handles?.length || study.buttons?.length || study.play);
  let frame = study.frame ?? [-100, -100, 200, 200], tall = study.tall ?? study.frame ?? frame;
  const add = (b, kind, at) => {
    if (b.frame) { frame = b.frame; tall = b.tall ?? b.frame; } else if (b.tall) tall = b.tall;
    list.push({ kind, say: b.say, hint: b.hint, size: b.size, tone: b.tone, room: b.room, tallRoom: b.tallRoom, on: b.on, flood: b.flood, at: b.at ?? at, push: !!study.buttons?.length, buttons: b.buttons, low: b.low, frame, tall, state: { ...open, ...(b.set ?? {}) } });
  };
  add({ ...(study.title ?? {}) }, "title", "bl");
  // the title may use its own framing without passing it on
  if (study.title?.frame || study.title?.tall) { frame = study.frame ?? frame; tall = study.tall ?? study.frame ?? tall; }
  for (const b of study.beats ?? study.stops ?? []) add(b, "beat", study.at ?? "bl");
  if (hands) { const p = study.play ?? {}; add({ say: "Your turn.", ...p, set: { ...(study.beats?.at(-1)?.set ?? {}), ...(p.set ?? {}) } }, "play", study.at ?? "bl"); }
  return list;
}

/** Where the drawing may sit, in pixels, given where the words are. words: how far they reach in from their edge of a phone, as measured on the page. low: a phone held sideways, see reader.mjs. A step can say low: { at, frame } where it needs another place or framing there. */
export function room(pose, w, h, m, tall = w < h * 0.86, words = 0, low = false) {
  const head = Math.min(64, m * 1.4 + 20);
  const r = tall ? pose.tallRoom : pose.room;
  if (!tall && pose.push && pose.kind === "play") h -= low ? 46 : h < 480 ? 34 : !r && (pose.at ?? "bl")[0] !== "b" ? 52 : 0; // the buttons get a strip of their own, unless the words have already made one
  // A phone held sideways has 290 to 400 pixels of height. A strip for the words would take half of that, so there words and drawing stand side by side
  if (low && pose.kind !== "title") { const col = m + w * 0.42, right = (pose.at ?? "bl").endsWith("r"); return [right ? m : col, 64, w - col - m, h - 64 - 26]; } // room for a label above the drawing and one below
  // Pages are composed on a phone 844 high. A browser's own bars often leave a fifth less, and words and header need as many pixels as before, so there the margins above and below the drawing stay as they were and the drawing gives way
  if (r && tall && h < 844) { const y = r[1] * 844, end = h - (1 - r[3]) * 844, least = h * 0.34; return [r[0] * w, end - y < least ? Math.max(0, end - least) : y, (r[2] - r[0]) * w, Math.max(least, end - y)]; }
  if (r) return [r[0] * w, r[1] * h, (r[2] - r[0]) * w, (r[3] - r[1]) * h];
  const at = pose.at ?? "bl";
  if (tall) {
    const less = Math.min(h, 844); // words need no more height on a tablet than on a phone
    if (pose.kind === "title") return [m, head, w - 2 * m, h - head - (words && at[0] !== "t" ? words + 56 : less * 0.4)];
    if (at === "c") return [m, head, w - 2 * m, h - head - m];
    const strip = words ? words + 56 : less * (pose.kind === "play" ? (pose.push ? 0.36 : 0.3) : pose.kind === "stop" ? 0.36 : 0.26); // 56: clear of the fade above the words
    return at[0] === "t" ? [m, strip, w - 2 * m, h - strip - m * 1.6] : [m, head, w - 2 * m, h - strip - head];
  }
  if (pose.kind === "title") return at === "c" ? [w * 0.1, head, w * 0.8, h - head - m] : at === "br" ? [m, head, w * 0.72, h * 0.7 - head] : at[0] === "t" ? [w * 0.3, h * 0.32, w * 0.7 - m, h * 0.68 - m] : [w * 0.32, head, w * 0.68 - m, h * 0.72 - head];
  if (at === "c") return [m, head, w - 2 * m, h - head - m];
  if (at === "l") return [w * 0.36, head, w * 0.64 - m, h - head - m];
  if (at === "r") return [m, head, w * 0.64 - m, h - head - m];
  const strip = Math.max(116, h * 0.17);
  return at[0] === "t" ? [m, strip + head * 0.4, w - 2 * m, h - strip - head * 0.4 - m] : [m, head, w - 2 * m, h - head - strip];
}

const FONTS = ['500 20px "EB Garamond"', 'italic 500 20px "EB Garamond"', '450 14px "Libre Franklin"', '600 14px "Libre Franklin"'];
export const fontsReady = () => Promise.all(FONTS.map((f) => document.fonts.load(f, "Aa0"))).catch(() => {});

/** Phones get every pixel they have. Big screens stop at two per point, where the eye stops too. */
// Every pixel of the screen gets a pixel of the drawing. Only a wall-sized window at three or more to the point stops earlier
const sharp = (w, h) => Math.min(globalThis.devicePixelRatio || 1, 4, Math.max(2, Math.sqrt(1.7e7 / (w * h))));

export class Stage {
  constructor(canvas, study, look, o = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d", { alpha: true }); this.study = study; this.look = look; this.poses = poses(study).map((p) => (study.flow && p.kind === "beat" ? { ...p, kind: "stop" } : p));
    this.thumb = !!o.thumb; this.over = {}; this.since = {}; this.o = o;
  }
  resize(w, h, safeH = h, dpr = sharp(w, h), tall = w < safeH * 0.86, edge = 0) { // edge: how much of the page the camera of a phone held sideways takes on both sides, on top of the margin
    this.edge = edge;
    this.w = w; this.h = h; this.safeH = safeH; this.dpr = dpr; this.m = clamp(w * 0.034, 20, 52);
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.tall = tall;
    this.fits = this.poses.map((p, i) => {
      const [x, y, fw, fh] = this.tall ? p.tall : (this.low && p.low?.frame) || p.frame, S = this.thumb ? [w * 0.05, h * 0.05, w * 0.9, h * 0.9] : room(p, w - 2 * edge, safeH, this.m, tall, this.reach?.[i], this.low).map((v, n) => (n ? v : v + edge)), k = Math.min(S[2] / fw, S[3] / fh);
      // the world point at the middle of the screen, and the scale
      return { k, x: x + fw / 2 + (w / 2 - (S[0] + S[2] / 2)) / k, y: y + fh / 2 + (h / 2 - (S[1] + S[3] / 2)) / k };
    });
    const [A, B = A] = this.fits; this.trip = Math.abs(Math.log(B.k / A.k)) + (Math.hypot(B.x - A.x, B.y - A.y) * A.k) / w || 0.001; // how far the camera goes on the first move
  }
  /** State and camera at a position between poses: 0 is the title, 1 the first beat. */
  at(pos, lean = 0) {
    const n = this.poses.length - 1, i = clamp(Math.floor(pos), 0, Math.max(0, n - 1)), f = clamp(pos - i), u = this.study.flow ? f : smooth(part(f, 0.16, 0.84)), v = this.trip < 0.12 ? u + lean : u; // a lean moves the camera, and the drawing itself only when the camera has nowhere to go
    const a = this.poses[i], b = this.poses[Math.min(i + 1, n)], s = {};
    for (const k in a.state) s[k] = lerp(a.state[k], b.state[k] ?? a.state[k], v);
    const A = this.fits[i], B = this.fits[Math.min(i + 1, n)], cu = (this.study.flow ? smooth(u) * 0.5 + u * 0.5 : u) + lean;
    // The scale changes by equal factors. The middle of the picture moves in step with it, as if the camera leaned in toward one spot, so a far zoom never loses the place it goes to.
    // A page that steers its drawing by itself can keep the middle moving evenly: even: true
    const R = A.k / B.k, go = (this.even ?? this.study.even) || Math.abs(R - 1) < 0.02 ? cu : (R ** cu - 1) / (R - 1), cam = { k: Math.exp(lerp(Math.log(A.k), Math.log(B.k), cu)), x: lerp(A.x, B.x, go), y: lerp(A.y, B.y, go) };
    for (const k in this.over) { const o = this.over[k]; if (o.w > 0) s[k] = lerp(s[k], o.v, o.w); }
    return { s, cam, i, u };
  }
  render(pos, t = 0, extra = {}) {
    const { ctx, w, h, dpr } = this, { s, cam } = this.at(pos, extra.lean), px = 1 / cam.k;
    const env = this.env = { ctx, look: this.look, px, w, h, safe: this.safeH, tall: this.tall, low: this.low ? this.m + this.edge : 0, view: [cam.x - (w / 2) * px, cam.y - (h / 2) * px, cam.x + (w / 2) * px, cam.y + (h / 2) * px], t, pos, thumb: this.thumb, since: { ...this.since }, hands: extra.hands ?? false, still: !!extra.still, moving: !!extra.moving, weak: !!extra.weak, type: 1 };
    for (const b of this.study.buttons ?? []) env.since[b.name] ??= Infinity;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr * cam.k, 0, 0, dpr * cam.k, dpr * (w / 2 - cam.x * cam.k), dpr * (h / 2 - cam.y * cam.k));
    this.state = s; this.cam = cam;
    const g = new G(ctx, env);
    if (this.audit) this.audit = env.audit = [];
    // a drawing that fails must not take the words with it: the reader sets lenient, and the story goes on without the picture
    ctx.save(); try { this.study.draw(g, s, env); } catch (e) { this.canvas.width = this.canvas.width; if (!this.lenient) throw e; if (!this.failed) { this.failed = true; reportError(e); } } ctx.restore();
    return s;
  }
  toScreen(p) { const { cam, w, h } = this; return [(p[0] - cam.x) * cam.k + w / 2, (p[1] - cam.y) * cam.k + h / 2]; }
  toWorld(q) { const { cam, w, h } = this; return [(q[0] - w / 2) / cam.k + cam.x, (q[1] - h / 2) / cam.k + cam.y]; }
}

/** Plays a study once in a small canvas, for a preview under the pointer. */
export function preview(canvas, study, look, { seconds = 5 } = {}) {
  const st = new Stage(canvas, study, look, { thumb: true }), box = canvas.getBoundingClientRect();
  st.resize(box.width, box.height);
  let raf, t0, stop = false; const n = st.poses.length - 1;
  const tick = (now) => { if (stop) return; t0 ??= now; const t = (now - t0) / 1000, u = (t % (seconds * 2)) / seconds; st.render(clamp(u < 1 ? u : 2 - u) * n, (study.still ?? 0) + t); raf = requestAnimationFrame(tick); };
  fontsReady().then(() => { if (!stop) raf = requestAnimationFrame(tick); });
  return () => { stop = true; cancelAnimationFrame(raf); };
}
