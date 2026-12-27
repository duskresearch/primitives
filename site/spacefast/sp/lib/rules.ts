// What counts as an idea, and when two names mean the same one. Nothing goes on the board unread unless it is a subject we know (site/subjects.mjs) or an idea of ours (site/ideas.mjs).
// Links, code, keyboard noise and rude words are turned away at the door, so they do not even wait to be read.
const FILLER = ["a", "an", "the", "for", "of", "and"];
const TROLLS = ["test", "testing", "hello", "hi", "hey", "lol", "nothing", "none", "nope", "whatever", "qwerty", "asdf", "spam", "ok", "okay", "yes", "no", "abc", "foo", "bar", "stuff", "random", "idea", "ideas", "anything", "something"];

const PLAIN: { [letter: string]: string } = { "á": "a", "à": "a", "â": "a", "ä": "a", "ã": "a", "å": "a", "é": "e", "è": "e", "ê": "e", "ë": "e", "í": "i", "ì": "i", "î": "i", "ï": "i", "ó": "o", "ò": "o", "ô": "o", "ö": "o", "õ": "o", "ø": "o", "ú": "u", "ù": "u", "û": "u", "ü": "u", "ñ": "n", "ç": "c", "ý": "y", "ß": "ss", "æ": "ae", "œ": "oe" };
const plain = (text: string): string => text.toLowerCase().split("").map((c) => PLAIN[c] ?? c).join("");

