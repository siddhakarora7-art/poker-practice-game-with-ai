// Everything that only exists inside the phone app. The game calls window.nrNative and works the same without it.
import { Capacitor, SystemBars } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { SplashScreen } from '@capacitor/splash-screen';
import { KeepAwake } from '@capacitor-community/keep-awake';
const KEY = 'nightriver.v1', quiet = p => Promise.resolve(p).catch(() => { });
let last = 0, tm = null, pend = null, buzz = true;
const hit = s => quiet(Haptics.impact({ style: s })), note = t => quiet(Haptics.notification({ type: t }));
const FEEL = { turn: () => hit(ImpactStyle.Medium), tick: () => hit(ImpactStyle.Light), good: () => hit(ImpactStyle.Light), bad: () => note(NotificationType.Warning), win: () => note(NotificationType.Success), knock: () => hit(ImpactStyle.Light), chipsBig: () => hit(ImpactStyle.Medium), riser: () => hit(ImpactStyle.Heavy), boom: () => hit(ImpactStyle.Heavy) };
const flush = () => { clearTimeout(tm); if (pend) { const value = pend; pend = null; quiet(Preferences.set({ key: KEY, value })); } };
window.nrNative = {
  platform: Capacitor.getPlatform(),
  feel(n) { const t = Date.now(); if (!buzz || !FEEL[n] || t - last < 70) return; last = t; FEEL[n](); },
  /** web storage can be cleared by the system, so progress also goes to the phone's own app storage */
  save(js) { pend = js; try { buzz = JSON.parse(js).set?.buzz !== false; } catch { } clearTimeout(tm); tm = setTimeout(flush, 700); },
  awake(on) { quiet(on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()); },
  ready() { quiet(SplashScreen.hide({ fadeOutDuration: 350 })); }
};
export async function start() {
  document.documentElement.classList.add('app', Capacitor.getPlatform()); quiet(SystemBars.hide());
  try { const { value } = await Preferences.get({ key: KEY }); if (value) { const a = JSON.parse(value), b = JSON.parse(localStorage.getItem(KEY) || '{}'); buzz = a.set?.buzz !== false; if ((a.at || 0) > (b.at || 0)) localStorage.setItem(KEY, value); } } catch { }
  App.addListener('backButton', () => { if (!window.nrBack?.()) App.minimizeApp(); });
  App.addListener('appStateChange', ({ isActive }) => { window.nrPause?.(!isActive); if (isActive) quiet(SystemBars.hide()); else flush(); });
}
