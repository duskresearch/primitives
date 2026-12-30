// What search knows and in which order it answers. The menu (find.mjs) and the Index (landing/all/client.mjs) both ask here, so they never disagree. Nothing in this file needs a browser.
// The order: a page whose name is what was typed, then a page people call that (site/also.json), then a name that starts with the words, then whatever fits best. "How does a zipper work" is the name "zipper".

/** Small letters, no accents, no apostrophes, and a space for everything else. */
export const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const set = (s) => new Set(s.split(" "));
// Words that say nothing about the subject. At the ends of what was typed they are cut off, elsewhere they are passed over
export const SMALL = set("a an and are as at be by can do does did for from how i in is it its my of on or that the this to was were what whats when where which who why will with you your work works working we they he she not no if have has had get gets there make makes made so than then happen happens mean means about explain explained see look looks like seem go goes going feel feels stay stays up down am me us would could should into between");
// Words people add to a subject. They count for little, so that "melting point definition" is about melting
export const LIGHT = set("definition define defined meaning formula equation example examples diagram labeled basics basic introduction 101 simple simply easy mechanism piece pieces rules math maths vs versus difference differences type types kind kinds process function functions structure theory law laws principle effect problem system actually called use used uses using cause causes caused form formed forms work works working physics science biology kids thing things calculate calculated practice worksheet pdf online");

// Everyday words, and the word the site uses for the same thing. A name people have for one page stands in site/also.json instead
const ALSO = { plane: "airplane", aeroplane: "airplane", aircraft: "airplane", fly: "flight", flying: "flight", bike: "bicycle", cycling: "bicycle", colour: "color", grey: "gray", tap: "faucet", evolution: "selection", gene: "dna", lens: "focus", quake: "earthquake", moon: "lunar", bread: "leavening", sew: "stitch", sewing: "stitch", car: "wheels", film: "cinema", movie: "cinema", photo: "photography", star: "astronomy", space: "spaceflight", money: "economics", brain: "neuron", virus: "vaccine", llm: "token", crypto: "hash", bitcoin: "hash", guitar: "fret", skate: "spin", football: "magnus", soccer: "magnus", golf: "dimple", stomach: "digestion", gut: "digestion", intestine: "digestion", cyclone: "hurricane", snow: "snowflake", sun: "fusion", share: "stock", bulb: "led", bee: "pollination", bacteria: "virus", charger: "charging", radio: "antenna", usb: "flash", phone: "devices", oven: "microwave", iron: "steel", carbon: "diamond", tire: "rubber", tyre: "rubber", windscreen: "tempered", glasses: "magnifier", magnet: "electromagnet", watch: "watches", clock: "watches", rocket: "thrust", neural: "ai", fibre: "fiber", aluminium: "aluminum", mould: "mold", centre: "center" };
// Whole questions people ask in words that no page has in its name. The first that fits puts its page on top, unless what was typed is a name
const SAYS = [[/where (i am|am i|you are|it is|we are)/, "/cartography/gps"], [/(bike|bicycle|cycl).*(up|fall|balance)|(up|fall|balance).*(bike|bicycle)/, "/wheels/trail"], [/birds? .*fly/, "/animals/wingbeat"], [/(?<!inclined )(plane|airplane|aeroplane|wing)s?.*(fly|stay|up|air|lift)/, "/flight/airfoil"], [/(spinning|toy) top|top .*spin|spin.* top/, "/motion/gyroscope"], [/mirror.*(left|right|revers|flip|swap)/, "/optics/reflection"], [/rainbow/, "/optics/rainbow"], [/(metal|spoon|pan|handle).*(cold|hot|warm)|colder than wood/, "/cooking/conduction"], [/(sky|sun|sunset|sunrise).*(red|orange|blue)|sunset/, "/weather/blue-sky"], [/(wheel|spoke)s?.*(backward|wrong way)/, "/perception/wagon-wheel-effect"], [/(?<!quartz )\b(clock|watch|watches|clocks) (work|tick)/, "/watches/escapement"], [/magnets? .*work|how.*magnets?$/, "/electricity/electromagnet"], [/eyes? .*focus|focus.*eye/, "/optics/eye"], [/rockets? .*(go|work|fly|move)|how.*rockets?$/, "/spaceflight/rocket-thrust"], [/solar eclipse|lunar eclipse/, "/astronomy/eclipses"], [/(sea|ocean|water).*blue/, "/color/pigment"]];

