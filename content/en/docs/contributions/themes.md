---
title: "Themes"
weight: 10
aliases:
  - "/docs/contributions/theme/"
---

`themes` is an array of theme file paths, relative to the plugin folder.

## Theme file format

A theme file has the same format as the user theme files that "New Theme" creates in "Settings → Appearance".

| Field       | Type    | Description                                                                         |
| ----------- | ------- | ----------------------------------------------------------------------------------- |
| `name`      | string  | Display name                                                                        |
| `base`      | string  | Identifier of the built-in theme to inherit from. If omitted, the default theme of the same appearance is used |
| `dark`      | boolean | Whether the theme is dark. If omitted, it matches `base`                            |
| `tintedTab` | boolean | Whether tabs are tinted                                                             |
| `colors`    | object  | Colors, with keys listed in the [Identifier Reference](/docs/reference/identifiers.md#theme-color-keys) |

Colors are written as `#RRGGBB` or `#RGB`. Colors that are not written are taken from `base`. Unrecognized keys
or colors are reported as problems, and the rest of the theme still takes effect.

## Behavior

- The identifier of a plugin theme is `plugin:<plugin id>/<path>`, for example `plugin:acme.themes/themes/dusk.json`.
  It never collides with a built-in theme or a user theme.
- A theme is listed among the light or dark themes according to `dark`, and its display name comes from `name`.
- When a plugin theme in use becomes unavailable because the plugin is disabled or removed or the file is
  deleted, Winc falls back the same way it does when a user theme is deleted.

## Minimal example

The manifest `plugin.json` is as follows.

```jsonc
{
  "id": "acme.themes",
  "name": "Acme Themes",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "contributes": {
    "themes": ["themes/dusk.json"]
  }
}
```

The theme file `themes/dusk.json` is as follows.

```jsonc
{
  "name": "Dusk",
  "base": "winc-night",
  "colors": {
    "accent": "#7AA2F7",
    "syntax": { "keyword": "#BB9AF7", "string": "#9ECE6A" }
  }
}
```

After you turn on the plugin and pick Dusk among the dark themes in "Settings → Appearance", the accent color
and the keyword and string colors come from the theme file, and all other colors come from `winc-night`.

![Dusk theme](/images/g51-theme-dusk.png)

## Converting themes from other editors

VS Code color themes can be converted with "Import VS Code Color Theme…" in "Settings → Appearance", or into a
plugin with [`winc plugin import-vscode`](/docs/usage/cli.md#import-vscode).

Zed themes can be converted with the community tool
[zed2winc](https://github.com/Ameenz7/winc-gpui-themes#convert-a-zed-theme), which builds on `import-vscode`.
It is not maintained by the Winc team.
