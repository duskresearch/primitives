// A real QR code, version 3 (29 squares wide) at level H, worked out from the standard (ISO/IEC 18004). Read back with Apple's own reader, clean and stained.
export const SIZE = 29;
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
/** The spare numbers for a list of numbers: what is left after dividing by a polynomial with the roots 1, 2, 4, 8 and so on. */
function spare(data, n) {
  let G = [1]; for (let i = 0; i < n; i++) { const next = Array(G.length + 1).fill(0); G.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); G = next; }
  const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const k = r[i]; if (k) G.forEach((c, j) => { r[i + j] ^= mul(c, k); }); }
  return r.slice(data.length);
}
/** The code for a short text: cells[y][x] is { dark, role, group, bit }, groups[i] is { value, block, spare, cells: [[x, y], ...] } in the order a phone reads them. */
export function qr(text) {
  const DATA = 26, EACH = 13, FIX = 22, bits = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  const bytes = [...new TextEncoder().encode(text)]; put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8)); put(0, Math.min(4, DATA * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  const blocks = [data.slice(0, EACH), data.slice(EACH)], fixes = blocks.map((b) => spare(b, FIX)), groups = [];
  for (let i = 0; i < EACH; i++) for (const b of [0, 1]) groups.push({ value: blocks[b][i], block: b, spare: false, cells: [] });
  for (let i = 0; i < FIX; i++) for (const b of [0, 1]) groups.push({ value: fixes[b][i], block: b, spare: true, cells: [] });
  const N = SIZE, cells = Array.from({ length: N }, () => Array.from({ length: N }, () => null)), set = (x, y, dark, role) => { if (x >= 0 && y >= 0 && x < N && y < N) cells[y][x] = { dark: !!dark, role, group: -1 }; };
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4, "corner"); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(22 + x, 22 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1, "align");
  for (let i = 8; i < N - 8; i++) { set(i, 6, i % 2 === 0, "timing"); set(6, i, i % 2 === 0, "timing"); }
  const F1 = [], F2 = []; for (let i = 0; i < 15; i++) { F1.push(i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8]); F2.push(i < 8 ? [N - 1 - i, 8] : [8, N - 15 + i]); }
  for (const [x, y] of [...F1, ...F2]) set(x, y, false, "format"); set(8, N - 8, true, "format");
  let n = 0; const loose = []; for (let right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5; const up = ((N - 1 - (right > 6 ? right : right + 1)) / 2) % 2 === 0; for (let v = 0; v < N; v++) for (const x of [right, right - 1]) { const y = up ? N - 1 - v : v; if (cells[y][x]) continue; const G = groups[n >> 3]; cells[y][x] = { dark: G ? !!((G.value >> (7 - (n & 7))) & 1) : false, role: G ? "data" : "loose", group: G ? n >> 3 : -1 }; if (G) G.cells.push([x, y]); else loose.push([x, y]); n++; } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
  const dress = (m) => { const q = cells.map((r, y) => r.map((c, x) => ({ ...c, dark: c.group >= 0 || c.role === "loose" ? c.dark !== (MASK[m](x, y) === 0) : c.dark })));
    const d = (2 << 3) | m; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const f = ((d << 10) | r) ^ 0x5412; for (const F of [F1, F2]) F.forEach(([x, y], i) => { q[y][x].dark = !!((f >> i) & 1); }); return q; };
  const cost = (q) => { let s = 0, dark = 0; const at = (i, j, t) => (t ? q[j][i] : q[i][j]).dark; for (const t of [0, 1]) for (let i = 0; i < N; i++) { let run = 0, was = null, line = ""; for (let j = 0; j < N; j++) { const v = at(i, j, t); line += v ? 1 : 0; if (v === was) run++; else { if (run >= 5) s += run - 2; run = 1; was = v; } } if (run >= 5) s += run - 2; for (const p of ["10111010000", "00001011101"]) for (let k = line.indexOf(p); k >= 0; k = line.indexOf(p, k + 1)) s += 40; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += q[y][x].dark ? 1 : 0; if (x < N - 1 && y < N - 1 && q[y][x].dark === q[y][x + 1].dark && q[y][x].dark === q[y + 1][x].dark && q[y][x].dark === q[y + 1][x + 1].dark) s += 3; } return s + 10 * Math.floor(Math.abs((dark * 20) / (N * N) - 10)); };
  const all = MASK.map((_, m) => dress(m)), costs = all.map(cost), mask = costs.indexOf(Math.min(...costs));
  return { cells: all[mask], groups, mask, formats: [F1, F2] };
}
