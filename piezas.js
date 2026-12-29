// What can be tried on its own, without a browser.

export function mix(a, b, part) {
  const read = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = read(a), y = read(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * part).toString(16).padStart(2, '0')).join('');
}

// the address to open, or nothing when it is something to look for
export function looksLikeAddress(text) {
  const s = text.trim();
  if (/^(https?|file|chrome|about):[^ ]+$/i.test(s)) return s;
  if (s.includes(' ')) return '';
  if (/^(localhost|[0-9]{1,3}([.][0-9]{1,3}){3})(:[0-9]+)?([/].*)?$/i.test(s)) return 'http://' + s;
  if (/^[^/?#@]+[.][a-z]{2,}(:[0-9]+)?([/?#].*)?$/i.test(s)) return 'https://' + s;
  return '';
}
export const plain = (url) => url.replace(/^https?:[/][/](www[.])?/, '').replace(/[/]$/, '');

const flat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\p{M}]/gu, '');
// every word has to be there; the title counts more, and more at its start
export function score(text, title, url) {
  const t = flat(title), u = flat(plain(url || ''));
  let sum = 0;
  for (const word of flat(text).split(' ').filter(Boolean)) {
    const a = t.indexOf(word), b = u.indexOf(word);
    if (a < 0 && b < 0) return 0;
    sum += a === 0 ? 8 : a > 0 && !/[a-z0-9]/.test(t[a - 1]) ? 6 : a > 0 ? 3 : b === 0 ? 5 : 2;
  }
  return sum;
}
