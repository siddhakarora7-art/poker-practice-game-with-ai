// Progress: saved in this browser at once, and to the signed-in viewer's private space when the page has one.
const KEY = 'nightriver.v1', fresh = () => ({ at: 0, lessons: {}, xp: 0, drills: {}, stats: { hands: 0, net: 0, vpip: 0, pfr: 0, agg: 0, calls: 0, sd: 0, sdw: 0, grades: {}, streets: {}, line: [] }, hist: [], set: {}, session: null, exams: {}, miss: {}, walk: {}, start: null });
export let S = fresh(); let doc = null, tm = null; const subs = new Set(), mem = {};
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) S = merge(fresh(), j); } catch { }
function merge(a, b) { return { ...a, ...b, stats: { ...a.stats, ...(b.stats || {}) }, lessons: { ...a.lessons, ...(b.lessons || {}) }, drills: { ...a.drills, ...(b.drills || {}) }, set: { ...a.set, ...(b.set || {}) } }; }
export function save(now) { S.at = Date.now(); const js = JSON.stringify(S); try { localStorage.setItem(KEY, js); } catch { mem.x = S; } window.nrNative?.save(js); if (!doc) return; clearTimeout(tm); tm = setTimeout(push, now ? 0 : 2500); }
let busy = false; async function push() { if (busy) { tm = setTimeout(push, 1500); return; } busy = true; try { await doc.set(JSON.parse(JSON.stringify({ ...S, hist: S.hist.slice(0, 12) }))); } catch { } busy = false; }
export const onSync = f => subs.add(f);
export async function connect() {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const d = db.doc('data/users/' + id + '/nightriver'), s = await d.get(); if (s.metadata?.fromCache && !s.exists) return;
    if (s.exists) { const r = JSON.parse(JSON.stringify(s.data())); const a = S, newer = (r.at || 0) > (a.at || 0); const base = merge(fresh(), newer ? r : a), oth = newer ? a : r; for (const m of ['lessons', 'exams', 'walk']) { base[m] ??= {}; for (const k in oth[m] || {}) base[m][k] = Math.max(base[m][k] || 0, oth[m][k]); } base.xp = Math.max(base.xp || 0, oth.xp || 0); if ((oth.stats?.hands || 0) > base.stats.hands) { base.stats = { ...base.stats, ...oth.stats }; if (oth.hist?.length > base.hist.length) base.hist = oth.hist; } S = base; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } subs.forEach(f => f()); }
    doc = d; save();
  } catch { }
}
export function addXp(n) { S.xp += n; save(); }
export const RANKS_XP = [[0, 'Railbird'], [150, 'Home game hero'], [450, 'Regular'], [1000, 'Grinder'], [2000, 'Closer'], [3500, 'High roller'], [6000, 'Table captain'], [9000, 'Professional'], [13000, 'Nightriver legend']];
export const rankNow = () => { let i = 0; while (i + 1 < RANKS_XP.length && S.xp >= RANKS_XP[i + 1][0]) i++; const a = RANKS_XP[i], b = RANKS_XP[i + 1]; return { name: a[1], next: b?.[1], k: b ? (S.xp - a[0]) / (b[0] - a[0]) : 1, left: b ? b[0] - S.xp : 0 }; };
