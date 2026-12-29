// Range tracking, equity, computer opponents and the coach.
import { evaluate, evalCards, describe, category, rank, suit, positions, RANK_NAME, RANK_PLURAL, CATS } from './engine.js';
import { nash } from './nash.js';
import { COMBOS, COMBO_KEY, comboIndex, keyOf, OPEN, VS_RAISE, VS_3BET, VS_4BET, PCTL, EQ_RANDOM } from './ranges.js';
const N = COMBOS.length, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- how strong is every possible holding on this board? 0..1 percentile, plus draw information
const boardCache = new Map();
export function boardInfo(board) {
  const key = [...board].sort((a, b) => a - b).join(); if (boardCache.has(key)) return boardCache.get(key);
  const v = new Float64Array(N), dead = new Set(board), idx = [];
  for (let i = 0; i < N; i++) { const [a, b] = COMBOS[i]; if (dead.has(a) || dead.has(b)) { v[i] = -1; continue; } v[i] = evalCards([a, b, ...board]); idx.push(i); }
  idx.sort((x, y) => v[x] - v[y]); const p = new Float32Array(N), d = new Float32Array(N);
  for (let k = 0; k < idx.length;) { let j = k; while (j < idx.length && v[idx[j]] === v[idx[k]]) j++; const q = (k + j - 1) / 2 / (idx.length - 1); for (let m = k; m < j; m++) p[idx[m]] = q; k = j; }
  if (board.length < 5) for (const i of idx) d[i] = drawValue(COMBOS[i], board);
  const info = { value: v, pct: p, draw: d }; if (boardCache.size > 60) boardCache.clear(); boardCache.set(key, info); return info;
}
/** rough outs that a holding adds beyond what is already on the board */
export function drawValue(h, board) {
  let o = 0; const all = [...h, ...board];
  for (let s = 0; s < 4; s++) { const n = all.filter(c => suit(c) === s).length, mine = h.filter(c => suit(c) === s).length; if (n === 4 && mine) o += 9; }
  let m = 0, bm = 0; for (const c of all) m |= 1 << rank(c); for (const c of board) bm |= 1 << rank(c);
  if (!hasStraight(m)) { let s = 0; for (let r = 0; r < 13; r++) if (!(m >> r & 1) && hasStraight(m | 1 << r) && !hasStraight(bm | 1 << r)) s += 4; o += o ? Math.max(0, s - 2) : s; }
  return o;
}
const hasStraight = m => { for (let h = 12; h >= 4; h--) if ((m >> (h - 4) & 31) === 31) return true; return (m & 0b1000000001111) === 0b1000000001111; };

