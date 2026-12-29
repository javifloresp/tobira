// node pruebas/prueba.mjs: un Chromium con perfil temporal, sin pantalla.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { looksLikeAddress, score, mix } from '../piezas.js';
const root = new URL('..', import.meta.url).pathname, shots = root + 'pruebas/';
let bad = 0;
const say = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'BIEN' : 'FALLA', what, more); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
say('direcciones', looksLikeAddress('oni.mx/menu') === 'https://oni.mx/menu' && looksLikeAddress('localhost:3000') === 'http://localhost:3000' && !looksLikeAddress('tacos en mazatlan') && !looksLikeAddress('hola'));
say('acentos y palabras', score('menu oni', 'Menú de Oni', '') > 0 && score('xyz', 'Menú', '') === 0 && mix('#000000', '#ffffff', .5) === '#808080');

const web = createServer((q, r) => { const n = decodeURIComponent(q.url.slice(1)); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'; frame-src 'none'; style-src 'unsafe-inline'" }); r.end('<title>' + n + '</title><body style="background:#f4efe6;font:40px sans-serif;padding:60px">' + n); }).listen(0, '127.0.0.1');
await new Promise((r) => web.once('listening', r));
const base = 'http://127.0.0.1:' + web.address().port + '/';
const dir = mkdtempSync((process.env.TMPDIR || '/tmp') + '/tobira-');
const names = ['Correo', 'Menú de Oni', 'Tablero', 'Documentos'];
const chrome = spawn('chromium', ['--headless=new', '--user-data-dir=' + dir, '--remote-debugging-port=0', '--no-first-run', '--lang=es', '--window-size=1280,800', '--disable-features=DisableLoadExtensionCommandLineSwitch', '--load-extension=' + root, base + encodeURIComponent(names[0])], { stdio: ['ignore', 'ignore', 'pipe'] });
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
  const before = await tabs();
  let s = await open();
  say('enseña las pestañas', (await all(s)).join() === before.map((t) => t.title).join(), (await all(s)).join());
  const color = await run(s, "return getComputedStyle(document.documentElement).getPropertyValue('--color').trim()");
  say('toma los colores', existsSync(root + 'colores.json') ? color !== '#9db4ff' : ['#9db4ff', '#3f57c9'].includes(color), color);
  await key(s, 'g'); await key(s, 'g'); await key(s, 'j'); say('j baja', (await on(s)) === names[1], await on(s));
  await shot(s, 'ver');
  await key(s, 'x'); say('una x no cierra', (await tabs()).length === before.length && await run(s, "return !!document.querySelector('.segura')")); await shot(s, 'cerrar');
  await key(s, 'k'); await key(s, 'j'); await key(s, 'x'); say('moverse la olvida', (await tabs()).length === before.length);
  await key(s, 'x'); await wait(400); say('x x cierra', !(await tabs()).some((t) => t.title === names[1]) && (await tabs()).length === before.length - 1);
  await key(s, 'u'); await wait(900); say('u la recupera', (await tabs()).some((t) => t.title === names[1]));
  await key(s, '/'); await type(s, 'menu'); say('busca sin acentos', (await on(s)) === names[1], (await all(s)).join()); await shot(s, 'buscar');
  await key(s, 'x'); say('escribiendo, la x no cierra', (await tabs()).length === before.length);
  await key(s, 'Enter'); await wait(500); say('Enter va a ella', (await tabs()).find((t) => t.active)?.title === names[1]);
  s = await open(); await key(s, 't'); await type(s, base.slice(7) + 'Nueva'); await shot(s, 'nueva'); await key(s, 'Enter'); await wait(900);
  say('t abre una dirección', (await tabs()).some((t) => t.title === 'Nueva'));
  const page = (await tabs()).find((t) => t.title === names[0]);
  await run(bg, "await chrome.tabs.update(" + page.id + ", {active: true})");
  const strange = await find((t) => t.type === 'page' && t.title === names[0]);
  const ps = await attach(strange.targetId);
  await run(ps, "const f = document.createElement('iframe'); f.src = 'chrome-extension://" + id + "/tobira.html?pase=robado&de=1&en=1'; document.body.append(f)");
  await wait(600);
  const stolen = (await targets()).find((t) => t.type === 'iframe' && t.url.includes('robado'));
  say('una página no puede ponerla por su cuenta', !stolen || await run(await attach(stolen.targetId), "return document.body ? document.body.hidden : true"));
  for (const lie of ['suelta']) {
    await run(ps, "const f = document.createElement('iframe'); f.src = 'chrome-extension://" + id + "/tobira.html?" + lie + "=1&de=1&en=1'; document.body.append(f)"); await wait(700);
    const bad2 = (await targets()).find((t) => t.type === 'iframe' && t.url.includes(lie + '=1'));
    say('ni diciendo que es ' + lie, !!bad2 && await run(await attach(bad2.targetId), 'return document.body.hidden'));
  }
  await run(bg, "await chrome.storage.local.set({tema: 'claro'}); await chrome.tabs.create({url: 'ajustes.html', active: false})");
  const aj = await attach((await find((t) => t.type === 'page' && t.url.endsWith('/ajustes.html'))).targetId); await wait(600);
  say('ajustes', await run(aj, "return [...document.querySelectorAll('input')].map(i => +i.checked).join('') + getComputedStyle(document.documentElement).getPropertyValue('--fondo').trim()") === '010000#f6f6fb');
  await shot(aj, 'ajustes');
  say('sin errores', logs.length === 0, logs.join(' | ').slice(0, 600));
} catch (e) { say('la prueba llegó al final', false, e.stack); }
console.log(bad ? 'HAY FALLAS ' + bad : 'TODO BIEN');
sock.close(); chrome.kill(); web.close(); await wait(500); rmSync(dir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
