---
title: "File Icons"
weight: 40
---

Each entry in `fileIcons` maps a set of extensions and full file names to one SVG icon in the plugin folder. The
file tree, the Git changes and commit lists, editor tabs, quick open, search results and menus that list files
all show this icon in place of the built-in file icon. File names that no entry lists keep the built-in icon. The
number of entries is not limited, but the icons of a plugin share a memory budget, see [Icon files](#icon-files).

| Field        | Type            | Required | Description                                                                |
| ------------ | --------------- | -------- | -------------------------------------------------------------------------- |
| `icon`       | string          | Yes      | Relative path of the icon file, whose extension must be `.svg` (case-insensitive) |
| `extensions` | array of string | No       | Extensions without the leading dot, which can have multiple segments, at most 128 |
| `fileNames`  | array of string | No       | Full file names, at most 128                                               |

- Write at least one of `extensions` and `fileNames`. When both are omitted or both are empty, the entry is
  discarded and reported.
- Extensions and file names are written the same way as in [File Types](/docs/contributions/file-types.md).
  Extensions are compared case-insensitively and can have multiple segments, for example `spec.ts`. File names are
  compared case-sensitively.
- Within one plugin, an extension or file name can appear in only one entry. For a duplicate, the later entry is
  discarded and reported.

## Matching order

Winc picks the plugin icon for a file name in the following order and takes the first result.

1. A full file name.
2. A multi-segment extension. If several match, the longest one wins.
3. A single-segment extension.
4. When there is no plugin icon, the built-in icon.

Multi-segment extensions are compared before single-segment ones, so the icon for `spec.ts` is used for
`user.spec.ts`, while `user.ts` still uses the icon for `ts` or the built-in icon. When two enabled plugins list
the same extension or file name, only one plugin's icon takes effect under the rules in
[Priority and Conflicts](/docs/usage/priority.md#conflicts-between-plugins), and the conflict is noted under "Problems" in the
"Overview" of the other plugin. All conflicting names of a plugin are noted in one problem, which lists at most 6 of
them and the number of the rest.

## Icon files

- Icons are read in the background together with the manifest. The path rules are in
  [Path rules](/docs/start/layout.md#path-rules). A path cannot go through a symbolic link, and the size limit is
  16 KiB.
- The file icons of one plugin use at most 8 MiB of memory together, counting the SVG source and the parsed shapes.
  An icon file that several entries use counts once. An icon that no longer fits is not shown.
- Icons are rasterized with the longest side at 13 pixels and the screen scale, keeping the aspect ratio.
- An icon keeps its own colors and does not change with the theme. Shapes without a fill color are drawn in
  black, so give every shape an explicit `fill` and account for both dark and light themes.
- Text in an icon is not drawn and must be converted to paths first. External images and references to other
  files are not loaded, and only embedded images are drawn.
- When an icon is missing, too large, over the memory budget or cannot be parsed, the plugin page notes "Couldn’t load plugin icon …:
  \<reason>.", and the affected file names use the built-in icon.
- When the plugin is enabled, disabled or updated, file icons that are already shown update accordingly.

## Minimal example

```jsonc
{
  "id": "acme.test-file-icons",
  "name": "Test File Icons",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "contributes": {
    "fileIcons": [
      { "icon": "icons/spec.svg", "extensions": ["spec.ts", "spec.tsx"] },
      { "icon": "icons/test.svg", "extensions": ["test.ts", "test.tsx"] }
    ]
  }
}
```

`icons/spec.svg` is a check mark in a green square.

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <rect x="1.5" y="1.5" width="13" height="13" rx="3" fill="#2f9e6b"/>
  <path d="M4.5 8.4l2.4 2.4 4.6-5" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

In the file tree and tabs, `user.spec.ts` and `user.test.ts` use the plugin's icons, and `user.ts` still uses the
built-in TypeScript icon.

![Test file icons provided by the plugin](/images/g515-file-icons.png)
