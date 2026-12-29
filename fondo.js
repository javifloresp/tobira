// Opens the launcher over the page, or in the balloon of its own icon where a page
// cannot be drawn on (a new tab, the settings, a site that refuses it).
const passes = new Set();
// frames that have not said they are up: the page may refuse them
const waiting = new Map();
// These run in the page. What was being written in is remembered when the frame
// takes the keyboard, and gets it back when the frame goes.
function remove() {
  const frame = document.getElementById('tobira-marco'), was = globalThis.tobiraAntes;
  if (!frame) return;
  frame.remove();
  globalThis.tobiraAntes = null;
  if (!was?.box?.isConnected) return;
  was.box.focus({ preventScroll: true });
  if (was.range && was.range.startContainer.isConnected) { const s = getSelection(); s.removeAllRanges(); s.addRange(was.range); }
}
// You land in a tab. If nothing in it has the keyboard and it has a box to write in
// at the foot, as a chat does, that box takes it.
function land() {
  const now = document.activeElement;
  if (now && now !== document.body && now !== document.documentElement) return;
  const boxes = [...document.querySelectorAll('textarea, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]')].filter((b) => {
    const r = b.getBoundingClientRect();
    return r.width > 80 && r.height > 10 && r.bottom > innerHeight * .6 && r.top < innerHeight && !b.disabled && !b.readOnly && getComputedStyle(b).visibility === 'visible';
  });
  boxes.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom)[0]?.focus({ preventScroll: true });
}
async function goTo(id, windowId) {
  await chrome.tabs.update(id, { active: true });
  await chrome.windows.update(windowId, { focused: true });
  // only where it may: the tabs you have opened it in, or every site if you said so
  await chrome.scripting.executeScript({ target: { tabId: id }, func: land }).catch(() => {});
}

// the balloon is part of the browser, and has the keyboard as soon as it opens
const inBalloon = (tab) => chrome.action.openPopup({ windowId: tab.windowId }).catch(() => {});
async function shut() {
  if ((await chrome.runtime.getContexts({ contextTypes: ['POPUP'] })).length === 0) return false;
  chrome.runtime.sendMessage({ cierra: true }).catch(() => {});
  return true;
}

// Runs in the page too. It answers whether it was there already.
function draw(src) {
  const old = document.getElementById('tobira-marco');
  if (old) return 'estaba';
  let box = document.activeElement;
  while (box?.shadowRoot?.activeElement) box = box.shadowRoot.activeElement;
  const s = getSelection();
  globalThis.tobiraAntes = { box: box === document.body ? null : box, range: box?.isContentEditable && s.rangeCount ? s.getRangeAt(0).cloneRange() : null };
  const frame = document.createElement('iframe');
  frame.id = 'tobira-marco';
  frame.src = src;
  // unseen until it says it is up: a page that refuses it would show an error over itself
  // the same scheme as what is inside: with another one the browser paints it opaque
  frame.style.cssText = 'all:initial;position:fixed;inset:0;width:100vw;height:100vh;border:0;z-index:2147483647;color-scheme:dark;background:transparent;opacity:0';
  document.documentElement.append(frame);
  frame.focus();
  return 'abierta';
}

async function toggle(tab) {
  if (await shut()) return;
  if (!tab) [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab) return;
  // a pass for one use: a page that puts this frame by itself gets nothing
  const pass = crypto.randomUUID();
  passes.add(pass);
  setTimeout(() => passes.delete(pass), 5000);
  try {
    const src = chrome.runtime.getURL(`tobira.html?pase=${pass}&de=${tab.windowId}&en=${tab.id}`);
    // set before it is drawn: it may be up before the drawing answers
    clearTimeout(waiting.get(tab.id));
    waiting.set(tab.id, setTimeout(async () => {
      waiting.delete(tab.id);
      passes.delete(pass);
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: remove }).catch(() => {});
      await inBalloon(tab);
    }, 1200));
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: draw, args: [src] });
    if (result === 'estaba') {
      clearTimeout(waiting.get(tab.id));
      waiting.delete(tab.id);
      passes.delete(pass);
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: remove });
    }
  } catch (e) {
    console.debug('Tobira:', e.message);
    passes.delete(pass);
    clearTimeout(waiting.get(tab.id));
    waiting.delete(tab.id);
    await inBalloon(tab);
  }
}

chrome.commands.onCommand.addListener((name, tab) => {
  if (name === 'abrir') toggle(tab);
});
chrome.runtime.onMessage.addListener((ask, from, answer) => {
  if (ask.pase !== undefined) {
    // it has loaded, so nothing refuses it: from here it decides by itself
    const good = passes.delete(ask.pase);
    if (good && from.tab) { clearTimeout(waiting.get(from.tab.id)); waiting.delete(from.tab.id); }
    answer(good);
    return;
  }
  // loading takes the keyboard away from the frame, so it is given again
  if (ask.enfoca && from.tab) {
    chrome.scripting.executeScript({ target: { tabId: from.tab.id }, func: () => document.getElementById('tobira-marco')?.focus() }).then(() => answer(true), () => answer(false));
    return true;
  }
  if (ask.ve) { goTo(ask.ve, ask.ventana); return; }
  if (ask.lista && from.tab) {
    chrome.scripting.executeScript({ target: { tabId: from.tab.id }, func: () => { const f = document.getElementById('tobira-marco'); if (f) { f.style.opacity = 1; f.focus(); } } }).catch(() => {});
    return;
  }
  // the page did not have the keyboard (you were in the address bar)
  if (ask.sinTeclado) {
    chrome.scripting.executeScript({ target: { tabId: ask.sinTeclado }, func: remove }).catch(() => {});
    chrome.tabs.get(ask.sinTeclado).then(inBalloon);
    return;
  }
  if (ask.quitar && from.tab)
    chrome.scripting.executeScript({ target: { tabId: from.tab.id }, func: remove }).catch(() => {});
});