/** Lowercase words without accents, filler or plural endings: "The Volcanoes" and "volcano" meet. C++ and C# are two languages. A name in another script stands for itself. */
export function keyOf(text: string): string {
  const words: string[] = [];
  for (const part of plain(text).replace(/\+\+/g, " plus plus ").replace(/#/g, " sharp ").replace(/[^a-z0-9]+/g, " ").trim().split(" ")) {
    const w: string = part ?? "";
    if (w.length === 0 || FILLER.includes(w)) continue;
    words.push(w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
  }
  const key = words.join(" ");
  return key || text.trim().toLowerCase();
}
function distance(a: string, b: string): number {
  let row: number[] = [];
  for (let j = 0; j <= b.length; j++) row = [...row, j];
  for (let i = 1; i <= a.length; i++) {
    let before = row[0] ?? 0;
    const next: number[] = [i];
    for (let j = 1; j <= b.length; j++) {
      const up = row[j] ?? 0;
      const left = next[j - 1] ?? 0;
      next.push(Math.min(up + 1, left + 1, before + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)));
      before = up;
    }
    row = next;
  }
  return row[b.length] ?? 0;
}
/** A typo may slip into a word, but not into its first letter: Hearing is not a Bearing. */
export function alike(a: string, b: string): boolean {
  if (a === b) return true;
  const n = Math.min(a.length, b.length);
  return n >= 6 && a.charAt(0) === b.charAt(0) && distance(a, b) <= (n >= 10 ? 2 : 1);
}
export function tidy(text: string): string {
  return text.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g, "").replace(/\s+/g, " ").trim();
}
/** An address of any kind, also one that is spelled out: example.com, t.me/x, www example, example dot com. U.S. constitution, Node.js and 3.5 mm are none. */
export function linkish(name: string): boolean {
  const t = name.toLowerCase();
  if (t.includes("://") || t.includes("//") || t.includes("www") || t.includes("@") || /https?:[^ ]/.test(t)) return true; // AC/DC, TCP/IP, HTTPS and "HTTPS: how does it work?" are no links
  if (/[a-z0-9]\.[a-z][a-z0-9-]*\//.test(t) || /[a-z0-9]\.(com|net|org|io|co|app|dev|xyz|shop|store|site|online|info|biz|me|ly|gg|tv|to|cc|ai|link|live|club|top|vip|win|bet|ru|cn|de|nl|uk|us|eu|in|fr|es|it|pl|br)\b/.test(t)) return true;
  if (/\bdot (com|net|org|io|co|app|dev|xyz|shop|site|online|info|biz)\b/.test(t)) return true;
  return /[0-9]{5,}/.test(t);
}
// What is refused has to be a swear word, a slur or pornography. The body, drugs, money and people of history are subjects like any other: they are let in and wait to be read, and nobody sees them before that.
// Beginnings of rude words, as people write around a filter, too: 0 for o, 3 for e, letters apart, letters doubled
const RUDE = ["fuck", "shit", "bitch", "cunt", "nigg", "fagg", "whore", "slut", "porn", "pussy", "dildo", "blowjob", "handjob", "rimjob", "jizz", "cumsh", "hentai", "bdsm", "boob", "titties", "erotic", "erotik", "nsfw", "onlyfan", "incest", "rapist", "raping", "pedoph", "paedoph", "molest", "bestial", "tranny", "wanker", "bollock", "asshole", "arsehole", "motherf", "cocksuck", "dickhead", "kurwa", "scheiss", "chutiy", "bhench", "madarch"];
// Whole words that are rude next to anything
const RUDE_WORDS = ["sexy", "xxx", "fuk", "fuks", "fuking", "milf", "milfs", "nudes", "retard", "retards", "retarded", "strippers", "escorts", "fag", "fags", "kike", "puta", "merde", "piss", "crap", "backlinks"];
// Words that are rude by themselves and fine in company: sex chromosomes, Moby Dick, naked mole rat, wire strippers
const ALONE = ["sex", "sexual", "anal", "ass", "arse", "tit", "tits", "cock", "cocks", "dick", "dicks", "cum", "rape", "naked", "nude", "stripper", "escort", "bastard", "seo", "girls", "boys", "hot", "free", "toys", "video", "videos", "pics", "me", "my", "you"];
// Rude wherever they stand in a word. Only what no ordinary word contains: Scunthorpe and Shitake are fine
const RUDE_INSIDE = ["fuck", "bitch", "whore", "bullshit", "horseshit", "batshit", "dipshit", "apeshit", "shithead", "dumbass", "asshole", "blowjob", "hentai", "dildo"];
const FINE = ["shitake", "shitakes", "shiitake", "booby", "boobies", "niggle", "niggles", "niggling", "snigger", "sniggering", "slutsky", "faggoting"];
const COMPANY = ["wire strippers", "wire stripper", "paint stripper", "paint strippers", "pussy willow", "pussy willows"];
const LEET: { [sign: string]: string } = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "$": "s", "!": "i", "|": "i" };
export function rude(name: string): boolean {
  const words = plain(name).split("").map((c) => LEET[c] ?? c).join("").replace(/[^a-z]+/g, " ").trim().split(" ");
  if (COMPANY.includes(words.join(" "))) return false;
  if (words.every((w) => ALONE.includes(w)) && words.some((w) => ALONE.indexOf(w) < 18)) return true;
  let apart = ""; // f u c k
  let joined = "";
  for (const w of words) {
    if (w.length === 1) apart += w;
    else { joined += " " + apart; apart = ""; }
    if (FINE.includes(w)) continue;
    const once = w.replace(/(.)\1+/g, "$1"); // fuuuck
    const twice = w.replace(/(.)\1\1+/g, "$1$1");
    if (RUDE_WORDS.includes(w) || RUDE_WORDS.includes(once) || RUDE_WORDS.includes(twice)) return true;
    for (const r of RUDE_INSIDE) if (twice.includes(r) || (!/(.)\1/.test(r) && once.includes(r))) return true;
    for (const r of RUDE) if (twice.startsWith(r) || (!/(.)\1/.test(r) && once.startsWith(r))) return true;
  }
  joined += " " + apart;
  for (const w of joined.split(" ")) {
    if (w.length < 3) continue;
    if (RUDE_WORDS.includes(w) || ALONE.indexOf(w) >= 0) return true;
    for (const r of RUDE) if (w.includes(r)) return true;
  }
  return false;
}
/** Whether this reads like the name of an idea at all. */
export function reads(name: string): boolean {
  if (name.length > 60 || /^[ -~]?$/.test(name) || linkish(name) || rude(name) || /[<>{}[\]\\|`]/.test(name)) return false;
  if (TROLLS.includes(name.toLowerCase().replace(/[^a-z]/g, "")) || /(.)\1{3,}/.test(name)) return false;
  const letters = (name.match(/[\p{L}\p{M}]/gu) ?? []).length; // \p{M}: the vowel signs of Hindi and its neighbors
  const digits = (name.match(/\p{N}/gu) ?? []).length; // MP3, 5G, CO2
  if (/^[a-z][a-z0-9]?[+#*&][a-z+]?$/i.test(name)) return true; // C++, C#, A*, Q&A
  return letters > 0 && letters + digits >= name.replace(/\s/g, "").length * 0.7;
}
export function shown(name: string): string {
  const calm = /^[^a-z]*$/.test(name) && name.replace(/[^A-Z]/g, "").length > 5 ? name.toLowerCase() : name;
  return calm.length > 1 ? calm.charAt(0).toUpperCase() + calm.slice(1) : calm; // π is not Π
}

const EMPTY = ["why", "how", "what", "when", "where", "who", "which", "do", "doe", "does", "did", "is", "are", "was", "can", "will", "you", "your", "it", "its", "to", "in", "on", "with", "without", "from", "that", "thi", "this", "make", "get", "there", "if", "i", "we", "they", "one", "ha", "has", "have"];
/** The words of a question that say what it is about. */
export function about(text: string): string[] {
  return keyOf(text).split(" ").filter((w) => w.length > 1 && !EMPTY.includes(w));
}
/** Whether a visitor's question asks what one of ours asks: "Why do onions make you cry" and "Why does cutting an onion make you cry?" */
export function asksThe(same: string[], words: string[]): boolean {
  if (words.length < 2 || same.length < 2) return false;
  let hits = 0;
  for (const w of same) if (words.includes(w)) hits += 1;
  return hits >= 2 && hits >= Math.min(same.length, words.length) * 0.66;
}
