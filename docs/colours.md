# Your own colours

With the theme on “Same as the system”, Tobira first looks for `colores.json` in its own folder. If it is there, it wins.
It is read every time Tobira opens, so another program can keep it up to date.

```json
{
  "surface": "#090c09",
  "primary": "#99d19c",
  "onSurface": "#dee4dc",
  "onSurfaceVariant": "#c1c9bf",
  "error": "#fcb2a9"
}
```

All five are `#rrggbb`. The ground is `surface` with some of `primary`, so both should be of a dark theme.

On [Ryoku](https://github.com/Ryoku-dev/ryoku), a link makes it follow the wallpaper:

```sh
ln -s ~/.cache/ryoku/colors.json colores.json
```