// ---- range weights: Float32Array over the 1326 combos
export const fullRange = () => new Float32Array(N).fill(1);
export function setWeights(w, fn) { for (let i = 0; i < N; i++) w[i] *= fn(COMBO_KEY[i], i); return w; }
export class RangeBook {
  /** follows public actions only; never sees hidden cards */
  constructor(table, styles) { this.t = table; this.styles = styles; this.w = {}; }
  start() { this.w = {}; for (const s of this.t.order) this.w[s] = fullRange(); this.pos = positions(this.t); this.raises = 0; this.lastRaiser = -1; }
  apply(e) {
    if (e.t !== 'action' || !this.w[e.seat]) return; const w = this.w[e.seat], st = this.styles[e.seat] || STYLES.solid, loose = st.vpip / .24;
    if (e.type === 'fold') return;
    if (e.street === 'preflop') {
      const soft = (p, k = .06) => key => { const q = PCTL[key]; return 1 - sstep(p - k, p + k, q) * .97; };
      if (e.type === 'raise' || e.type === 'bet') {
        const allin = e.allin && e.to > this.t.bb * 10;
        const p = this.raises === 0 ? clamp(({ UTG: .16, HJ: .2, CO: .27, BTN: .42, SB: .38, BB: .3 }[this.pos[e.seat]] || .2) * st.pfr / .19, .04, .85) : this.raises === 1 ? clamp(.075 * st.aggr * loose, .025, .4) : clamp(.03 * st.aggr, .015, .16);
        setWeights(w, soft(allin && this.raises ? p * 1.1 : p, .05)); this.raises++; this.lastRaiser = e.seat;
      } else if (e.type === 'call') { const p = clamp((this.raises === 0 ? .5 : this.raises === 1 ? .32 : .1) * loose, .05, .9), cap = this.raises ? .045 : .07; const f = soft(p, .09); setWeights(w, k => f(k) * (PCTL[k] < cap ? .3 : 1)); }
    } else {
      const B = boardInfo(this.t.boardAt || this.t.board), river = this.t.board.length === 5, size = e.amt / Math.max(1, e.potBefore);
      if (e.type === 'bet' || e.type === 'raise') { const hard = (e.type === 'raise' ? .16 : 0) + clamp(size - .4, 0, 1) * .14, bl = st.bluff * (e.type === 'raise' ? .55 : 1); for (let i = 0; i < N; i++) { const s = sstep(.5 + hard, .84 + hard * .6, B.pct[i]), dr = river ? 0 : clamp(B.draw[i] / 13) * .75; w[i] *= Math.max(s, dr, bl * .45 + .02); } }
      else if (e.type === 'call') { const k = st.station; for (let i = 0; i < N; i++) { const s = sstep(.30 + size * .18 - k * .25, .66 + size * .12 - k * .25, B.pct[i]), dr = river ? 0 : clamp(B.draw[i] / 9); w[i] *= Math.max(s, dr, .03) * (B.pct[i] > .96 ? .55 : 1); } }
      else { for (let i = 0; i < N; i++) w[i] *= 1 - .55 * sstep(.72, .93, B.pct[i]) * (1 - st.trap); }
    }
    let m = 0; for (let i = 0; i < N; i++) if (w[i] > m) m = w[i]; if (m > 0) for (let i = 0; i < N; i++) w[i] /= m;
  }
  /** weights per starting-hand key, for the range grid in the coach panel */
  grid(seat, dead) { const g = {}, n = {}, D = new Set(dead); for (let i = 0; i < N; i++) { const [a, b] = COMBOS[i]; if (D.has(a) || D.has(b)) continue; const k = COMBO_KEY[i]; g[k] = (g[k] || 0) + this.w[seat][i]; n[k] = (n[k] || 0) + 1; } for (const k in g) g[k] /= n[k]; return g; }
}
function sampler(w, dead, rand) {
  const D = new Uint8Array(52); for (const c of dead) D[c] = 1; const id = [], cum = []; let s = 0;
  for (let i = 0; i < N; i++) { const [a, b] = COMBOS[i]; if (D[a] || D[b] || w[i] < .004) continue; s += w[i]; id.push(i); cum.push(s); }
  if (!id.length) { for (let i = 0; i < N; i++) { const [a, b] = COMBOS[i]; if (D[a] || D[b]) continue; s++; id.push(i); cum.push(s); } }
  return () => { const x = rand() * s; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return id[lo]; };
}
/** Monte Carlo equity of `hero` against weighted ranges. Returns share of the pot, 0..1 */
export function equity(hero, board, ranges, { iters = 900, rand = Math.random } = {}) {
  const S = ranges.map(w => sampler(w, [...hero, ...board], rand)), used = new Uint8Array(52); let win = 0, tie = 0, n = 0, sh = 0; const need = 5 - board.length, b = [...board, 0, 0, 0, 0, 0].slice(0, 5), hands = [];
  for (let it = 0; it < iters; it++) {
    used.fill(0); for (const c of hero) used[c] = 1; for (const c of board) used[c] = 1; hands.length = 0; let ok = true;
    for (const f of S) { let k = 0, i; do { i = f(); if (++k > 40) { ok = false; break; } } while (used[COMBOS[i][0]] || used[COMBOS[i][1]]); if (!ok) break; used[COMBOS[i][0]] = used[COMBOS[i][1]] = 1; hands.push(i); }
    if (!ok) continue;
    for (let k = 0; k < need; k++) { let c; do c = rand() * 52 | 0; while (used[c]); used[c] = 1; b[board.length + k] = c; }
    const h = evaluate(hero[0], hero[1], b[0], b[1], b[2], b[3], b[4]); let best = true, eq = 1;
    for (const i of hands) { const v = evaluate(COMBOS[i][0], COMBOS[i][1], b[0], b[1], b[2], b[3], b[4]); if (v > h) { best = false; break; } if (v === h) eq++; }
    n++; if (best) { sh += 1 / eq; if (eq > 1) tie++; else win++; }
  }
  return n ? { eq: sh / n, win: win / n, tie: tie / n, n } : { eq: .5, win: .5, tie: 0, n: 0 };
}
/** exact or sampled equity between known hands; dead = folded cards you can see */
export function showdownEquity(hands, board = [], { iters = 20000, rand = Math.random, dead = [] } = {}) {
  const used = new Set([...hands.flat(), ...board, ...dead]), left = []; for (let c = 0; c < 52; c++) if (!used.has(c)) left.push(c);
  const need = 5 - board.length, eq = hands.map(() => 0), win = hands.map(() => 0), ti = hands.map(() => 0); let n = 0;
  const run = b => { const v = hands.map(h => evaluate(h[0], h[1], b[0], b[1], b[2], b[3], b[4])), m = Math.max(...v), k = v.filter(x => x === m).length; v.forEach((x, i) => { if (x === m) { eq[i] += 1 / k; k > 1 ? ti[i]++ : win[i]++; } }); n++; };
  if (need === 0) run(board); else if (need === 1) for (const c of left) run([...board, c]); else if (need === 2) { for (let i = 0; i < left.length; i++) for (let j = 0; j < i; j++) run([...board, left[i], left[j]]); }
  else for (let t = 0; t < iters; t++) { const b = [...board]; for (let k = 0; k < need; k++) { const j = k + (rand() * (left.length - k) | 0); [left[k], left[j]] = [left[j], left[k]]; b.push(left[k]); } run(b); }
  return { eq: eq.map(x => x / n), win: win.map(x => x / n), tie: ti.map(x => x / n), exact: need <= 2 };
}
/** cards that improve hero to the best hand against a specific or typical holding */
export function outs(hero, board, villain) {
  const seen = new Set([...hero, ...board, ...(villain || [])]), now = evalCards([...hero, ...board]), list = [];
  for (let c = 0; c < 52; c++) { if (seen.has(c)) continue; const h = evalCards([...hero, ...board, c]); if (villain) { if (h > evalCards([...villain, ...board, c]) && now <= evalCards([...villain, ...board])) list.push(c); } else if (h >> 20 > now >> 20) { const b = board.length >= 4 ? evalCards([...board, c]) >> 20 : pairOnly([...board, c]); if (h >> 20 > b) list.push(c); } }
  return list;
}
function pairOnly(b) { const m = {}; for (const c of b) m[rank(c)] = (m[rank(c)] || 0) + 1; const v = Object.values(m).sort((a, b) => b - a); return v[0] === 4 ? 7 : v[0] === 3 ? 3 : v[0] === 2 && v[1] === 2 ? 2 : v[0] === 2 ? 1 : 0; }

