// Starting-hand notation, reference charts and range weights.
import { RANKS } from './engine.js';
export const COMBOS = []; export const COMBO_KEY = [];
const R = c => c >> 2, S = c => c & 3;
export function keyOf(a, b) { let x = R(a), y = R(b); if (x < y) [x, y] = [y, x]; return x === y ? RANKS[x] + RANKS[x] : RANKS[x] + RANKS[y] + (S(a) === S(b) ? 's' : 'o'); }
for (let a = 1; a < 52; a++) for (let b = 0; b < a; b++) { COMBOS.push([a, b]); COMBO_KEY.push(keyOf(a, b)); }
export const comboIndex = (a, b) => { if (a < b) [a, b] = [b, a]; return a * (a - 1) / 2 + b; };
/** 13x13 grid, row/col from ace down: pairs on the diagonal, suited above, offsuit below */
export const GRID = []; for (let i = 12; i >= 0; i--) for (let j = 12; j >= 0; j--) GRID.push(i === j ? RANKS[i] + RANKS[i] : i > j ? RANKS[i] + RANKS[j] + 's' : RANKS[j] + RANKS[i] + 'o');
export const combosOf = k => k.length === 2 ? 6 : k[2] === 's' ? 4 : 12;
export function parse(txt) {
  const out = new Set(), r = c => RANKS.indexOf(c);
  for (const tok of txt.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = tok.match(/^([2-9TJQKA])([2-9TJQKA])([so]?)(\+|-([2-9TJQKA])([2-9TJQKA])[so]?)?$/); if (!m) throw Error('bad range ' + tok);
    const [, a, b, t, ext, , lo] = m, x = r(a), y = r(b);
    if (x === y) { const from = ext === '+' ? x : ext ? r(lo) : x, to = ext === '+' ? 12 : x; for (let i = Math.min(from, to); i <= Math.max(from, to); i++) out.add(RANKS[i] + RANKS[i]); }
    else { const from = ext && ext !== '+' ? r(lo) : y, to = ext === '+' ? x - 1 : y; for (let i = Math.min(from, to); i <= Math.max(from, to); i++) out.add(a + RANKS[i] + t); }
  }
  return out;
}
export const pct = set => [...set].reduce((s, k) => s + combosOf(k), 0) / 1326;
// Solid beginner-to-intermediate charts for 6-handed, 100 big blinds, first player in for a raise.
export const OPEN = {
  UTG: parse('55+,A2s+,KTs+,QTs+,JTs,T9s,98s,87s,76s,AJo+,KQo'),
  HJ: parse('44+,A2s+,K9s+,Q9s+,J9s+,T9s,98s,87s,76s,65s,ATo+,KJo+'),
  CO: parse('22+,A2s+,K6s+,Q8s+,J8s+,T8s+,97s+,86s+,75s+,65s,54s,A8o+,A5o,KTo+,QTo+,JTo'),
  BTN: parse('22+,A2s+,K2s+,Q3s+,J5s+,T6s+,96s+,85s+,75s+,64s+,53s+,43s,A2o+,K8o+,Q9o+,J9o+,T8o+,98o'),
  SB: parse('22+,A2s+,K2s+,Q4s+,J6s+,T7s+,96s+,85s+,75s+,64s+,53s+,A2o+,K7o+,Q9o+,J9o+,T9o')
};
OPEN.BB = OPEN.BTN;
// Facing one raise, by how early the raise came from.
export const VS_RAISE = {
  early: { raise: parse('QQ+,AKs,AKo,A5s,A4s'), call: parse('22-JJ,ATs-AQs,KJs+,QJs,JTs,T9s,98s,AQo') },
  late: { raise: parse('TT+,AJs+,KQs,AQo+,A5s-A2s,K9s,76s,65s'), call: parse('22-99,A6s-ATs,KTs-KJs,QTs+,J9s+,T9s,98s,87s,ATo-AJo,KJo+,QJo') },
  bbEarly: { raise: parse('QQ+,AKs,AKo,A5s,A4s'), call: parse('22-JJ,A2s-AQs,K9s+,Q9s+,J9s+,T8s+,97s+,86s+,75s+,65s,54s,ATo-AQo,KJo+,QJo') },
  bbLate: { raise: parse('TT+,AJs+,KQs,AQo+,A5s-A2s,K8s,T8s,97s,86s'), call: parse('22-99,A6s-ATs,K2s-KJs,Q4s+,J6s+,T6s+,96s+,85s+,74s+,64s+,53s+,43s,A2o-AJo,K8o+,Q9o+,J9o+,T9o,98o') }
};
export const VS_3BET = { raise: parse('QQ+,AKs,AKo'), call: parse('88-JJ,AJs-AQs,KQs,QJs,JTs,T9s,AQo') };
export const VS_4BET = { raise: parse('KK+,AKs'), call: parse('QQ,AKo') };
// all 169 hands ordered by all-in equity against a random hand (computed by tests/order.mjs)
export let ORDER = []; export const PCTL = {};
export function setOrder(list) { ORDER = list; let acc = 0; for (const k of list) { acc += combosOf(k); PCTL[k] = acc / 1326; } }
export const topPct = p => new Set(ORDER.filter(k => PCTL[k] <= p + 1e-9));
setOrder('AA KK QQ JJ TT 99 88 AKs 77 AQs AKo AQo AJs ATs AJo 66 KQs ATo A9s KJs A8s KQo A7s KTs KJo A9o 55 QJs A6s A5s A8o QTs KTo A4s K9s A7o A3s K8s A6o JTs A5o K7s QTo Q9s A2s K9o QJo K6s 44 A4o K8o A3o K5s Q8s JTo J9s Q9o K4s A2o K7o T9s K6o K3s Q7s J8s 33 Q6s Q8o K5o J9o K2s Q5s T8s J7s K4o K3o T9o Q7o Q4s J8o Q3s 98s J6s Q6o K2o 22 T7s Q2s J5s Q5o T8o J7o T6s 97s Q4o J4s Q3o J3s 98o J6o T7o 87s J2s J5o 96s T5s Q2o 86s T4s T6o 97o 95s J4o T3s T2s J2o 87o J3o 76s 85s 94s 96o T5o T4o 75s 93s 86o 65s 84s 92s 76o 95o 54s T3o T2o 74s 85o 83s 93o 64s 94o 82s 75o 65o 73s 53s 63s 92o 84o 43s 64o 74o 72s 54o 52s 83o 42s 62s 73o 82o 53o 63o 32s 43o 72o 52o 62o 42o 32o'.split(' '));
export const EQ_RANDOM = {"22":0.505,"33":0.536,"44":0.569,"55":0.601,"66":0.635,"77":0.662,"88":0.686,"99":0.72,"AA":0.854,"KK":0.826,"QQ":0.795,"JJ":0.773,"TT":0.754,"AKs":0.663,"AQs":0.659,"AKo":0.651,"AQo":0.651,"AJs":0.649,"ATs":0.642,"AJo":0.636,"KQs":0.635,"ATo":0.631,"A9s":0.627,"KJs":0.627,"A8s":0.614,"KQo":0.613,"A7s":0.611,"KTs":0.61,"KJo":0.607,"A9o":0.607,"QJs":0.6,"A6s":0.599,"A5s":0.597,"A8o":0.597,"QTs":0.595,"KTo":0.595,"A4s":0.593,"K9s":0.59,"A7o":0.587,"A3s":0.587,"K8s":0.586,"A6o":0.58,"JTs":0.577,"A5o":0.576,"K7s":0.576,"QTo":0.576,"Q9s":0.574,"A2s":0.574,"K9o":0.574,"QJo":0.573,"K6s":0.571,"A4o":0.568,"K8o":0.563,"A3o":0.56,"K5s":0.559,"Q8s":0.556,"JTo":0.555,"J9s":0.555,"Q9o":0.554,"K4s":0.553,"A2o":0.55,"K7o":0.55,"T9s":0.543,"K6o":0.543,"K3s":0.54,"Q7s":0.538,"J8s":0.537,"Q6s":0.535,"Q8o":0.533,"K5o":0.533,"J9o":0.53,"K2s":0.53,"Q5s":0.529,"T8s":0.525,"J7s":0.52,"K4o":0.52,"K3o":0.519,"T9o":0.518,"Q7o":0.515,"Q4s":0.515,"J8o":0.514,"Q3s":0.512,"98s":0.509,"J6s":0.509,"Q6o":0.507,"K2o":0.506,"T7s":0.503,"Q2s":0.501,"J5s":0.501,"Q5o":0.498,"T8o":0.498,"J7o":0.495,"T6s":0.493,"97s":0.493,"Q4o":0.491,"J4s":0.491,"Q3o":0.486,"J3s":0.48,"98o":0.48,"J6o":0.479,"T7o":0.478,"87s":0.474,"J2s":0.474,"J5o":0.473,"96s":0.473,"T5s":0.469,"Q2o":0.468,"86s":0.467,"T4s":0.466,"T6o":0.462,"97o":0.46,"95s":0.457,"J4o":0.457,"T3s":0.456,"T2s":0.455,"J2o":0.45,"87o":0.45,"J3o":0.45,"76s":0.449,"85s":0.447,"94s":0.443,"96o":0.441,"T5o":0.441,"T4o":0.436,"75s":0.436,"93s":0.433,"86o":0.431,"65s":0.43,"84s":0.427,"92s":0.425,"76o":0.423,"95o":0.422,"54s":0.419,"T3o":0.419,"T2o":0.418,"74s":0.417,"85o":0.412,"83s":0.409,"93o":0.407,"64s":0.406,"94o":0.406,"82s":0.404,"75o":0.403,"65o":0.399,"73s":0.398,"53s":0.396,"63s":0.395,"92o":0.394,"84o":0.393,"43s":0.39,"64o":0.383,"74o":0.382,"72s":0.381,"54o":0.378,"52s":0.377,"83o":0.376,"42s":0.374,"62s":0.374,"73o":0.367,"82o":0.365,"53o":0.364,"63o":0.363,"32s":0.359,"43o":0.357,"72o":0.345,"52o":0.344,"62o":0.341,"42o":0.332,"32o":0.324};
