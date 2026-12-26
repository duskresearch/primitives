// The climb behind gravity-turn.mjs, stepped from real forces: two stages, thin and thick air, a round Earth. Kilometers and seconds.
export const MU = 398600, R = 6371, KICK = 2.25, TIP = 14, SPLIT = 155, LIGHT = 161, CUT = 415.5;
const DT = 0.25, memo = new Map();
/** Every quarter second of a launch whose first tip is `kick` degrees: { t, x, y, h (height), d (along the ground), v, lean (degrees from straight up on the page), u: [x, y] direction }. x runs along the ground at the pad, y is up from the middle of the Earth. */
export function climb(kick) {
  const key = Math.round(kick * 500) / 500; if (memo.has(key)) return memo.get(key);
  let x = 0, y = R, vx = 0, vy = 1e-6; const out = [{ t: 0, x, y, h: 0, d: 0, v: 0, lean: 0, u: [0, 1] }];
  for (let t = 0; t < CUT; ) {
    const r = Math.hypot(x, y), h = r - R, v = Math.hypot(vx, vy); if (h < 0 && t > 5) break;
    let a = 0; if (t < SPLIT) a = 13.2 / (1 - (t * 13.2) / 2900); else if (t > LIGHT) a = 11 / Math.max(0.08, 1 - ((t - LIGHT) * 11) / 3410);
    const drag = t < SPLIT ? (0.5 * 1.225 * Math.exp(-h / 8.5) * (v * 1000) ** 2 * 3.15) / (550000 * (1 - (t * 13.2) / 2900)) : 0;
    let u = v > 1e-5 ? [vx / v, vy / v] : [0, 1]; if (t < TIP) u = [0, 1]; else if (t < TIP + 6) { const q = ((kick * (t - TIP)) / 6) * (Math.PI / 180); u = [Math.sin(q), Math.cos(q)]; vx = v * u[0]; vy = v * u[1]; }
    const f = (a - drag) / 1000, g = MU / r ** 3; vx += (f * u[0] - g * x) * DT; vy += (f * u[1] - g * y) * DT; x += vx * DT; y += vy * DT; t += DT;
    const w = Math.hypot(vx, vy); out.push({ t, x, y, h: Math.hypot(x, y) - R, d: Math.atan2(x, y) * R, v: w, lean: (Math.atan2(vx, vy) * 180) / Math.PI, u: [vx / w, vy / w], vx, vy });
  }
  if (memo.size > 60) memo.clear(); memo.set(key, out); return out;
}
/** The state at time t, between two steps. */
export function when(o, t) { const i = Math.max(0, Math.min(o.length - 1.001, t / DT)), a = o[Math.floor(i)], b = o[Math.floor(i) + 1], k = i - Math.floor(i), m = (p, q) => p + (q - p) * k; return { t, x: m(a.x, b.x), y: m(a.y, b.y), h: m(a.h, b.h), d: m(a.d, b.d), v: m(a.v, b.v), lean: m(a.lean, b.lean) }; }
/** After the engine stops: free fall. Returns { pts: [x, y] every few seconds, low (closest height of that orbit), high, lands } */
export function coast(kick, secs = 5600) {
  const o = climb(kick), e = o.at(-1), key = "c" + Math.round(kick * 500) + "/" + secs; if (memo.has(key)) return memo.get(key);
  const r0 = Math.hypot(e.x, e.y), En = e.v ** 2 / 2 - MU / r0, a = -MU / 2 / En, H = e.x * e.vy - e.y * e.vx, ec = Math.sqrt(Math.max(0, 1 + (2 * En * H * H) / MU ** 2)), low = a * (1 - ec) - R, high = a * (1 + ec) - R;
  let { x, y, vx, vy } = e; const pts = [[x, y]], dt = 2; let lands = false, a0 = [(-MU * x) / r0 ** 3, (-MU * y) / r0 ** 3];
  if (e.h > 0.5) for (let t = 0; t < secs; t += dt) { vx += (a0[0] * dt) / 2; vy += (a0[1] * dt) / 2; x += vx * dt; y += vy * dt; const r = Math.hypot(x, y); a0 = [(-MU * x) / r ** 3, (-MU * y) / r ** 3]; vx += (a0[0] * dt) / 2; vy += (a0[1] * dt) / 2; pts.push([x, y]); if (r < R) { lands = true; break; } } else lands = true;
  const res = { pts, low, high, lands }; memo.set(key, res); return res;
}