// ---- personalities. Numbers are targets for how often and how hard each one plays.
export const STYLES = {
  solid: { vpip: .24, pfr: .19, aggr: 1, bluff: .28, station: .2, trap: .15, noise: .05 },
  imani: { vpip: .24, pfr: .20, aggr: 1.05, bluff: .32, station: .18, trap: .2, noise: .03 },
  walt: { vpip: .13, pfr: .09, aggr: .7, bluff: .06, station: .12, trap: .35, noise: .04 },
  rosa: { vpip: .34, pfr: .28, aggr: 1.35, bluff: .5, station: .22, trap: .1, noise: .06 },
  kenji: { vpip: .56, pfr: .42, aggr: 1.8, bluff: .72, station: .42, trap: .05, noise: .1 },
  dez: { vpip: .54, pfr: .07, aggr: .5, bluff: .08, station: .85, trap: .3, noise: .08 }
};
export const LEVELS = {
  friendly: { name: 'Friendly', mix: .0, noise: .13, iters: 260, loosen: 1.25 },
  club: { name: 'Club', mix: .25, noise: .05, iters: 420, loosen: 1 },
  shark: { name: 'Shark', mix: .7, noise: .0, iters: 700, loosen: .95 }
};
export function styleAt(id, level) { const a = STYLES[id], b = STYLES.solid, L = LEVELS[level], o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * L.mix; o.vpip = clamp(o.vpip * L.loosen, .08, .8); o.noise += L.noise; if (level === 'friendly') { o.station = clamp(o.station + .15); o.bluff *= .7; } return o; }

