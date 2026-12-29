// Runs a session: turns engine events into animation, asks the player, plays the computer seats, grades decisions.
import { Table, positions, describe, evalCards, bestFive, shuffled, cards, category, str } from './engine.js';
import { RangeBook, decide, styleAt, coach, lossOf, gradeOf, LEVELS, STYLES } from './brain.js';
import { keyOf } from './ranges.js';
import { S, save, addXp } from './store.js';
import { CHARS } from './lessons.js';
const LAY = { 1: [3], 2: [2, 5], 3: [2, 3, 5], 4: [2, 3, 5, 6], 5: [1, 2, 3, 5, 6] };
export const BLINDS = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [200, 400], [300, 600], [500, 1000], [1000, 2000]]; const PER = 8;
const pause = ms => new Promise(r => setTimeout(r, ms));
export function stackDeck(order, hero, mine, board, rand = Math.random) { // a real shuffle with two hands' worth of cards placed on purpose
  const rest = shuffled(rand, [...mine, ...board]), seq = []; for (let r = 0; r < 2; r++) for (const s of order) seq.push(s === hero ? mine[r] : rest.pop()); seq.push(rest.pop(), ...board.slice(0, 3), rest.pop(), board[3], rest.pop(), board[4]); return [...rest, ...seq.reverse()];
}
export class Game {
  constructor(world, hud) { this.w = world; this.h = hud; this.on = false; }
  async start(c, saved) {
    this.stop(); this.id = {}; const run = this.run = Symbol(); this.c = c; this.on = true; this.fast = false; const ph = LAY[c.ids.length]; this.phys = [0, ...ph]; const sng = c.mode === 'sng', st = sng ? 1500 : c.depth * 2; this.level = 0; const pl = [{ id: 'me', name: 'You', stack: st }, ...c.ids.map(id => ({ id, name: CHARS[id].n, stack: st }))]; if (saved) saved.stacks.forEach((x, i) => pl[i].stack = x);
    const [sb, bb] = sng ? BLINDS[saved?.level || 0] : [1, 2]; this.level = saved?.level || 0; this.t = new Table({ players: pl, sb, bb, button: saved ? saved.btn : Math.floor(Math.random() * pl.length) }); if (saved) { this.t.handNo = saved.hands; for (const p of this.t.p) if (p.stack <= 0) p.gone = true; } this.styles = pl.map(p => p.id === 'me' ? STYLES.solid : styleAt(p.id, c.level)); this.start0 = st; this.sess = { hands: saved?.hands || 0, buys: saved?.buys || 1, last: 0 };
    const w = this.w; w.reset(); w.clearSeats(); w.seatActor(4, 'dealer'); this.t.p.forEach((p, i) => { if (i && p.stack > 0) w.seatActor(this.phys[i], p.id); }); w.speed = 1; this.h.open(this); this.t.p.forEach((p, i) => { w.setStack(this.phys[i], p.stack); this.h.seat(i, p, this.phys[i]); }); w.shoot('hero', 0, 0); w.allLook('board'); this.h.info(this.label()); this.h.refresh(this.t);
    try { await this.loop(run); } catch (e) { if (e !== 'stop') { console.error(e); this.h.crash?.(e); } }
  }
  label() { const t = this.t; return this.c.mode === 'sng' ? `Tournament, blinds ${t.sb}/${t.bb}, ${t.p.filter(x => x.stack > 0 || x.hole.length && !x.folded).length} left` : `${LEVELS[this.c.level].name} table, blinds ${t.sb}/${t.bb}`; }
  stop() { this.run = null; this.on = false; this.h.cancel?.(); this.w.reset?.(); this.w.speed = 1; }
  ck(r) { if (this.run !== r) throw 'stop'; }
  async nap(ms, r) { if (this.fast) ms *= .12; await pause(ms / ({ relaxed: .75, normal: 1, fast: 1.9 }[S.set.pace || 'normal'])); this.ck(r); }
  persist() { const t = this.t; S.session = { c: this.c, stacks: t.p.map(x => x.stack), btn: t.btn, hands: this.sess.hands, level: this.level, buys: this.sess.buys }; }
  async loop(r) {
    const { t, w, h, c } = this;
    while (true) {
      this.ck(r); this.fast = false; w.speed = { relaxed: .85, normal: 1.05, fast: 1.7 }[S.set.pace || 'normal'];
      if (c.mode === 'sng') { const L = Math.min(BLINDS.length - 1, Math.floor(this.sess.hands / PER)); if (L !== this.level) { this.level = L;[t.sb, t.bb] = BLINDS[L]; h.flash(`Blinds go up to ${t.sb}/${t.bb}`); } }
      else { t.p.forEach((p, i) => { if (i && p.stack < c.depth * .7) { p.stack = this.start0; w.setStack(this.phys[i], p.stack); } }); if (t.p[0].stack < t.bb) { S.session = null; save(); await h.rebuy(); this.ck(r); t.p[0].stack = this.start0; this.sess.buys++; w.setStack(0, t.p[0].stack); } }
      if (S.set.tod !== 'sunset' && S.set.tod !== 'night') w.setTod(Math.min(1, this.sess.hands / 22)); h.info(this.label()); await this.hand(r); this.sess.hands++;
      if (c.mode === 'sng') { const out = t.p.filter((p, i) => i && p.stack <= 0 && !p.gone), place = t.p.filter(p => p.stack > 0).length + 1; for (const p of out) { p.gone = true; h.drop(p.seat); } if (t.p[0].stack <= 0 || t.p.filter(p => p.stack > 0).length === 1) { S.session = null; const won = t.p[0].stack > 0; const xp = won ? 160 : place === 2 ? 70 : place === 3 ? 35 : 15; addXp(xp); if (won) { w.shoot('hero'); w.room.fireworks(10); } await h.finish(won ? 1 : place, t.p.length, xp); return; } if (out.length) { for (const p of out) { h.flash(`${p.name} is out`); const a = w.spots[this.phys[p.seat]].actor; w.face(this.phys[p.seat], 'frown'); await this.nap(900, r); if (a) { a.group.visible = false; w.spots[this.phys[p.seat]].actor = null; } } } }
      this.persist(); save();
    }
  }
  async hand(r) {
    const { t, w, h, c } = this; const book = this.book = new RangeBook(t, this.styles); this.log = []; this.flags = {}; let deck; const g = c.guide && this.sess.hands < 2 ? this.sess.hands : -1;
    if (g >= 0) { const n = t.p.length, nb = t.handNo ? t.next(t.btn, x => x.stack > 0) : t.btn, o = Array.from({ length: n }, (_, k) => (nb + 1 + k) % n); deck = g === 0 ? stackDeck(n === 2 ? [nb, (nb + 1) % 2].reverse() : o, 0, cards('Ah Kh'), cards('Kd 7h 2h 9c 4h')) : stackDeck(o, 0, cards('8c 3d'), cards('Kd Qh Jh 9c 4s')); }
    const ev = t.startHand(deck); book.start(); const pos = positions(t); this.pos = pos; h.newHand(t, pos); const hero = t.p[0]; const me = hero.hole;
    await this.play(ev, r);
    while (t.toAct >= 0) {
      this.ck(r); const i = t.toAct, L = t.legal(i), before = [...t.board]; let a, rep = null; h.turn(i); if (i) {
        const ph = this.phys[i]; if (!this.fast && S.set.cam !== 'still') w.shoot('seat', ph, 1.7); const d = decide(t, i, book, this.styles[i], c.level); w.lookAt(ph, 'cards'); const strong = d.info.strength ?? .5, close = d.info.equity !== undefined && L.toCall ? 1 - Math.min(1, Math.abs(d.info.equity - L.toCall / (L.pot + L.toCall)) * 4) : .2, big = L.toCall > L.pot * .4; let ms = 620 + Math.random() * 620 + close * 900 + (big ? 600 : 0); if (d.type === 'fold' && t.street === 'preflop') ms = 380 + Math.random() * 380; if (ms > 1500 && !this.fast) w.gesture(ph, 'think'); else if (Math.random() < .5) w.wait(.4).then(() => w.lookAt(ph, L.toCall ? 'chips' : 'board')); this.tell(t.p[i].id, ph, d, strong); await this.nap(ms, r); a = { type: d.type, to: d.to };
      } else {
        if (S.set.cam !== 'still') w.shoot(t.street === 'preflop' ? 'hero' : 'lean', 0, 2); w.allLook(0); if (!this.fast) w.onSound('turn'); rep = coach(t, 0, book, this.styles); const live = c.coach === 'live' || c.guide; h.coach(rep, t, book, live); if (g >= 0) await this.guide(t.street, rep, r); a = await h.ask(L, t, rep); this.ck(r);
      }
      const evs = t.act(i, a), e = evs[0]; t.boardAt = before; for (const x of evs) book.apply(x); t.boardAt = null; if (rep) this.grade(rep, a, e, before, me); else h.coachWait(t);
      await this.play(evs, r);
    }
    await this.end(r, me);
  }
  tell(id, ph, d, s) {
    const lv = this.c.level, k = lv === 'friendly' ? .95 : lv === 'club' ? .75 : .4; if (Math.random() > k) { if (Math.random() < .12) this.w.face(ph, ['smirk', 'brows', 'think'][Math.random() * 3 | 0]); return; } const bluff = d.type === 'raise' && s < .5, str = s > .82, w = this.w; const T = f => w.wait(.35).then(f);
    if (id === 'dez' && str) T(() => w.lookAt(ph, 'chips')); if (id === 'walt' && str) T(() => { w.face(ph, 'brows'); w.wait(1.6).then(() => w.face(ph, 'neutral')); }); if (id === 'rosa') { if (bluff) T(() => w.lookAt(ph, 'hero')); else if (str) T(() => w.lookAt(ph, 'window')); } if (id === 'kenji' && bluff) T(() => { w.face(ph, 'grin'); w.wait(2.4).then(() => w.face(ph, 'neutral')); });
  }
  grade(rep, a, e, board, me) {
    const act = a.type === 'raise' ? { type: 'raise', to: e.to } : { type: e.type }; const loss = lossOf(rep, act), g = gradeOf(loss), st = S.stats; const rec = { s: rep.street, b: board, k: rep.key, p: rep.pos, act: e.type + (e.to && e.type !== 'check' && e.type !== 'fold' ? ' ' + e.to : ''), best: rep.best.label, why: rep.why, eq: rep.equity, need: rep.need, loss: +loss.toFixed(2), g: g.k, made: rep.madeName, pot: rep.L.pot }; this.log.push(rec); st.grades[g.k] = (st.grades[g.k] || 0) + 1; const q = st.streets[rep.street] ??= [0, 0]; q[0]++; if (g.k === 'best' || g.k === 'good') q[1]++; if (e.type === 'bet' || e.type === 'raise') st.agg++; else if (e.type === 'call') st.calls++; if (rep.street === 'preflop') { if (e.type === 'call' || e.type === 'raise' || e.type === 'bet') this.flags.v = 1; if (e.type === 'raise' || e.type === 'bet') this.flags.p = 1; } if (this.c.coach !== 'off') this.h.graded(rec, g, rep);
  }
  async guide(street, rep, r) { const T = { preflop: this.sess.hands ? 'Your cards are the two at the bottom. This time they are weak: eight-three of different suits. Most hands look like this, and folding them is winning poker.' : 'These two cards are yours, and nobody else can see them. Ace-king of hearts is one of the best starting hands. Raise to make others pay to play.', flop: 'Three shared cards. You paired your king with the best possible side card, and you have four hearts. One more heart makes a flush. Bet.', turn: 'One more shared card. You are still ahead of most hands. Keep betting so that worse hands pay to see the last card.', river: 'The last card is a heart. You have an ace-high flush, the best hand possible here. Bet as much as you think someone will call.' }; const k = street + this.sess.hands; if (this.gd?.[k]) return; (this.gd ??= {})[k] = 1; if (T[street] && !(this.sess.hands && street !== 'preflop')) { await this.h.note(T[street]); this.ck(r); } }
  async play(evs, r) {
    const { t, w, h } = this, P = i => this.phys[i];
    for (let n = 0; n < evs.length; n++) {
      this.ck(r); const e = evs[n]; switch (e.t) {
        case 'hand': w.setButton(P(e.btn)); w.shoot('hero', 0, 2); break; case 'ante': break;
        case 'blind': { const p = t.p[e.seat]; w.setStack(P(e.seat), p.start - e.amt); w.pile('b' + P(e.seat), e.amt, w.spots[P(e.seat)].bet, { yaw: w.spots[P(e.seat)].yaw, from: [w.spots[P(e.seat)].stack], want: 1 }); w.onSound('chips'); h.bubble(e.seat, e.kind === 'sb' ? 'Small blind' : 'Big blind', 'blind'); h.stack(e.seat, p.start - e.amt); h.pot(evs.filter((x, j) => x.t === 'blind' && j <= n).reduce((s, x) => s + x.amt, 0)); await this.nap(240, r); break; }
        case 'deal': h.dealt(); await w.deal(e.order.map(P), t.p[0].hole, t.p[0].hole.length ? 0 : -1); this.ck(r); if (t.p[0].hole.length) h.mine(t); await this.nap(150, r); break;
        case 'action': { const x = t.p[e.seat], ph = P(e.seat); h.bubble(e.seat, { fold: 'Fold', check: 'Check', call: `Call ${e.amt}`, bet: `Bet ${e.to}`, raise: `Raise to ${e.to}` }[e.type] + (e.allin ? ', all-in' : ''), e.type); const big = e.amt > e.potBefore * .8 && e.amt > t.bb * 6 || e.allin; if (e.type === 'fold') { h.folded(e.seat); const f = w.fold(ph); await (this.fast ? 0 : w.wait(.45)); if (!e.seat) f.then(() => { }); } else if (e.type === 'check') await w.check(ph); else { h.stack(e.seat, x.start - this.paid(e.seat, e)); h.pot(e.potBefore + e.amt); if (e.allin && !this.fast) { w.onSound('riser'); w.post.flash = .12; if (S.set.cam !== 'still') w.shoot('low', 0, 1.6); } await w.bet(ph, e.to, x.start - this.paid(e.seat, e), big); if (big) w.allLook(ph === 0 ? 'hero' : ph, ph); } this.ck(r); await this.nap(e.type === 'fold' ? 60 : 200, r); break; }
        case 'refund': h.stack(e.seat, t.p[e.seat].stack); break;
        case 'collect': { const live = t.p.map((p, i) => P(i)); const pot = this.lastPot(evs); await w.collect(pot, live); h.pot(pot); h.clearBubbles(); break; }
        case 'reveal': h.revealAll?.(); if (S.set.cam !== 'still') w.shoot('board', 0, 1.6); for (const s of e.seats) if (s) { w.reveal(P(s), t.p[s].hole); h.show(s, t.p[s].hole); } await this.nap(900, r); if (e.seats.includes(0) || !this.fast) h.odds(t, e.seats, this.boardNow || []); break;
        case 'street': { this.boardNow = e.board; if (S.set.cam !== 'still') w.shoot('board', 0, 2.2); w.allLook('board'); if (e.runout && !this.fast) await this.nap(700, r); await w.board(e.cards, e.board.length - e.cards.length); this.ck(r); h.board(e.board, t); if (e.runout) h.odds(t, t.inHand().map(x => x.seat), e.board); if (!e.runout || !this.fast) await this.nap(e.runout ? 900 : 380, r); break; }
        case 'showdown': { if (S.set.cam !== 'still') w.shoot('board', 0, 1.8); for (const s of e.order) { if (s) { w.reveal(P(s), t.p[s].hole); h.show(s, t.p[s].hole); await this.nap(520, r); } h.bubble(s, describe(e.values[s]), 'show'); } await this.nap(420, r); break; }
        case 'win': await this.win(e, r); break;
      }
    }
  }
  paid(i, e) { const l = this.t.log; let s = 0; const st = {}; for (const x of l) if (x.seat === i) s += x.amt; const b = this.t.sbSeat === i ? Math.min(this.t.sb, this.t.p[i].start) : this.t.bbSeat === i ? Math.min(this.t.bb, this.t.p[i].start) : 0; return s + b; }
  lastPot(evs) { const w = evs.find(e => e.t === 'win'); return w ? Object.values(w.totals).reduce((a, b) => a + b, 0) : this.t.pot; }
  async win(e, r) {
    const { t, w, h } = this, P = i => this.phys[i], ws = Object.keys(e.totals).map(Number); h.hideOdds(); if (!e.uncontested) { const top = e.pots.at(-1).seats[0], five = bestFive([...t.p[ws[0]].hole, ...t.board]); w.highlight(five); h.pboard(t.board, five); await this.nap(500, r); }
    let left = Object.values(e.totals).reduce((a, b) => a + b, 0); const names = ws.map(s => s ? t.p[s].name : 'You'), j = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]; const what = e.uncontested ? '' : ` with ${describe(e.values[ws[0]]).replace(/^(\w)/, x => x.toLowerCase())}`; h.result(ws.length > 1 ? `${j} split ${left}${what}` : `${j} ${ws[0] === 0 ? 'win' : 'wins'} ${left}${what}`, ws.includes(0));
    for (const s of ws) { left -= e.totals[s]; const ph = P(s); if (ph && !this.fast && S.set.cam !== 'still' && ws.length === 1 && e.totals[s] > t.bb * 12) w.shoot('close', ph, 1.5); if (!s && e.totals[s] > t.bb * 40 && !this.fast) w.room.fireworks(5); w.face(ph, 'smile'); w.wait(3.2).then(() => w.face(ph, 'neutral')); await w.award(ph, e.totals[s], t.p[s].stack, left); this.ck(r); h.stack(s, t.p[s].stack); } h.pot(0);
    for (const p of t.p) if (p.seat && p.net < -t.bb * 15) { w.face(P(p.seat), 'frown'); w.gesture(P(p.seat), Math.random() < .5 ? 'shrug' : 'shrug2'); w.wait(3.5).then(() => w.face(P(p.seat), 'neutral')); }
  }
  async end(r, me) {
    const { t, w, h } = this, st = S.stats, net = t.p[0].net / t.bb; if (me.length) { st.hands++; st.net += net; if (this.flags.v) st.vpip++; if (this.flags.p) st.pfr++; const res = t.result; if (!res.uncontested && !t.p[0].folded) { st.sd++; if (res.totals[0]) st.sdw++; } st.line.push(+st.net.toFixed(1)); if (st.line.length > 400) st.line = st.line.filter((_, i) => i % 2); const good = this.log.filter(x => x.g === 'best' || x.g === 'good').length; S.xp += 2 + good * 3; const rec = { n: st.hands, me, board: [...t.board], net: +net.toFixed(1), bb: t.bb, pos: this.pos[0], log: this.log, all: t.p.filter(p => p.hole.length).map(p => ({ n: p.seat ? p.name : 'You', h: p.hole, f: p.folded, net: +(p.net / t.bb).toFixed(1) })), res: h.lastResult }; S.hist.unshift(rec); S.hist.length = Math.min(S.hist.length, 40); save(); this.rec = rec; }
    if (!this.fast || !t.p[0].folded) await h.next(this.rec, this.fast); this.ck(r); w.highlight(null); await w.clear(); h.reset(); this.boardNow = []; await this.nap(120, r);
  }
  skip() { this.fast = true; this.w.speed = 5; }
}
