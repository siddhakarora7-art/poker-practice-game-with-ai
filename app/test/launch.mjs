// Opens the installed app on an Android phone or emulator with the network off and plays it.
// Usage: node test/launch.mjs path/to/app.apk   (the apk must be built with webContentsDebuggingEnabled)
import { execFileSync } from 'node:child_process'; import fs from 'node:fs';
const APK = process.argv[2], PKG = 'com.nightriver.poker', OUT = process.env.SHOTS || '.', wait = ms => new Promise(r => setTimeout(r, ms));
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim(), sh = c => adb('shell', c), quiet = f => { try { return f(); } catch { return ''; } };
const shot = n => fs.writeFileSync(`${OUT}/${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 28 }));
let bad = 0; const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? `  (${extra})` : ''}`); if (!ok) bad++; };
async function page() { // connect to the web view through the debugging port
  for (let i = 0; i < 90; i++, await wait(1000)) {
    const pid = quiet(() => sh(`pidof ${PKG}`)); if (!pid) continue; quiet(() => adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`));
    const l = await fetch('http://localhost:9333/json').then(r => r.json()).catch(() => null), t = l?.find(x => /localhost/.test(x.url)); if (t) return cdp(t.webSocketDebuggerUrl);
  } throw Error('the app never opened its page');
}
export async function cdp(url) {
  const ws = new WebSocket(url), pend = new Map(), errors = []; let id = 0; await new Promise((k, j) => { ws.onopen = k; ws.onerror = () => j(Error('could not connect')); });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); pend.get(m.id)?.(m); pend.delete(m.id); };
  const send = (method, params = {}) => new Promise(k => { pend.set(++id, k); ws.send(JSON.stringify({ id, method, params })); }); await send('Runtime.enable');
  const ev = async expression => { const { result: r } = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || 'script error'); return r.result.value; };
  const until = async (x, s) => { for (const end = Date.now() + s * 1000; Date.now() < end; await wait(400)) if (await ev(x)) return true; return false; }; return { ev, until, errors, close: () => ws.close() };
}
const open = () => sh(`am start -W -n ${PKG}/.MainActivity`);
export async function play(p) {
  await p.ev(`nr.post.render = () => {}; [...document.querySelectorAll('.ml button')][0].click()`); // the picture is checked above; skip drawing so slow machines can play
  return p.until(`(() => { const q = document.querySelector('#note'); if (!q.hidden) q.querySelector('button').click(); const a = [...document.querySelectorAll('#act .ab')].filter(x => x.offsetParent); if (a.length) (a.find(x => /Next|Check|Call/.test(x.textContent)) || a.at(-1)).click(); return (nrGame.sess?.hands || 0) >= 1; })()`, 150);
}
if (APK) {
  adb('install', '-r', '-t', APK); sh('cmd connectivity airplane-mode enable'); quiet(() => sh(`pm clear ${PKG}`)); adb('logcat', '-c'); console.log('Android', sh('getprop ro.build.version.release'), open().match(/TotalTime: \d+/)?.[0]);
  let p = await page(); const t = Date.now(); check('game loads with no internet', await p.until('!!window.ready', 180), `${((Date.now() - t) / 1000).toFixed(0)}s`);
  console.log(await p.ev(`JSON.stringify({ platform: nrNative.platform, webview: navigator.userAgent.match(/Chrome.[0-9]+/)[0], screen: innerWidth + 'x' + innerHeight, quality: nr.qn, insets: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top') })`));
  check('running as the native app', await p.ev(`nrNative.platform === 'android'`)); await wait(6000); shot('1-menu'); check('no Android crash', !quiet(() => adb('logcat', '-d')).includes('FATAL EXCEPTION'));
  check('plays a full hand', await play(p)); await p.ev(`(() => { const r = Object.getPrototypeOf(nr.post).render; nr.post.render = function (...a) { nr.post.render = () => {}; r.apply(nr.post, a); }; })()`); await wait(5000); shot('2-table');
  sh('input keyevent 4'); await wait(1500); check('Back button asks before leaving', await p.ev(`/Leave the table/.test(document.querySelector('#sheet:not([hidden])')?.textContent || '')`)); await p.ev(`[...document.querySelectorAll('#sheet button')].find(b => b.textContent === 'Leave')?.click()`); await wait(1500);
  check('page errors', !p.errors.length, p.errors.slice(0, 2).join(' | ')); await p.ev(`localStorage.clear()`); p.close(); sh(`am force-stop ${PKG}`); await wait(1500); open(); p = await page(); await p.until('!!window.ready', 180);
  check('progress survives closing the app and clearing web data', await p.ev(`JSON.parse(localStorage.getItem('nightriver.v1') || '{}').stats?.hands >= 1`)); await wait(5000); shot('3-reopened');
  sh('input keyevent 4'); await wait(2500); check('Back on the menu goes to the home screen', !quiet(() => sh('dumpsys activity activities | grep -m1 ResumedActivity')).includes(PKG));
  const v = (await fetch('http://localhost:9333/json').catch(() => null)) && quiet(() => sh('dumpsys audio | grep -c com.nightriver')); console.log('audio entries', v || 0); p.close(); console.log(bad ? `${bad} problem(s)` : 'All good'); process.exit(bad ? 1 : 0);
}