const round5 = (x, bb) => { const s = bb >= 10 ? bb / 2 : 1; return Math.max(1, Math.round(x / s) * s); };
/** choose an action for a computer player. Reads its own cards and the public range book only. */
export function decide(t, seat, book, st, level = 'club', rand = Math.random) {
  const x = t.p[seat], L = t.legal(seat), bb = t.bb, pos = positions(t)[seat], key = keyOf(...x.hole), q = PCTL[key], stackBB = (x.stack + x.bet) / bb, live = t.inHand().filter(o => o.seat !== seat), info = {};
  const raiseTo = v => ({ type: 'raise', to: clamp(round5(v, bb), L.minTo, L.maxTo) }), passive = () => ({ type: L.canCheck ? 'check' : 'fold' }), call = () => ({ type: L.canCheck ? 'check' : 'call' }), nz = () => (rand() - .5) * st.noise;
  const out = (a, why) => { a.info = { ...info, why }; if (a.type === 'raise' && (!L.canRaise)) a.type = L.canCheck ? 'check' : 'call'; if (a.type === 'raise' && a.to > x.bet + x.stack * .62) a.to = L.maxTo; return a; };
  if (t.street === 'preflop') {
    const raises = book.raises, lim = t.p.filter(o => o.bet >= bb && o.seat !== t.bbSeat && !o.folded && o.seat !== seat).length, p = clamp(q + nz(), 0, 1); info.strength = 1 - q;
    const eff = Math.min(stackBB, Math.max(...live.map(o => (o.stack + o.bet) / bb)));
    if (eff <= 11) { const shove = raises ? .09 * (st.vpip / .24) ** .5 + Math.max(0, (6 - eff) * .02) : clamp({ UTG: .16, HJ: .2, CO: .27, BTN: .38, SB: .5, BB: .3 }[pos] * (12 / Math.max(3, eff)) ** .5 * (st.vpip / .24) ** .4, .08, .8); if (p < shove) return out({ type: 'raise', to: L.maxTo }, 'short stack shove'); if (raises && L.toCall / (L.pot + L.toCall) < .22 && p < .5) return out(call(), 'priced in'); return out(passive(), 'waiting'); }
    if (raises === 0) {
      const base = { UTG: .16, HJ: .2, CO: .27, BTN: .42, SB: .36, BB: .16 }[pos] * st.pfr / .19 * (lim ? .7 : 1), play = Math.max(base, base * st.vpip / st.pfr * (pos === 'BB' ? 9 : 1));
      if (p < base) return out(raiseTo(bb * (2.4 + lim + (st.aggr > 1.5 ? rand() * 1.6 : .1 + rand() * .4))), 'open'); if (L.canCheck) return out({ type: 'check' }, 'free look'); if (p < play && st.vpip > .3) return out(call(), 'limp'); if (pos === 'SB' && p < .55) return out(call(), 'complete'); return out(passive(), 'too weak');
    }
    const price = L.toCall / (L.pot + L.toCall), late = ['CO', 'BTN', 'SB'].includes(book.pos[book.lastRaiser]) ? 1.35 : 1, ip = pos === 'BTN' || pos === 'CO' ? 1.15 : 1;
    if (raises === 1) { const three = clamp(.055 * st.aggr * late, .02, .3), cont = clamp((pos === 'BB' ? .42 : .2) * (st.vpip / .24) * late * ip * (price > .4 ? .7 : 1), .05, .85); if (p < three || (st.bluff > .25 && p > .2 && p < .5 && key.endsWith('s') && rand() < st.bluff * .13)) return out(raiseTo(t.currentBet * (pos === 'BB' || pos === 'SB' ? 3.6 : 3)), '3-bet'); if (p < cont || (price < .17 && p < .7)) return out(call(), 'call'); return out(passive(), 'fold'); }
    const top = clamp(.026 * st.aggr, .012, .09), cont = clamp((.075 + st.station * .06) * (st.vpip / .24) ** .5 * (price < .27 ? 1.6 : 1), .02, .4);
    if (p < top) return out(raiseTo(t.currentBet * 2.3), '4-bet'); if (p < cont) return out(call(), 'call'); return out(passive(), 'fold');
  }
  // after the flop
  const B = boardInfo(t.board), ci = comboIndex(...x.hole), river = t.board.length === 5, dr = B.draw[ci], ranges = live.map(o => book.w[o.seat]), e0 = equity(x.hole, t.board, ranges, { iters: LEVELS[level].iters, rand }).eq, e = clamp(e0 + nz() * 1.4), n = live.length, s = e ** (1 / (1 + (n - 1) * .72)), pot = L.pot, last = live.every(o => !t.canAct(o) || o.acted);
  Object.assign(info, { equity: e0, strength: s, draw: dr });
  const size = f => clamp(round5(pot * f, bb), bb, x.stack), wet = t.board.filter(c => suit(c) === suit(t.board[0])).length >= 3 || dr >= 8, spr = x.stack / Math.max(1, pot);
  if (L.canCheck) {
    const vb = .64 - (st.aggr - 1) * .07 + (n - 1) * .02; let f = (wet ? .66 : .45) + rand() * .22 * st.aggr;
    if (s > vb) { if (s > .88 && !river && rand() < st.trap) return out({ type: 'check' }, 'slow play'); if (s > .85) f += .15; return out(raiseTo(size(f)), 'value bet'); }
    const semi = !river && dr >= 8, chance = st.bluff * (semi ? .95 : river ? .36 : .42) * (last ? 1.2 : .75) / n ** 1.2 * (book.lastRaiser === seat && t.board.length === 3 ? 1.7 : 1);
    if (rand() < chance && (semi || s < .5 || river)) return out(raiseTo(size(river ? .62 + rand() * .3 : f)), semi ? 'semi-bluff' : 'bluff'); return out({ type: 'check' }, 'check');
  }
  const need = L.toCall / (pot + L.toCall), real = river ? 1 : dr >= 8 ? 1.02 : .93, adj = e * real + st.station * .24 + (spr > 3 && dr >= 8 ? .04 : 0);
  if (L.canRaise && s > .83 - (st.aggr - 1) * .06 + (L.toCall > pot * .7 ? .05 : 0) && !(rand() < st.trap && !river)) return out(raiseTo(t.currentBet + (pot + L.toCall) * (.6 + rand() * .3)), 'value raise');
  if (L.canRaise && !river && dr >= 8 && rand() < st.bluff * .32) return out(raiseTo(t.currentBet + (pot + L.toCall) * .7), 'semi-bluff raise'); if (L.canRaise && river && e < .25 && rand() < st.bluff * .09) return out(raiseTo(t.currentBet + (pot + L.toCall) * .8), 'bluff raise');
  if (adj > need + .005 + (1 - st.station) * .02) return out(call(), 'price is right'); return out(passive(), 'fold');
}

