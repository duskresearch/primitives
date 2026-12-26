// What counts as a field, and when two names mean the same one. There is no list of rude words, because nothing goes on the board unread unless it is a subject we know (site/subjects.mjs).
const FILLER = ["a", "an", "the", "for", "of", "and"];
const TROLLS = ["test", "testing", "hello", "hi", "hey", "lol", "nothing", "none", "nope", "whatever", "qwerty", "asdf", "spam", "ok", "okay", "yes", "no", "abc", "foo", "bar", "stuff", "random", "idea", "ideas", "anything", "something"];

const PLAIN: { [letter: string]: string } = { "á": "a", "à": "a", "â": "a", "ä": "a", "ã": "a", "å": "a", "é": "e", "è": "e", "ê": "e", "ë": "e", "í": "i", "ì": "i", "î": "i", "ï": "i", "ó": "o", "ò": "o", "ô": "o", "ö": "o", "õ": "o", "ø": "o", "ú": "u", "ù": "u", "û": "u", "ü": "u", "ñ": "n", "ç": "c", "ý": "y", "ß": "ss", "æ": "ae", "œ": "oe" };
const plain = (text: string): string => text.toLowerCase().split("").map((c) => PLAIN[c] ?? c).join("");

/** Lowercase words without accents, filler or plural endings: "The Volcanoes" and "volcano" meet. A name in another script stands for itself. */
export function keyOf(text: string): string {
  const words: string[] = [];
  for (const part of plain(text).replace(/[^a-z0-9]+/g, " ").trim().split(" ")) {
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
/** Whether this reads like the name of a field at all. */
export function reads(name: string): boolean {
  if (name.length < 2 || name.length > 48 || name.split(" ").length > 5) return false;
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|app|dev|xyz|ru|cn|info|biz)\b|@|\d{7,})/i.test(name) || /[<>{}[\]\\|`^~=_*#$%]/.test(name)) return false;
  if (TROLLS.includes(name.toLowerCase().replace(/[^a-z]/g, "")) || /(.)\1{3,}/.test(name)) return false;
  const letters = (name.match(/\p{L}/gu) ?? []).length;
  return letters >= name.replace(/\s/g, "").length * 0.7;
}
export function shown(name: string): string {
  const calm = /^[^a-z]*$/.test(name) && name.replace(/[^A-Z]/g, "").length > 5 ? name.toLowerCase() : name;
  return calm.charAt(0).toUpperCase() + calm.slice(1);
}
