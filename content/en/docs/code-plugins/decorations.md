---
title: "Colors and Change Markers"
weight: 210
---

A code plugin can use `winc/setColors` to assign semantic colors to ranges in a document, `winc/setFileMarks` to color
files the way Git status does, `winc/setLineMarks` to mark changed lines next to the line numbers, and
`winc/setDecorations` to show text and icons beside lines. All four messages are notifications from the plugin to Winc and have no response. Colors, line marks and line decorations apply only to documents
the plugin tracks. For how tracking works, see [Text Documents](/docs/code-plugins/documents.md#tracking-documents).

The "limit name" in the tables on this page is the matching field name in `capabilities.limits` of `winc/initialize`.
For all values, see [Limits at a glance](/docs/code-plugins/capabilities.md#limits). The plugin should rely on the
values it receives. When the parameters of a notification are wrong, Winc ignores the message and writes a line with
the reason to the plugin's output log. Too many invalid messages make Winc stop the process. See
[Protocol](/docs/code-plugins/protocol.md).

## Colors

`winc/setColors` assigns semantic colors to ranges of a document the plugin tracks. The colors are layered on top of
Winc's lexical coloring and the language server's semantic tokens, and the ranges from the plugin take precedence.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `document` | integer | yes | Document identifier. It must be a document the plugin is tracking |
| `revision` | integer | yes | The document revision the colors are based on. It must be one of the 64 most recent revisions Winc sent to the plugin (limit name `revisions`) |
| `kinds` | string array | yes | Kind names, at most 64 (limit name `colorKinds`). See the table below |
| `data` | integer array | yes | Every 4 integers describe one colored range, see below. The length must be a multiple of 4, with at most 100000 ranges (limit name `colors`) |
| `lines` | object | no | `{start, end}`, the first and last line counted from 1, inclusive. When given, only these lines are replaced |

The 4 integers of each range in `data` are, in order:

1. The line number, starting at 1.
2. The column number, starting at 1, counted in characters.
3. The length, counted in characters, at least 1.
4. The kind, an index into `kinds`.

Each integer must be a positive integer no greater than 9007199254740991 (the kind index starts at 0). If an index is outside `kinds`, or a range lies outside the given `lines`, the
whole message is invalid.

### Kinds

The names in `kinds` are the same as the category names of language server semantic tokens. Winc maps them to its
built-in coloring categories, and the colors come from the syntax colors of the current theme.

| Name | Coloring category |
| ---- | -------- |
| `namespace`, `type`, `class`, `enum`, `interface`, `struct`, `typeParameter`, `typeAlias`, `typedef`, `union`, `concept`, `builtinType` | Type |
| `parameter`, `variable` | Variable |
| `property`, `event` | Property |
| `enumMember` | Built-in name |
| `function`, `method`, `macro` | Function |
| `keyword`, `modifier` | Keyword |
| `comment` | Comment |
| `string`, `regexp` | String |
| `number` | Number |
| `decorator` | Decorator |

A name that is not in the table does not make the message invalid. The ranges that use that kind are skipped, and the
output log says "Skipped N colors with unrecognized kinds".

### Replacement range and revision

- Without `lines`, the message replaces all colors the plugin has given for that document. An empty `data` array clears
  them.
- With `lines`, only those lines are replaced and the other lines keep their earlier colors.
- Of ranges that overlap on the same line, only the one that starts first is kept and the others are skipped.
- When the plugin does not track the document, the message is ignored and the output log says "Ignored
  winc/setColors: the plugin is not tracking document N". When `revision` is not among the 64 most recent revisions, the
  message is silently ignored.
- When the given revision is behind the current revision of the document, the colors shift along with later edits, and
  lines covered by those edits temporarily have no color until the plugin processes the edits and sends new colors. When
  a newer result already covers a range, a late older result is ignored. Clearing also counts as covering.
- A plugin stores at most 500000 ranges for one document (limit name `storedColors`). An incremental update that would
  push the total over the limit is rejected, the earlier colors are kept, and the output log says "Cleared the colors
  the plugin gave for this document: the total exceeds the limit of 500000 ranges".
- Colors are stored separately for each plugin and are cleared when the process stops.

```json
{
  "jsonrpc": "2.0",
  "method": "winc/setColors",
  "params": {
    "document": 3,
    "revision": 18,
    "kinds": ["keyword", "string"],
    "data": [1, 1, 6, 0, 1, 10, 7, 1]
  }
}
```

This message colors 6 characters on line 1 starting at column 1 as a keyword, and 7 characters starting at column 10 as
a string.

## Change markers

### File marks

`winc/setFileMarks` colors files the way Git status does, to show changes the plugin determines itself.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `marks` | array | yes | The list of marks, at most 10000 entries per message (limit name `marks`) |
| `replace` | boolean | no | When `true`, this message replaces all the plugin's earlier file marks. Otherwise only the listed files are updated. Defaults to `false` |

Each mark is an object.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `path` | string | one of the two | A local path. A relative path is relative to the local workspace folder |
| `remote` | object | one of the two | `{host, path}`, a file on the SSH host of the workspace. `path` starts with `/` and contains no `..`. The two fields cannot be given together |
| `kind` | string or `null` | yes | `added`, `modified`, `deleted`, `renamed`, `untracked`, `ignored` or `conflict`. `null` removes the mark of this file (`capabilities.fileMarkRemoval` is `true`) |

When `kind` is missing, is not one of the values above, or the location fields are wrong, the whole message is invalid.

The display rules are as follows.

- In the file tree, the file name, the letter badge and the tab title use Winc's Git colors. Files marked `ignored` are
  shown dimmed, and the items under them are treated the same way.
- Each parent directory of a file inside the workspace shows a small dot. Its color comes from the kind with the highest
  priority below it. From lowest to highest, the order is `untracked`, `added`, `renamed`, `modified`, `conflict`.
  `deleted` and `ignored` are not propagated upward, the same as in Git's display.
- When several plugins mark the same file, the plugin with the earlier plugin id wins. A plugin's marks take precedence
  over Winc's own Git status.
- The host in `remote` must be the connected host where this window's workspace lives. Otherwise the mark is skipped and
  the output log says "Ignored N file marks that are not on this window's host". Local paths that cannot be converted
  to an absolute path are skipped the same way.
- When the process stops, all the plugin's file marks are cleared.

The limits are as follows.

| Limit name | Value | Description |
| ------ | ---- | ---- |
| `marks` | 10000 | Marks per message |
| `fileMarks` | 100000 | Marks kept per plugin. Extra marks are skipped, and the output log says "Ignored N file marks: a plugin keeps at most 100000" |
| `markPathBytes` | 4096 | Bytes in a single path after conversion |
| `markDepth` | 128 | Segments in a single path |
| `markPrefixes` | 200000 | Nodes in a plugin's path tree, where shared prefixes are counted once |
| `markStorageBytes` | 16777216 | Total bytes of the node names in the path tree |

Marks that exceed a path limit are skipped, and existing marks are not affected.

```json
{
  "jsonrpc": "2.0",
  "method": "winc/setFileMarks",
  "params": {
    "replace": true,
    "marks": [
      { "path": "src/lib.rs", "kind": "modified" },
      { "path": "target", "kind": "ignored" }
    ]
  }
}
```

### Line marks

`winc/setLineMarks` draws change marks next to the line numbers of a document the plugin tracks.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `document` | integer | yes | Document identifier. It must be a document the plugin is tracking |
| `revision` | integer | yes | The document revision the marks are based on. It must be one of the 64 most recent revisions sent to the plugin |
| `marks` | array | yes | At most 10000 entries, each `{start, end, kind}` |

The fields of each entry are as follows.

| Field | Type | Description |
| ---- | ---- | ---- |
| `start` | integer | The first line, counted from 1 |
| `end` | integer | The last line, counted from 1, inclusive, not less than `start`. It is not read when `kind` is `deleted` and can be omitted |
| `kind` | string | `added`, `modified` or `deleted` |

- A `deleted` mark is drawn above line `start`. The number of lines in the document plus 1 means lines were deleted at
  the end of the document.
- One message replaces all the line marks the plugin gave earlier for that document. When `marks` is an empty array,
  only this plugin's marks are released.
- Marks cannot be clicked. When a document has line marks from a plugin, Winc no longer draws its own Git marks and
  unsaved-change marks for that document, and the marks of all plugins are merged and shown together. Overlapping marks
  are merged, `modified` takes precedence over `added`, and `deleted` marks at the same position are drawn once. When no
  plugin provides marks, the Git marks return.
- When the plugin does not track the document, the message is ignored and the output log says "Ignored
  winc/setLineMarks: the plugin is not tracking document N". When `revision` is not among the 64 most recent revisions,
  or is older than a revision accepted earlier, the message is silently ignored, and so is an empty array.
- When the revision is behind the current revision of the document, the marks shift along with later edits, marks on
  lines covered by those edits are hidden until the plugin gives new marks, and marks beyond the number of lines of that
  revision are skipped.
- When the document closes or the process stops, the line marks are cleared.

```json
{
  "jsonrpc": "2.0",
  "method": "winc/setLineMarks",
  "params": {
    "document": 3,
    "revision": 18,
    "marks": [
      { "start": 12, "end": 14, "kind": "added" },
      { "start": 30, "end": 30, "kind": "modified" },
      { "start": 41, "kind": "deleted" }
    ]
  }
}
```

## Line decorations

`winc/setDecorations` shows text after the ends of lines and icons beside the line numbers of a document the plugin tracks. Supported since
capability revision 42.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `document` | integer | yes | Document identifier. It must be a document the plugin is tracking |
| `revision` | integer | yes | The document revision the items are based on. It must be one of the 64 most recent revisions sent to the plugin |
| `items` | array | yes | At most 10000 items (limit name `decorations`). They replace everything the plugin showed in this document, and an empty array clears it |

Each item needs a `text` or an `icon`.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `line` | integer | yes | The line, counted from 1 |
| `text` | string | no | Text after the end of the line, on one line and at most 200 characters (limit name `decorationText`) |
| `icon` | string | no | A built-in icon `winc:<name>`, or the path of an SVG file in the plugin folder such as `icons/run.svg`, see [Icons](/docs/code-plugins/nodes.md#icons). One message can use at most 64 different files (limit name `decorationIcons`). SVG files are supported since capability revision 45 |
| `tone` | string | no | The color, `info`, `success`, `warning` or `error`. Muted text color when omitted |
| `color` | string | no | The color of the text and the icon, see [Decoration colors](#decoration-colors). It takes precedence over `tone`. Supported since capability revision 45 |
| `tooltip` | string | no | Shown while the pointer is over the item, at most 1000 characters (limit name `decorationTooltip`), with line breaks preserved |
| `tooltipIcon` | string | no | An icon at the start of the tooltip, with the same values as `icon`. Shown only when the item has a `tooltip`. Supported since capability revision 45 |
| `tooltipIconColor` | string | no | The color of `tooltipIcon`, with the same values as `color`. The color of the item when omitted. Supported since capability revision 45 |
| `id` | string | no | Makes the item clickable. It is sent back with `winc/decorationClicked` |
| `menu` | array | no | A menu that opens when the item is clicked, at most 32 items (limit name `decorationMenu`), see [Menus of decorations](#menus-of-decorations). Needs an `id`. Supported since capability revision 45 |

- The text does not change how lines wrap or how far the editor scrolls. It is cut to the space that is left, comes after the inline message
  of a problem and before the inline blame, and is not shown on folded lines.
- The icon uses the place of bookmarks. A bookmark, the quick fix bulb and the send button of an `.http` request take precedence, and the
  icon takes precedence over the dot of a problem. When a line has several icons, the first one is shown, see
  [Several icons on a line](#several-icons-on-a-line). Icons are hidden together with the line numbers.
- An SVG icon uses only the opacity of its shapes and is drawn in the color of the item. It is read in the background and appears once it is
  loaded. When the file cannot be read, the icon is not shown and the output log says so.
- Text cannot be placed above a line.
- When the revision is behind the current revision of the document, the items shift along with later edits, and items on lines covered by
  those edits are hidden until the plugin sends new ones. An older revision than one accepted earlier is silently ignored.
- When the plugin does not track the document, the message is ignored and the output log says so.
- When the document closes or the process stops, the items are cleared.

### Decoration colors

`color` and `tooltipIconColor` accept the following values. Every value except `#rrggbb` follows the theme.

| Value | Color |
| ---- | ---- |
| `info`, `success`, `warning`, `error` | The same colors as `tone` |
| `text`, `muted`, `accent` | The text, muted text and accent colors of the theme |
| `added`, `modified`, `deleted` | The Git change colors of the theme |
| `ansi:<name>` | A terminal color of the theme, such as `ansi:brightBlue` |
| `#rrggbb` | A fixed color |

### Menus of decorations

Each item of `menu` has the following fields.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `id` | string | yes | Identifier of the menu item, sent back as `item` in `winc/decorationClicked` |
| `title` | string | yes | Text of the menu item, on one line and at most 200 characters |
| `icon` | string | no | An icon with the same values as the `icon` of a decoration |
| `disabled` | boolean | no | `true` shows the item in gray, and it cannot be chosen. Default `false` |

An item with a `menu` does not send `winc/decorationClicked` when it is clicked, only when the user chooses a menu item. An empty array is
the same as no menu.

### Several icons on a line

When more than one decoration on a line has an icon, from one plugin or from several, only the first icon is drawn, and a small dot beside
it marks the others.

- The tooltip lists the tooltips of the first 5 of these decorations, and then the number of actions when there is more than one.
- A click opens one menu with the actions of all of them. A separator divides the plugins. A decoration with a `menu` contributes its menu
  items, and one with only an `id` contributes one item, named after the first line of its `tooltip`, or else its `text` or its `id`.
- The chosen action is sent only to the plugin it belongs to.

### `winc/decorationClicked`

Sent when the user clicks an item that has an `id`, or chooses an item in its menu. The click or the choice counts as the user using the
plugin.

| Field | Type | Description |
| ---- | ---- | ---- |
| `document` | integer | Document identifier |
| `revision` | integer | The current revision of the document |
| `line` | integer | The line of the item in the current text, counted from 1 |
| `id` | string | The `id` of the item |
| `item` | string | The `id` of the chosen menu item, present only when the item has a `menu`. Supported since capability revision 45 |

```text
Plugin → Winc  {"jsonrpc":"2.0","method":"winc/setDecorations","params":{"document":3,"revision":18,"items":[{"line":12,"icon":"winc:run","tone":"success","tooltip":"Run this test","id":"test:adds","menu":[{"id":"run","title":"Run Test","icon":"winc:run"},{"id":"debug","title":"Debug Test"}]},{"line":12,"text":"passed in 14 ms"}]}}
Winc → Plugin  {"jsonrpc":"2.0","method":"winc/decorationClicked","params":{"document":3,"revision":19,"line":13,"id":"test:adds","item":"run"}}
```

## Limits shared by colors and marks

The colors, line marks and line decorations given by all plugins in one window share a byte limit of 64 MiB (limit name
`decorationBytes`). When it is exceeded, Winc first reclaims the colors and marks of the invisible document that was
updated earliest, and updates that do not fit may be dropped. When a reclaimed document becomes visible again, Winc
resends a full `winc/documentChanged` snapshot to the affected plugins, with `refresh` set to `true`, and the revision
number may be the same as before. When a plugin receives such a snapshot, it should send the colors, line marks and
line decorations for that document again.
