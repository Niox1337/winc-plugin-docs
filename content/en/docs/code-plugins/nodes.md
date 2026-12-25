---
title: "Page Nodes"
weight: 110
---

The content of a page is a tree of nodes. The plugin process sets the whole content with the `nodes` array of `winc/render`,
and replaces a single node with the `node` of `winc/update`. For the parameters of these two notifications and the rendering flow, see [Rendering and Partial Updates](/docs/code-plugins/rendering.md).
For how events are delivered, see [Page Events and Focus](/docs/code-plugins/events.md). This chapter covers only the nodes themselves.

This chapter has three pages.

- This page covers the general rules of the node tree, including the list of types, the identifier `id`, how fields are read, units and colors, icons, the limits, events,
  and the layout nodes `box`, `tabs`, `tree`, `separator`, `documentView` and `canvas`.
- [Content Nodes](/docs/code-plugins/nodes-content.md) covers the nodes that display content, including text, code, links, lists, progress bars,
  Markdown, formulas, tables, images, vector graphics and animation.
- [Control Nodes](/docs/code-plugins/nodes-controls.md) covers the nodes the user can interact with, including buttons, input fields, checkboxes, select boxes, sliders and playback controls,
  and gives combined examples.

## The node tree

Each node is a JSON object. The only required field is `type`, and the other fields depend on the type. The container nodes `box` and `tabs` hold child nodes in a
`children` array, and other nodes have no children.

```json
{
  "page": "main",
  "nodes": [
    {"type": "heading", "text": "Export"},
    {"type": "box", "id": "form", "children": [
      {"type": "input", "id": "name", "label": "Name", "value": "report"},
      {"type": "button", "id": "go", "text": "Export", "primary": true}
    ]}
  ]
}
```

