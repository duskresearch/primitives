// Runs a page: scroll moves the story, grips on the drawing move the drawing.
import { Stage, fontsReady } from "./stage.mjs";
import { clamp, dist, lerp, part, smooth } from "./math.mjs";
import { inkOn, mix } from "./color.mjs"; import { dressed } from "./dress.mjs";
import { curl } from "./text.mjs";
import { rest } from "./rest.mjs";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/** quiet: the steps on which nothing moves once the reader has arrived. bars: the steps on which the header lies on the color of `on`, for a wide screen and a phone: 1 its name, 2 its menu, 4 the buttons.
 *  The build finds both by drawing each step (stills.mjs). */
export function mount(study, look, { quiet = [], bars = null } = {}) {
  // Magnified four times, a window is too small for words beside a drawing: the styles then set the page as it is without scripts
  const small = matchMedia("(max-width: 480px) and (min-aspect-ratio: 86/100)"); small.addEventListener?.("change", () => location.reload()); if (small.matches) return null;
  const run = $(".run"), stage = $(".stage", run), canvas = $("canvas", stage), says = $$(".say", stage), ticks = $$(".ticks a", stage), count = $(".count b", stage);
  const st = new Stage(canvas, study, look), n = st.poses.length, last = n - 1, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const pace = study.pace ?? (study.flow ? 1.05 : 0.86), hasPlay = st.poses[last].kind === "play";
  const forced = new URLSearchParams(location.search).get("shoot") != null;
  st.lenient = !forced; let idle = false, skip = false, cost = 0;
  let cur = 0, pos = 0, lean = 0, asked = 0, top = 0, step = 1, seen = true, dirty = true, raf = 0, then = 0, clock = study.still ?? 0, time = 0, arrived = -1, shown = -1, audio = null, active = null, eyed = false, drawn = null, heavy = 0, weak = false;

  // On a phone the words have a strip of their own at the foot of the page, or at the head. It keeps its color while one line leaves
  // and the next arrives, so no word ever lies on the drawing. A field page is different: there the words travel, and carry their own.
  const veils = study.flow ? [] : ["b", "t"].map((side) => { const el = document.createElement("div"); el.className = "veil " + side; $(".words", stage).prepend(el); return { side, el }; }); let em = 17; // em: the size of the words on a phone, as in the styles
  const side = (p) => (p.at === "c" ? "" : p.at[0] === "t" ? "t" : "b"), under = (p) => p.on ?? p.flood;
  function veil(c, still) {
    if (!st.tall) return;
    const i = clamp(Math.floor(c), 0, last), j = Math.min(i + 1, last), f = c - i, a = st.poses[i], b = st.poses[j], same = still || under(a) === under(b), leaves = 1 - smooth(part(f, 0.24, 0.5)), comes = smooth(part(f, 0.5, 0.76)); // when the page changes color the strip lets go of it halfway, and a strip that only one of the two lines needs shows in that line's color alone
    // the strip is there before the words come, and stays until they are gone
    for (const v of veils) { const mine = (p) => side(p) === v.side, need = (q, p) => (mine(p) ? st.reach[q] + 3.4 * em : 0), out = 1 - smooth(part(f, 0.46, 0.84)), into = smooth(part(f, 0.16, 0.54)), h = Math.max(need(i, a) * out, need(j, b) * into), there = Math.max(mine(a) ? out : 0, mine(b) ? into : 0); v.el.style.transform = `translateY(${(v.side === "b" ? (st.h - st.safeH) * (1 - there) - h : h).toFixed(1)}px)`; // when it is not needed it waits below everything that shows, also behind the bar of the browser
      v.el.style.opacity = (same ? 1 : Math.max(side(a) === v.side ? leaves : 0, side(b) === v.side ? comes : 0)).toFixed(3); }
  }
  // Words at the sides and at the top stand straight on the page, and a page is composed for the usual shapes of a screen. In any other window something beside
  // the drawing can come to lie under a line. So every step is drawn once more, small, while nothing else is going on, and a line with something behind it gets a patch of paper.
  // Words at the foot always bring their patch. Where they turn out to stand on empty ground it stays away until something moves, so it never dulls a drawing that ends beside them.
  const lines = (el) => { const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), R = document.createRange(); for (let n; (n = walk.nextNode()); ) { R.selectNodeContents(n); out.push(...R.getClientRects()); } return out.filter((q) => q.width > 1); }; // every line of type in a block
  let round = 0, soon = 0; const proof = document.createElement("canvas"), clear = new Set();
  function guard() {
    const mine = ++round, usual = forced && innerHeight === 900; says.forEach((el) => el.classList.remove("patch")); clear.clear(); if (st.tall || !st.fits) return;
    const odd = st.w > st.safeH * 1.72 || st.safeH < 760, k = 0.25, pen = proof.getContext("2d", { willReadFrequently: true }), mini = new Stage(proof, study, look), lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); }, apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), rgb = (c) => [1, 3, 5].map((n) => parseInt(c.slice(n, n + 2), 16));
    mini.lenient = true; mini.since = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, Infinity])); mini.resize(st.w, st.h, st.safeH, k, false);
    const crowded = (i) => {
      const el = says[i], p = st.poses[i], foot = i && p.at[0] === "b", grow = foot ? parseFloat(getComputedStyle(el).fontSize) * 0.5 : 0, ground = look[p.flood] ?? p.flood ?? look.ground, G = rgb(ground), ink = lum(rgb(inkOn(look, look[p.on] ?? p.on ?? ground))); mini.render(i, study.still ?? 0, { still: true, hands: hasPlay && i === last });
      const was = el.style.transform; el.style.transform = ""; const box = stage.getBoundingClientRect(), title = p.kind === "title"; let bad = false;
      for (const q of lines(el)) { const x = (q.left - box.left - grow) * k, y = (q.top - box.top - grow) * k; if (q.width < 8 || x < 0 || y < 0) continue; const { data: d } = pen.getImageData(x, y, Math.max(1, (q.width + 2 * grow) * k), Math.max(1, (q.height + 2 * grow) * k)), L = []; for (let m = 0; m < d.length; m += 4) { const a = d[m + 3] / 255; L.push(lum([0, 1, 2].map((c) => d[m + c] * a + G[c] * (1 - a)))); }
        const mid = L.toSorted((a, b) => a - b)[L.length >> 1], share = (f) => L.filter(f).length / L.length; if (foot) { if (share((v) => apart(v, ink) < 4.5 || apart(v, mid) > 1.12) > 0.004) bad = true; } else if (share((v) => apart(v, ink) < 4.5) > (title ? (odd ? 0.02 : 0.05) : 0.012) || (!title && share((v) => apart(v, mid) > 1.35) > 0.045)) bad = true; } // line by line, because one hidden word is enough
      el.style.transform = was; return bad;
    };
    const next = (i) => { if (mine !== round) return; while (i <= last && (i ? usual && st.poses[i].at[0] !== "b" : usual || !odd || st.poses[0].at === "c")) i++; if (i > last) return; const foot = i && st.poses[i].at[0] === "b", bad = crowded(i); if (foot && !bad) { clear.add(i); dirty = true; wake(); } else if (!foot && bad) says[i].classList.add("patch"); forced ? next(i + 1) : (window.requestIdleCallback ?? ((f) => setTimeout(f, 40)))(() => next(i + 1), { timeout: 900 }); };
    next(0);
  }
  function measure() {
    const box = stage.getBoundingClientRect(), safe = $(".words", stage).getBoundingClientRect().height, was = st.fits && !forced && { at: pos, step, past };
    step = safe * pace; wide = innerWidth; run.style.height = step * last + box.height + "px"; top = run.getBoundingClientRect().top + scrollY;
    if (was && Math.abs(was.step - step) > 0.5 && scrollY > 0) { scrollTo({ top: was.past > 0 ? top + step * last + was.past : top + was.at * step, behavior: "instant" }); where(); cur = pos; } // a phone that is turned stays at the same line
    // how far the words reach in from their edge of a phone, buttons included: the drawing and the fade both keep to it
    st.reach = study.flow ? null : says.map((el, i) => (side(st.poses[i]) === "t" ? el.offsetTop + el.offsetHeight : safe - el.offsetTop + (st.poses[i].kind === "play" && st.poses[i].push ? 62 : 0)));
    st.resize(box.width, box.height, safe, undefined, matchMedia("(max-aspect-ratio: 86/100)").matches, (camera = $(".words", stage).getBoundingClientRect().left - box.left)); // the same line the styles switch at. Asked afresh each time: in WebKit a saved query still gives the old answer while a turned phone reports its new size
    em = clamp(st.w * 0.0435, 16.5, 21); shown = -1; placed = false; dirty = true; where(); wake();
    // a box of words is often wider than the words in it, and the patch behind them keeps to the words
    for (const el of says) { const box = el.getBoundingClientRect(), end = Math.max(box.left, ...lines(el).map((q) => q.right)); el.style.setProperty("--cut", Math.max(0, box.right - end).toFixed(1) + "px"); }
    clearTimeout(soon); forced ? guard() : (soon = setTimeout(guard, 700));
  }
  let past = 0, wide = 0, camera = 0, placed = false; // how far the page has gone on after the last step, the width it was measured at, and whether a button is on the page already
  // A browser may move the page by itself at the moment a phone is turned. So the place is noted while the reader scrolls, and not taken from the page once it has turned
  const where = () => { if (!forced) pos = clamp((past = scrollY - top - step * last) / step + last, 0, last); };

  // Grips
  const span = (h) => [h.from ?? 1, h.to ?? (hasPlay ? last : last)];
  const grips = (study.handles ?? []).map((h) => {
    const keys = h.keys ?? [h.key], el = document.createElement("div"); el.className = "grip" + (h.quiet ? " quiet" : "");
    // a list of labels names each key; null marks a number that only the hand changes, so it gets no slider of its own
    const inputs = keys.flatMap((k, j) => { const label = Array.isArray(h.label) ? h.label[j] : h.label ?? k; if (label === null) return []; const i = document.createElement("input"); i._j = j; i.type = "range"; const R = range(h, keys, k); i.min = R[0]; i.max = R[1]; i.step = h.step ?? (R[1] - R[0]) / 100; i.setAttribute("aria-label", label); el.append(i); i.addEventListener("input", () => { if (!h.keeps) reset(); hold(k, +i.value); }); return [i]; });
    $(".pushes", stage).before(el); // after the words, so that a keyboard and a screen reader meet the sentence first and the grip next
    const G = { h, el, inputs, keys, on: false };
    // A switch has two places. A tap throws it, and a finger that starts on one can still scroll the page
    const [low, high] = range(h, keys, keys[0]), flip = keys.length === 1 && h.step > 0 && high - low <= h.step; if (flip) el.classList.add("flip");
    let grab = null, tap = null;
    // Rings that lie close share their room: the one whose middle is nearest takes the finger, whichever lies on top
    let mine = null; el.addEventListener("pointerdown", (e) => { if (!G.on || e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); mine = closest(e, G); mine.take(e); });
    el.addEventListener("pointermove", (e) => { if (mine) return mine.carry(e); if (e.pointerType === "mouse") { const n = closest(e, G); if (n !== G) { el.style.zIndex = ""; n.el.style.zIndex = 5; } } });
    el.addEventListener("pointerup", () => { mine?.leave(true); mine = null; }); el.addEventListener("pointercancel", () => { mine?.leave(false); mine = null; });
    G.take = (e) => { tap = flip ? [e.clientX, e.clientY] : null; const at = st.toScreen(h.at(st.state, st.env)); grab = [e.clientX - at[0], e.clientY - at[1] - stage.getBoundingClientRect().top]; active = G; stage.classList.add("dragging"); el.classList.add("held"); if (!h.keeps) reset(); };
    G.carry = (e) => {
      if (!grab) return; if (tap) { if (Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 8) return; tap = null; }
      const y0 = stage.getBoundingClientRect().top, p = st.toWorld([e.clientX - grab[0], e.clientY - y0 - grab[1]]), v = follow(G, p);
      for (const k in v) { const R = range(h, keys, k), to = v[k]; if (!h.step) { hold(k, to); continue; }
        if (to === st.over[k]?.goal) continue; // a stepped grip clicks from notch to notch; with glide it slides there
        hold(k, to, h.glide && 24); if (!calm.matches && R[1] - R[0] <= h.step * 40) navigator.vibrate?.(6);
      }
    };
    G.leave = (done) => { if (tap && done) hold(keys[0], (st.over[keys[0]]?.goal ?? st.state[keys[0]]) * 2 > low + high ? low : high, 24); tap = grab = active = null; stage.classList.remove("dragging"); el.classList.remove("held"); };
    return G;
  });
  function closest(e, own) { const q = [e.clientX, e.clientY - stage.getBoundingClientRect().top], far = (G) => dist(st.toScreen(G.h.at(st.state, st.env)), q); let best = own, d = far(own) - 1; for (const G of grips) if (G.on && G !== own) { const n = far(G); if (n < d) [best, d] = [G, n]; } return best; }
  const hold = (k, v, ease) => { st.over[k] = { v: ease && !calm.matches ? st.state[k] : v, goal: v, w: 1, at: Math.round(cur), rate: ease > 1 ? ease : 7 }; stage.classList.add("touched"); dirty = true; wake(); };
  // ranges come as a list in the order of the keys, or by name: { x: [0, 90], y: [10, 20] }
  function range(h, keys, k) { return (Array.isArray(h.ranges) ? h.ranges[Math.max(0, keys.indexOf(k))] : h.ranges?.[k]) ?? [h.min, h.max]; }
  // Where a grip goes when a pointer is at p: a number for each key, inside its range and on a notch if it has notches
  function follow({ h, keys }, p, far) {
    let v = h.drag ? h.drag(p, st.state, st.env) : nearest(h, p, far); if (typeof v === "number") v = { [keys[0]]: v }; const out = {};
    for (const k in v) if (Number.isFinite(v[k])) { const R = range(h, keys, k); out[k] = clamp(h.step ? Math.round(v[k] / h.step) * h.step : v[k], R[0], R[1]); }
    return out;
  }
  // A tap brings the grip to the finger, for hands that can't drag
  stage.addEventListener("click", (e) => {
    if (e.target.closest("a, button, .grip")) return; const q = [e.clientX, e.clientY - stage.getBoundingClientRect().top], p = st.toWorld(q); let best = null;
    for (const G of grips) if (G.on) { const to = follow(G, p, true), d = dist(st.toScreen(G.h.at({ ...st.state, ...to }, st.env)), q); if (d < 80 && (!best || d < best.d)) best = { d, G, to }; }
    if (!best) return; if (!best.G.h.keeps) reset(); for (const k in best.to) hold(k, best.to[k], true);
  });
  // What a screen reader says for a grip: the drawing's own sentence if it has one, or a number with no more digits than anyone would say
  const spoken = ({ h, keys, el }, j) => { const v = st.state[keys[j]], t = h.value?.(st.state, st.env); if (t != null) return Array.isArray(t) ? t[j] : t; const [a, b] = range(h, keys, keys[j]); return el.classList.contains("flip") ? (v * 2 > a + b ? "On" : "Off") : b - a <= 1.001 ? Math.round(((v - a) / (b - a)) * 100) + " percent" : String(+v.toPrecision(3)); };
  const say = (i, t) => { if (i._t !== t) i.setAttribute("aria-valuetext", (i._t = t)); }, sentences = () => grips.flatMap((g) => (g.on ? g.inputs.map((i) => [i, String(spoken(g, i._j))]) : []));
  // One grip, or a button, can change what another grip has to say. So all of them are asked again when the drawing comes to rest, and what a button brought about is read out
  let stale = false, before = null; const news = document.createElement("p"); news.className = "sr"; news.setAttribute("aria-live", "polite");
  const tell = () => { stale = false; const now = sentences(); for (const [i, t] of now) say(i, t); if (!before) return; const { b, was } = before, own = typeof b.says === "function" ? b.says(st.state, st.env) : b.says, all = [...new Set(now.map(([, t]) => t))], fresh = all.filter((t) => !was.has(t)); before = null; aloud([own, ...(own || fresh.length ? fresh : all)]); }, aloud = (list) => { list = list.filter(Boolean); if (list.length) news.textContent = list.map((t) => curl(t).replace(/\.$/, "")).join(". ") + "."; }; // when nothing new can be said, the grips say how things stand
  // Follow the pointer along whatever path the grip takes when its number changes.
  function nearest(h, p, far) {
    const now = st.state[h.key], R = h.max - h.min, lo = far ? h.min : Math.max(h.min, now - R * 0.3), hi = far ? h.max : Math.min(h.max, now + R * 0.3); let best = now, bd = Infinity;
    const probe = (v) => { const q = h.at({ ...st.state, [h.key]: v }, st.env), d = dist(q, p); if (d < bd) { bd = d; best = v; } };
    for (let i = 0; i <= 40; i++) probe(lerp(lo, hi, i / 40));
    const w = (hi - lo) / 40, b = best; for (let i = -10; i <= 10; i++) probe(clamp(b + (w * i) / 10, h.min, h.max));
    return best;
  }

  /** Somebody who asked for less motion sees at once how a movement ends. Where the end looks like the start, that shows nothing. Then a few still pictures follow one another, and the last one is the true end: a moment in between must not stay, because its numbers would be wrong. */
  function sameEnd(b) {
    const mini = new Stage(document.createElement("canvas"), study, look), pen = mini.ctx, at = Math.round(cur); mini.lenient = true; mini.over = structuredClone(st.over); mini.resize(st.w, st.h, st.safeH, 0.3, st.tall, camera);
    const shot = (t) => { mini.since = { ...Object.fromEntries(Object.keys(lasts).map((k) => [k, Infinity])), ...(t == null ? st.since : { [b.name]: t }) }; /* a press ends whatever another button had started */ mini.render(at, clock, { still: true, hands: hasPlay && at === last }); return pen.getImageData(0, 0, mini.canvas.width, mini.canvas.height).data; };
    const start = shot(); for (const k in b.set ?? {}) mini.over[k] = { v: b.set[k], goal: b.set[k], w: 1, at }; const end = shot(lasts[b.name]); let n = 0;
    for (let i = 0; i < end.length; i += 4) if (Math.abs(end[i] - start[i]) + Math.abs(end[i + 1] - start[i + 1]) + Math.abs(end[i + 2] - start[i + 2]) + Math.abs(end[i + 3] - start[i + 3]) > 40) n++; return n <= 30;
  }
  let strips = 0; const inStills = (b) => { const mine = ++strips, at = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8], next = (i) => { if (mine !== strips || fired[b.name] == null) return; if (i < at.length) { calmAt[b.name] = at[i] * lasts[b.name]; setTimeout(next, 600, i + 1); } else delete calmAt[b.name]; dirty = true; wake(); }; next(0); };
  // Buttons: things that happen once, such as letting go of a ball
  const pushes = (study.buttons ?? []).map((b) => { const el = document.createElement("button"); el.type = "button"; el.className = "push"; el.textContent = curl(b.label); el.addEventListener("click", () => { const stills = calm.matches && b.calm == null && sameEnd(b); if (calm.matches && b.calm != null && fired[b.name] != null) { reset(); dirty = true; return wake(); } before = { b, was: new Set(sentences().map(([, t]) => t)) }; news.textContent = ""; if (b.lasts > 12 && typeof b.says === "string") { before = null; setTimeout(() => aloud([b.says]), 500); } // a movement too long to wait for is told at its start
    for (const k in b.set ?? {}) hold(k, b.set[k], true); fire(b.name); if (stills) inStills(b); else if (b.calm == null) delete calmAt[b.name]; if ("on" in b || "flood" in b) paper(b); }); $(".pushes", stage)?.append(el); return { b, el, from: b.from ?? 1, to: b.to ?? last }; });
  if (pushes.length) $(".pushes", stage)?.after(news);
  const fired = {}, lasts = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, b.lasts ?? 6])), calmAt = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, b.calm])); // calm: the second to show to somebody who asked for less motion, where the end looks like the start
  const reset = () => { for (const k in lasts) { delete fired[k]; delete st.since[k]; } };
  const fire = (name) => { reset(); fired[name] = time; stage.classList.add("touched"); dirty = true; wake(); };

  // Pause, on the pages that never stop moving by themselves
  const pause = rest($(".halt", stage), () => { dirty = true; wake(); });

  // Sound, only ever after a click
  const speaker = $(".sound", stage);
  if (speaker && study.audio) speaker.addEventListener("click", async () => {
    const session = navigator.audioSession; if (session) try { session.type = audio ? "auto" : "playback"; } catch { } // an iPhone switched to silent still plays what its owner asks to hear, as it does with a video
    if (audio) { audio.unit.stop?.(); audio.ac.close(); audio = null; } else { const ac = new AudioContext(), out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); audio = { ac, unit: study.audio(ac, out, () => st.state) }; await ac.resume(); }
    speaker.setAttribute("aria-pressed", !!audio); speaker.textContent = audio ? "Sound off" : study.audioLabel ?? "Play sound"; dirty = true; wake();
  });

  function frame(now) {
    raf = 0;
    // a heavy drawing that moves by itself while the reader reads is drawn at every second frame
    if (idle && !forced && cost > 4 && !dirty && (skip = !skip)) return void (raf = requestAnimationFrame(frame));
    const gap = now - then, dt = Math.min(0.05, gap / 1000 || 0.016); then = now;
    const still = calm.matches;
    if (forced || still) cur = still && !forced ? Math.round(pos) : pos; else { cur += (pos - cur) * (1 - Math.exp(-dt / 0.085)); if (Math.abs(pos - cur) < 0.0006) cur = pos; }
    const near = Math.round(cur), moving = cur !== (still && !forced ? Math.round(pos) : pos);
    if (!still && !forced) { time += dt; if (!pause.on) clock += dt; }
    if (near !== arrived) { arrived = near; st.since.beat = 0; fired.beat = time; }
    let busy = false;
    for (const k in fired) { st.since[k] = forced ? Infinity : still ? calmAt[k] ?? lasts[k] ?? Infinity : time - fired[k]; if (time - fired[k] < (lasts[k] ?? 0)) busy = true; }
    if (forced && st.force) Object.assign(st.since, st.force);
    // let go of whatever was moved by hand once the reader scrolls on
    let easing = false;
    for (const k in st.over) { const o = st.over[k]; if (o.goal != null && o.v !== o.goal) { o.v = still || Math.abs(o.v - o.goal) < 1e-3 * Math.abs(o.goal || 1) ? o.goal : lerp(o.v, o.goal, 1 - Math.exp(-dt * o.rate)); easing = true; } const stay = near === o.at || (near === last && hasPlay && o.at === last); const w = stay ? 1 : o.w - dt * 3.2; if (w !== o.w) easing = true; o.w = Math.max(0, w); if (!o.w) delete st.over[k]; }
    // Nobody has scrolled yet: the drawing leans toward its first move and comes back, once
    if (asked) { const t = (now - asked) / 1000, far = Math.min(0.07, 0.042 / st.trip); lean = pos > 0.004 ? lean * Math.exp(-dt / 0.09) : far * smooth(part(t, 0, 1)) * (1 - smooth(part(t, 1.15, 2.35))); if (t > 2.4 || (pos > 0.004 && lean < 0.002)) asked = lean = 0; }
    // between two moves the page scrolls on and the picture stands still: then the one that is there will do
    const key = `${cur}|${still}`, same = drawn === key && !dirty && !easing && !asked && !lean && !busy && !audio && !active && !forced && (!study.live || still || pause.on);
    // a machine that needs more than 38 ms for picture after picture (a phone that saves its battery takes 33, and is not slow) is told to a heavy drawing (env.weak), which may then leave out its finest marks while it moves (env.moving)
    if (moving && gap < 400) { heavy += ((gap > 38 ? 1 : 0) - heavy) * 0.2; weak ||= heavy > 0.6; }
    if (!same) { const t0 = performance.now(); st.render(cur, clock, { hands: hasPlay && near === last, still, lean, moving, weak }); cost += (performance.now() - t0 - cost) * 0.2; drawn = key; }
    words(cur, still); veil(cur, still); if (!eyed && !forced) { eyed = true; setTimeout(corner, 300); }
    for (const g of grips) {
      const [a, b] = span(g.h), on = near >= a && near <= b && Math.abs(cur - near) < 0.2;
      if (on !== g.on) { if (!on && g.el.contains(document.activeElement)) ticks[near]?.focus({ preventScroll: true }); g.on = on; g.el.classList.toggle("on", on); g.inputs.forEach((i) => (i.disabled = !on)); }
      if (on) { const q = st.toScreen(g.h.at(st.state, st.env)); g.el.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`; g.inputs.forEach((i) => { const j = i._j, v = st.state[g.keys[j]]; if (document.activeElement !== i) i.value = v; if (i._v !== v) { i._v = v; say(i, spoken(g, j)); } }); }
    }
    for (const p of pushes) p.el.classList.toggle("on", near >= p.from && near <= p.to);
    audio?.unit.update?.(st.state, st.env);
    if (dirty) stale = true; dirty = false; const doing = moving || easing || asked || (busy && !still) || audio || active, calmed = quiet.includes(near) && time - fired.beat > 12 && !Object.keys(st.over).length;
    if (doing) stale = true; else if (stale && !forced) tell();
    idle = !doing; if (!forced && seen && (doing || (study.live && !still && !pause.on && !calmed))) raf = requestAnimationFrame(frame);
  }
  function words(c, still) {
    says.forEach((el, i) => {
      const d = c - i, o = still ? +(Math.abs(d) < 0.5) : 1 - smooth(part(Math.abs(d), study.flow ? 0.24 : 0.24, study.flow ? 0.49 : 0.5));
      const v = !clear.has(i) || (i === last && hasPlay && stage.classList.contains("touched")) ? 1 : still ? 0 : smooth(part(Math.abs(d), study.flow ? 0.05 : 0.16, study.flow ? 0.22 : 0.3)); if (el._v !== v && (o || el._v == null)) { el._v = v; el.style.setProperty("--veil", v.toFixed(2)); }
      if (el._o === o && !(study.flow && o)) return;
      if (!el._o !== !o || el._o === undefined) { el.style.willChange = o ? "opacity, transform" : ""; for (const a of el.querySelectorAll("a")) o ? a.removeAttribute("tabindex") : (a.tabIndex = -1); }
      el._o = o; el.style.opacity = o.toFixed(3); el.style.transform = still || !o ? "" : `translateY(${(-d * (study.flow ? 46 : 5)).toFixed(2)}svh)`; el.classList.toggle("on", o > 0.5);
    });
    const k = Math.round(c);
    if (k !== shown) { shown = k; ticks.forEach((t, i) => (i === k ? t.setAttribute("aria-current", "step") : t.removeAttribute("aria-current"))); if (count) count.textContent = String(k).padStart(2, "0"); stage.dataset.pose = st.poses[k].kind; stage.dataset.at = st.poses[k].at; stage.dataset.buttons = st.poses[k].buttons ?? ""; paper(st.poses[k]); const box = $(".pushes", stage), there = !!box?.querySelector(".push.on, .sound"); if (box) box.classList.toggle("glides", there && placed), placed = there, box.style.bottom = st.tall ? stage.offsetHeight - $(".words", stage).offsetHeight + st.m + (side(st.poses[k]) === "b" ? says[k].offsetHeight + 24 : 0) + "px" : ""; /* over the words, or at the foot of the page when they are at its head */ }
  }
  // Safari paints the bar at the top of a phone in the color of the page itself. So while the drawing is on the screen the page takes the color that the drawing has there. Below, the drawing runs on under the bar (.under in page.css)
  const bare = [document.documentElement, document.body], theme = $('meta[name="theme-color"]'), own = look.ground, strip = document.createElement("i"); let rim, tone = "", fade = 0; strip.className = "under"; document.body.append(strip);
  const paint = (g) => { tone = g; for (const el of bare) el.style.backgroundColor = g; theme?.setAttribute("content", g || own); };
  function edge(key) { rim = key; /* no color of its own: the ground of the field */ const g = seen ? look[key] ?? key ?? look.ground : ""; strip.hidden = !seen; cancelAnimationFrame(fade); if (g === tone) return; if (!g || !tone || calm.matches || forced) return paint(g);
    const from = tone, t0 = performance.now(), go = (now) => { const t = clamp((now - t0) / 400); paint(t < 1 ? mix(from, g, smooth(t)) : g); if (t < 1) fade = requestAnimationFrame(go); }; fade = requestAnimationFrame(go); } // by hand and not in the styles: Safari can miss the end of a fade there, and then keeps the old color
  // When a drawing fills the page with another color: flood = "night" recolors everything, on = "wood" only the words, the buttons and the header
  function paper({ on, flood, at = st.poses[Math.max(0, shown)].at }) { // a button can give a color too, and says nothing about where the words are
    edge(st.tall && at[0] === "t" ? on ?? flood : flood);
    const dress = (el, key) => {
      if (!el) return; const set = (k, v) => (v ? el.style.setProperty(k, v) : el.style.removeProperty(k));
      if (!key) return ["--ground", "--ink", "--soft"].forEach((k) => set(k));
      const d = dressed(look, key); for (const k in d) set("--" + k, d[k]);
    };
    dress(stage, flood); dress($(".words", stage), on ?? flood);
    const lies = bars?.[shown]?.[+st.tall] ?? 4; [".bar .mark", ".bar nav", ".pushes"].forEach((s, k) => dress($(s, stage), lies & (1 << k) ? on ?? flood : flood)); // these follow only where that color is really behind them
  }
  const wake = () => { if (!raf && !forced && st.fits && seen) raf = requestAnimationFrame(frame); }; // a reader can scroll before the fonts arrive: draw nothing until the page is measured
  const go = (i, smoothly = true) => scrollTo({ top: top + clamp(i, 0, last) * step, behavior: smoothly && !calm.matches ? "smooth" : "auto" });

  addEventListener("scroll", () => { if (innerWidth !== wide) return; where(); wake(); }, { passive: true });
  addEventListener("resize", measure);
  calm.addEventListener?.("change", wake);
  // out of sight is out of hearing
  const hush = () => { if (audio) seen && !document.hidden ? audio.ac.resume() : audio.ac.suspend(); };
  new IntersectionObserver(([e]) => { if (seen !== (seen = e.isIntersecting)) edge(rim); hush(); if (seen) wake(); }).observe(stage); document.addEventListener("visibilitychange", hush);
  ticks.forEach((t, i) => t.addEventListener("click", (e) => { e.preventDefault(); go(i); }));
  let aim = null, pressed = 0; // three quick presses are three steps, wherever the page has got to
  addEventListener("keydown", (e) => { if (e.altKey || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "ArrowRight" || e.key === "ArrowLeft") { if (scrollY > top + step * last + 40) return; e.preventDefault(); aim = clamp((aim ?? Math.round(pos)) + (e.key === "ArrowRight" ? 1 : -1), 0, last); go(aim); clearTimeout(pressed); pressed = setTimeout(() => (aim = null), 700); } });

  // a page may be opened in the background, or made ready before it is asked for
  const whenSeen = (fn) => (!document.hidden && !document.prerendering ? fn() : document.addEventListener(document.prerendering ? "prerenderingchange" : "visibilitychange", () => whenSeen(fn), { once: true }));
  // The word Scroll stays away when the drawing fills its corner. One look, once: reading a canvas back again and again makes a browser draw it more slowly.
  function corner() {
    const el = $(".nudge", stage), b = el?.getBoundingClientRect(), k = st.dpr; if (!b?.width || cur > 0.3) return;
    const { data } = st.ctx.getImageData((b.left - 8) * k, (b.top - 6) * k, (b.width + 16) * k, (b.height + 12) * k); let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 24) n++;
    el.classList.toggle("free", n < data.length / 4 * 0.01);
  }
  const asks = () => /^#(\d+)$/.exec(location.hash)?.[1], step0 = asks(); // a link to one step, such as /optics/refraction#4
  addEventListener("hashchange", () => { const k = asks(); if (k) go(+k); });
  // the page begins with the fonts, or without them when they take too long
  let begun = false; const fonts = fontsReady(); fonts.then(() => begun && measure());
  (forced ? fonts : Promise.race([fonts, new Promise((ok) => setTimeout(ok, 1200))])).then(() => {
    begun = true; measure(); if (step0 && scrollY < 2) { go(+step0, false); where(); } cur = pos; document.documentElement.classList.add("ready");
    if (!forced && !calm.matches) whenSeen(() => setTimeout(() => { if (pos < 0.004 && seen && !pause.on && !document.hidden && !stage.classList.contains("touched")) { asked = performance.now(); wake(); } }, 2600));
  });
  // For screenshots: jump straight to a pose, with the clock stopped.
  globalThis.__pose = (i, { t, since } = {}) => { pos = cur = i; if (t != null) clock = t; st.force = since; then = performance.now(); frame(then); corner(); return st.poses.length; };
  return { st, go };
}
