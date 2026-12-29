// Puts every chapter into four levels. Add a lesson in lessons.js, course2.js or course3.js and it shows up here.
import { CHAPTERS as BASE } from './lessons.js';
import { FIRST, INTER } from './course2.js';
import { ADV, ELITE } from './course3.js';
import { HANDS } from './hands.js';
const B = Object.fromEntries(BASE.map(c => [c.id, c])), I = Object.fromEntries(INTER.map(c => [c.id, c]));
export const LEVELS = [
  { id: 'beginner', t: 'Beginner', c: 'mango', d: 'Rules, starting hands and the basic maths. After this you beat a friendly home game.', ch: [B.basics, B.preflop, B.maths, FIRST, B.beyond], dr: ['hand', 'winner', 'nuts', 'odds', 'outs', 'preflop'] },
  { id: 'intermediate', t: 'Intermediate', c: 'teal', d: 'Real plans for every street, reading people, and tournaments.', ch: [B.postflop, I.lines, I.pre2, I.maths2, B.reading, B.pro], dr: ['combos', 'alpha', 'bluffev', 'preflop', 'spot'] },
  { id: 'advanced', t: 'Advanced', c: 'coral', d: 'Think in ranges, choose sizes on purpose, and win big rivers.', ch: ADV, dr: ['texture', 'catch', 'alpha', 'bluffev', 'spot'] },
  { id: 'elite', t: 'Elite', c: 'sand', d: 'Game theory, solved endgames, exploitation, Omaha and the professional mindset.', ch: ELITE, dr: ['push', 'catch', 'texture', 'omaha', 'spot'] }
];
export const CHAPTERS = LEVELS.flatMap(l => l.ch.map(c => Object.assign(c, { c: l.c, lv: l.id })));
export const LESSONS = CHAPTERS.flatMap(c => c.L.map(l => Object.assign(l, { ch: c.id, lv: c.lv, col: c.c })));
export const HAND = Object.fromEntries(HANDS.map(h => [h.id, h]));
export { HANDS };
/** placement questions: [lesson, question number], easiest first, three per level */
export const PLACEMENT = [['kickers', 0], ['odds', 0], ['position', 0], ['combos', 1], ['foldeq', 0], ['multiway', 2], ['bluffcatch', 0], ['pickbluffs', 0], ['geo', 0], ['indiff', 0], ['nash', 0], ['bubble2', 2]];
/** which lesson explains a graded decision from the table */
export function studyFor(x) {
  const best = x.best.split(' ')[0].toLowerCase(), did = x.act.split(' ')[0]; if (x.s === 'preflop') return x.need > .42 ? 'threebet' : best === 'raise' ? (did === 'call' ? 'raising' : 'hands') : best === 'fold' ? 'hands' : 'blinds';
  if (x.s === 'river') return best === 'fold' ? 'bigfold' : best === 'call' ? 'bluffcatch' : best === 'check' ? 'river' : did === 'check' ? 'thin' : 'rivervalue'; if (x.need > 0) return best === 'raise' ? 'vsraise' : 'odds'; return x.s === 'turn' ? (best === 'check' ? 'control' : 'barrel') : best === 'check' ? 'texture' : 'cbet';
}