Nodes are laid out in a single column from top to bottom. The page is one body column that is at most 720 logical pixels wide by default, see [Page width](#page-width) below.

### Node types

The response to `winc/initialize` lists all the types Winc accepts in `capabilities.nodes`, and lists the field names each type accepts, by type, in `capabilities.nodeProperties`.
A node whose `type` is a value other than those in the table below is discarded.

| `type`         | Purpose                                | Requires `id` | Events it sends                      |
| -------------- | -------------------------------------- | ----------- | ------------------------------------ |
| `documentView` | A document view whose images the plugin supplies per viewport | Yes | `winc/click` (links inside the document) |
| `canvas`       | A picture that the plugin draws and that receives input | Yes | None. Input arrives with `winc/canvasFrame` |
| `heading`      | Heading                                | No          | None                                 |
| `text`         | Paragraph, with optional styles, monospace or tone | No | `winc/click` (identifier links in text spans) |
| `separator`    | Divider                                | No          | None                                 |
| `button`       | Button                                 | Yes         | `winc/click`                         |
| `code`         | Code block, or an editable code box    | When editable | `winc/input`, `winc/submit` (editable) |
| `link`         | Link                                   | When there is no `url` | `winc/click` (when there is no `url`) |
| `list`         | Unordered or ordered list              | No          | None                                 |
| `progress`     | Progress bar                           | No          | None                                 |
| `input`        | Input field                            | Yes         | `winc/input`, `winc/submit`          |
| `checkbox`     | Checkbox or toggle button              | Yes         | `winc/change`                        |
| `select`       | Select box                             | Yes         | `winc/change`                        |
| `slider`       | Slider                                 | Yes         | `winc/change`                        |
| `play`         | Playback control that increments a value at a fixed interval | Yes | `winc/change`            |
| `markdown`     | Markdown text                          | No          | `winc/click` (links), `winc/activate` |
| `math`         | LaTeX formula                          | No          | None                                 |
| `table`        | Table                                  | No          | None                                 |
| `image`        | Bitmap or SVG image                    | No          | `winc/click` (hotspots)              |
| `svg`          | Vector graphic                         | No          | `winc/click` (hotspots)              |
| `animation`    | Images or vector graphics played frame by frame | No | None                              |
| `box`          | Container that lays out children in a column or a row | No | `winc/activate`, `winc/click`, `winc/drop` |
| `tabs`         | Tab group or accordion                 | No          | `winc/change`                        |
| `tree`         | Nested items in the style of the file tree | Yes     | `winc/click`, `winc/change`          |

"Requires `id`" means the node is discarded when it has no valid and unique `id`. The `id` of other nodes can be omitted, but without an `id` the node cannot be replaced with
`winc/update`, and a `box`'s scroll position retention, `activate`, `click` and `drop` also depend on `id`.

### Event fields

User actions on nodes are sent back to the plugin through the notifications in the table below. For the full parameters of the notifications and the order of merging and delivery, see [Page Events and Focus](/docs/code-plugins/events.md).
This table lists only the fields that identify the node. Every event carries `page`, and carries `tab` when the page has a tab number. Editing events of file pages may also carry
`version`.

| Notification    | Comes from                                   | Field identifying the node          | Other fields                   |
| --------------- | -------------------------------------------- | ----------------------------------- | ------------------------------ |
| `winc/click`    | A button, a link without `url`, a link to an identifier in a text span, a hotspot with `id`, a `box` with `click` set to `true` | `id` |                |
| `winc/click`    | A link in `markdown` that cannot be opened directly | `url` (no `id`)              |                                |
| `winc/click`    | A row of a `tree`                            | `id`                                | `item` is the `id` of the item |
| `winc/input`    | `input`, editable `code`                     | `id`                                | `value` is the current full text, at most one per frame |
| `winc/submit`   | `input`, editable `code`                     | `id`                                | `value` is the current full text |
| `winc/change`   | `checkbox`, `select`, `slider`, `play`, `tree`, `tabs` with an `id` | `id`         | `property` and `value`, and `item` for the expansion of a `tree` |
| `winc/activate` | A `box` with an `id` and `activate` set to `true`, and `markdown` | `id`                   |                                |
| `winc/key`      | An `input` that declares `keys`              | `id`                                | `key` is the declared key name |
| `winc/paste`    | An `input` with `images` set to `true`       | `id`                                | `mime` and `data` are the image type and the base64 content |
| `winc/drop`     | An `input` with `images` set to `true`, a `box` with `drop` set to `true` | `id`    | `paths` are the absolute paths of the dropped files |

The `property` and `value` of `winc/change` correspond as follows. The field names are also listed in `capabilities.changeProperties`.

| Node       | `property`  | Type of `value`                                  |
| ---------- | ----------- | ------------------------------------------------ |
| `checkbox` | `value`     | Boolean                                          |
| `select`   | `value`     | Option index (from 0) or `null`, an array of indexes for `multi` |
| `slider`   | `value`     | Number, `[lower, upper]` for a range slider      |
| `play`     | `value`     | Number                                           |
| `play`     | `playing`   | Boolean                                          |
| `play`     | `repeat`    | Boolean                                          |
| `tabs`     | `selected`  | Index of the open child, `null` for an accordion with none open |
| `tree`     | `selected`  | `id` of the selected item, `null` for no selection |
| `tree`     | `expanded`  | Boolean, for the item given in `item`            |

Changes the user makes on the page stay on the page until the plugin renders the control again, so the plugin does not need to re-render just to show the user's choice.
`tabs` sends `winc/change` only when it has an `id`.

## General rules

### Reading fields

- `type` must be a string and one of the types in the table above, otherwise the node is invalid.
- Unknown fields are ignored without an error. So when a plugin needs a newer field, it should first confirm in `capabilities.nodeProperties` that the current
  Winc accepts it. An older Winc ignores fields it does not know, and the page displays as usual but without the effect of that field.
- A boolean field is true only for the literal value `true`. `false`, a missing value and values of other types are all false. The few fields that default to true are noted individually, such as
  `readout` of `slider` and `showRepeat` of `play`.
- When an optional field has the wrong type, it is treated as missing in most cases. For a few fields an invalid value makes the whole node invalid, which the description of each node states.
- An invalid node is discarded together with all its children and counted in the number of discarded nodes, see [Limits](#limits) below. Other nodes at the same level are not affected.
- Node field names are always camelCase, for example `maxHeight` and `showRepeat`.

### Node identifier id

`id` is a string. It is used to identify which node an event comes from, to replace a node with `winc/update`, to rewrite an input field with `winc/setInput`, and for Winc
to keep the scroll position and focus during updates.

| Rule             | Details                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------ |
| Length           | 1 to 128 characters (counted in characters, not bytes)                                     |
| Characters       | Any character set, except that it cannot start with U+0000. ASCII is recommended, with a prefix by purpose, such as `msg:12` |
| Reserved suffix  | The `id` of `checkbox`, `select`, `slider`, `play`, `input` and editable `code` cannot end with U+0001 followed by `hi`, otherwise the node is invalid |
| Uniqueness       | Unique across the whole tree of one `winc/render`. Children of a tab that are not displayed also count |
| Wrong type       | In rendering, an `id` that is not a string or is invalid is treated as no `id`. In the replacement node of `winc/update` it causes the replacement to be rejected |

The nodes that require an `id` are `button`, `link` without `url`, `checkbox`, `select`, `slider`, `play`, `input`, editable
`code`, `tree`, `documentView` and `canvas`. They are discarded when they lack a valid `id`, or when the `id` duplicates that of an earlier node.

When a node that does not require an `id` reuses an existing `id`, the node is kept but its `id` is removed. That is, the node that appears first owns the `id`.

The `id` of a `tree` item is separate from node identifiers. It has its own rules, see [tree](#tree).

The `id` of a hotspot and the `id` of a text span link are event identifiers, not node identifiers. They do not take part in the uniqueness check and need not differ from node `id` values.
But they must likewise be valid strings of 1 to 128 characters that do not start with U+0000.

The replacement node of `winc/update` inherits the `id` of the target. When the replacement node omits `id`, or its `id` conflicts with a node outside the replaced range, the target's
`id` is used.

### Text

The character counts in the table below are in characters. When a limit is exceeded, rendering truncates the text to the limit, and in `winc/update` the whole replacement is rejected, because an update does not allow truncated content.

| Content                                                     | Limit (characters) |
| ----------------------------------------------------------- | ------------ |
| `text` of `heading`, `button`, `link` and `progress`         | 2000         |
| Each item of `list`, each title of `tabs`                    | 2000         |
| `label`, `placeholder`, each option of `select`, `alt`       | 2000         |
| `text`, `detail` and `file` of a `tree` item                 | 2000         |
| `tooltip` (nodes, hotspots and `tree` items)                 | 500          |
| Each table cell and `caption`                                | 2000         |
| `text` of `text`, or the total text of all `spans`           | 100000       |
| `value` of `input`                                           | 10000        |
| `text` of editable `code`                                    | 100000       |
| `text` of read-only `code`                                   | 2000         |
| `language` of `code`                                         | 32           |
| The label of each animation frame                            | 200          |
| `latex` of `math`                                            | 10000        |
| `source` of `markdown`                                       | 262144 bytes |

Control characters are handled as follows.

- Control characters in `label`, `placeholder`, options, titles, `alt`, frame labels and the `text` and `detail` of `tree` items are replaced with spaces, and the text displays on a single line.
- `tooltip`, the text of text spans and table cells keep line breaks. Both `\r\n` and a lone `\r` are treated as `\n`, and other control characters are replaced with spaces.
- The `value` of an input field keeps tabs. Line breaks in a single-line input field are replaced with spaces, and a multi-line input field keeps them.

The text of all nodes in one page totals at most 1000000 characters, including the current content of input fields and editable code boxes, see [Limits](#limits) below.

### Hover hint tooltip

`button`, `input`, `code` (when editable), `checkbox`, `select`, `slider`, `play`, image hotspots and `tree` items can carry a `tooltip`.
It is shown while the pointer hovers, is at most 500 characters, and can contain line breaks. A hint that is empty after trimming leading and trailing whitespace is the same as no hint.

There is no `title` field. The `titles` of `tabs` are the titles of the child nodes, and the title of a page tab is set with `winc/setTitle`, see
[Rendering and Partial Updates](/docs/code-plugins/rendering.md).

### Accessible names

Nodes have no dedicated accessibility field. A compact button that shows only an icon uses `tooltip` as its accessible name, and uses `text` when there is no `tooltip`.
The `alt` of images and vector graphics is the replacement text used when the image cannot be displayed.

### Units

| Quantity                   | Unit                                        |
| -------------------------- | ------------------------------------------- |
| Spacing `gap`, `maxHeight`, `width` and `height` of images and animations, hotspot coordinates, `height` of a document view or canvas | Logical pixels (converted to physical pixels by the system display scale) |
| `interval` of `play`, `durations` of an animation | Milliseconds                  |
| `value` of `progress`      | A decimal from 0 to 1                       |
| `min`, `max`, `step` and `value` of `slider` and `play` | Numbers defined by the plugin, with no unit |

A numeric field that receives a value other than a JSON number is treated as missing, and for a few fields it makes the node invalid. See the description of each node.

### Colors

In nodes, only `fg` and `bg` of text spans and the `tone` hue can specify a color. All other colors come from the current theme.

| Syntax             | Meaning                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `#rrggbb`          | Six-digit hexadecimal RGB, case-insensitive. Three-digit shorthand, transparency and color names are not accepted |
| `ansi:<name>`      | One of the terminal's 16 colors, drawn with the current theme's terminal palette and adjusted to be readable like terminal text |
| `info`, `success`, `warning`, `error` | Used for `tone`, and the hue is decided by the theme     |

The name after `ansi:` is case-sensitive and is one of `black`, `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`, `white`,
or the same names with a `bright` prefix, such as `brightBlack`, `brightBlue` and `brightWhite`. A color that is not recognized is treated as not specified,
and the text uses the body color.

Colors inside an SVG image follow the SVG's own syntax. Its `currentColor` takes the page's body color, so it changes with the theme.

### Tone

The values of `tone` are `info`, `success`, `warning` and `error`, and other values are treated as missing. When a `text` node has a `tone`, the text sits on a rounded background in that
hue, and when a `progress` node has a `tone`, the bar uses that hue, otherwise it uses the accent color.

## Icons

The `icon` of `button`, the `icon` of a compact `select` and the `icon` of a `tree` item accept the same kinds of values, following the same rules as the `icon` of a declarative plugin button, see
[Buttons](/docs/contributions/buttons.md). The value is a string of at most 1024 bytes, and can be written in two ways.

### Built-in icons

Written as `winc:<name>`, it uses the same set of line icons Winc's own buttons use, and changes with the theme. An icon whose name is not in the table below is invalid.
`capabilities.builtinIcons` lists the names the current Winc supports, without the `winc:` prefix.

| Category         | Names |
| ---------------- | ---- |
| Run and debug    | `winc:run`, `winc:launch`, `winc:stop`, `winc:pause`, `winc:restart`, `winc:refresh`, `winc:sync`, `winc:debug` |
| Build and test   | `winc:test`, `winc:check`, `winc:task`, `winc:checklist`, `winc:build`, `winc:hammer`, `winc:settings`, `winc:configure`, `winc:package`, `winc:deploy` |
| Terminal and scripts | `winc:terminal`, `winc:script` |
| Transfer         | `winc:export`, `winc:upload`, `winc:download`, `winc:send`, `winc:share` |
| Editing          | `winc:format`, `winc:lint`, `winc:diff`, `winc:search`, `winc:filter`, `winc:clean`, `winc:delete`, `winc:copy`, `winc:save`, `winc:list`, `winc:generate`, `winc:print`, `winc:add` |
| Status           | `winc:history`, `winc:clock`, `winc:info`, `winc:warning`, `winc:error`, `winc:help` |
| Files            | `winc:code`, `winc:file`, `winc:file-code`, `winc:document`, `winc:folder`, `winc:open`, `winc:preview`, `winc:markdown`, `winc:archive` |
| Services         | `winc:server`, `winc:cloud`, `winc:globe`, `winc:database`, `winc:container`, `winc:cpu`, `winc:layers` |
| Version control  | `winc:git-branch`, `winc:git-commit`, `winc:tag`, `winc:link` |
| Security         | `winc:key`, `winc:lock` |

That is 66 names in all. The glyphs are the same as described in [Buttons](/docs/contributions/buttons.md#icons), and `winc:add` is a plus sign.

### Icon files

Written as a path relative to the plugin folder, such as `icons/send.svg`.

- The path is separated with `/`. It cannot be absolute, cannot contain `..`, cannot contain empty path segments, no segment can end with a dot or a space, and it cannot contain
  `\`, `:`, `<`, `>`, `"`, `|`, `?`, `*` or control characters, and it cannot be a reserved Windows device name.
- The extension must be `.svg`, case-insensitive.
- No directory or file on the path can be a symbolic link.
- The file size limit is 16 KiB (16384 bytes), and the file must be UTF-8 text with `<svg>` as its root element.
- The icon is displayed with its longest side at 16 logical pixels, keeps its aspect ratio, and is rasterized at the screen scale.
- An icon uses only the opacity of its shapes and is drawn in the button's text color, so it changes with the theme, and colors inside the icon have no effect.
- Text inside an icon is not drawn and must first be converted to paths. External images are not loaded.

When the `icon` is invalid, or the file is missing, too large or cannot be parsed, the icon is not displayed and the button shows its text instead. So a button with an `icon` must also give
`text`. A `tree` item draws its icon in the muted text color, and uses its `file` instead when the `icon` cannot be displayed.

Icons are parsed when the message is read, and their SVG source and parse results count toward the page's 8 MiB metadata budget. Winc rasterizes icons in the background at the display scale.

## Limits

The limits for the node tree as a whole are as follows. For the field limits of a single node, see the description of each node.

| Limit                        | Value     | Name in `capabilities.limits`  |
| ---------------------------- | --------- | ------------------------------ |
| Nodes in a page (including nested ones) | 4096 | `nodes`                   |
| Nodes inspected at most in one message | 16384 | `scannedNodes`             |
| Nesting depth of the containers `box` and `tabs` | 8 | `depth`            |
| Controls                     | 4096      | `controls`                     |
| Ordinary input fields        | 64        | `inputs`                       |
| Editable code boxes          | 1024      | `codeInputs`                   |
| Total text in a page (characters) | 1000000 | `pageText`                 |
| Page metadata                | 8 MiB     | `pageMetadata`                 |
| Layout blocks in a page      | 4096      | `pageBlocks`                   |
| Table cells in a page        | 50000     | `pageTableCells`               |
| `tree` items in a page       | 10000     | `treeItems`                    |
| Nesting depth of `tree` items | 32       | `treeDepth`                    |
| Characters in an `id`        | 128       | `id`                           |
| Characters in the `id` of a `tree` item | 1024 | `treeItemId`             |
| Message body of `winc/render` and `winc/update` | 4 MiB | `message`      |

Notes:

- Controls include buttons, input fields, editable code boxes, checkboxes, select boxes, sliders, playback controls, links without `url`, `tabs`, `tree`, animations, and
  a `box` or `markdown` with `activate` set to `true`.
- The container depth counts only `box` and `tabs`. A container at the top level of the page is level 1, so containers nest at most 8 levels, and a level 8 container can still hold
  non-container nodes.
- The number of layout blocks is shared by `markdown`, `math` and `table`, and nested blocks and generated blocks also count.
- The metadata budget includes node storage, text, the child node index, rich text spans, link targets, `tree` items, parsed layout data and image metadata such as frame labels,
  names and hotspots. The data of embedded images is counted separately, see `winc/putImage` in [Other Capabilities](/docs/code-plugins/capabilities.md).
- The whole window also has limits of 16000000 characters of total input field text (`windowFieldText`) and 4096 playback controls playing at the same time
  (`playTimers`), see [Rendering and Partial Updates](/docs/code-plugins/rendering.md#limits-and-discarding).

### When a limit is exceeded

Rendering (`winc/render`) behaves as follows.

- Invalid nodes, nodes that do not fit within the limits, and nodes that duplicate a required `id` are discarded, and the remaining nodes continue to display. A discarded node is not read further together with its children,
  and only the node itself counts toward the number of discarded nodes.
- When the number of retained nodes reaches 4096, or the number of inspected nodes reaches 16384, all the remaining nodes at that level are discarded.
- When the number of discarded nodes is greater than zero, Winc writes a line in the plugin's output log, `N nodes or tree items of the page "<page>" were dropped because they are invalid or over the limit`.
  Rendering itself does not fail.
- When `tabs` has more than 64 children, the extra children are discarded and counted.

Partial updates (`winc/update`) behave as follows.

- **The replacement node is read strictly.** If the node itself or any child is invalid, exceeds a limit and would need truncation, or has an invalid `id`, the whole replacement is rejected,
  the page keeps its previous content, and Winc writes a line in the output log,
  `Ignored a message: invalid parameters for winc/update: "node" is missing or has the wrong type`, and counts it as an invalid message.
- When the page as a whole would exceed the limits on nodes, depth, controls or metadata after the replacement, the update likewise does not take effect, and Winc writes in the output log
  `1 node or tree item of the page "<page>" was dropped because it is invalid or over the limit`.
- When the replacement would exceed the total page text, the total window input field text or the playback control limit, the affected tabs keep their previous content, and Winc writes in the output log
  `Page "<page>" exceeds the text or playback control limit, and the affected tabs keep their previous content.`.
- When the page has no node with the given `id`, it writes `Ignored winc/update: page "<page>" has no open node "<id>"`.
- The only exception is the read-only preview of an editable code box, see [Content Nodes](/docs/code-plugins/nodes-content.md).

A rejected update does not change the page, so a plugin should make every replacement node self-contained and truncate by the limits in this chapter itself before sending.

## Page width

When the `width` field of `winc/render` and `winc/update` is `"wide"`, the body column is at most 1200 logical pixels wide, otherwise at most 720 logical pixels.
When the pane is narrower, the body column shrinks to the pane width and leaves margins on both sides. When `width` is omitted, rendering uses the default 720 and an update keeps the current width. A page with many tables or
document views suits `"wide"`, and the official sqlite-viewer plugin uses it when rendering database pages.

## Layout nodes

### box

`box` lays out its children in a column or a row, and is also used as a card, a scrollable region and a focusable row. It is the most commonly used container.

| Field        | Type       | Required | Default | Description                                                                              |
| ------------ | ---------- | ---- | ------ | ---------------------------------------------------------------------------------------- |
| `id`         | string     | No   | None   | Required for partial updates, scroll position retention and `activate`                   |
| `children`   | array of nodes | No | Empty | The node is invalid when it is present but not an array                                  |
| `direction`  | string     | No   | `"column"` | `"row"` lays out horizontally, other values lay out vertically                       |
| `gap`        | number     | No   | By layout | The spacing between children, rounded and limited to 0 to 64 logical pixels. The node is invalid when it is present but not a number (except `null`). In an update, a value out of range is rejected |
| `style`      | string     | No   | None   | `"card"` draws a card, other values are an ordinary container                            |
| `selected`   | boolean    | No   | `false` | When true, a card has an accent border. For a non-card container, true draws it in the color of a selected list row in the theme, whether or not it has `click` |
| `maxHeight`  | number     | No   | None   | Height limit, rounded, at least 1, including padding. When the content is taller, it scrolls inside the container. Non-positive values and non-numbers are treated as missing |
| `anchor`     | string     | No   | None   | `"end"` makes a scrolling container start at the bottom and follow new content until the reader scrolls up |
| `grow`       | boolean    | No   | `false` | Fills the remaining height of the page, and the content scrolls inside the container     |
| `align`      | string     | No   | None   | `"center"` centers the children of a vertical container                                  |
| `activate`   | boolean    | No   | `false` | Sends `winc/activate` on double-click, or on Enter when focused. Requires `id`           |
| `click`      | boolean    | No   | `false` | The whole container is one click target and sends `winc/click` when clicked. Requires a unique `id`, see [Click](#click) below |
| `drop`       | boolean    | No   | `false` | Accepts dragged files and sends `winc/drop`. Requires a unique `id`, see [Receiving files](#receiving-files) below |
| `backdrop`   | object     | No   | None   | An `svg` node drawn behind the children as a background. A node of any other type makes the whole `box` invalid |

#### Vertical and horizontal layout

- In a vertical layout (the default), children are arranged from top to bottom. The spacing between adjacent children is 12 logical pixels by default, 20 before a heading, 8 after a heading, and 8 between two
  buttons. When `gap` is set, all adjacent nodes use that spacing.
- In a vertical layout, adjacent buttons sit in the same row with 8 logical pixels between two buttons, and buttons that do not fit wrap to the next row.
- In a horizontal layout (`direction` is `"row"`), buttons, input fields, checkboxes, select boxes, sliders, playback controls, links, images, vector graphics and
  animations keep their own width, and the other children share the remaining width equally, each at least 160 logical pixels. An input field in a row (except an editable code box) is 200 logical pixels wide
  plus the width of its label. Children that do not fit in one row wrap to the next row. The default spacing in a row is 8 logical pixels, and when `gap` is set it applies both between children
  and between rows.
- A horizontal layout ignores `align`.

#### Cards

`"style": "card"` gives the container padding, a light background and a 1 pixel rounded border. The card padding is 12 logical pixels. When `selected`
is `true`, the border uses the accent color, which marks the current item in a list. A container that is not a card has no border, and when `selected` is `true` the whole container is drawn in the color of a selected
list row in the theme. It can be combined with `click` to make a selectable list row, or used on its own.

#### Scrolling

- When `maxHeight` is set or `grow` is `true`, the container has its own scrollbar. The wheel scrolls the innermost container first, and once it reaches the end it scrolls the outer
  container and the page. The scrollbar appears on hover and while scrolling, and you can drag the thumb or click the track. The scrollbar is drawn over the right edge of the container and does not take up or narrow the content width,
  so the children of a vertical container, such as a top bar, chat cards and an input area, have the same left and right edges whether or not the outer container scrolls.
- `grow` takes effect only when a vertical `box` is a child at the top level of the page, or a child of another growing vertical `box`, and it is ignored in a horizontal layout
  or in other containers. When it takes effect, the page exactly fills the visible height and no longer scrolls as a whole, and the height left after the sibling nodes take theirs is given to the growing
  containers. Several growing siblings share the remaining height equally. A heading fixed above and an input area fixed below therefore stay visible. When the siblings together are already
  taller than the page, a growing container has no height and the page scrolls as usual. A growing container ignores `maxHeight`.
- `anchor: "end"` works on containers with `maxHeight` and on growing containers. The container starts at the bottom and follows as content is added, keeps its position after the reader scrolls up,
  and follows again after the reader returns to the bottom. It suits chat logs.
- When the page and each level of scrolling container update, Winc keeps the visible focused control, or the first visible node with an `id`, in place, unless the page is at the top or the reader is
  scrolling manually. So the children of a scrolling region should use stable `id` values.

#### Centering

`align: "center"` centers the children of a vertical container horizontally.

- Buttons, links, controls, images and animations are centered at their own width, and text is centered at the width of its longest line, so a wrapped paragraph is still left-aligned.
- Children that fill the whole column, such as input fields, code, lists, Markdown and cards, keep their width.
- A row of buttons is centered as a whole. A vertical container inside a centered container that has no `align` centers its children as well, except cards, scrolling containers and growing containers.
- When a growing container has `align`, content shorter than one screen is also centered vertically. Taller content starts at the top and scrolls.

#### Activation

A `box` with `activate: true` and an `id` can receive keyboard focus. When the user double-clicks inside the container, Winc sends `winc/activate` to the plugin, and the
`id` is that of the innermost such node, and no word is selected. Links, input fields, buttons and other controls inside the container keep their own behavior, and single-click, drag selection
and triple-click selection work as before. The `Tab` key or `winc/focus` can move focus to it, and pressing Enter sends the same notification.

`activate` is often used together with a card to make an openable item in a list, see the list example in
[Control Nodes](/docs/code-plugins/nodes-controls.md#list-with-cards).

#### Click

A `box` with `click: true` and a unique `id` is a single click target as a whole, which suits clickable list rows or cards.

- When the pointer moves over the container, Winc draws a hover background and shows a hand pointer. When any position inside the container is clicked, Winc sends `winc/click` to the plugin, with the same parameters as a button click:
  `page`, `tab` (when the page has a tab number) and `id`.
- Buttons, links, input fields and other controls inside the container keep their own behavior and receive the click before the container. Clicking the container moves keyboard focus away from an input field, the same as clicking a button.
- Pressing the mouse inside a clickable container does not start a text selection.
- A clickable container counts toward the page's control limit, see [Protocol Limits](/docs/code-plugins/limits.md). Without a valid and unique `id`, `click` is ignored.
- `click` defaults to `false` and can also be changed with `winc/update`.

#### Receiving files

A `box` with `drop: true` and a unique `id` accepts files dragged from the system file manager, this window or the file tree of another window, and sends one `winc/drop` for each drop, with the parameters `page`, `tab`, `id` and
`paths`. The fields, the count limits, the authorization and the cases where nothing is sent are the same as for the `images` of an input field, see the
[Images and files](/docs/code-plugins/nodes-controls.md#images-and-files) section of the `input` node. Winc highlights the container when files from the system or another window are dragged over it. Without a valid and unique `id`, `drop` is ignored.

#### Backdrop

`backdrop` is an `svg` node object whose fields and limits are the same as those of the `svg` node in a page, see
[Content Nodes](/docs/code-plugins/nodes-content.md), except that `hotspots` are always discarded.

- The backdrop is drawn at its display size in the center of the container's visible area and clipped by the container, even when the container is smaller than the image.
- It does not scroll with the content of a growing container or a container with `maxHeight`, cannot be interacted with, focused or selected, and is not part of the page text.
- When this `box` is replaced with `winc/update` or by re-rendering, the backdrop is updated or removed with it.
- The official agent plugin uses a backdrop in an empty chat to draw a faint agent icon.

```json
{
  "type": "box",
  "id": "view",
  "grow": true,
  "gap": 12,
  "children": [],
  "backdrop": {"type": "svg", "source": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\"><g opacity=\"0.2\"><rect x=\"4\" y=\"4\" width=\"8\" height=\"8\" rx=\"1.5\" fill=\"currentColor\"/></g></svg>", "width": 96, "height": 96, "alt": "agent"}
}
```

### tabs

`tabs` shows only one child at a time. By default it is drawn as a row of titles with the open child below, and when `kind` is `"accordion"` each child
has its own title, and clicking the title expands or collapses that child.

| Field      | Type           | Required | Default  | Description                                                                    |
| ---------- | -------------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `id`       | string         | No   | None     | `winc/change` is sent and partial updates work only when there is an `id`      |
| `kind`     | string         | No   | `"tabs"` | `"tabs"` or `"accordion"`, other values make the node invalid                  |
| `children` | array of nodes | Yes  | None     | The children. The node is invalid when it is not an array. At most 64 are kept |
| `titles`   | array of strings | No | Empty    | The title of each child, matching the same position in `children`. Items that are not strings are treated as empty titles |
| `selected` | non-negative integer or `null` | No | None | The index of the open child. A value of any other type makes the node invalid |

- When a title is empty or missing, the index of the child (from 1) is used as the title. When the titles do not fit in one row, they wrap to the next row.
- **A tab group (`"tabs"`) always has one child open.** When `selected` is missing or `null`, the first is opened, and when it is out of range, the last is opened.
  An accordion can be fully collapsed, and none is open when `selected` is `null`, missing or out of range.
- When the user selects another child, Winc sends `winc/change` with `property` set to `selected` and `value` set to the new index, or `null` when an accordion
  is collapsed. Each node sends at most one per frame. The user's choice stays on the page until the plugin renders this node again.
- On the keyboard, the left and right arrow keys switch children in a tab group, and clicking a title moves focus to that title.
- When a child is discarded (invalid or does not fit within the limits), its title is removed with it, and later titles and the selected index shift forward together. When the selected child is discarded,
  an accordion collapses, and a tab group selects the next one, or the previous one when it was at the end.
- Children that are not displayed still count toward the node count, the control count and the scope of `id` uniqueness, and their input fields keep their current text.

```json
{
  "type": "tabs",
  "id": "view",
  "titles": ["Data", "Structure"],
  "selected": 0,
  "children": [
    {"type": "box", "id": "view-data", "children": [{"type": "text", "text": "120 rows"}]},
    {"type": "box", "id": "view-structure", "children": [{"type": "text", "text": "3 columns"}]}
  ]
}
```

The official agent plugin uses an accordion to show the agent's thinking, with a title that changes with progress. `selected` is `null` when collapsed and `0` when expanded.

```json
{
  "type": "tabs",
  "kind": "accordion",
  "id": "t7",
  "titles": ["Thinking..."],
  "selected": null,
  "children": [{"type": "text", "muted": true, "text": "Read the configuration file first."}]
}
```

### tree

`tree` shows nested items in rows that look and behave like Winc's file tree. It suits file lists, outlines and other hierarchies. The items are plain data and not nodes, so one `tree`
counts as one node and one control however many items it holds. Supported since capability revision 44.

| Field      | Type           | Required | Default  | Description                                                                    |
| ---------- | -------------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `id`       | string         | Yes  | None     | The node is invalid without a valid and unique `id`                            |
| `items`    | array of objects | Yes | None    | The items of the top level, may be empty. The node is invalid when it is not an array |
| `selected` | string or `null` | No | None     | The `id` of the selected item, `null` for no selection. A value of any other type makes the node invalid |

The fields of an item are as follows.

| Field        | Type           | Required | Default | Description                                                                 |
| ------------ | -------------- | ---- | ------- | --------------------------------------------------------------------------- |
| `id`         | string         | Yes  | None    | 1 to 1024 characters, unique within the tree. A file path can serve as one  |
| `text`       | string         | Yes  | None    | The name                                                                    |
| `detail`     | string         | No   | None    | Muted text after the name                                                   |
| `icon`       | string         | No   | None    | The icon before the name, see [Icons](#icons). `winc:folder` draws the folder of the file tree, open while the item is expanded |
| `file`       | string         | No   | None    | A file name. Its file type icon is drawn when there is no `icon` or the `icon` cannot be read. It is only a name, and Winc neither looks up nor opens the file |
| `mark`       | string         | No   | None    | `added`, `modified`, `deleted`, `renamed`, `untracked`, `ignored` or `conflict`, the same kinds as in [File marks](/docs/code-plugins/decorations.md#file-marks). Other values are ignored |
| `count`      | non-negative integer | No | None | A number shown at the right end. Other values are ignored                 |
| `tooltip`    | string         | No   | None    | The hover hint of the row                                                   |
| `expanded`   | boolean        | No   | None    | Whether the item is expanded. An item starts collapsed when this is missing |
| `expandable` | boolean        | No   | `false` | Draws the arrow on an item whose children have not been sent                |
| `items`      | array of objects | No | Empty   | The children, shown one level deeper while the item is expanded             |

#### Display

- Each row is 24 logical pixels high, and each level is indented by 16 logical pixels. Without `icon` and `file`, the name starts in place of the icon.
- `mark` colors the name as in the file tree and adds a status letter at the right end, or a dot on an item with an arrow. `ignored` only dims the name.
- When a row is too narrow, Winc shortens `detail` first and then fades out the end of the name. Neither wraps. The mark and the count are always complete. When the item has no `tooltip`, resting
  the pointer on a row that does not fit shows its whole name and detail.
- In a sidebar page, section page, panel page or dock page, a tree as wide as the body column reaches both edges of the page, also inside a `box` without padding.

#### Expansion and selection

- An item with children has an arrow. To load children on demand, set `expandable` to `true`, and send the tree again with the children after the user expands the item.
- Winc shows the user's click or key press at once and keeps the expansion and the selection by item `id` when the page is rendered or updated.
- `expanded` and `selected` are applied only when they differ from the values in the previous render. A plugin can therefore repeat its initial values or leave them out, and the user's choice stays.
  To change the state later, send a different value, or send the same value again after a render without it.
- A `selected` that repeats an item Winc reported within the last second does not move the selection back, so a late reply does not override a newer choice of the user.
- A `selected` that is not in the tree yet takes effect once the item appears, unless the user selects an item first.
- When the selected item is gone, Winc selects its nearest remaining parent, or nothing when none remains, and sends `winc/change`.

#### Tree events

| Notification  | When                                                          | Fields                                                                       |
| ------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `winc/change` | The selected item changes                                     | `id` of the tree, `property` is `selected`, and `value` is the `id` of the item or `null`. At most one per frame |
| `winc/change` | An item is expanded or collapsed                              | `id` of the tree, `item`, `property` is `expanded`, and `value` is a boolean |
| `winc/click`  | A row is clicked, or Enter or Space is pressed on it          | `id` of the tree and `item`                                                  |

`item` is the `id` of the item in the tree. Pressing the mouse on a row selects it, and releasing it on the same item is the click. A click on an item with an arrow also expands or collapses it.
For one click, the notifications arrive in the order of the selection, the expansion and `winc/click`.

#### Tree keyboard

A tree is one stop in the `Tab` order, and an empty tree is skipped. While it has the focus, it uses the following keys.

| Key                 | Effect                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------ |
| Up, Down            | Selects the previous or next row. Without a selection, both select the first row           |
| Home, End           | Selects the first or last row                                                              |
| PageUp, PageDown    | Moves the selection by one screen                                                          |
| Right               | Expands a collapsed item, and moves to the next row when the item is already expanded      |
| Left                | Collapses an expanded item, and otherwise moves to the parent                              |
| Enter, Space        | Acts as a click on the selected row                                                        |

With Vim mode on, `j`, `k`, `h`, `l`, `gg`, `G` and `o` work as in Winc's own lists.

#### Tree limits

- The trees of one page hold at most 10000 items together (`treeItems`), nested at most 32 levels deep (`treeDepth`).
- `text`, `detail` and `file` hold at most 2000 characters each (`treeItemText`), `tooltip` holds at most 500, and an item `id` has at most 1024 (`treeItemId`).
- `text`, `detail` and `tooltip` count toward the text of the page, and the items with their icons count toward the page metadata.
- A render drops an item without a valid `id`, with a repeated `id` or without `text`, together with its children, and also drops the items beyond the limits. Dropped items are counted with the
  discarded nodes. An update with such an item is rejected as a whole.

```json
{
  "type": "tree",
  "id": "changes",
  "selected": "src/main.rs",
  "items": [
    {"id": "src", "text": "src", "icon": "winc:folder", "expanded": true, "items": [
      {"id": "src/main.rs", "text": "main.rs", "file": "main.rs", "mark": "modified", "count": 3},
      {"id": "src/view.rs", "text": "view.rs", "detail": "new", "file": "view.rs", "mark": "added"}
    ]},
    {"id": "target", "text": "target", "icon": "winc:folder", "mark": "ignored", "expandable": true}
  ]
}
```

When the user clicks `target`, the plugin receives the following.

```text
winc/change {"page":"files","tab":12,"id":"changes","property":"selected","value":"target"}
winc/change {"page":"files","tab":12,"id":"changes","item":"target","property":"expanded","value":true}
winc/click {"page":"files","tab":12,"id":"changes","item":"target"}
```

### separator

`separator` draws a 1 pixel divider across the body column. It has no fields of its own and accepts only the general `id`.

```json
{"type": "separator"}
```

### documentView

`documentView` is a document view whose images the plugin supplies per viewport, used for content that must be drawn in tiles, such as PDFs, typeset output and annotations. It is part of the page node
tree, but its protocol, fields and messages are covered in [Document Views and Previews](/docs/code-plugins/document-views.md). In the node tree it
follows these rules.

- It must have a valid and unique `id`, otherwise it is discarded.
- Without `height` it fills the available area, and it must then be the only node at the top level of the page.
- With `height` (an integer from 96 to 4096, in logical pixels) it can be embedded in a page, at the top level or in a container, with at most 8 in a page, canvases included.
- A `documentView` nested in a container without `height` is discarded.
- It cannot have `children`.

```json
{"type": "documentView", "id": "output", "version": 1, "formats": ["rgbaFile", "rgbaBase64"], "features": ["text", "links"], "height": 360}
```

### canvas

`canvas` shows one picture that the plugin draws, and passes mouse, wheel, pinch and key input to the plugin. It suits 3D models, graphs, maps and similar content. The fields and
messages are covered in [Canvas](/docs/code-plugins/canvas.md). The rules for `id`, `height` and placement are the same as for `documentView`.

```json
{"type": "canvas", "id": "model", "version": 1, "formats": ["rgbaFile", "rgbaBase64"], "height": 320, "label": "Gear wheel"}
```
