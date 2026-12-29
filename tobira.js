import { looksLikeAddress, score, plain } from './piezas.js';
import { paint } from './colores.js';

const say = (key, ...parts) => chrome.i18n.getMessage(key, parts);

const args = new URLSearchParams(location.search);
// loose, in the balloon of the icon. Any other page that puts this in a frame and
// says it is that gets nothing.
const loose = args.has('suelta') && window.top === window;
const [mine] = loose ? await chrome.tabs.query({ active: true, currentWindow: true }) : [];
const home = mine?.windowId ?? Number(args.get('de')), here = mine?.id ?? Number(args.get('en'));
const $ = (id) => document.getElementById(id);
const list = $('lista'), input = $('texto');
const put = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });

// «ver»: letters are orders. «buscar»: you write to find. «nueva»: you write what to open.
let mode = 'ver', rows = [], at = 0, sure = null, sureTimer = 0, tabs = [], turn = 0;

function leave() {
  if (loose) window.close();
  else chrome.runtime.sendMessage({ quitar: true });
}

const icon = (url) => chrome.runtime.getURL('_favicon/') + '?' + new URLSearchParams({ pageUrl: url, size: '32' });
const site = (url) => { try { const u = new URL(url); return u.hostname.replace(/^www[.]/, '') || u.protocol.replace(':', ''); } catch { return ''; } };

async function readTabs() {
  // one of its pages open as a tab: it is not one of yours
  const all = (await chrome.tabs.query({})).filter((t) => !(t.url || '').startsWith(chrome.runtime.getURL('')));
  const order = [home, ...new Set(all.map((t) => t.windowId))];
  tabs = all.sort((a, b) => order.indexOf(a.windowId) - order.indexOf(b.windowId) || a.index - b.index);
}
const asTab = (t) => ({ kind: 'tab', id: t.id, windowId: t.windowId, title: t.title || t.url || say('sinTitulo'), url: t.url || '', note: site(t.url || ''), here: t.id === here });
function toOpen(text) {
  const url = looksLikeAddress(text);
  return url ? { kind: 'go', url, title: say('irA', plain(url)), note: say('pestanaNueva') } : { kind: 'find', text, title: say('buscarEn', text), note: say('pestanaNueva') };
}

async function build() {
  const mine = ++turn, text = input.value.trim(), chosen = rows[at];
  const next = [];
  if (mode === 'nueva') {
    next.push(text ? toOpen(text) : { kind: 'blank', title: say('enBlanco'), note: 'Enter' });
  } else if (!text) {
    const windows = [...new Set(tabs.map((t) => t.windowId))];
    for (const id of windows) {
      const own = tabs.filter((t) => t.windowId === id).map(asTab);
      if (windows.length > 1) own[0].head = id === home ? say('estaVentana') : say('otraVentana');
      next.push(...own);
    }
  } else {
    const found = tabs.map(asTab).map((r) => ({ ...r, rank: score(text, r.title, r.url) })).filter((r) => r.rank > 0).sort((a, b) => b.rank - a.rank);
    const seen = new Set(found.map((r) => r.url));
    const [marks, past] = await Promise.all([
      // both are off until you turn them on in the settings
      chrome.bookmarks?.search(text) ?? [],
      chrome.history?.search({ text, maxResults: 30, startTime: Date.now() - 90 * 864e5 }) ?? [],
    ]);
    if (mine !== turn) return;
    const pick = (from, most) => {
      const out = [];
      for (const e of from) {
        if (out.length >= most) break;
        if (!e.url || seen.has(e.url)) continue;
        seen.add(e.url);
        out.push({ kind: 'page', title: e.title || e.url, url: e.url, note: site(e.url) });
      }
      return out;
    };
    const groups = [[found, say('pestanas')], [pick(marks, 4), say('favoritos')], [pick(past.sort((a, b) => b.visitCount - a.visitCount), 5), say('historial')], [[toOpen(text)], say('abrir')]];
    for (const [group, head] of groups) if (group.length) { group[0].head = head; next.push(...group); }
  }
  rows = next;
  const same = chosen && chosen.id !== undefined ? rows.findIndex((r) => r.id === chosen.id) : -1;
  at = text || mode === 'nueva' ? 0 : same >= 0 ? same : Math.max(0, Math.min(at, rows.length - 1));
  show();
}

function show() {
  list.replaceChildren();
  if (rows.length === 0) list.append(put('div', 'nada', say('nada')));
  rows.forEach((row, i) => {
    if (row.head) list.append(put('h2', '', row.head));
    const asked = sure !== null && sure === row.id;
    const line = put('div', 'fila' + (i === at ? ' elegida' : '') + (row.here ? ' aqui' : '') + (asked ? ' segura' : ''), '');
    line.setAttribute('role', 'option');
    line.setAttribute('aria-selected', String(i === at));
    const mark = row.url ? Object.assign(new Image(), { src: icon(row.url), alt: '' }) : put('span', 'icono', row.kind === 'find' ? '/' : '+');
    line.append(mark, put('span', 'nombre', row.title), put('span', 'nota', asked ? say('confirma') : row.note));
    line.addEventListener('mousedown', (e) => { e.preventDefault(); at = i; go(); });
    list.append(line);
    if (i === at) requestAnimationFrame(() => line.scrollIntoView({ block: 'nearest' }));
  });
  document.documentElement.classList.toggle('escribe', mode !== 'ver');
  $('signo').textContent = mode === 'nueva' ? '+' : mode === 'buscar' ? '/' : '›';
  input.readOnly = mode === 'ver';
  input.placeholder = mode === 'nueva' ? say('escribeDireccion') : mode === 'buscar' ? say(chrome.bookmarks || chrome.history ? 'escribeTodo' : 'escribeBusca') : say('paraBuscar');
  $('cuenta').textContent = tabs.length === 1 ? say('una') : say('varias', String(tabs.length));
  const keys = mode === 'ver' ? [['j k', 'mover'], ['Enter', 'ir'], ['x x', 'cerrar'], ['t', 'nueva'], ['u', 'recuperar'], ['/', 'buscar'], ['Esc', 'salir']] : [['↑ ↓', 'mover'], ['Enter', 'abrir'], ['Esc', 'regresar']];
  $('teclas').replaceChildren(...keys.map(([k, does]) => { const s = put('span', '', ''); s.append(put('kbd', '', k), say(does)); return s; }));
}