// ---- the coach
export const GRADES = [{ k: 'best', n: 'Best move', max: .12 }, { k: 'good', n: 'Good', max: .6 }, { k: 'loose', n: 'Inaccuracy', max: 1.8 }, { k: 'mistake', n: 'Mistake', max: 5 }, { k: 'blunder', n: 'Blunder', max: 1e9 }];
export const gradeOf = loss => GRADES.find(g => loss <= g.max);
const pc = x => Math.round(x * 100) + '%';
export function spot(t, seat, book) { // facts about a decision, no advice yet
  const x = t.p[seat], L = t.legal(seat), live = t.inHand().filter(o => o.seat !== seat), pos = positions(t);
  const made = t.board.length ? evalCards([...x.hole, ...t.board]) : null, o = t.board.length && t.board.length < 5 ? outs(x.hole, t.board) : [];
  return { L, pos: pos[seat], posAll: pos, key: keyOf(...x.hole), live, made, madeName: made !== null ? describe(made) : null, outs: o, need: L.toCall ? L.toCall / (L.pot + L.toCall) : 0, spr: Math.min(x.stack, Math.max(...live.map(q => q.stack + q.bet))) / Math.max(1, L.pot), street: t.street, stackBB: x.stack / t.bb };
}
/** estimated value in big blinds of each sensible option, with an explanation */
export function coach(t, seat, book, styles, { iters = 1400, rand = Math.random } = {}) {
  const sp = spot(t, seat, book), x = t.p[seat], L = sp.L, bb = t.bb, ranges = sp.live.map(o => book.w[o.seat]);
  const e = equity(x.hole, t.board, ranges, { iters, rand }); sp.equity = e.eq; const opts = [], add = (type, ev, label, o = {}) => opts.push({ type, ev, label, ...o });
  if (t.street === 'preflop') return pre(t, seat, book, sp, opts, add);
  const river = t.board.length === 5, pot = L.pot, after = sp.live.filter(o => t.canAct(o) && !o.acted).length, real = river ? 1 : clamp((after ? .86 : .97) + (sp.outs.length >= 8 ? .06 : 0), .7, 1.05);
  add(L.canCheck ? 'check' : 'fold', L.canCheck ? pot * e.eq * real * (river ? 1 : .98) + (river ? 0 : Math.max(0, e.eq - .7) * Math.min(x.stack, pot) * .3) : 0, L.canCheck ? 'Check' : 'Fold');
  if (!L.canCheck) add('call', (pot + L.toCall) * e.eq * (river ? 1 : real) - L.toCall + (river ? 0 : Math.max(0, e.eq - .5) * Math.min(x.stack, pot) * .35 + (sp.outs.length >= 8 ? .06 * Math.min(x.stack, pot) : 0)), 'Call');
  if (L.canRaise) {
    const B = boardInfo(t.board), base = pot + L.toCall, seen = new Set();
    for (const [f, n] of [[.33, 'a third of the pot'], [.66, 'two thirds of the pot'], [1, 'the pot'], [9, 'all your chips']]) {
      let to = f > 5 ? L.maxTo : clamp(round5(t.currentBet + base * f, bb), L.minTo, L.maxTo); if (seen.has(to) || (f > 5 && x.stack > pot * 2.6)) continue; seen.add(to);
      const put = to - x.bet, extra = to - t.currentBet; let foldAll = 1; const cr = [];
      for (const o of sp.live) {
        const w = book.w[o.seat], c = new Float32Array(N), st = styles[o.seat] || STYLES.solid, risk = Math.min(extra, o.stack); let tot = 0, keep = 0; const need = risk / (pot + put + risk);
        for (let i = 0; i < N; i++) { if (w[i] < .004 || B.value[i] < 0) continue; const [a, b] = COMBOS[i]; if (a === x.hole[0] || a === x.hole[1] || b === x.hole[0] || b === x.hole[1]) continue; const th = .33 + need * 1.05 - st.station * .36 + (L.toCall ? .14 : 0), k = Math.max(sstep(th, th + .24, B.pct[i]), river ? 0 : clamp(B.draw[i] / 10)); tot += w[i]; keep += w[i] * k; c[i] = w[i] * k; }
        const fe = !t.canAct(o) ? 0 : tot ? 1 - keep / tot : .4; foldAll *= fe; cr.push({ c, call: 1 - fe });
      }
      const callers = cr.sort((a, b) => b.call - a.call), K = callers.filter((q, i) => !i || q.call > .45), rest = callers.filter(q => !K.includes(q)).reduce((m, q) => m * (1 - q.call * .75), 1), ec = equity(x.hole, t.board, K.map(q => q.c), { iters: iters / 3 | 0, rand }).eq * (river ? 1 : .97) * rest, v = Math.min(extra, Math.max(...sp.live.map(o => o.stack))), ev = foldAll * pot + (1 - foldAll) * ((pot + L.toCall + (1 + K.length) * v) * ec - (L.toCall + v) - (river ? .05 : .1) * v * (ec < .72 ? 1 : .2));
      add('raise', ev, `${L.isBet ? 'Bet' : 'Raise to'} ${to}`, { to, size: n, foldEq: foldAll, eqCalled: ec, callers: K.length });
    }
  }
  for (const o of opts) o.ev /= bb; const best = opts.reduce((a, b) => b.ev > a.ev ? b : a); return finish(sp, opts, best, whyPost(t, sp, best, opts));
}
function pre(t, seat, book, sp, opts, add) {
  const { key, pos, L } = sp, r = book.raises, lim = t.p.filter(o => o.bet >= t.bb && ![t.bbSeat, seat].includes(o.seat) && !o.folded).length, rp = r ? book.pos[book.lastRaiser] : null, late = ['CO', 'BTN', 'SB'].includes(rp), q = PCTL[key], bb = t.bb; let act, why, chart, set;
  const eff = Math.min(t.p[seat].stack + t.p[seat].bet, Math.max(...sp.live.map(o => o.stack + o.bet))) / bb; let to = 0;
  if (eff <= 10) { const lim2 = r ? clamp(.10 + (10 - eff) * .012, .08, .3) : clamp({ UTG: .17, HJ: .21, CO: .29, BTN: .42, SB: .55, BB: .4 }[pos] * (10 / Math.max(3, eff)) ** .4, .1, .85); const hu = t.order.length === 2, allin = r === 1 && t.currentBet >= Math.min(eff * bb, t.p[seat].stack + t.p[seat].bet) * .9, solved = hu && !r && pos === 'BTN' ? nash(eff) : hu && allin ? nash(eff, true) : null; act = solved ? (solved.has(key) ? (r ? 'call' : 'raise') : 'fold') : q <= lim2 ? 'raise' : L.canCheck ? 'check' : sp.need < sp.equity * .85 && sp.need < .25 ? 'call' : 'fold'; to = L.maxTo; chart = `Short stack, ${Math.round(eff)} big blinds`; why = solved ? `Heads-up with ${Math.round(eff)} big blinds, push or fold is solved. With ${nice(key)} the answer is to ${act === 'raise' ? 'go all-in' : act}.` : act === 'raise' ? `With ${Math.round(eff)} big blinds there is no room to play later streets, so strong hands go all-in now. ${nice(key)} is in the top ${pc(q)} of hands, good enough from this seat.` : act === 'fold' ? `With ${Math.round(eff)} big blinds you want to shove or fold. ${nice(key)} is not strong enough to shove here, so keep your chips.` : `The price is good enough to see more cards.`; }
  else if (r === 0) { set = OPEN[pos]; chart = pos === 'BB' ? 'Big blind, nobody raised' : `First raise from ${POS[pos]}`; to = clamp(round5(bb * (2.5 + lim), bb), L.minTo, L.maxTo); const good = lim ? q <= ({ UTG: .13, HJ: .15, CO: .19, BTN: .25, SB: .2, BB: .14 }[pos]) : set.has(key); act = good && L.canRaise ? 'raise' : L.canCheck ? 'check' : lim && q < .5 && (key.length === 2 || key[2] === 's') && ['CO', 'BTN', 'SB'].includes(pos) ? 'call' : 'fold'; why = act === 'raise' ? `${nice(key)} is inside the raising range for ${POS[pos]}. Coming in with a raise gives you two ways to win: everyone folds, or you play a bigger pot with a better hand.` : act === 'check' ? `You already have the big blind in, so checking is free. ${nice(key)} is not strong enough to build a pot from out of position.` : act === 'call' ? `Several players limped, so you get a cheap look with a hand that can make something big.` : `${nice(key)} is outside the range for ${POS[pos]}. ${['UTG', 'HJ'].includes(pos) ? 'So many players still have to act that someone usually wakes up with a better hand.' : 'It makes too many second-best hands to be worth the chips.'}`; }
  else { const T = r === 1 ? (pos === 'BB' ? (late ? VS_RAISE.bbLate : VS_RAISE.bbEarly) : late ? VS_RAISE.late : VS_RAISE.early) : r === 2 ? VS_3BET : VS_4BET; chart = r === 1 ? `Facing a raise from ${POS[rp]}` : r === 2 ? 'Facing a re-raise' : 'Facing a 4-bet'; set = new Set([...T.raise, ...T.call]); const st = book.styles[book.lastRaiser] || STYLES.solid, wild = st.pfr > .3 && r === 1; act = T.raise.has(key) && L.canRaise ? 'raise' : T.call.has(key) || T.raise.has(key) || (wild && q < .2) || (sp.need < .15 && q < .6) || (L.toCall >= t.p[seat].stack && sp.equity > sp.need + .03) ? 'call' : 'fold'; if (act === 'call' && L.canCheck) act = 'check'; to = clamp(round5(t.currentBet * (pos === 'BB' || pos === 'SB' ? 3.5 : 3) * (r > 1 ? .75 : 1), bb), L.minTo, L.maxTo); const nm = t.p[book.lastRaiser].name;
    why = act === 'raise' ? (q < .06 ? `${nice(key)} is ahead of almost everything ${nm} raises with. Re-raise to build the pot while you are the favourite.` : `${nice(key)} makes a good re-raising bluff: it blocks strong aces, folds out better hands, and can still flop well when called.`) : act === 'call' ? `${nice(key)} is too good to fold and not strong enough to re-raise. Calling keeps ${nm}'s weaker hands in.` : `${nm} raised from ${POS[rp]}, which means a strong range. ${nice(key)} is usually behind or dominated here, so folding saves money.`; }
  const w = { raise: act === 'raise' ? 0 : -(q > .5 ? 2.6 : q > .3 ? 1.4 : act === 'call' ? .35 : .55) * (r ? 1.7 : 1), fold: act === 'fold' ? 0 : L.canCheck ? -.9 : act === 'raise' ? -(q < .05 ? 5.2 : q < .12 ? 1.7 : .5) : -(q < .12 ? 1.5 : .45), call: act === 'call' ? 0 : act === 'raise' ? -(q < .03 ? .75 : .3) : -clamp((q - .16) * 2.6 + .25, .3, 2) * (r ? 1.3 : 1) * Math.max(1, L.toCall / bb / 2.5), check: act === 'check' ? 0 : -.3 };
  if (L.canCheck) add('check', w.check, 'Check'); else add('fold', w.fold, 'Fold'); if (!L.canCheck) add('call', w.call, 'Call'); if (L.canRaise) add('raise', w.raise, to >= L.maxTo ? 'All-in' : `Raise to ${to}`, { to, size: `${(to / bb).toFixed(1).replace('.0', '')} big blinds` });
  const best = opts.find(o => o.type === act) || opts[0]; return finish({ ...sp, chart, set }, opts, best, why, true);
}
export const POS = { UTG: 'under the gun', HJ: 'the hijack', CO: 'the cutoff', BTN: 'the button', SB: 'the small blind', BB: 'the big blind' };
export function nice(k) { const n = { T: 'Ten', J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace', 9: 'Nine', 8: 'Eight', 7: 'Seven', 6: 'Six', 5: 'Five', 4: 'Four', 3: 'Three', 2: 'Two' }; return k.length === 2 ? `Pocket ${n[k[0]] === 'Six' ? 'Sixes' : n[k[0]] + 's'}` : `${n[k[0]]}-${n[k[1]]} ${k[2] === 's' ? 'suited' : 'offsuit'}`; }
function whyPost(t, sp, best, opts) {
  const n = sp.live.length, who = n === 1 ? t.p[sp.live[0].seat].name : `${n} opponents`, eq = pc(sp.equity), L = sp.L, o = sp.outs.length, dr = o >= 4 ? ` You have ${o} cards that improve you, about ${pc(Math.min(.95, o * (t.board.length === 3 ? .04 : .021)))} to hit ${t.board.length === 3 ? 'by the river' : 'on the river'}.` : '';
  if (best.type === 'fold') return `You have ${sp.madeName.toLowerCase()} and win about ${eq} of the time against ${who}. Calling ${L.toCall} to win ${L.pot} needs ${pc(sp.need)}, so the price is wrong.${dr}`;
  if (best.type === 'call') return `Calling ${L.toCall} to win ${L.pot} needs ${pc(sp.need)}, and you win about ${eq} against the hands ${who} would play this way.${dr} Raising mostly folds out hands you beat.`;
  if (best.type === 'check') return sp.equity > .6 ? `You are ahead often (${eq}), but few worse hands would call a bet here. Checking keeps the pot under control and lets ${who} bluff.` : `You win about ${eq} against ${who}. That is not enough to bet for value, and a bluff would not get enough folds. Take the free card.${dr}`;
  if (best.eqCalled > 1.04 / (1 + (best.callers || 1))) return `${sp.madeName} is about ${eq} to win. Bet for value: when called you still win around ${pc(best.eqCalled)}, so you want more chips in the middle.${best.foldEq > .35 ? ` You also win the pot right away about ${pc(best.foldEq)} of the time.` : ''}`;
  return o >= 6 && best.foldEq < .2 ? `A small bet is worth it here. ${o} cards improve you, and building the pot now pays off when you hit.` : o >= 6 ? `This is a semi-bluff. ${who === t.p[sp.live[0].seat].name ? who : 'They'} should fold about ${pc(best.foldEq)} of the time, and when called you still have ${o} cards that improve you.` : `Your hand rarely wins by checking (${eq}), and a bet should take the pot about ${pc(best.foldEq)} of the time. That is enough folds to make this bluff pay.`;
}
function finish(sp, opts, best, why, chartBased = false) { opts.sort((a, b) => b.ev - a.ev); return { ...sp, opts, best, why, chartBased }; }
/** EV given up, in big blinds, by what the player actually did */
export function lossOf(rep, a) {
  let o = rep.opts.filter(q => q.type === a.type); if (!o.length) return 0; let m = o[0];
  if (a.type === 'raise' && o.length > 1) { const s = o.sort((p, q) => p.to - q.to); if (a.to <= s[0].to) m = s[0]; else if (a.to >= s.at(-1).to) m = s.at(-1); else for (let i = 0; i < s.length - 1; i++) if (a.to >= s[i].to && a.to <= s[i + 1].to) { const k = (a.to - s[i].to) / (s[i + 1].to - s[i].to); m = { ev: s[i].ev + (s[i + 1].ev - s[i].ev) * k }; } }
  let l = Math.max(0, rep.best.ev - m.ev); if (!rep.chartBased && a.type === 'raise' && rep.best.type === 'raise' && Math.abs(Math.log(a.to / rep.best.to)) < .85) l = Math.min(l * .35, .55); // right idea, sensible size: the model is not precise enough to split hairs
  if (rep.chartBased && a.type === 'raise' && rep.best.type === 'raise' && m.to) l += clamp(Math.abs(Math.log(a.to / m.to)) - .45, 0, 2) * .8; return l;
}