/** One form for one and for many: wings and wing, waves and wave, flies and fly. */
const stem = (w) => (/^..ies$/.test(w) ? w.slice(0, 2) + "y" : w.length > 3 && w.endsWith("s") && !/(ss|us|is)$/.test(w) ? (/(sses|shes|ches|xes|zes)$/.test(w) ? w.slice(0, -2) : w.slice(0, -1)) : w), stems = (list) => [...new Set(list.map(stem))];
/** What is left of a word without its ending: canceling, cancelling and cancellation are "cancel", caching is "cach" like cache. */
const ENDS = [[/(ing|ings|ed)$/, 3], [/(ation|ations|ate|ates)$/, 4], [/(er|ers|or|al|ly|ment|y)$/, 4], [/(ion|ions|ic|ical|ive|ence|ent|ance|ant)$/, 5]], root = (w) => { if (w.length < 5 || /\d/.test(w)) return w; let r = w; for (const [re, least] of ENDS) { const s = w.replace(re, ""); if (s !== w && s.length >= least) { r = s; break; } } r = r.replace(/([bdgklmnprt])\1$/, "$1").replace(/[aei]$/, ""); return r.length < 3 ? w : r; };

/** How many letters have to change to get from one word to the other, as long as it is one or two. */
function near(a, b, most) { if (Math.abs(a.length - b.length) > most) return most + 1; let row = Array.from({ length: b.length + 1 }, (_, i) => i), old = row; for (let i = 1; i <= a.length; i++) { const now = [i]; for (let j = 1; j <= b.length; j++) now[j] = Math.min(row[j] + 1, now[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? old[j - 2] + 1 : 99); old = row; row = now; } return row[b.length]; }

const small = (w, i, all) => SMALL.has(w) && !(w === "i" && all.length > i + 1 && /^(an?|the)?$/.test(all[i - 1] ?? "")); // "an I beam" is not "how do I"
/** Without the small words at both ends, and without what people add to a subject: "what is the doppler effect", "doppler effect explained". Null when nothing is left. */
function subject(q, light) { const w = q.split(" "), dull = (i) => small(w[i], i, w) || (light && LIGHT.has(w[i])); let a = 0, b = w.length; while (a < b && dull(a)) a++; while (b > a && dull(b - 1)) b--; return w.slice(a, b).join(" "); }
const glue = (s) => stem(s.replace(/ /g, "")); // "wagon wheel" and "wagon-wheel", "u bend" and "ubend"

// How much a word of a page counts, by where it stands: its name, what people call it, the title search engines show, its question, its idea, its field, the rest of its text
const PLACES = [["name", 100], ["also", 80], ["title", 56], ["ask", 46], ["idea", 26], ["field", 30], ["more", 14]];
/** Everything in the file build.mjs writes for search, ready to be asked: the fields and the primitives, and each word with the places where it stands. */
export function know(D) {
  const F = D.fields.map((f) => ({ ...f, own: new Set(stems([...plain(f.name).split(" "), ...plain(f.also ?? "").split(" ")])) })), items = [...F.map((f) => ({ ...f, ask: f.line, count: f.n, field: f })), ...D.drawings.map(([name, ask, idea, href, f, script, pic, more, title, also]) => ({ name, ask, idea, href, script, pic, more, title, also, field: F[f] }))], words = new Map(), split = (s) => stems(plain(s ?? "").split(" ").filter((w) => w && (!SMALL.has(w) || w.length > 4)));
  items.forEach((it, at) => {
    it.at = at; it.key = plain(it.name); it.bare = it.key.replace(/^(the|a|an) /, ""); it.calls = (it.also || "").split(",").map((s) => subject(plain(s)) || plain(s)).filter(Boolean); it.names = new Set([it.key, it.bare].map(glue)); it.nicks = new Set(it.calls.map(glue)); it.said = plain(it.ask); it.size = it.bare.split(" ").filter((...a) => !small(...a)).length || 1;
    const lists = { name: [...stems(it.bare.split(" ")), it.key.includes(" ") ? it.key.replace(/ /g, "") : ""], also: split(it.calls.join(" ")), title: split(it.title), ask: split(it.ask), idea: split(it.idea), field: it.count ? [] : split(it.field.name), more: split(it.more) }, had = new Set([""]);
    for (const [place, points] of PLACES) for (const w of lists[place]) if (!had.has(w)) { had.add(w); (words.get(w) ?? words.set(w, []).get(w)).push([at, it.count && place === "also" ? 30 : points]); } // the best place comes first and counts
  });
  return { items, words: [...words].map(([w, on]) => ({ w, r: root(w), on })) };
}

/** How well a word that stands on a page answers one that was typed, from 0 to 1. half: it is the last word, and may still be half typed. */
const fits = (w, r, v, half) => (v.w === w ? 1 : v.r === r ? 0.86 : w.length > 1 && v.w.startsWith(w) ? (half ? 0.8 : w.length > 3 ? 0.5 : 0) * (0.7 + 0.3 * (w.length / v.w.length)) : w.length > 3 && v.w.length > w.length && v.w.endsWith(w) ? 0.62 : v.w.length > 4 && v.w.length > w.length * 0.6 && w.startsWith(v.w) ? 0.3 : 0);

/** The pages that answer what was typed, the best first. */
export function rank({ items, words }, asked) {
  const q = plain(asked), all = q.split(" ").filter(Boolean); if (!all.length) return []; let list = stems(all.filter((...a) => !small(...a))); if (!list.length) list = all.slice(0, 1); 
  const N = items.length, score = new Float64Array(N), got = new Float64Array(N), named = new Float64Array(N), full = new Float64Array(N), [head, ...rest] = q.split(/ (?:vs|versus) /), after = new Set(rest.length ? stems(rest.join(" ").split(" ")).filter((w) => !stems(head.split(" ")).includes(w)) : []); let sum = 0;
  for (const [i, w] of list.entries()) {
    const r = root(w), last = i === list.length - 1, half = w === stem(all.at(-1)), best = new Map(), same = new Set(); let sure = 0; const see = (v, f, by = 1) => { if (f > sure) sure = f; for (const [at, points] of v.on) { if (f > 0.8) same.add(at); if (f * by * points > (best.get(at) ?? 0)) best.set(at, f * by * points); } };
    for (const v of words) { const f = fits(w, r, v, half); if (f) see(v, f); } if (ALSO[w]) for (const v of words) if (v.w === ALSO[w]) see(v, 1, 0.75);
    if (sure < 0.5 && w.length > 4) { const most = w.length > 7 ? 2 : 1; for (const v of words) if (v.w.length > 4) { const n = near(w, v.w, most); if (n <= most) see(v, n > 1 ? 0.45 : 0.55); } } // only a word that stands nowhere can be a slip of the finger
    // A word few pages have says more than one that many have: in "doppler effect" it is doppler. Of two words the last is mostly the thing itself: a solar eclipse is an eclipse. Before "vs" stands what the reader starts from
    const weight = (LIGHT.has(w) ? 0.2 : 1) * (best.size ? Math.log(1 + N / (same.size || best.size)) / Math.log(1 + N) : 0.35) * (after.has(w) ? 0.8 : i && last && !after.size ? 1.12 : 1); sum += weight;
    for (const [at, points] of best) { score[at] += weight * points; got[at] += weight; if (points >= 45) named[at] += weight; if (points >= 50) full[at]++; }
  }
  const core = subject(q) || q, bare = subject(head, true) || core, exact = [q, core].map(glue), loose = glue(bare), first = SAYS.find(([re]) => re.test(q))?.[1], found = [];
  for (const it of items) {
    const { at } = it, entire = full[at] >= it.size; // entire: every word of its name was typed
    const tier = it.key === q || it.bare === q || it.bare === q.replace(/^(the|a|an) /, "") ? 6 // its name
      : q.includes(" ") && it.bare.startsWith(q) ? 5.5 // the beginning of its name: "noise can"
      : it.names.has(exact[0]) || (!it.count && it.names.has(exact[1])) ? 5 // its name written another way or in a question
      : it.nicks.has(exact[0]) || it.nicks.has(exact[1]) ? 4 // what people call it
      : (!it.count && it.names.has(loose)) || it.nicks.has(loose) || (entire && !it.count && it.names.has(glue(without(bare, it.field)))) ? 3 // one of the two, with words like "definition" or its field beside it
      : it.bare.startsWith(core + " ") ? 2 // its name begins with these words
      : it.href === first ? 1 : it.names.has(exact[1]) || it.names.has(loose) ? 0.5 : 0; // SAYS knows better than a field that has the name: "how does a watch work"
    if (!tier && !entire && got[at] < sum * 0.3) continue;
    // where the words stand, how many of them are there, how much of its name they are; then a question that has them in this order, and a name people use
    const part = 1 / sum, s = score[at] * part * (0.35 + 0.65 * got[at] * part) + 24 * named[at] * part * Math.min(1, full[at] / it.size) + (core.includes(" ") && it.said.includes(core) ? 35 : 0) + Math.max(0, ...it.calls.map((c) => (` ${core} `.includes(` ${c} `) ? (c.includes(" ") ? 20 : 8) : 0))) + (core.length > 2 && it.bare.startsWith(core) ? 20 : 0) + (it.count ? 6 : 0); found.push([tier, s, it]);
  }
  found.sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[2].at - b[2].at); const top = Math.max(0, ...found.map(([, s]) => s)); return found.filter(([tier, s]) => tier || s > top * 0.24).map(([, , it]) => it); // of two that fit as well, the one the field shows first
}
/** "pawn chess" and "what is pi in math" name the field too: without it, what is left is the name of the page. */
const without = (s, field) => subject(s.split(" ").filter((w) => !field.own.has(stem(w))).join(" "), true);

