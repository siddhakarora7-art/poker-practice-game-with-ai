// Nightriver poker engine: cards, evaluator, betting rules, side pots. No DOM, no 3D.
// A card is 0..51: rank = c >> 2 (0 = deuce .. 12 = ace), suit = c & 3 (0 clubs, 1 diamonds, 2 hearts, 3 spades).
export const RANKS = '23456789TJQKA', SUITS = 'cdhs';
export const RANK_NAME = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King', 'Ace'];
export const RANK_PLURAL = RANK_NAME.map(n => n === 'Six' ? 'Sixes' : n + 's');
export const CATS = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
export const rank = c => c >> 2, suit = c => c & 3;
export const card = s => RANKS.indexOf(s[0]) * 4 + SUITS.indexOf(s[1]);
export const cards = s => s.trim() ? s.trim().split(/\s+/).map(card) : [];
export const str = c => RANKS[c >> 2] + SUITS[c & 3];

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function shuffled(rand = Math.random, dead = []) {
  const d = []; for (let i = 0; i < 52; i++) if (!dead.includes(i)) d.push(i);
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

// ---- evaluator: 5 to 7 cards -> integer, higher is better. category << 20 | five 4-bit kickers
const STRAIGHT = new Int8Array(8192).fill(-1), TOP = new Int8Array(8192).fill(-1);
for (let m = 0; m < 8192; m++) {
  for (let h = 12; h >= 4; h--) if ((m >> (h - 4) & 31) === 31) { STRAIGHT[m] = h; break; }
  if (STRAIGHT[m] < 0 && (m & 0b1000000001111) === 0b1000000001111) STRAIGHT[m] = 3;
  for (let h = 12; h >= 0; h--) if (m >> h & 1) { TOP[m] = h; break; }
}
const cnt = new Uint8Array(13), sm = new Int32Array(4), sn = new Uint8Array(4);
function kick(m, n) { let v = 0; for (let i = 0; i < n; i++) { const t = TOP[m]; if (t < 0) { v <<= 4; continue; } v = v << 4 | t; m &= ~(1 << t); } return v; }
export function evaluate(a, b, c, d, e, f = -1, g = -1) {
  cnt.fill(0); sm.fill(0); sn.fill(0);
  const add = x => { const r = x >> 2, s = x & 3; cnt[r]++; sm[s] |= 1 << r; sn[s]++; };
  add(a); add(b); add(c); add(d); add(e); if (f >= 0) add(f); if (g >= 0) add(g);
  const all = sm[0] | sm[1] | sm[2] | sm[3]; let fl = -1;
  for (let s = 0; s < 4; s++) if (sn[s] >= 5) fl = s;
  if (fl >= 0 && STRAIGHT[sm[fl]] >= 0) return 8 << 20 | STRAIGHT[sm[fl]] << 16;
  let q = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
  for (let r = 12; r >= 0; r--) { const n = cnt[r]; if (n === 4) q = r; else if (n === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; } else if (n === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; } }
  if (q >= 0) return 7 << 20 | q << 16 | kick(all & ~(1 << q), 1) << 12;
  if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return 6 << 20 | t1 << 16 | Math.max(t2, p1) << 12;
  if (fl >= 0) return 5 << 20 | kick(sm[fl], 5);
  if (STRAIGHT[all] >= 0) return 4 << 20 | STRAIGHT[all] << 16;
  if (t1 >= 0) return 3 << 20 | t1 << 16 | kick(all & ~(1 << t1), 2) << 8;
  if (p2 >= 0) return 2 << 20 | p1 << 16 | p2 << 12 | kick(all & ~(1 << p1) & ~(1 << p2), 1) << 8;
  if (p1 >= 0) return 1 << 20 | p1 << 16 | kick(all & ~(1 << p1), 3) << 4;
  return kick(all, 5);
}
export const evalCards = cs => evaluate(cs[0], cs[1], cs[2], cs[3], cs[4], cs.length > 5 ? cs[5] : -1, cs.length > 6 ? cs[6] : -1);
export const category = v => v >> 20;
export function describe(v) {
  const c = v >> 20, a = v >> 16 & 15, b = v >> 12 & 15;
  switch (c) {
    case 8: return a === 12 ? 'Royal flush' : `Straight flush, ${RANK_NAME[a]} high`;
    case 7: return `Four ${RANK_PLURAL[a]}`;
    case 6: return `Full house, ${RANK_PLURAL[a]} full of ${RANK_PLURAL[b]}`;
    case 5: return `Flush, ${RANK_NAME[a]} high`;
    case 4: return `Straight, ${RANK_NAME[a]} high`;
    case 3: return `Three ${RANK_PLURAL[a]}`;
    case 2: return `Two pair, ${RANK_PLURAL[a]} and ${RANK_PLURAL[b]}`;
    case 1: return `Pair of ${RANK_PLURAL[a]}`;
    default: return `${RANK_NAME[a]} high`;
  }
}
/** the five cards that make the best hand */
export function bestFive(cs) {
  let best = -1, pick = null; const n = cs.length;
  if (n <= 5) return [...cs];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < (n === 7 ? n : i + 2); j++) {
    const h = cs.filter((_, k) => k !== i && (n === 6 || k !== j)); const v = evalCards(h);
    if (v > best) { best = v; pick = h; }
  }
  return pick;
}

