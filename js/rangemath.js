// Range helpers shared by lessons, drills and playable hands.
import { evaluate, evalCards, card } from './engine.js';
import { COMBOS, COMBO_KEY, comboIndex, parse, OPEN, VS_RAISE, topPct } from './ranges.js';
import { equity } from './brain.js';
import { nash } from './nash.js';
const NAMED = { any: () => null, early: () => OPEN.UTG, late: () => OPEN.CO, btnwide: () => topPct(.42), top50: () => topPct(.5), bbLate: () => VS_RAISE.bbLate.call, bbEarly: () => VS_RAISE.bbEarly.call, nashcall9: () => nash(9, true), nashpush9: () => nash(9) };
/** 'late', or 'QQ+,AKs,AsQs' where AsQs is one exact holding -> weight per combination */
export function weights(txt) {
  const w = new Float32Array(1326); if (typeof txt !== 'string' || NAMED[txt]) { const s = typeof txt === 'string' ? NAMED[txt]() : txt; for (let i = 0; i < 1326; i++) w[i] = !s || s.has(COMBO_KEY[i]) ? 1 : 0; return w; }
  const ex = [], gen = []; for (const t of txt.split(',').map(x => x.trim())) /^[2-9TJQKA][cdhs][2-9TJQKA][cdhs]$/.test(t) ? ex.push(t) : gen.push(t.replace(/^(.)\1-(.)\2$/, (m, a, b) => '23456789TJQKA'.indexOf(a) > '23456789TJQKA'.indexOf(b) ? m : `${b}${b}-${a}${a}`)); const s = parse(gen.join(',')); for (let i = 0; i < 1326; i++) if (s.has(COMBO_KEY[i])) w[i] = 1; for (const e of ex) w[comboIndex(card(e.slice(0, 2)), card(e.slice(2)))] = 1; return w;
}
export const handEq = (hero, board, r, iters = 6000, rand) => equity(hero, board, (Array.isArray(r) ? r : [r]).map(weights), { iters, rand }).eq;
/** range against range on a board: equity of A plus how often each side holds two pair or better, and an overpair */
export function rangeVs(A, B, bd, iters = 5000, rand = Math.random) {
  const L = [A, B].map(s => { const w = weights(s); return COMBOS.filter((c, i) => w[i] && !bd.includes(c[0]) && !bd.includes(c[1])); }), dead = new Uint8Array(52); let w = 0, t = 0;
  while (t < iters) { const x = L[0][rand() * L[0].length | 0], y = L[1][rand() * L[1].length | 0]; if (x[0] === y[0] || x[0] === y[1] || x[1] === y[0] || x[1] === y[1]) continue; dead.fill(0); for (const c of [...x, ...y, ...bd]) dead[c] = 1; const q = [...bd]; while (q.length < 5) { const c = rand() * 52 | 0; if (!dead[c]) { dead[c] = 1; q.push(c); } } const a = evaluate(x[0], x[1], q[0], q[1], q[2], q[3], q[4]), b = evaluate(y[0], y[1], q[0], q[1], q[2], q[3], q[4]); w += a > b ? 1 : a === b ? .5 : 0; t++; }
  const top = Math.max(...bd.map(c => c >> 2)), sh = f => L.map(l => l.filter(f).length / l.length); return { eq: w / iters, strong: sh(c => evalCards([...c, ...bd]) >> 20 >= 2 && evalCards([...c, ...bd]) > (boardPair(bd) ? 2 << 20 | 15 << 16 : 0)), over: sh(c => c[0] >> 2 === c[1] >> 2 && c[0] >> 2 > top) };
}
const boardPair = b => new Set(b.map(c => c >> 2)).size < b.length;
export function icm(st, pay) { const ev = st.map(() => 0); const go = (left, i, p) => { if (i >= pay.length || !left.length) return; const T = left.reduce((s, j) => s + st[j], 0); for (const j of left) { const q = p * st[j] / T; ev[j] += q * pay[i]; go(left.filter(k => k !== j), i + 1, q); } }; go(st.map((_, i) => i).filter(i => st[i] > 0), 0, 1); return ev; }
/** win rate needed to call all-in when prizes, not chips, count */
export function bubble({ me, op, rest, pay }) { const e = Math.min(me, op), f = (a, b) => icm([a, b, ...rest], pay)[0], now = f(me, op), win = f(me + e, op - e), lose = me - e > 0 ? f(me - e, op + e) : (rest.filter(x => x > 0).length + 1 < pay.length ? pay[rest.length + 1] : 0), bf = (now - lose) / (win - now); return { bf, need: bf / (1 + bf), now, win, lose }; }
/** best Omaha hand: exactly two from the hand, three from the board */
export function omaha(h, b) { let v = -1, five = null; for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) for (let x = 0; x < b.length; x++) for (let y = 0; y < x; y++) for (let z = 0; z < y; z++) { const e = evaluate(h[i], h[j], b[x], b[y], b[z]); if (e > v) { v = e; five = [h[i], h[j], b[x], b[y], b[z]]; } } return { v, five }; }
