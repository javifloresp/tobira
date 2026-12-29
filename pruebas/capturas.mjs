// node pruebas/capturas.mjs [en|es]: las imágenes del README, con pestañas inventadas. un Chromium con perfil temporal, sin pantalla.
import { spawn } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { looksLikeAddress, score, mix } from '../piezas.js';
// una copia con permiso en todas las páginas: aquí nadie presiona la tecla de verdad
const lang = process.argv[2] || 'en';
const root = mkdtempSync((process.env.TMPDIR || '/tmp') + '/tobira-copia-') + '/', shots = new URL('../docs/media/', import.meta.url).pathname;
cpSync(new URL('..', import.meta.url).pathname, root, { recursive: true });
appendFileSync(root + 'fondo.js', '\nglobalThis.toggle = toggle;\n');
const mani = JSON.parse(readFileSync(root + 'manifest.json')); mani.host_permissions = ['<all_urls>']; writeFileSync(root + 'manifest.json', JSON.stringify(mani));
let bad = 0;
const say = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'BIEN' : 'FALLA', what, more); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
say('direcciones', looksLikeAddress('oni.mx/menu') === 'https://oni.mx/menu' && looksLikeAddress('localhost:3000') === 'http://localhost:3000' && !looksLikeAddress('tacos en mazatlan') && !looksLikeAddress('hola'));
say('acentos y palabras', score('menu oni', 'Menú de Oni', '') > 0 && score('xyz', 'Menú', '') === 0 && mix('#000000', '#ffffff', .5) === '#808080');

const say2 = (en, es) => lang === 'es' ? es : en;
const site = [
  [say2('Sourdough, day by day', 'Masa madre, día por día'), '#c9773b', 'M'], [say2('Inbox (3)', 'Bandeja de entrada (3)'), '#d9485f', '@'], [say2('Trip to Oaxaca', 'Viaje a Oaxaca'), '#2f8f83', 'O'],
  [say2('Night bus timetable', 'Horarios del camión nocturno'), '#4a63d6', 'B'], [say2('Moka pot: the right grind', 'Cafetera italiana: la molienda'), '#7a5138', 'C'], [say2('Garden notes', 'Notas del jardín'), '#5a9440', 'J']];
