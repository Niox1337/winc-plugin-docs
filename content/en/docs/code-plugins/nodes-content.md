---
title: "Content Nodes"
weight: 120
---

This page covers the nodes that display content: `heading`, `text`, `code`, `link`, `list`, `progress`, `markdown`,
`math`, `table`, `image`, `svg` and `animation`. For the rules for `id`, units, colors, icons, limits and event fields,
and for the layout nodes `box`, `tabs`, `tree` and `separator`, see [Page Nodes](/docs/code-plugins/nodes.md). For the
interactive `button`, `input`, `checkbox`, `select`, `slider` and `play`, see
[Control Nodes](/docs/code-plugins/nodes-controls.md).

"Required" in each field table means the node is invalid when the field is missing. For a node that has an `id`, the
`id` must satisfy the rules in [node identifiers](/docs/code-plugins/nodes.md#node-identifier-id).

## Text and code

### heading

A heading. It uses bold text larger than body text, has only one level, and has no `level` field. Use `markdown` when
you need several heading levels.

| Field  | Type   | Required | Description                                                   |
| ------ | ------ | -------- | ------------------------------------------------------------- |
| `id`   | string | No       | The node identifier                                           |
| `text` | string | Yes      | The heading text, at most 2000 characters, wrapped to the page width |

A heading has 20 logical pixels of space above it from the previous node and 8 logical pixels below it to the next
node, see [vertical and horizontal layout](/docs/code-plugins/nodes.md#vertical-and-horizontal-layout).

```json
{"type": "heading", "text": "Export Settings"}
```

### text

A paragraph wrapped to the page width. It has three forms: a plain paragraph, a paragraph in the secondary color, and
rich text.

| Field   | Type    | Required              | Default | Description                                                              |
| ------- | ------- | --------------------- | ------- | ------------------------------------------------------------------------ |
| `id`    | string  | No                    | None    | The node identifier, needed for partial updates                          |
| `text`  | string  | Yes when no `spans`   | None    | The paragraph text, at most 100000 characters                            |
| `spans` | array   | No                    | None    | Text spans, see the table below. When present, `text` is ignored. The node is invalid when it is present but not an array |
| `muted` | boolean | No                    | `false` | Draws text that has no color specified in the secondary color            |
| `mono`  | boolean | No                    | `false` | Draws in the code font, and can wrap between any two characters          |
| `tone`  | string  | No                    | None    | `info`, `success`, `warning` or `error`, with the text on a rounded background in that tone |

- A node without `spans`, `mono` and `tone` is a plain paragraph, one with `muted` is a secondary paragraph, and all
  others are rich text.
- Paragraph text on the page can be selected and copied.

Each item of `spans` is a string or an object with styles. A string is the same as an object with only `text`. When an
object has no string-typed `text`, or the item is of another type, that item is skipped and the node stays valid. At
most 10000 spans are read, and all the text together is at most 100000 characters, with the excess cut off. Adjacent
spans with the same style are merged, and spans with a link are not merged.

| Field       | Type    | Description                                                                              |
| ----------- | ------- | ---------------------------------------------------------------------------------------- |
| `text`      | string  | The span's text, required                                                                |
| `fg`        | string  | The text color, `#rrggbb` or `ansi:<name>`, see [Colors](/docs/code-plugins/nodes.md#colors) |
| `bg`        | string  | The background color, written like `fg`. Winc also checks the text contrast when only a background is given |
| `bold`      | boolean | Bold                                                                                     |
| `italic`    | boolean | Italic                                                                                   |
| `underline` | boolean | Underline                                                                                |
| `strike`    | boolean | Strikethrough                                                                            |
| `dim`       | boolean | Dim, with the text color blended halfway toward the background color                     |
| `link`      | string  | An `http`, `https` or `mailto` address, opened with the system default app when clicked. Any other valid `id` string sends `winc/click` with the `id` to the plugin when clicked |

- An unrecognized `fg` or `bg` is treated as not specified.
- `link` is a web link when it is an `http`, `https` or `mailto` address (the scheme is case-insensitive, at most 2048
  characters, with no control characters). Otherwise, any string of 1 to 128 characters that does not start with
  U+0000 is treated as an identifier link. When it is neither, there is no link.
- An overly long styled word wraps at character boundaries. Line breaks in a span are kept, and other control
  characters are replaced with spaces.
- At most 64 span links on a page enter keyboard navigation, counting rich text and Markdown together, with each
  occurrence taking one position.

```json
{"type": "text", "text": "A plain paragraph, wrapped to the page width."}
```

```json
{"type": "text", "muted": true, "text": "Secondary note"}
```

```json
{"type": "text", "tone": "warning", "text": "Low disk space. The export may fail."}
```

```json
{
  "type": "text",
  "spans": [
    {"text": "Error: ", "fg": "ansi:red", "bold": true},
    {"text": "connection refused, "},
    {"text": "retry", "link": "retry", "underline": true},
    {"text": " or see "},
    {"text": "help", "link": "https://example.com/help"}
  ]
}
```

In the fourth example, clicking "retry" sends `winc/click {"page": ..., "id": "retry"}` to the plugin, and clicking
"help" opens the address in the system browser.

### code

A monospaced code block. When `editable` is `true`, it is an editable code box that behaves much like an input.

| Field      | Type    | Required           | Default | Description                                                                                    |
| ---------- | ------- | ------------------ | ------- | ---------------------------------------------------------------------------------------------- |
| `id`       | string  | Yes when editable  | None    | The identifier of the code box. A read-only code block can omit it                             |
| `text`     | string  | Yes                | None    | The code. At most 2000 characters when read-only, and at most 100000 characters when editable  |
| `language` | string  | No                 | Empty   | The language for syntax coloring, written like the language name of a Markdown fenced code block, at most 32 characters. An unknown language is not colored |
| `editable` | boolean | No                 | `false` | When `true`, it is an editable code box                                                        |
| `label`    | string  | No                 | Empty   | Effective only when editable. A description shown to the left of the code box, at most 2000 characters |
| `tooltip`  | string  | No                 | None    | Effective only when editable. A hover tooltip, at most 500 characters                          |
| `disabled` | boolean | No                 | `false` | Effective only when editable. When disabled, it is dimmed and accepts no input, and keeps its text and undo history |

A read-only code block works as follows.

- The code wraps between characters at the page width, tabs are shown as spaces, and the code is syntax colored when
  the language is recognized.
- It can be selected and copied. There is no separate "Copy" button and no `copyable` field.
- When `language` or `text` exceeds its limit, it is truncated in a render and rejected in `winc/update`.

An editable code box works as follows.

- It must have a valid and unique `id`. An editable code box counts toward the control limit and the code box's own
  limit, which is at most 1024 per page.
- `text` is only the initial text. While a code box with the same `id` exists, the `text` in later `winc/render` and
  `winc/update` messages is ignored, including after the user has edited, until the code box is removed or its `id`
  changes. `winc/setInput` works only on ordinary inputs and cannot rewrite a code box.
- The source is kept as it is. Tabs and line feeds are accepted, and other control characters, including carriage
  returns, are not.
- Syntax coloring processes at most 50000 characters, and longer content is drawn as plain text. A code box shows at
  most 30 lines, and scrolls inside the box after that.
- When the source exceeds 100000 characters or contains unsupported control characters, it cannot be made a code box.
  A read-only preview is shown instead, whose first line is the notice "Read-only preview (up to 2,000 characters).
  The source exceeds 100,000 characters or contains unsupported control characters." followed by the first 2000
  characters of the source. The preview sends no `winc/input` or `winc/submit`, and it is not rejected content, so
  `winc/update` accepts it too.
- When the user's input would make the code exceed 100000 characters or introduce unsupported control characters, the
  input is rejected and the code is unchanged, with the notice "The edit would exceed 100,000 characters or insert
  unsupported control characters. The code is unchanged."
- **Keyboard.** `Tab` indents the selected lines by four spaces, or by one tab when the code is already indented with
  tabs, and `Shift+Tab` removes one level. `Enter` breaks the line and keeps the indentation. `Shift+Enter` or
  `Cmd+Enter` (`Ctrl+Enter` outside macOS) does not break the line and sends `winc/submit`. `Escape` leaves editing
  with the focus staying on this code box, as the starting point for `Tab` and `Shift+Tab`.
- After an edit, at most one `winc/input` is sent per frame, and its `value` is the full text. The `value` of
  `winc/submit` is also the full text.

```json
{"type": "code", "language": "rust", "text": "fn main() {\n    run()\n}\n"}
```

```json
{
  "type": "code",
  "id": "sql",
  "editable": true,
  "language": "sql",
  "label": "Query",
  "tooltip": "Press Cmd+Enter to run",
  "text": "select * from items limit 10"
}
```

The official plugin sqlite-viewer uses a disabled editable code box for SQL longer than 2000 characters, so the full
text can be displayed and selected.

### link

A link. It has two uses. With `url`, it opens a web page or mail address. Without `url`, it sends its `id` back to the
plugin like a button.

| Field  | Type   | Required          | Default                | Description                                                                   |
| ------ | ------ | ----------------- | ---------------------- | ----------------------------------------------------------------------------- |
| `id`   | string | Yes without `url` | None                   | The node identifier. Without `url`, it is also the identifier of click events and keyboard focus |
| `text` | string | No                | `url`, or `id` when there is none | The link text, at most 2000 characters                             |
| `url`  | string | No                | None                   | An `http`, `https` or `mailto` address, at most 2048 characters, with no control characters. The node is invalid when it is present but does not meet these requirements |

- A link with `url` is opened with the system default app when clicked, and sends no event to the plugin.
- A link without `url` counts toward the control limit and sends `winc/click` with the `id` when clicked.
- A link keeps its own width in a horizontal container.

```json
{"type": "link", "text": "View docs", "url": "https://example.com/docs"}
```

```json
{"type": "link", "id": "retry", "text": "Retry"}
```

### list

An unordered or ordered list.

| Field     | Type         | Required | Default | Description                                               |
| --------- | ------------ | -------- | ------- | --------------------------------------------------------- |
| `id`      | string       | No       | None    | The node identifier                                       |
| `items`   | string array | Yes      | None    | The text of each item. 1 to 100 items, each at most 2000 characters |
| `ordered` | boolean      | No       | `false` | When `true`, the items are numbered                       |

The node is invalid when `items` is empty, has more than 100 items or contains an item that is not a string. It is not
truncated. Long items wrap inside the item.

```json
{"type": "list", "ordered": true, "items": ["Open the file", "Choose a format", "Click Export"]}
```

### progress

A progress bar, optionally with a description.

| Field   | Type   | Required | Default | Description                                                           |
| ------- | ------ | -------- | ------- | --------------------------------------------------------------------- |
| `id`    | string | No       | None    | The node identifier. To update the progress, replace this node with `winc/update` |
| `value` | number | Yes      | None    | The progress, 0 to 1. Values outside the range are clamped to the endpoints, with a precision of one thousandth |
| `text`  | string | No       | Empty   | A description drawn above the bar, at most 2000 characters            |
| `tone`  | string | No       | None    | `info`, `success`, `warning` or `error`, the color of the bar. When absent, the accent color is used |

The node is invalid when `value` is not a number.

```json
{"type": "progress", "id": "export-progress", "value": 0.4, "text": "Exporting 40%", "tone": "info"}
```

## Markdown, math and tables

These three nodes are laid out by the typesetting engine and share the page's limit of 4096 layout blocks.

### markdown

Draws Markdown text, with the same result as the Markdown preview.

| Field      | Type    | Required | Default | Description                                                                   |
| ---------- | ------- | -------- | ------- | ----------------------------------------------------------------------------- |
| `id`       | string  | No       | None    | The node identifier. `activate` needs it                                      |
| `source`   | string  | Yes      | None    | The Markdown source, at most 262144 bytes. The excess is cut at a character boundary in a render and rejected in `winc/update` |
| `activate` | boolean | No       | `false` | When `true`, the node can take focus, and a double click or pressing Enter while focused sends `winc/activate`, with the same rules as `box` |

Supported content includes headings, paragraphs, lists, task lists, quotes, fenced code blocks (colored by language),
tables, `<details>` collapsible blocks, Mermaid diagrams, LaTeX math, images and links. A single line break inside a
paragraph is treated as a space.

- The expanded state of a collapsible block belongs to the node, and becomes invalid when the node's content is
  replaced.
- **Links.** `http`, `https` and `mailto` addresses are opened with the system default app, like a `link` node. Other
  links send `winc/click` with `url` in the parameters and no `id`.
- **Images.** `winc-image:<key>` references an image sent beforehand with `winc/putImage` (see `image` below). A
  `data:` address can embed a base64 image, or SVG text escaped as a URL, with the same image types as `image`. Other
  addresses are not loaded, and the alt text is shown.
- At most 64 links on a page enter keyboard navigation, counted together with the links in rich text.
- Text can be selected and copied.
- A single top-level code block longer than 512 lines is typeset and colored in segments of at most 512 lines, and
  each segment takes one layout block. The node is dropped when the code in a single nested block exceeds 4096 lines,
  or when the language name of a block after segmentation exceeds 1024 bytes.
- The number of table cells counts toward the page's table limit, see `table` below. When the parsed data exceeds the
  page's metadata budget, layout block limit or text limit, the node is dropped in a render and the update is
  rejected.

```json
{"type": "markdown", "source": "## Notes\n\n- Supports **bold** and `code`\n- See the [docs](https://example.com/docs)\n- Image ![legend](winc-image:legend)\n"}
```

The official plugin agent uses `markdown` nodes to show the agent's replies, and gives each reply a stable `id`, such
as `a12`, so that streaming updates replace only that one node.

### math

A LaTeX formula.

| Field     | Type    | Required | Default | Description                                                           |
| --------- | ------- | -------- | ------- | --------------------------------------------------------------------- |
| `id`      | string  | No       | None    | The node identifier                                                   |
| `latex`   | string  | Yes      | None    | The formula, at most 10000 characters. Nothing is drawn when it is all whitespace |
| `display` | boolean | No       | `false` | When `true`, the formula is its own block. Otherwise it is placed in a paragraph with the same font size as body text |

```json
{"type": "math", "display": true, "latex": "\\int_0^1 x^2 \\, dx = \\frac{1}{3}"}
```

### table

A table.

| Field     | Type           | Required | Default | Description                                                       |
| --------- | -------------- | -------- | ------- | ----------------------------------------------------------------- |
| `id`      | string         | No       | None    | The node identifier                                               |
| `caption` | string         | No       | Empty   | A description drawn above the table in the secondary color, at most 2000 characters |
| `head`    | array of rows  | No       | Empty   | The rows of the table head                                        |
| `body`    | array of rows  | No       | Empty   | The rows of the table body                                        |

Each row is an array of cells, and a cell is a string or an object with the following fields.

| Field     | Type    | Default | Description                                                                    |
| --------- | ------- | ------- | ------------------------------------------------------------------------------ |
| `text`    | string  | Empty   | The cell text, at most 2000 characters, and can contain line breaks            |
| `colspan` | integer | 1       | The number of columns spanned, 1 to 256                                        |
| `rowspan` | integer | 1       | The number of rows spanned, 1 to 10000, and not past the last row of the `head` or `body` it is in |
| `align`   | string  | None    | `left`, `center` or `right`. Other values are treated as not specified         |
| `header`  | boolean | `false` | Whether a cell in the body is bold like a header                               |

- When present, `head` and `body` must be arrays of rows, and rows must be arrays, otherwise the node is invalid. The
  node is invalid when both have no cells.
- **Cells are placed in the grid by the rules of HTML tables.** Each cell follows the previous cell, skipping slots
  covered by a cell above that spans rows. Slots covered by a column or row span are empty. A shorter row has no
  slots to its right.
- The first row of `head` is the table head, and the other `head` rows and the body cells with `header` are also bold.
  The alignment of each column is taken from the first cell in that column that specifies `align`.
- **Limits.** A table has at most 256 columns, and cells further right are omitted. A table has at most 10000 slots,
  computed as the widest row times the number of rows, and the last rows are omitted when it is exceeded. All tables
  on a page together have at most 50000 slots, and tables in Markdown count too. A cell has at most 2000 characters.
- `winc/update` does not allow truncation, and a table that exceeds the row, column or slot limit makes the update be
  rejected.
- When a table is wider than the page, hold `Shift` and scroll the mouse wheel to scroll horizontally.
- Table text can be selected and copied, with cells separated by tabs and rows separated by line breaks.

```json
{
  "type": "table",
  "caption": "Quarterly sales",
  "head": [
    ["Region", {"text": "Sales", "colspan": 2, "align": "center"}],
    ["", "January", "February"]
  ],
  "body": [
    ["East", "120", "90"],
    ["North", {"text": "80", "header": true}, "70"]
  ]
}
```

The official plugin sqlite-viewer shows query results with one `head` row and several `body` rows.
`{"type": "table", "head": [["id", "name"]], "body": [["1", "a"], ["2", "b"]]}`.

## Images, vector graphics and animation

### image

A bitmap or SVG image. There are two sources.

- **`key`.** References an image sent beforehand with `winc/putImage`. The same image can be referenced by several
  nodes, and can be replaced at any time.
- **`mime` plus `data`.** The node carries its own image.

| Field      | Type            | Required                  | Description                                                                                       |
| ---------- | --------------- | ------------------------- | ------------------------------------------------------------------------------------------------- |
| `id`       | string          | No                        | The node identifier                                                                               |
| `key`      | string          | One of this and the next row | The image key, 1 to 128 characters, with no control characters. The node is invalid when it is present but does not meet these requirements, and it does not fall back to `mime` and `data` |
| `mime`     | string          | When using `data`         | `image/png`, `image/jpeg`, `image/gif`, `image/webp` or `image/svg+xml`. Other values make the node invalid |
| `data`     | string          | When using `data`         | Standard base64, which cannot be empty, at most 3000000 bytes after decoding, and at most 2 MiB for `image/svg+xml` |
| `alt`      | string          | No                        | Alt text shown when the image cannot be displayed, at most 2000 characters                        |
| `width`    | number          | No                        | The display width in logical pixels, rounded to an integer, at least 1                            |
| `height`   | number          | No                        | The display height in logical pixels, rounded to an integer, at least 1                           |
| `hotspots` | array of objects | No                       | Clickable areas, see below                                                                        |

Display works as follows.

- When only one of `width` and `height` is given, the other side is computed from the image's aspect ratio. When
  neither is given, the image's pixel size divided by its density is used.
- When the image exceeds the width of the body column or 4096 by 4096 logical pixels, it is scaled down
  proportionally together with its hotspots. An image is never enlarged beyond the size determined above.
- Image decoding and drawing happen in the background, and when the image is not ready or cannot be displayed, `alt`
  is shown in the secondary color. The same happens when the referenced `key` has not been sent yet, and the image
  appears automatically once it is sent.
- A bitmap larger than 16000000 pixels is not decoded. A bitmap whose long side exceeds 2560 pixels is scaled down to
  2560 pixels and kept, while the node's size still follows the original image. A tall bitmap that would become narrower
  than 1440 pixels keeps more pixels, so its text stays readable.

Hotspots are rectangular areas on an image that can be clicked and can show hover tooltips. Every frame of `image`,
`svg` and an animation can carry them.

| Field     | Type   | Required | Description                                                                |
| --------- | ------ | -------- | -------------------------------------------------------------------------- |
| `x`, `y`  | number | Yes      | The top-left corner of the area, in logical size before scaling, rounded to an integer, with an absolute value of at most 100000 |
| `w`, `h`  | number | Yes      | The width and height of the area, rounded to an integer, and must be greater than 0 |
| `tooltip` | string | No       | A hover tooltip, at most 500 characters                                    |
| `id`      | string | No       | When clicked, `winc/click` is sent with this `id`                          |

- Only the first 1000 hotspots of each image are read. A hotspot that lacks coordinates, has a size not greater than 0,
  or has neither a `tooltip` nor an `id` is omitted and does not make the node invalid.
- Hotspots scale together with the image. A hotspot does not accept clicks before the image has been drawn.
- A click on a hotspot with an `id` sends `winc/click {page, tab, id}`, the same as for a button.

For the `winc/putImage` notification `{key, mime, data}` that sends an image beforehand, see
[Other Capabilities](/docs/code-plugins/capabilities.md). The key points are as follows. A key has at most 128
characters, each process can have at most 4096 images with a total of at most 64 MiB, and they are cleared when the
process stops. A single bitmap is at most 3000000 bytes after decoding. All pages, inline images in Markdown and
animation frames share this 64 MiB budget, and when it is exceeded a render or update is rejected and written to the
output log.

```json
{"type": "image", "key": "logo", "width": 120, "alt": "Logo"}
```

```json
{
  "type": "image",
  "mime": "image/png",
  "data": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==",
  "width": 64,
  "alt": "Single-pixel example",
  "hotspots": [{"x": 0, "y": 0, "w": 64, "h": 64, "tooltip": "Click to view", "id": "pixel"}]
}
```

### svg

A vector graphic. The source is `source` (SVG text) or `key` (an SVG image sent beforehand). The fields are the same
as for `image`, except that `source` replaces `mime` and `data`.

| Field      | Type             | Required              | Description                                                                             |
| ---------- | ---------------- | --------------------- | --------------------------------------------------------------------------------------- |
| `id`       | string           | No                    | The node identifier                                                                     |
| `source`   | string           | One of this and `key` | The SVG text, which cannot be empty, at most 2 MiB (2097152 bytes)                      |
| `key`      | string           | One of this and `source` | The key of an SVG sent beforehand. It is not shown when the referenced image is not `image/svg+xml` |
| `alt`      | string           | No                    | Same as `image`                                                                         |
| `width`    | number           | No                    | Same as `image`                                                                         |
| `height`   | number           | No                    | Same as `image`                                                                         |
| `hotspots` | array of objects | No                    | Same as `image`                                                                         |

The SVG restrictions are as follows.

- Winc parses and draws SVG itself and does not use a browser. It supports paths and basic shapes, fills, strokes,
  transforms, group opacity, linear and radial gradients, patterns, clipping, masks, common filters, `<use>`,
  `<symbol>`, nested `<svg>`, `<switch>`, CSS in `<style>`, and text.
- Unsupported content is skipped and does not make the node invalid. This includes arrow markers, animation elements
  (`animate`, `set` and so on), `<textPath>` and rare filters. Scripts are not run. `<a>` is treated only as a group
  and is not clickable.
- External files and network resources are not loaded. `<image>` accepts only bitmaps embedded in `data:` addresses,
  and the bitmaps in one SVG total at most 16000000 pixels (counted as RGBA), with the excess not drawn.
- The root element must be `<svg>`, the XML must be well formed, nesting must not exceed 512 levels, and only entities
  whose value is plain text are expanded in the DOCTYPE. An SVG that cannot be parsed shows `alt`, like an image that
  cannot be decoded.
- The size is taken from the root element's `width` and `height`, not counting percentages and values that cannot be
  parsed. When they are missing, the width and height of the `viewBox` are used, and when that is missing too, the
  size is 300 by 150. The node's `width` and `height` override it.
- `currentColor` takes the page's body color, so it follows the theme. A shape without `fill` is black by the SVG
  rules. To follow the theme, write `fill="currentColor"` or `stroke="currentColor"`, and write a specific color when
  you need a fixed one.
- Text is drawn with system fonts.

```json
{
  "type": "svg",
  "source": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 12 28\"><circle cx=\"6\" cy=\"14\" r=\"4\" fill=\"#3fb950\"/></svg>",
  "width": 12,
  "height": 28,
  "alt": "Connected",
  "hotspots": [{"x": 0, "y": 0, "w": 12, "h": 28, "tooltip": "Connected"}]
}
```

This example is taken from the status indicator dot of the official plugin agent, a small fixed-width image with one
hotspot that has a hover tooltip over the whole image. The agent also uses the same method to turn SVG icons into small
clickable nodes, where a hotspot with an `id` sends `winc/click` when clicked.

### animation

Images or vector graphics played frame by frame, with a playback bar below.

| Field       | Type                | Required | Default                  | Description                                                                            |
| ----------- | ------------------- | -------- | ------------------------ | -------------------------------------------------------------------------------------- |
| `id`        | string              | No       | None                     | The node identifier                                                                    |
| `frames`    | array of nodes      | Yes      | None                     | 1 to 500 frames, each an `image` or `svg` node object. If any frame is invalid, the whole animation is invalid |
| `width`     | number              | No       | The first frame's display width  | The display width in logical pixels                                            |
| `height`    | number              | No       | The first frame's display height | The display height in logical pixels                                           |
| `autoplay`  | boolean             | No       | `false`                  | Starts playing automatically once shown, otherwise it pauses on the first frame        |
| `loop`      | string              | No       | `"loop"`                 | `"loop"` returns to the first frame after the last, `"once"` stops on the last frame, and `"reflect"` reverses at both ends and plays back and forth. Other values make the node invalid |
| `durations` | number or array     | No       | 100 per frame            | The milliseconds each frame stays. A single number applies to all frames. When the array is shorter than the number of frames, the remaining frames use the last item. Each item is at least 16, and an item that is not a number counts as 100 |
| `labels`    | string array        | No       | None                     | The text of each frame, at most 200 characters, and only as many leading items as there are frames are read. A missing or empty label is shown as "index / total", such as `2 / 5` |

- The first frame's size is the default size. An animation wider than the body column is scaled down proportionally,
  and when it is narrower than 240 logical pixels the playback bar still takes 240 logical pixels.
- The playback bar has previous frame, play or pause, next frame, a drag to seek, and the current frame's label. When
  the animation has focus, the space key toggles playback and the left and right arrow keys move frame by frame.
- Only visible animations advance. Winc prepares images for the current frame and the next two frames. An animation
  counts toward the control limit.
- The `key`, `mime`, `data`, `source`, `alt`, `width`, `height` and `hotspots` in a frame are read by the rules for
  `image` and `svg`.
- The playback state of an animation is kept only locally on the page, and no events are sent.

The official plugin ipynb renders Jupyter's animation output as this node, with each frame an `image` or `svg` node
that uses `key` to reference frames sent beforehand.

```json
{
  "type": "animation",
  "id": "wave",
  "frames": [
    {"type": "svg", "key": "wave-1"},
    {"type": "svg", "key": "wave-2"},
    {"type": "svg", "key": "wave-3"}
  ],
  "durations": [200, 100],
  "loop": "reflect",
  "autoplay": true,
  "labels": ["Start", "", "End"],
  "width": 160,
  "height": 160
}
```
