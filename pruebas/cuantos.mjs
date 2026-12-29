// node pruebas/cuantos.mjs: que salga una vez y en su lugar. un Chromium con perfil temporal, sin pantalla.
import { spawn } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { looksLikeAddress, score, mix } from '../piezas.js';
// una copia con permiso en todas las páginas: aquí nadie presiona la tecla de verdad
const root = mkdtempSync((process.env.TMPDIR || '/tmp') + '/tobira-copia-') + '/', shots = new URL('.', import.meta.url).pathname;
cpSync(new URL('..', import.meta.url).pathname, root, { recursive: true });
appendFileSync(root + 'fondo.js', '\nglobalThis.toggle = toggle;\n');
const mani = JSON.parse(readFileSync(root + 'manifest.json')); mani.host_permissions = ['<all_urls>']; writeFileSync(root + 'manifest.json', JSON.stringify(mani));
let bad = 0;
const say = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'BIEN' : 'FALLA', what, more); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
say('direcciones', looksLikeAddress('oni.mx/menu') === 'https://oni.mx/menu' && looksLikeAddress('localhost:3000') === 'http://localhost:3000' && !looksLikeAddress('tacos en mazatlan') && !looksLikeAddress('hola'));
say('acentos y palabras', score('menu oni', 'Menú de Oni', '') > 0 && score('xyz', 'Menú', '') === 0 && mix('#000000', '#ffffff', .5) === '#808080');

const web = createServer((q, r) => { const n = decodeURIComponent(q.url.slice(1)); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'; frame-src 'none'; style-src 'unsafe-inline'" }); r.end('<title>' + n + '</title><body style="background:#f4efe6;font:40px sans-serif;padding:60px">' + n + (n === 'Correo' || n === 'Tablero' ? '<textarea id=a style="position:fixed;bottom:10px;left:10px;width:400px;height:60px"></textarea>' : '')); }).listen(0, '127.0.0.1');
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
  const page = (await targets()).find((t) => t.type === 'page' && t.title === names[0]);
  const ps = await attach(page.targetId);
  const win = await run(bg, "return (await chrome.windows.getAll({windowTypes:['normal']}))[0].id");
  const count = async () => ({ pagina: await run(ps, "const f = document.getElementById('tobira-marco'); return f && getComputedStyle(f).opacity === '1' ? 1 : 0"), globo: await run(bg, "return (await chrome.runtime.getContexts({contextTypes: ['POPUP']})).length") });
  // el más alto de cada uno mientras dura, para cachar el que sale y se va
  const press = async () => { const most = { pagina: 0, globo: 0 }; run(bg, 'await toggle()'); for (let i = 0; i < 30; i++) { const c = await count(); for (const k in c) most[k] = Math.max(most[k], c[k]); await wait(40); } return JSON.stringify(most); };
  const only = (where) => JSON.stringify({ pagina: 0, globo: 0, [where]: 1 });
  await cdp('Page.bringToFront', {}, ps); await wait(400);
  let c = await press(); say('en la página, una vez', c === only('pagina'), c);
  await run(bg, 'await toggle()'); await wait(400); c = JSON.stringify(await count()); say('otra vez la quita', !c.includes('1'), c);
  // el cursor: vuelve a donde estaba, y al caer en un chat queda listo para escribir
  const typed = async (sess, k) => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, text: k, code: 'Key' + k.toUpperCase(), windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0) }, sess); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k }, sess); await wait(120); };
  const inFrame = async (code) => { const f = await find((t) => t.type === 'iframe' && t.url.includes('pase=')); const z = await attach(f.targetId); await run(z, code); await wait(700); };
  const text = (sess) => run(sess, "return document.getElementById('a').value + '|' + document.activeElement.id");
  await run(ps, "document.getElementById('a').focus()"); await typed(ps, 'h');
  await run(bg, 'await toggle()'); await wait(600); await run(bg, 'await toggle()'); await wait(400); await typed(ps, 'o');
  c = await text(ps); say('al quitarla sigues escribiendo', c === 'ho|a', c);
  await run(bg, 'await toggle()'); await wait(700);
  await inFrame("for (const k of ['g','g','j','j','Enter']) dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true}))");
  const board = await attach((await targets()).find((t) => t.type === 'page' && t.title === 'Tablero').targetId);
  await typed(board, 'x'); c = await text(board); say('caes en un chat y ya escribes', c === 'x|a', c);
  await run(bg, 'await toggle()'); await wait(700);
  await inFrame("for (const k of ['g','g','Enter']) dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true}))");
  await typed(ps, 'y'); c = await text(ps); say('regresas y sigues donde ibas', c === 'hoy|a', c);
  let stayed = 0;
  for (let i = 0; i < 8; i++) { await run(bg, 'await toggle()'); await wait(1700); if ((await count()).pagina === 1 && (await count()).globo === 0) stayed++; await run(bg, 'await toggle()'); await wait(250); }
  say('se queda puesta, ocho veces de ocho', stayed === 8, stayed);
  // donde no se puede dibujar encima
  await run(bg, "await chrome.tabs.create({ url: 'chrome://version', active: true })"); await wait(1000);
  c = await press(); say('en una página de Chromium, un globo', c === only('globo'), c);
  const gl = (await targets()).find((t) => t.url.includes('suelta=1'));
  if (gl) {
    const g = await attach(gl.targetId); await wait(300);
    say('con sus pestañas y el teclado', await run(g, "return document.querySelectorAll('.fila').length > 3 && document.activeElement.id === 'texto'"), await run(g, 'return innerWidth + "x" + innerHeight'));
    const r = await Promise.race([cdp('Page.captureScreenshot', { format: 'png' }, g), wait(3000).then(() => ({}))]); if (r.result) writeFileSync(shots + 'globo.png', Buffer.from(r.result.data, 'base64'));
  }
  const n1 = (await run(bg, 'return (await chrome.windows.getAll()).length'));
  await run(bg, 'await toggle()'); await wait(500); c = JSON.stringify(await count()); say('otra vez quita el globo', !!gl && !c.includes('1'), c);
  say('ninguna ventana de más', n1 === 1, n1);
  say('sin errores', logs.length === 0, logs.join(' | ').slice(0, 500));
} catch (e) { say('la prueba llegó al final', false, e.stack); }
console.log(bad ? 'HAY FALLAS ' + bad : 'TODO BIEN');
sock.close(); chrome.kill(); web.close(); await wait(500); rmSync(dir, { recursive: true, force: true }); rmSync(root, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
