<div align="center">

<img src="docs/media/portada.png" alt="Tobira. Una tecla, y la pestaña que buscas se abre frente a ti. Alguien parado en una puerta iluminada, grabado en hueso sobre negro" width="100%" />

<br />

[English](README.md) &middot; **Español**

**扉** &middot; *Tobira* es puerta en japonés.<br />
Esta da a la pestaña que buscas, sin soltar el teclado.

<kbd>[Instalar](#-instalar)</kbd> &middot; <kbd>[Teclas](#-teclas)</kbd> &middot; <kbd>[Ajustes](#-ajustes)</kbd> &middot; <kbd>[Qué toca](#-qué-toca)</kbd> &middot; <kbd>[Desarrollar](#-desarrollar)</kbd>

</div>

<table>
  <tr>
    <td width="33%" valign="top"><img src="docs/media/go-es.png" alt="Tobira encima de una página, con seis pestañas y una elegida" width="100%" /><br /><sub><b>Ir.</b> <code>j</code> <code>k</code> y Enter. El punto marca dónde estás.</sub></td>
    <td width="33%" valign="top"><img src="docs/media/close-es.png" alt="Una pestaña en rojo que pide otra x antes de cerrarse" width="100%" /><br /><sub><b>Cerrar.</b> <code>x</code> pregunta, otra <code>x</code> cierra, <code>u</code> la regresa.</sub></td>
    <td width="33%" valign="top"><img src="docs/media/find-es.png" alt="Una búsqueda que encuentra una pestaña mientras escribes" width="100%" /><br /><sub><b>Buscar.</b> <code>/</code> y unas letras. Lo que no es una pestaña, lo abre o lo busca.</sub></td>
  </tr>
</table>

<div align="center"><sub>Tomadas de la propia extensión, con pestañas de ejemplo.</sub></div>

## // Qué es

Un lanzador para tus pestañas en Chrome, Chromium y los navegadores hechos con ellos. Sale encima de la página, te
mueves con las teclas que ya conoces de vim, y se va.

- **Pregunta antes de cerrar.** La primera `x` pone la pestaña en rojo; la segunda la cierra.
- **Te devuelve el cursor.** Sal de ella, o regresa a un chat, y sigues escribiendo donde ibas.
- **Encima de la página, casi siempre.** Donde el navegador no lo permite (una pestaña nueva, los ajustes, la barra de
  direcciones), baja desde su ícono.
- **Español e inglés.** Sigue el idioma del navegador.

Es para quien extraña la barra de comandos de Arc, o vive en una terminal.

## // Instalar

Todavía no está en la Chrome Web Store. Por ahora se instala a mano, con Chrome 130 o posterior:

1. Descarga este repositorio (Code → Download ZIP) y descomprímelo en un lugar donde se pueda quedar.
2. Abre `chrome://extensions` y prende el **Modo de desarrollador**.
3. **Cargar descomprimida**, y elige la carpeta.
4. Presiona `Ctrl+Shift+K`, o `⌘⇧K` en una Mac. Las páginas que ya tenías abiertas no necesitan nada más.

Para actualizar, descárgalo otra vez sobre la misma carpeta y presiona ↻ en su tarjeta.

## // Teclas

| | |
|---|---|
| Abrir · cerrar | `Ctrl+Shift+K` |
| Moverte | `j` `k`, o las flechas |
| Primera · última | `gg` · `G` |
| Ir a la pestaña | `Enter` o `l` |
| Cerrarla | `x` `x` |
| Recuperar la última que cerraste | `u` |
| Pestaña nueva, con una dirección o una búsqueda | `t` o `n` |
| Buscar | `/`, `i` u `o` |
| Regresar · salir | `Esc` |

La que la abre se cambia en `chrome://extensions/shortcuts`.

## // Ajustes

Clic derecho en su ícono → Opciones.

- **Tema.** El del sistema, claro u oscuro. O tus propios colores, desde un archivo: [`docs/colours.md`](docs/colours.md) (en inglés).
- **Favoritos e historial.** Apagados. Préndelos y `/` busca también ahí.
- **El cursor, en cualquier sitio.** Apagado. Préndelo y cae en el cuadro de escribir de un chat desde la primera vez.

## // Qué toca

| Permiso | Para qué |
|---|---|
| `tabs` · `sessions` | Listar tus pestañas y recuperar la que cerraste |
| `scripting` · `activeTab` | Dibujarse encima de la página donde estás, cuando presionas la tecla |
| `search` · `favicon` · `storage` | Tu buscador, los íconos y tus ajustes |
| `bookmarks` · `history` · todos los sitios | Solo si los prendes |

Nada sale de tu computadora: no hay servidor, ni cuenta, ni estadísticas. Está en [`PRIVACY.md`](PRIVACY.md).

## // Desarrollar

No se compila ni tiene dependencias: son los archivos que ves.

```sh
node pruebas/prueba.mjs     # teclas, búsqueda y cierre, en un Chromium aparte
node pruebas/cuantos.mjs    # que salga una vez, en su lugar, y devuelva el cursor
sh empaca.sh                # el .zip para la tienda
```

Las pruebas necesitan `chromium` y Node 22 o posterior. Usan un perfil temporal y nunca tocan el tuyo.

## // Licencia

[GPL-3.0](LICENSE). La portada está dibujada para este proyecto; su letra es Fraunces, bajo la OFL.
