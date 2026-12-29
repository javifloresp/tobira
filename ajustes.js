import { paint } from './colores.js';

const say = (key) => chrome.i18n.getMessage(key);
document.documentElement.lang = chrome.i18n.getUILanguage();
document.title = 'Tobira · ' + say('ajustes');
for (const e of document.querySelectorAll('[data-say]')) e.textContent = say(e.dataset.say);

const { tema = 'auto' } = await chrome.storage.local.get('tema');
for (const one of ['auto', 'claro', 'oscuro']) {
  const label = document.createElement('label'), radio = Object.assign(document.createElement('input'), { type: 'radio', name: 'tema', value: one, checked: one === tema });
  radio.addEventListener('change', async () => { await chrome.storage.local.set({ tema: one }); paint(); });
  label.append(radio, say(one));
  document.getElementById('temas').append(label);
}
// the browser asks before each one, and here it can be taken back
const asked = (what) => what === '*' ? { origins: ['*://*/*'] } : { permissions: [what] };
for (const box of document.querySelectorAll('[data-permiso]')) {
  const want = asked(box.dataset.permiso);
  box.checked = await chrome.permissions.contains(want);
  box.addEventListener('change', async () => {
    if (box.checked) await chrome.permissions.request(want).catch(() => {}); else await chrome.permissions.remove(want).catch(() => {});
    box.checked = await chrome.permissions.contains(want);
  });
}
const key = (await chrome.commands.getAll()).find((c) => c.name === 'abrir')?.shortcut;
document.getElementById('tecla').textContent = key || say('sinTecla');
document.getElementById('cambiar').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
paint();