/** What the Index shows and what Enter opens there. bands: [{ href, name, list: [{ href, name, text }] }], names and texts through plain(), in the order of the page. hits: the addresses rank gave, or null as long as its list is not there. Shown is whatever has the words in its name or its line, and the best answer. When nothing has them (loose), the first twelve answers are shown. */
export function narrow(bands, asked, hits) {
  const q = plain(asked), words = q.split(" "), has = (s) => words.every((w) => (" " + s).includes(" " + w)), shown = new Set(), whole = new Set(); if (!q) return { q, shown, whole, loose: false, enter: null };
  for (const b of bands) { if (has(b.name)) whole.add(b.href); for (const p of b.list) if (whole.has(b.href) || has(p.text)) shown.add(p.href); }
  const loose = !shown.size; for (const h of (hits ?? []).slice(0, loose ? 12 : 1)) { const b = bands.find((b) => b.href === h); if (b) { whole.add(h); for (const p of b.list) shown.add(p.href); } else shown.add(h); }
  // as long as the list is not there, a name that was typed whole is known from the page itself
  const name = subject(q) || q, open = (s) => s.replace(/^(the|a|an) /, ""), exact = () => bands.flatMap((b) => [...b.list, b]).find((p) => p.name === q || open(p.name) === open(q) || open(p.name) === name); return { q, shown, whole, loose, enter: hits ? hits[0] ?? null : exact()?.href ?? null };
}