const web = createServer((q, r) => {
  const [n, icon] = decodeURIComponent(q.url.slice(1)).split('.'), one = site[+n] || site[0];
  if (icon) { r.writeHead(200, { 'content-type': 'image/svg+xml' }); r.end('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="' + one[1] + '"/><text x="16" y="23" font-family="sans-serif" font-weight="700" font-size="19" fill="#fff" text-anchor="middle">' + one[2] + '</text></svg>'); return; }
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  const p = '<p>' + say2('Feed it at the same hour, keep it warm, and write down how much it grew. By the fifth day it doubles before lunch.', 'Aliméntala a la misma hora, tenla en un lugar tibio y anota cuánto creció. Al quinto día se duplica antes de la comida.') + '</p>';
  r.end('<title>' + one[0] + '</title><link rel="icon" href="/' + n + '.svg"><body style="margin:0;background:#efe7da;color:#33271c;font:20px/1.6 Georgia,serif"><main style="max-width:760px;margin:70px auto"><h1 style="font-size:52px;line-height:1.1;margin:0 0 24px">' + one[0] + '</h1>' + p.repeat(6) + '</main>');
}).listen(0, '127.0.0.1');
await new Promise((r) => web.once('listening', r));
const base = 'http://127.0.0.1:' + web.address().port + '/';
const dir = mkdtempSync((process.env.TMPDIR || '/tmp') + '/tobira-');
const names = ['0', '1', '2', '3', '4', '5'];
const chrome = spawn('chromium', ['--headless=new', '--user-data-dir=' + dir, '--remote-debugging-port=0', '--no-first-run', '--lang=' + lang, '--window-size=1280,900', '--force-device-scale-factor=2', '--disable-features=DisableLoadExtensionCommandLineSwitch', '--load-extension=' + root, base + encodeURIComponent(names[0])], { stdio: ['ignore', 'ignore', 'pipe'] });
let err = '';
const ws = await new Promise((ok, no) => { chrome.stderr.on('data', (d) => { err += d; const m = err.match(/ws:[^ \n]+/); if (m) ok(m[0].trim()); }); setTimeout(() => no(new Error(err)), 15000); });
const sock = new WebSocket(ws); await new Promise((r) => sock.onopen = r);
let n = 0; const calls = new Map(), logs = [];
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { calls.get(m.id)?.(m); calls.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const cdp = (method, params = {}, sessionId) => new Promise((r) => { calls.set(++n, r); sock.send(JSON.stringify({ id: n, method, params, sessionId })); });
const targets = async () => (await cdp('Target.getTargets')).result.targetInfos;
const attach = async (id) => { const s = (await cdp('Target.attachToTarget', { targetId: id, flatten: true })).result.sessionId; await cdp('Runtime.enable', {}, s); return s; };
const run = async (s, code) => { const r = await cdp('Runtime.evaluate', { expression: '(async () => {' + code + '})()', awaitPromise: true, returnByValue: true }, s); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
const find = async (test, times = 40) => { for (let i = 0; i < times; i++) { const t = (await targets()).find(test); if (t) return t; await wait(100); } return null; };
try {
  await wait(1500);
  const sw = await find((t) => t.type === 'service_worker' && t.url.endsWith('fondo.js'));
  say('carga', !!sw, sw?.url);
  const bg = await attach(sw.targetId);
  for (const x of names.slice(1)) await run(bg, 'await chrome.tabs.create({ url: ' + JSON.stringify(base + encodeURIComponent(x)) + ', active: false })');
  await wait(800);
  const cmds = await run(bg, "return await chrome.commands.getAll()");
  say('su atajo', cmds.some((c) => c.name === 'abrir' && c.shortcut), JSON.stringify(cmds.map((c) => c.shortcut)));
  const tabs = () => run(bg, "return (await chrome.tabs.query({})).filter(t => !t.url.startsWith('chrome-extension')).map(t => ({id:t.id,title:t.title,active:t.active,url:t.url}))");
  const id = sw.url.split('/')[2];
  // como ventana suelta, que es la misma página
  const open = async () => {
    await run(bg, "const [t] = await chrome.tabs.query({active:true}); await chrome.tabs.create({url: 'tobira.html?suelta=1&de=' + t.windowId + '&en=' + t.id, active: false})");
    const t = await find((x) => x.type === 'page' && x.url.includes(id + '/tobira.html'));
    const s = await attach(t.targetId); await wait(500); return s;
  };
  const key = async (s, k) => { await run(s, "window.dispatchEvent(new KeyboardEvent('keydown', {key: " + JSON.stringify(k) + ", bubbles: true, cancelable: true}))").catch(() => {}); await wait(120); };
  const type = async (s, text) => { await run(s, "const i = document.getElementById('texto'); i.value = " + JSON.stringify(text) + "; i.dispatchEvent(new Event('input'))"); await wait(350); };
  const all = (s) => run(s, "return [...document.querySelectorAll('.nombre')].map(e => e.textContent)");
  const on = (s) => run(s, "return document.querySelector('.elegida .nombre')?.textContent");
  const shot = async (s, name) => { if (name !== 'ver' && name !== 'cerrar') await cdp('Page.bringToFront', {}, s); await cdp('Emulation.setDeviceMetricsOverride', { width: 660, height: 560, deviceScaleFactor: 1.5, mobile: false }, s); await wait(250); const r = await Promise.race([cdp('Page.captureScreenshot', { format: 'png' }, s), wait(4000).then(() => ({}))]); if (r.result) writeFileSync(shots + name + '.png', Buffer.from(r.result.data, 'base64')); };
  await run(bg, "await chrome.storage.local.set({ tema: 'oscuro' })"); await wait(2500);
  const page = (await targets()).find((t) => t.type === 'page' && t.url.endsWith('/0'));
  const ps = await attach(page.targetId);
  await cdp('Page.bringToFront', {}, ps);
  const take = async (name) => { await wait(500); writeFileSync(shots + name + (lang === 'es' ? '-es' : '') + '.png', Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, ps)).result.data, 'base64')); };
  await run(bg, 'await toggle()'); await wait(900);
  // sin el 127.0.0.1 de la prueba
  const fr = await attach((await targets()).find((t) => t.type === 'iframe' && t.url.includes('pase=')).targetId);
  await run(fr, "document.head.append(Object.assign(document.createElement('style'), { textContent: '.fila:not(.segura) .nota { visibility: hidden }' }))");
  const keys = (...k) => run(fr, 'for (const k of ' + JSON.stringify(k) + ") dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))");
  await keys('g', 'g', 'j', 'j'); await take('go');
  await keys('j', 'x'); await take('close');
  await keys('Escape', '/'); await run(fr, "const i = document.getElementById('texto'); i.value = '" + say2('gar', 'jar') + "'; i.dispatchEvent(new Event('input'))"); await take('find');
} catch (e) { say('la prueba llegó al final', false, e.stack); }
console.log(bad ? 'HAY FALLAS ' + bad : 'TODO BIEN');
sock.close(); chrome.kill(); web.close(); await wait(500); rmSync(dir, { recursive: true, force: true }); rmSync(root, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
