<div align="center">

<img src="docs/media/cover.png" alt="Tobira. One key, and the tab you want opens in front of you. Someone standing in a lit doorway, engraved in bone on black" width="100%" />

<br />

**English** &middot; [Español](README.es.md)

**扉** &middot; *Tobira* is Japanese for door.<br />
This one opens onto the tab you want, without letting go of the keyboard.

<kbd>[Install](#-install)</kbd> &middot; <kbd>[Keys](#-keys)</kbd> &middot; <kbd>[Settings](#-settings)</kbd> &middot; <kbd>[What it touches](#-what-it-touches)</kbd> &middot; <kbd>[Develop](#-develop)</kbd>

</div>

<table>
  <tr>
    <td width="33%" valign="top"><img src="docs/media/go.png" alt="Tobira over a page, with six tabs and one chosen" width="100%" /><br /><sub><b>Go.</b> <code>j</code> <code>k</code> and Enter. The dot marks where you are.</sub></td>
    <td width="33%" valign="top"><img src="docs/media/close.png" alt="A tab in red that asks for x again before it closes" width="100%" /><br /><sub><b>Close.</b> <code>x</code> asks, <code>x</code> again closes, <code>u</code> brings it back.</sub></td>
    <td width="33%" valign="top"><img src="docs/media/find.png" alt="A search that finds a tab as you type" width="100%" /><br /><sub><b>Find.</b> <code>/</code> and a few letters. What is not a tab, it opens or searches.</sub></td>
  </tr>
</table>

<div align="center"><sub>Taken from the extension itself, with sample tabs.</sub></div>

## // What it is

A launcher for your tabs in Chrome, Chromium and the browsers made from them. It comes up over the page, you move with
the keys you already know from vim, and it goes.

- **It asks before it closes.** The first `x` turns the tab red; the second closes it.
- **It gives the cursor back.** Leave it, or come back to a chat, and you go on writing where you were.
- **Over the page, almost always.** Where the browser does not allow it (a new tab, the settings, the address bar), it
  comes down from its icon instead.
- **English and Spanish.** It follows the browser's language.

It is meant for people who miss Arc's command bar, or who live in a terminal.

## // Install

It is not in the Chrome Web Store yet. For now, by hand, with Chrome 130 or later:

1. Download this repository (Code → Download ZIP) and unzip it somewhere it can stay.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. **Load unpacked**, and choose the folder.
4. Press `Ctrl+Shift+K`, or `⌘⇧K` on a Mac. Pages that were already open need nothing else.

To update, download it again over the same folder and press ↻ on its card.

## // Keys

| | |
|---|---|
| Open · close | `Ctrl+Shift+K` |
| Move | `j` `k`, or the arrows |
| First · last | `gg` · `G` |
| Go to the tab | `Enter` or `l` |
| Close it | `x` `x` |
| Bring back the last one closed | `u` |
| New tab, with an address or a search | `t` or `n` |
| Find | `/`, `i` or `o` |
| Back · leave | `Esc` |

The one that opens it is changed in `chrome://extensions/shortcuts`.

## // Settings

Right-click its icon → Options.

- **Theme.** The system's, light or dark. Or your own colours, from a file: [`docs/colours.md`](docs/colours.md).
- **Bookmarks and history.** Off. Turn them on and `/` looks there too.
- **The cursor, on any site.** Off. Turn it on and it lands in the message box of a chat the first time as well.

## // What it touches

| Permission | What for |
|---|---|
| `tabs` · `sessions` | List your tabs, and bring back one you closed |
| `scripting` · `activeTab` | Draw itself over the page you are on, when you press the key |
| `search` · `favicon` · `storage` | Your own search engine, the icons, and your settings |
| `bookmarks` · `history` · every site | Only if you turn them on |

Nothing leaves your computer: there is no server, no account and no statistics. See [`PRIVACY.md`](PRIVACY.md).

## // Develop

No build and no dependencies: it is the files you see.

```sh
node pruebas/prueba.mjs     # keys, search and closing, in a Chromium of its own
node pruebas/cuantos.mjs    # that it comes up once, where it should, and gives the cursor back
sh empaca.sh                # the .zip for the store
```

The tests need `chromium` and Node 22 or later. They use a temporary profile and never touch yours. File names and test
messages are in Spanish.

## // Licence

[GPL-3.0](LICENSE). The cover is drawn for this project; its lettering is Fraunces, under the OFL.