function unsure() { clearTimeout(sureTimer); sure = null; }
function move(by) {
  unsure();
  at = Math.max(0, Math.min(rows.length - 1, at + by));
  show();
}
function change(to) {
  unsure();
  mode = to;
  input.value = '';
  build();
  input.focus();
}

async function go() {
  const row = rows[at];
  if (!row) return;
  const open = (url) => chrome.tabs.create({ windowId: home, url, active: true });
  if (row.kind === 'tab') {
    // the background does it: this one may be gone before it ends
    chrome.runtime.sendMessage({ ve: row.id, ventana: row.windowId });
  } else if (row.kind === 'find') {
    // your own search engine. In one go: the balloon closes when another tab comes
    await chrome.search.query({ text: row.text, disposition: 'NEW_TAB' });
  } else {
    await open(row.kind === 'blank' ? undefined : row.url);
  }
  leave();
}
async function shut() {
  const row = rows[at];
  if (!row || row.kind !== 'tab') return;
  if (sure !== row.id) {
    unsure();
    sure = row.id;
    sureTimer = setTimeout(() => { sure = null; show(); }, 2500);
    show();
    return;
  }
  unsure();
  // closing the last one would close the window, and the browser with it
  if ((await chrome.tabs.query({ windowId: row.windowId })).length === 1) await chrome.tabs.create({ windowId: row.windowId });
  await chrome.tabs.remove(row.id);
  await readTabs();
  rows = rows.filter((r) => r.id !== row.id);
  at = Math.min(at, Math.max(0, rows.length - 1));
  build();
}
async function back() {
  unsure();
  const last = (await chrome.sessions.getRecentlyClosed({ maxResults: 10 })).find((s) => s.tab);
  if (!last) return;
  const { tab } = await chrome.sessions.restore(last.tab.sessionId);
  // it comes back in view; you stay where you were
  await chrome.tabs.update(here, { active: true }).catch(() => {});
  await readTabs();
  await build();
  at = Math.max(0, rows.findIndex((r) => r.id === tab?.id));
  show();
}

chrome.runtime.onMessage.addListener((m) => { if (m.cierra && loose) window.close(); });

let first = false;
addEventListener('keydown', (e) => {
  const stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.isComposing) return;
  if (e.key === 'Enter') { stop(); go(); return; }
  if (e.key === 'ArrowDown' || e.ctrlKey && (e.key === 'j' || e.key === 'n')) { stop(); move(1); return; }
  if (e.key === 'ArrowUp' || e.ctrlKey && (e.key === 'k' || e.key === 'p')) { stop(); move(-1); return; }
  if (e.key === 'Escape') {
    stop();
    if (sure !== null) { unsure(); show(); }
    else if (mode !== 'ver') change('ver');
    else leave();
    return;
  }
  if (mode !== 'ver' || e.ctrlKey || e.altKey || e.metaKey) return;
  stop();
  const g = first;
  first = false;
  switch (e.key) {
    case 'j': move(1); break;
    case 'k': move(-1); break;
    case 'g': if (g) move(-rows.length); else first = true; break;
    case 'G': move(rows.length); break;
    case 'l': go(); break;
    case 'i': case 'o': case '/': change('buscar'); break;
    case 't': case 'n': change('nueva'); break;
    case 'x': if (!e.repeat) shut(); break;
    case 'u': back(); break;
    case 'q': leave(); break;
  }
}, true);
input.addEventListener('input', () => { unsure(); build(); });
if (!loose) document.body.addEventListener('mousedown', (e) => { if (e.target === document.body) leave(); });

document.documentElement.lang = chrome.i18n.getUILanguage();
if (loose || await chrome.runtime.sendMessage({ pase: args.get('pase') })) {
  document.documentElement.classList.toggle('suelta', loose);
  document.documentElement.classList.toggle('globo', loose);
  await Promise.all([paint(), readTabs()]);
  await build();
  at = Math.max(0, rows.findIndex((r) => r.here));
  show();
  document.body.hidden = false;
  input.focus();
  if (!loose) {
    // it is still unseen: first, whether the keyboard is here. In the address bar it
    // is not, and then it goes to the balloon instead of showing twice.
    for (let i = 0; i < 4 && !document.hasFocus(); i++) {
      await chrome.runtime.sendMessage({ enfoca: true });
      input.focus();
      await new Promise((r) => setTimeout(r, 40));
    }
    if (!document.hasFocus()) chrome.runtime.sendMessage({ sinTeclado: here });
    else chrome.runtime.sendMessage({ lista: true });
  }
}
