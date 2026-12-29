import { mix } from './piezas.js';

// The theme you chose: the system's, light, dark, or a file of colours beside this
// one, that another program may keep up to date (docs/colours.md). It is also the
// first thing tried until you choose.
let was = '';
export async function paint() {
  const root = document.documentElement, { tema = 'auto' } = await chrome.storage.local.get('tema');
  root.dataset.tema = tema;
  if (tema === 'claro' || tema === 'oscuro') { root.removeAttribute('style'); was = ''; return; }
  const text = await fetch(chrome.runtime.getURL('colores.json'), { cache: 'no-store' }).then((r) => r.text()).catch(() => '');
  if (!text || text === was) return;
  try {
    const c = JSON.parse(text), ground = c.surface, main = c.primary;
    const set = (name, value) => root.style.setProperty('--' + name, value);
    set('fondo', mix(ground, main, .13)); set('campo', mix(ground, main, .25)); set('alto', mix(ground, main, .36));
    set('elegido', mix(ground, main, .32)); set('letra', c.onSurface); set('letra2', c.onSurfaceVariant);
    set('letra3', mix(ground, c.onSurface, .62)); set('color', main); set('ambar', c.error);
    was = text;
  } catch { /* not a file of colours */ }
}