// ---- the table
export const STREETS = ['preflop', 'flop', 'turn', 'river', 'showdown'];
export class Table {
  /** players: [{id,name,stack}] ; a player with stack 0 is out */
  constructor({ players, sb = 1, bb = 2, ante = 0, button = 0, rand = Math.random }) {
    this.p = players.map((x, i) => ({ seat: i, hole: [], bet: 0, total: 0, folded: true, allin: false, acted: false, ...x }));
    this.sb = sb; this.bb = bb; this.ante = ante; this.btn = button; this.rand = rand; this.handNo = 0; this.street = 'idle'; this.board = []; this.toAct = -1; this.log = [];
  }
  alive() { return this.p.filter(x => x.stack > 0 || (x.hole.length && !x.folded)); }
  inHand() { return this.p.filter(x => x.hole.length && !x.folded); }
  next(i, ok) { const n = this.p.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (ok(this.p[j])) return j; } return -1; }
  get pot() { return this.p.reduce((s, x) => s + x.total, 0); }
  startHand(deck) {
    const ev = [], seated = this.p.filter(x => x.stack > 0); if (seated.length < 2) throw Error('not enough players');
    this.handNo++; this.board = []; this.log = []; this.street = 'preflop'; this.deck = deck ? [...deck] : shuffled(this.rand); this.result = null;
    for (const x of this.p) Object.assign(x, { hole: [], bet: 0, total: 0, folded: x.stack <= 0, allin: false, acted: false, start: x.stack, mayRaise: true });
    if (this.p[this.btn].stack <= 0 || this.handNo > 1) this.btn = this.next(this.btn, x => x.stack > 0);
    const hu = seated.length === 2, live = x => x.stack > 0;
    this.sbSeat = hu ? this.btn : this.next(this.btn, live); this.bbSeat = this.next(this.sbSeat, live);
    ev.push({ t: 'hand', no: this.handNo, btn: this.btn, sb: this.sbSeat, bb: this.bbSeat });
    if (this.ante) for (const x of seated) { const a = Math.min(this.ante, x.stack); x.stack -= a; x.total += a; if (!x.stack) x.allin = true; ev.push({ t: 'ante', seat: x.seat, amt: a }); }
    const post = (i, amt, kind) => { const x = this.p[i], a = Math.min(amt, x.stack); x.stack -= a; x.bet += a; x.total += a; if (!x.stack) x.allin = true; ev.push({ t: 'blind', kind, seat: i, amt: a }); };
    const order = []; let s = this.btn; for (let k = 0; k < seated.length; k++) { s = this.next(s, x => seated.includes(x)); order.push(s); }
    post(this.sbSeat, this.sb, 'sb'); post(this.bbSeat, this.bb, 'bb');
    for (let r = 0; r < 2; r++) for (const i of order) this.p[i].hole.push(this.deck.pop());
    this.order = order; ev.push({ t: 'deal', order });
    this.currentBet = this.bb; this.minRaise = this.bb; this.aggressor = -1; this.lastFull = this.bb;
    this.toAct = this.next(this.bbSeat, x => this.canAct(x));
    if (this.toAct < 0 || this.settled()) this.advance(ev);
    return ev;
  }
  canAct(x) { return x.hole.length && !x.folded && !x.allin; }
  settled() { // nobody left who still owes a decision
    const a = this.p.filter(x => this.canAct(x)); if (!a.length) return true;
    if (a.length === 1 && a[0].bet >= Math.max(...this.p.map(x => x.bet))) return this.inHand().length > 1 ? true : true;
    return a.every(x => x.acted && x.bet === this.currentBet);
  }
  legal(i = this.toAct) {
    const x = this.p[i], toCall = Math.min(Math.max(0, this.currentBet - x.bet), x.stack), max = x.bet + x.stack;
    const others = this.p.some(o => o !== x && this.canAct(o));
    const canRaise = max > this.currentBet && x.mayRaise && others;
    const min = Math.min(this.currentBet + this.minRaise, max);
    return { seat: i, toCall, canCheck: toCall === 0, canRaise, minTo: min, maxTo: max, isBet: this.currentBet === 0, pot: this.pot, currentBet: this.currentBet };
  }
  act(i, a) {
    if (i !== this.toAct) throw Error(`seat ${i} acted out of turn (expected ${this.toAct})`);
    const x = this.p[i], L = this.legal(i), ev = []; let type = a.type, put = 0;
    if (type === 'check' && !L.canCheck) throw Error('cannot check'); if (type === 'call' && L.canCheck) type = 'check';
    const before = { pot: this.pot, toCall: L.toCall, bet: this.currentBet };
    if (type === 'fold') x.folded = true;
    else if (type === 'call') put = L.toCall;
    else if (type === 'raise') {
      if (!L.canRaise) throw Error('raising is closed'); let to = Math.round(a.to); to = Math.max(L.minTo, Math.min(L.maxTo, to));
      put = to - x.bet; const by = to - this.currentBet, full = by >= this.minRaise; type = this.currentBet === 0 ? 'bet' : 'raise';
      for (const o of this.p) if (o !== x && this.canAct(o)) { if (full) o.mayRaise = true; else if (o.acted) o.mayRaise = false; o.acted = false; }
      if (full) this.minRaise = by; this.currentBet = to; this.aggressor = i;
    }
    x.stack -= put; x.bet += put; x.total += put; x.acted = true; if (!x.stack && type !== 'fold') x.allin = true;
    const e = { t: 'action', seat: i, type, amt: put, to: x.bet, allin: x.allin, street: this.street, ...{ potBefore: before.pot, toCall: before.toCall, betBefore: before.bet } };
    ev.push(e); this.log.push({ ...e, board: [...this.board] });
    if (this.inHand().length === 1 || this.settled()) this.advance(ev); else this.toAct = this.next(i, o => this.canAct(o) && (!o.acted || o.bet < this.currentBet));
    return ev;
  }
  advance(ev) {
    this.toAct = -1; const live = this.inHand(); this.refund(ev);
    if (live.length === 1) { const w = live[0], amt = this.pot; w.stack += amt; ev.push({ t: 'collect' }, { t: 'win', uncontested: true, pots: [{ amt, seats: [w.seat], eligible: [w.seat], share: { [w.seat]: amt } }], totals: { [w.seat]: amt } }); this.finish(ev.at(-1)); return; }
    ev.push({ t: 'collect' });
    for (const x of this.p) { x.bet = 0; x.acted = false; x.mayRaise = true; } this.currentBet = 0; this.minRaise = this.bb; 
    const runout = this.p.filter(x => this.canAct(x)).length < 2;
    if (runout && this.street !== 'river' && !this.shown) { this.shown = true; ev.push({ t: 'reveal', seats: live.map(x => x.seat) }); }
    if (this.street === 'river') return this.showdown(ev);
    const n = this.street === 'preflop' ? 3 : 1; this.street = STREETS[STREETS.indexOf(this.street) + 1]; this.deck.pop(); const c = []; for (let k = 0; k < n; k++) c.push(this.deck.pop()); this.board.push(...c);
    ev.push({ t: 'street', street: this.street, cards: c, board: [...this.board], runout });
    if (runout) return this.advance(ev);
    this.toAct = this.next(this.btn, x => this.canAct(x));
  }
  refund(ev) { // uncalled part of the biggest bet goes back
    const s = [...this.p].sort((a, b) => b.total - a.total), d = s[0].total - s[1].total;
    if (d > 0 && !s[0].folded) { s[0].total -= d; s[0].bet = Math.max(0, s[0].bet - d); s[0].stack += d; if (s[0].stack) s[0].allin = false; ev.push({ t: 'refund', seat: s[0].seat, amt: d }); }
  }
  pots() {
    const lv = [...new Set(this.inHand().map(x => x.total))].sort((a, b) => a - b), out = []; let prev = 0;
    for (const l of lv) { let amt = 0; for (const x of this.p) amt += Math.max(0, Math.min(x.total, l) - prev); const el = this.inHand().filter(x => x.total >= l).map(x => x.seat); if (amt > 0) { const q = out.at(-1); if (q && q.eligible.length === el.length) q.amt += amt; else out.push({ amt, eligible: el }); } prev = l; }
    const over = this.p.reduce((s, x) => s + Math.max(0, x.total - prev), 0); if (over && out.length) out.at(-1).amt += over; return out;
  }
  showdown(ev) {
    this.street = 'showdown'; const live = this.inHand(), val = {}; for (const x of live) val[x.seat] = evalCards([...x.hole, ...this.board]);
    const pots = this.pots(), totals = {}, dist = s => (s - this.btn - 1 + this.p.length) % this.p.length;
    for (const q of pots) {
      const best = Math.max(...q.eligible.map(s => val[s])); q.seats = q.eligible.filter(s => val[s] === best).sort((a, b) => dist(a) - dist(b)); q.share = {}; const each = Math.floor(q.amt / q.seats.length); let odd = q.amt - each * q.seats.length;
      for (const s of q.seats) { const g = each + (odd-- > 0 ? 1 : 0); q.share[s] = g; totals[s] = (totals[s] || 0) + g; this.p[s].stack += g; }
    }
    const first = this.aggressor >= 0 && !this.p[this.aggressor].folded ? this.aggressor : this.next(this.btn, x => live.includes(x));
    ev.push({ t: 'showdown', order: live.map(x => x.seat).sort((a, b) => ((a - first + 9) % 9) - ((b - first + 9) % 9)), values: val }); ev.push({ t: 'win', uncontested: false, pots, totals, values: val }); this.finish(ev.at(-1));
  }
  finish(w) { for (const x of this.p) { x.net = x.stack - x.start; x.bet = 0; x.total = 0; x.allin = false; } this.shown = false; this.street = 'done'; this.toAct = -1; this.result = w; }
}
/** position names for the seats dealt in, e.g. {3:'BTN',4:'SB',...} */
export function positions(t) {
  const o = t.order, n = o.length, m = {}; if (n === 2) { m[t.sbSeat] = 'BTN'; m[t.bbSeat] = 'BB'; return m; }
  const names = { 3: ['SB', 'BB', 'BTN'], 4: ['SB', 'BB', 'CO', 'BTN'], 5: ['SB', 'BB', 'HJ', 'CO', 'BTN'], 6: ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN'] }[n] || ['SB', 'BB', 'UTG', 'UTG', 'HJ', 'CO', 'BTN'].slice(0, n);
  o.forEach((s, i) => m[s] = names[i]); return m;
}
