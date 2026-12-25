---
title: "Document View Messages"
weight: 190
---

This page describes the messages used by document views one by one, including layout, tiles, the text layer, annotations, staged saves, source position mapping, release and cancellation. For nodes, negotiation, scheduling and preview pages, see [Document Views and Previews](/docs/code-plugins/document-views.md).

The conventions are as follows.

- In the examples, `->` means Winc to the plugin and `<-` means the plugin to Winc. The number after `#` is the id of a JSON-RPC request, and notifications have no id. The frame header and the `jsonrpc` field are omitted.
- Pages are numbered from 0. The coordinate origin is the top-left corner of the page, `x` increases to the right and `y` increases downward. The unit is the page unit, whose size the plugin decides (PDF uses points, for example). It must be consistent within one view.
- Text offsets count Unicode scalar values, not bytes and not UTF-16 units. Line and column numbers start at 1.
- All requests use positive integer ids on the Winc side, and the plugin should echo them unchanged in the response. A response contains either `result` or `error`.
- The `message` of an error is shown to the user. Winc treats only `-32005` and `-32001` specially, cancellation uses `-32800`, and other error codes only decide success or failure. For the full meaning of the error codes, see [Protocol](/docs/code-plugins/protocol.md).

## winc/viewLayout

Opens a snapshot, and the plugin responds with the size of each page and the capabilities of this view. A preview page uses a new snapshot for every new version and every new `layoutRevision` of the node, and a file page also uses a new snapshot after a revert.

### Layout request

| Field | Type | Description |
| --- | --- | --- |
| `view` | integer | The view number |
| `snapshot` | integer | The snapshot number |
| `page` | string | The page identifier, that is, the page `id` in the manifest |
| `tab` | integer | The tab number of the page |
| `id` | string | The identifier of the `documentView` node |
| `input` | object | The input, of three kinds by `kind` |

The three forms of `input` are as follows.

| `kind` | Pages where it appears | Fields |
| --- | --- | --- |
| `file` | File pages | `path`, `remote`, `content` |
| `document` | Preview pages | `document`, `revision` |
| `generated` | Tab pages, sidebar pages, section pages, panel pages and dock pages with no file | No other fields |

The fields of a `file` input are as follows.

| Field | Type | Description |
| --- | --- | --- |
| `path` | string or `null` | The absolute local path of the file. `null` for an SSH file |
| `remote` | object or `null` | `{host, path}` for an SSH file, `null` for a local file |
| `content` | object | The local input snapshot Winc prepared for this request |

The fields of `content` are as follows.

| Field | Type | Description |
| --- | --- | --- |
| `token` | integer | A one-time token that Winc uses to identify this read |
| `path` | string | The local path of the snapshot file, in Winc's private temporary directory |
| `remote` | `null` | Always `null`, because the snapshot of an SSH file is also stored locally |
| `bytes` | integer | The size of the snapshot in bytes, equal to the actual length of the file |

- The plugin reads only `content.path` and must finish reading before it responds. After the response the snapshot can be deleted at any time.
- `path` and `remote` describe the location of the file, for display, saving and resolving relative references. Typesetting itself does not need to read the original file again. The content of an SSH file has already been copied locally, so the plugin does not need to access the remote host.
- When a file exceeds 256 MiB (`fileBytes`), Winc does not send a request and the view shows "Could not open the document view."
- A `document` input has no file content. The plugin uses the text it keeps in sync through the document subscription, and `document` and `revision` identify the version of the source document to typeset. The same version is requested again with a new `snapshot` after the plugin changed the `layoutRevision` of the node, and the plugin then typesets it again instead of returning an earlier result. See the section on preview pages in [Document Views and Previews](/docs/code-plugins/document-views.md).

### Layout response

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `pages` | array | Yes | 1 to 4096 items, in visual order, the pages after rotation and cropping |
| `features` | array of strings | No | The features this snapshot actually provides. Can only be a subset of what the node declared, and omitting it means all are provided |
| `version` | integer | Required when editable | The version of the annotation history, a non-negative integer, and later edits use it as their baseline |
| `readOnly` | boolean | No | The view is editable when it is `false`, the node declared `tools` and `features` contains `annotations`. Omitting it or `true` means read-only |
| `canUndo` | boolean | Required when editable | Whether undo is possible |
| `canRedo` | boolean | Required when editable | Whether redo is possible |
| `sourceRange` | object | No | `{start, end}`, the page positions where the source document starts and ends, each `{index, x, y}`. Used by a preview that maps positions, see [Purposes and behavior](#purposes-and-behavior) |

Each item of `pages` is as follows.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `width` | number | Yes | The page width, greater than 0 and at most 1000000 |
| `height` | number | Yes | The page height, greater than 0 and at most 1000000 |
| `stamp` | string | No | A mark of the page content, at most 64 characters. A preview page can use it to let Winc reuse tiles and text layers between old and new snapshots |

The conventions for `stamp` are as follows. Within one preview view, pages with the same stamp and the same size promise identical pixels, text, links and link targets. When a stamp is unique in each of the two snapshots, the page can be reused even after it changes position. When a stamp is duplicated, reuse happens only when the page number is unchanged and the size is the same. This also applies to a new layout of the same source version, so a page whose content changed because of an included file needs another stamp. A missing stamp, or one longer than 64 characters, is not reused.

The extra requirements for an editable layout are as follows.

- The view must belong to a file page, and there must be no other editable view alongside it. When a preview page or a `generated` page returns an editable layout, Winc rejects the response.
- When the node declares `annotations` but has no valid `tools`, the layout is treated as read-only even if it returns `readOnly` as `false`.
- When the document has no unsaved changes, Winc aligns the document's version with the `version` in the layout.

The following are examples of a read-only layout and an editable layout, taken from the official plugin pdfium.

```text
-> winc/viewLayout #11 {"view":9,"snapshot":23,"page":"pdf","tab":42,"id":"output","input":{"kind":"file","path":"/work/report.pdf","remote":null,"content":{"token":61,"path":"/stage/input","remote":null,"bytes":8412}}}
<- #11 {"pages":[{"width":612,"height":792}],"features":["text","links"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
<- #11 {"pages":[{"width":612,"height":792,"stamp":"p1"}],"features":["text","links","annotations"],"version":0,"readOnly":false,"canUndo":false,"canRedo":false}
```

The two `<- #11` lines above are two possible responses to the same request, and only one of them is actually sent.

For a request on an SSH file, `path` is replaced with `null` and `remote` with an object.

```json
{
  "kind": "file",
  "path": null,
  "remote": {"host": "build-box", "path": "/home/dev/report.pdf"},
  "content": {"token": 62, "path": "/stage/input", "remote": null, "bytes": 8412}
}
```

### Layout errors

- The plugin can return any error. `error.message` is shown in the view and pops up as an error notification. A preview page shows an error bar instead and can carry `error.data.diagnostics`, whose fields are in the section on diagnostics in [Document Views and Previews](/docs/code-plugins/document-views.md).
- `-32005` means busy, and Winc retries later. `-32001` means a limit was exceeded, and Winc first releases the hidden views on the same plugin that can be released and then retries. When there is no view to release, the error message stays displayed.
- When the page count, sizes or field types do not match the tables above, or `sourceRange` is present without a valid `start` and `end` inside the pages, the response is voided and the view shows "Could not open the document view."
- The timeout is 60 seconds.

## winc/viewTile

Asks the plugin to render a raster of a page or a whole-page SVG.

### Raster request

| Field | Type | Description |
| --- | --- | --- |
| `view`, `snapshot` | integer | The view and snapshot |
| `index` | integer | The page number, starting from 0 |
| `size` | `[width, height]` | The pixel size of the whole-page raster |
| `rect` | `[x, y, width, height]` | The region of the tile within the whole-page raster, in physical pixels, excluding the right and bottom edges |
| `scale` | number | The number of physical pixels per page unit |
| `devicePixelRatio` | number | The number of physical pixels per logical pixel |
| `format` | string | `rgbaFile` or `rgbaBase64` |
| `target` | object | Present only for `rgbaFile`, `{token, path, remote}`, with `remote` as `null` |

- `size` is `round(page width × scale)` and `round(page height × scale)`. The plugin should scale the page content to it, and `rect` lies within this raster.
- `x` and `y` are integer multiples of the tile edge length, and tiles at the edges can be smaller. The tile edge length is at most 512 for `rgbaFile` and at most 256 for `rgbaBase64`, and each side of a whole-page raster is at most 131072.
- The same page is requested at several `size` values because of different zoom levels and panes. A smaller `size` is usually a low-resolution tile that covers the whole page.

### Pixel format

Both transport formats use the same pixels: non-premultiplied RGBA8, 4 bytes per pixel, rows from top to bottom, each row from left to right, with no row padding. The byte count must be exactly the width times the height of `rect` times 4, no more and no less.

`rgbaFile` works as follows.

- `target.path` is an empty file created by Winc, in a private directory on the local machine. The plugin fills in the pixels in place, closes the file and sends the token and byte count back in the response.
- The response is `{token, bytes}`. `token` must equal the token in the request, and `bytes` must equal the byte count of the tile.
- A token can be used only once. The plugin must not replace, rename or delete the file, and must not create a hard link to it. Winc checks before and after reading that the file is still the same regular file with unchanged length and modification time, and rejects the response if not.

`rgbaBase64` works as follows.

- The request has no `target`, and the response is `{data}`, where `data` is a standard base64 string with `=` padding.
- The length of `data` must equal `ceil(byte count / 3) × 4`, and the decoded byte count must equal the byte count of the tile.

```text
-> winc/viewTile #12 {"view":9,"snapshot":23,"index":0,"size":[1224,1584],"rect":[0,0,512,512],"scale":2,"devicePixelRatio":2,"format":"rgbaFile","target":{"token":78,"path":"/stage/tile","remote":null}}
<- #12 {"token":78,"bytes":1048576}
-> winc/viewTile #13 {"view":9,"snapshot":23,"index":0,"size":[1224,1584],"rect":[0,0,1,1],"scale":2,"devicePixelRatio":2,"format":"rgbaBase64"}
<- #13 {"data":"/////w=="}
```

The second example is a tile of a single pixel, and all four bytes are `0xFF`.

### SVG request

When the node's `formats` contains `svg` and Winc adopts it, Winc first sends one whole-page request for each page.

```text
-> winc/viewTile #14 {"view":10,"snapshot":24,"index":0,"format":"svg"}
<- #14 {"svg":"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'><circle cx='10' cy='10' r='5'/></svg>"}
```

The request has no `size`, `rect`, `scale` or `target`. The requirements for the SVG are as follows.

- The JSON of the whole response is at most 1 MiB, and the parsed graphics are at most 2 MiB.
- Use paths only. Text must first be converted to paths, and the `text`, `style`, `image`, `filter`, `script`, `foreignObject` and `feImage` elements must not be used.
- References can point only inside the document, and the targets of `href` and `url(...)` must start with `#`. `<!DOCTYPE`, `data:` and `@import` must not appear.
- Referenced resources must not be missing.

Winc rasterizes the region on a background thread according to the page's `size` and `rect`. When the long side of the target raster exceeds 8192 pixels, a node that has a raster format switches to it, and a node with only `svg` limits the resolution to within 8192 pixels. When the SVG is not acceptable or the plugin returns an error, that page requests a raster format in the current snapshot, and when there is no raster format it shows "This vector page cannot be displayed." The timeout is 5 seconds.

## winc/viewLayer

The text layer and the annotation layer use the same method, distinguished by `kind`. For the annotation layer see [Annotations](#annotations), and this section covers the text layer.

### Text layer request

| Field | Type | Description |
| --- | --- | --- |
| `view`, `snapshot` | integer | The view and snapshot |
| `index` | integer | The page number |
| `kind` | string | `"text"` for the text layer |
| `start` | integer | The starting offset in Unicode scalar values, 0 the first time and the previous chunk's `next` afterward |
| `geometry` | boolean | When `true` geometry is needed, and when `false` only the text |

### Text layer response

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `start` | integer | Yes | Echoes the `start` of the request |
| `text` | string | Yes | The text starting at `start`, in logical order. An empty string means this page has no extractable text |
| `next` | integer or `null` | Yes | The starting offset of the next chunk. `null` when the end of the page has been reached, otherwise it must equal `start` plus the number of scalar values in this chunk, and the chunk cannot be empty |
| `runs` | array | Required when `geometry` is `true` | The geometry of text runs, which can be an empty array |
| `links` | array | No | Links, ignored when `geometry` is `false` |

The rules are as follows.

- All offsets are counts of Unicode scalar values from the beginning of this page, and ranges are closed on the left and open on the right.
- A page has at most 262144 bytes of UTF-8 text (`pageTextBytes`), split into at most 256 chunks. A response whose JSON exceeds 524288 bytes (`layerBytes`) is invalid and must be returned in chunks.
- A page with no text returns an empty string. Winc treats it as having no text.
- The chunks of the same page are requested in turn, and Winc uses the page only after it receives the last chunk (`next` is `null`).
- After joining the chunks, Winc aligns clusters to grapheme boundaries and merges overlapping ranges.

Each item of `runs` describes a run of text with the same direction and line.

| Field | Type | Description |
| --- | --- | --- |
| `start`, `end` | integer | The offset range of the run. `start` must not be less than the previous run's `end` and this chunk's `start`, and `end` is greater than `start` and does not exceed the end of this chunk |
| `line` | integer | The number of the visual line, with runs on the same line using the same value. Triple-click selection of a line groups by it |
| `level` | integer | The embedding level of bidirectional text, 0 to 255 |
| `direction` | string | `ltr`, `rtl`, `ttb` or `btt` |
| `quad` | 8 numbers | The outline of the whole run, four points `x0, y0, x1, y1, x2, y2, x3, y3` that enclose a quadrilateral in order, in page units. The width and height of the bounding box must be greater than 0, and the absolute value of each number is at most 2000000 |
| `clusters` | array | The clusters, covering the whole run in turn |

A cluster can be written in two ways.

| Form | Meaning |
| --- | --- |
| `[end, quad]` | `end` is the offset where the cluster ends, and `quad` is its outline of 8 numbers |
| `[end, from, to]` | `from` and `to` are distances measured along the main axis of the run, with `from` no greater than `to`. The main axis is the direction from point 1 to point 2 of `quad`, the origin is point 1, and the perpendicular extent is the thickness of the whole run, that is, the distance from point 1 to point 4. A cluster with `from` equal to `to` has no width, keeps only its logical offset and does not take part in hit testing |

The `end` of the clusters increases one by one, the first cluster starts at the run's `start`, and the `end` of the last cluster must equal the run's `end` exactly. A page has at most 65536 clusters (`pageClusters`), and a response with more is invalid.

Each item of `links` is as follows.

| Field | Type | Description |
| --- | --- | --- |
| `start`, `end` | integer | The text range the link covers, within this chunk, with `start` no greater than `end` |
| `quad` | 8 numbers | The click area of the link, with the same rules as above |
| `target` | object | The target, see the table below |

| `target.kind` | Fields | Effect of a click |
| --- | --- | --- |
| `url` | `url` | Asks the user to confirm and then opens it in the browser. Only `http`, `https` and `mailto` are accepted, at most 2048 characters, with no control characters. A link that does not qualify is discarded without failing the whole response |
| `page` | `position`, that is, `{index, x, y}`, or the three fields can be placed directly in `target` | Scrolls to that position on that page. `index` must be less than the page count |
| `id` | `id` | Sends `winc/click` to the plugin, see [Document Views and Previews](/docs/code-plugins/document-views.md). The rules for the identifier are the same as for a button identifier, and an invalid one is discarded |

Any other `kind` is discarded. A page has at most 4096 links (`pageLinks`), and a response with more is invalid.

A complete example, where the text `fi` on the page is one cluster and also a link.

```text
-> winc/viewLayer #15 {"view":9,"snapshot":23,"index":0,"kind":"text","start":0,"geometry":true}
<- #15 {"start":0,"text":"fi","runs":[{"start":0,"end":2,"line":0,"level":0,"direction":"ltr","quad":[10,10,20,10,20,24,10,24],"clusters":[[2,[10,10,20,10,20,24,10,24]]]}],"links":[{"start":0,"end":2,"quad":[10,10,20,10,20,24,10,24],"target":{"kind":"url","url":"https://example.org/"}}],"next":null}
```

The request and response without geometry are as follows.

```text
-> winc/viewLayer #16 {"view":9,"snapshot":23,"index":0,"kind":"text","start":0,"geometry":false}
<- #16 {"start":0,"text":"fi","next":null}
```

The targets of an internal link and an identifier link are as follows.

```json
{"kind": "page", "position": {"index": 0, "x": 10, "y": 20}}
{"kind": "id", "id": "chart"}
```

When the text layer is rejected or times out, that page no longer requests the text layer, and the first time it happens "Text is unavailable on this page." is shown. The timeout is 5 seconds.

## Annotations

The annotations of a document view are stored by the plugin, which also manages the history. Winc handles the toolbar and pointer operations and sends the operations to the plugin in order. Only file pages can edit annotations, and each file page has only one editable view.

### Declaring tools

The view is editable only when the node's `features` contains `annotations` and it has a `tools` array, and `readOnly` in the layout response is `false`. `tools` has at most 32 items, in display order, and each known `kind` can appear only once. A duplicate, more than 32 items, an out-of-range value or a wrong type makes the whole node invalid. A `kind` that is not recognized is ignored.

| `kind` | Default title | Available fields |
| --- | --- | --- |
| `select` | Select and Move | None |
| `pen` | Pen | `color`, `width`, `opacity`, `pressure` |
| `highlighter` | Highlighter | `color`, `width`, `opacity`, `pressure` |
| `line` | Line | `color`, `width`, `opacity` |
| `arrow` | Arrow | `color`, `width`, `opacity` |
| `rectangle` | Rectangle | `color`, `width`, `opacity` |
| `ellipse` | Ellipse | `color`, `width`, `opacity` |
| `text` | Text Box, press Ctrl or Command plus Enter to finish | `color`, `fontSize`, `opacity` |
| `eraser` | Erase Annotations | None |

All tools can carry `title` and `icon`. The fields are described as follows.

| Field | Type | Description |
| --- | --- | --- |
| `kind` | string | Required, the kind of tool |
| `title` | string | The hover tooltip, at most 128 characters, overriding the default title |
| `icon` | string | The tool icon, written like the `icon` of a page button, see [Page Nodes](/docs/code-plugins/nodes.md). The default icon is used when it is invalid |
| `color` | string | The initial color, `#rrggbb`, with case-insensitive hexadecimal digits |
| `width` | number | The line width, 0.25 to 200, in page units |
| `fontSize` | number | Used only for `text`, 4 to 512, in page units |
| `opacity` | number | The opacity, 0 to 1 |
| `pressure` | boolean | Whether to record pen pressure, effective only for `pen` and `highlighter` |

The default values are as follows.

| Tool | `color` | `width` or `fontSize` | `opacity` | `pressure` |
| --- | --- | --- | --- | --- |
| `pen` | `#2563eb` | 2 | 1 | `true` |
| `highlighter` | `#facc15` | 14 | 0.4 | `true` |
| `line`, `arrow`, `rectangle`, `ellipse` | `#dc2626` | 2 | 1 | `true` |
| `text` | `#111827` | 14 | 1 | `true` |

`select` is selected initially, and when there is no `select` the first item is selected. The user can change the color, line width and font size in the window. These changes are kept in the window session, are retained when a re-render leaves the tool table unchanged, and are restored when a hidden view is released and then shown again.

### Annotation objects

The coordinates of an object are all within its page, with `x` between 0 and the page width and `y` between 0 and the page height.

| Field | Applicable `kind` | Type | Description |
| --- | --- | --- | --- |
| `id` | All | string | A stable identifier, required for every stored object, unique within a page, with the same rules as a button identifier, at most 128 characters. The `add` object that Winc sends to the plugin does not contain an `id` |
| `kind` | All | string | `pen`, `highlighter`, `line`, `arrow`, `rectangle`, `ellipse`, `text` |
| `color` | All | string | `#rrggbb` |
| `opacity` | All | number | 0 to 1 |
| `width` | All except `text` | number | 0.25 to 200 |
| `fontSize` | `text` | number | 4 to 512 |
| `points` | `pen`, `highlighter` | array | 1 to 4096 items of `[x, y, pressure]`, where `pressure` is `null` or a number from 0 to 1 |
| `from`, `to` | `line`, `arrow` | `[x, y]` | The two endpoints |
| `rect` | `rectangle`, `ellipse`, `text` | `[x, y, width, height]` | An ellipse uses its bounding rectangle. The width and height are at least 0.001, and `x` plus the width and `y` plus the height must not exceed the page |
| `text` | `text` | string | 1 to 10000 characters, with no NUL, and line breaks are allowed |

Winc rounds the pressure of a stroke to the nearest tenth, with a minimum of 0.1. The samples sent to the plugin keep the original values.

```json
[
  {"kind": "pen", "color": "#2563eb", "width": 2, "opacity": 1, "points": [[20, 20, null], [30, 40, 0.5]]},
  {"kind": "arrow", "color": "#dc2626", "width": 2, "opacity": 1, "from": [20, 20], "to": [30, 40]},
  {"kind": "rectangle", "color": "#dc2626", "width": 2, "opacity": 1, "rect": [20, 20, 100, 40]},
  {"kind": "text", "color": "#111827", "fontSize": 14, "opacity": 1, "rect": [20, 20, 100, 40], "text": "Sample note"}
]
```

A page has at most 2048 objects (`pageObjects`), and a response is invalid when the estimated bytes of object storage exceed 8 MiB.

### Reading the annotation layer

When a visible page needs it, Winc reads the existing annotation objects of each page in chunks.

| Field | Type | Description |
| --- | --- | --- |
| `view`, `snapshot` | integer | The view and snapshot |
| `index` | integer | The page number |
| `version` | integer | The version of the current annotation history |
| `kind` | string | `"objects"` |
| `start` | integer | The starting object offset, 0 the first time |

The response is as follows.

| Field | Type | Description |
| --- | --- | --- |
| `version` | integer | Must equal the `version` of the request, otherwise the response is voided |
| `objects` | array | The objects in drawing order, each containing an `id` |
| `next` | integer or `null` | `null` for the last chunk, otherwise it must equal `start` plus the number of objects in this chunk |

```text
-> winc/viewLayer #17 {"view":9,"snapshot":23,"index":0,"version":1,"kind":"objects","start":0}
<- #17 {"version":1,"objects":[{"id":"a1","kind":"arrow","from":[20,20],"to":[30,40],"color":"#dc2626","width":2,"opacity":1}],"next":null}
```

The JSON of the response is likewise at most 524288 bytes. When it is rejected, that page is no longer read and "Could not open the document view." is shown. The timeout is 5 seconds.

The base tiles of an editable layout must not contain editable objects. Winc draws the annotations over the tiles from the object data, so nothing is left behind when an object is erased or moved. Winc draws heavy annotation layers as transparent tiles on a background thread, and a failed tile is retried at most twice.

### winc/viewEdit

Winc turns each user operation on an annotation tool into an edit request and sends them one at a time, sending the next only after the previous response.

| Field | Type | Description |
| --- | --- | --- |
| `view`, `snapshot` | integer | The view and snapshot |
| `version` | integer | The current history version known to Winc |
| `sequence` | integer | Starts at 1 and increases by 1 for each accepted operation |
| `operation` | object | The operation, see the table below |

The kinds of `operation` are as follows.

| `kind` | Fields | Description |
| --- | --- | --- |
| `add` | `index`, `object` | Adds an object on page `index`. `object` has no `id`, which the plugin assigns. The new object should go last in the drawing order |
| `replace` | `index`, `id`, `object` | Replaces the object `id` on page `index` with `object`. Used when the text of a text box changes and when a rectangle, ellipse or text box is resized |
| `move` | `index`, `ids`, `dx`, `dy` | Translates objects in page units. Winc has already limited the displacement to within the page |
| `remove` | `index`, `ids` | Deletes objects, used by the eraser or the Delete key |
| `undo` | None | Undoes one step, with no page number |
| `redo` | None | Redoes one step, with no page number |

`ids` is an array of strings. The current Winc puts only one identifier in it each time, and the plugin should handle it as an array.

The response is as follows.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `sequence` | integer | Yes | Echoes the sequence number of the request |
| `version` | integer | Yes | The new history version, which must be greater than the `version` in the request |
| `dirty` | boolean | Yes | Whether the history has changes relative to the most recently saved version |
| `canUndo` | boolean | Yes | Whether undo is possible |
| `canRedo` | boolean | Yes | Whether redo is possible |
| `changes` | array | One of this and `invalidate` | The affected pages, each item `{index, remove, put}` |
| `invalidate` | array of integers | One of this and `changes` | The page numbers whose annotation layer needs to be read again |

The fields of each item of `changes` are as follows.

| Field | Type | Description |
| --- | --- | --- |
| `index` | integer | The page number |
| `remove` | array of strings | The identifiers of deleted objects |
| `put` | array of objects | Added or replaced objects, which must contain `id`. An existing identifier is replaced in place, and a new identifier is appended to the end |

- When `changes` has only one item, that item is the page that was edited, and Winc has already finished reading this page's annotation layer, Winc updates its local data directly, and the objects in `put` must be complete and valid. In other cases, such as undo, redo or `changes` containing multiple pages, Winc discards the cache of the pages concerned and reads them again, and the same applies to the page numbers listed in `invalidate`. When an operation affects many pages or a large amount of data, `invalidate` is more suitable.
- When the `snapshot` or `version` of the request is outdated, or the operation cannot be performed, the plugin returns an error and must not modify the document. Winc shows `error.message` (at most 256 characters) as an error notification and abandons the operation.
- A retry reuses the original `version` and `sequence`, and the plugin must recognize and reject a version that has already been applied.
- The JSON of the response is at most 524288 bytes. The timeout is 30 seconds. When the response is invalid or the version or sequence does not match, Winc cannot verify the annotation state, shows "The annotation state could not be verified. Close and reopen the file to reload it." and sends no more edits.

```text
-> winc/viewEdit #18 {"view":9,"snapshot":23,"version":0,"sequence":1,"operation":{"kind":"add","index":0,"object":{"kind":"pen","color":"#2563eb","opacity":1,"width":2,"points":[[20,20,null],[30,40,0.5]]}}}
<- #18 {"sequence":1,"version":1,"dirty":true,"canUndo":true,"canRedo":false,"changes":[{"index":0,"remove":[],"put":[{"id":"a1","kind":"pen","color":"#2563eb","opacity":1,"width":2,"points":[[20,20,null],[30,40,0.5]]}]}]}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":true,"version":1}
-> winc/viewEdit #19 {"view":9,"snapshot":23,"version":1,"sequence":2,"operation":{"kind":"undo"}}
<- #19 {"sequence":2,"version":2,"dirty":true,"canUndo":false,"canRedo":true,"invalidate":[0]}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":true,"version":2}
```

The other operations are written as follows.

```json
[
  {"kind": "replace", "index": 0, "id": "a1", "object": {"kind": "text", "rect": [20, 20, 100, 40], "text": "Sample note", "fontSize": 14, "color": "#111827", "opacity": 1}},
  {"kind": "move", "index": 0, "ids": ["a1"], "dx": 2, "dy": -1},
  {"kind": "remove", "index": 0, "ids": ["a1"]},
  {"kind": "redo"}
]
```

### Modified state

After each `winc/viewEdit` response, the plugin sends `winc/setDirty`, whose `version` is the same as in the response and whose `dirty` takes the `dirty` of the response. Winc handles this report after the edit responses it has already received, even if a response is still being decoded. For the full fields of `winc/setDirty`, see [File Pages](/docs/code-plugins/file-pages.md).

The page is in the modified state when any of the following holds: there are annotation operations not yet confirmed, the history has changes relative to the most recently saved version, or an input on the page has uncommitted changes. They are independent of each other and do not override one another.

### Toolbar and pointer operations

Winc draws the toolbar. Its buttons are, in order, each tool, color, decrease line width (decrease font size for the text box tool), increase line width (increase font size), undo, redo, save and revert, and zoom out, the zoom level (a click resets it to 100%) and zoom in. Save and revert appear only in file pages and are unavailable when there are no changes or a request is in progress. The select and eraser tools do not use color and line width, so the color and line width buttons are unavailable.

| User operation | Operation sent |
| --- | --- |
| Pen or highlighter drag | One `add` after release, with points `[x, y, pressure]`. Samples closer than 0.65 logical pixels are dropped, and when 4096 points are reached every other point is dropped |
| Line, arrow, rectangle or ellipse drag | One `add` after release |
| Text box: drag out an area, type text, press Ctrl or Command plus Enter | One `add`. When the draft is rejected, the text and selection are restored |
| Click an object with the select tool | Selects it, no request |
| Drag an object with the select tool | One `move` after release, not sent when the displacement is less than 2 logical pixels |
| Drag a corner of a rectangle, ellipse or text box with the select tool | One `replace` after release |
| Double-click a text box with the select tool | Edits the text again, and one `replace` after confirmation |
| Eraser pressed and released on an object | One `remove`, and the whole object is erased |
| Delete, Backspace | Sends `remove` for the selected objects |
| Undo, redo | `undo`, `redo` |

When a text box is only clicked and not dragged out into an area, the default size is used, with a width of 15 times the font size and a height of 5 times the font size, limited by the page boundary. At most 32 operations and 2 MiB can be pending, and beyond that "The annotation queue is full. Wait for the current edits to finish." is shown.

### Recovery text

When the plugin process stops but an annotation page still has unsaved changes, the page is kept. Winc records the confirmed operations as a recovery copy, and when the user tries to save, it shows "This page can no longer be saved. The last recovery copy may lack recent edits." and the copy can be opened in a new file. When the plugin supplies its own `checkpoint` through `winc/setDirty`, the one the plugin supplies takes precedence. The recovery copy is at most 64 KiB and consists of JSON, one item per line.

- The first line can be `{"incomplete":true}`, which means the history is incomplete and earlier operations were dropped for lack of space.
- Each confirmed operation after that takes one line, and the content is the `operation` that was sent to the plugin.
- The `add` and `replace` of `pen` and `highlighter` are the exception, and their long strokes are recorded in a compact binary form.

```json
{"kind": "add", "index": 0, "id": "a1", "tool": "pen", "width": 2, "rgb": 2467563, "opacity": 1, "xyF32PressureU16LE": "AACgQQAA..."}
```

`xyF32PressureU16LE` is base64. After decoding, each sample takes 10 bytes: a little-endian 32-bit float `x`, a little-endian 32-bit float `y` and a little-endian unsigned 16-bit integer for pressure. A pressure from 0 to 1 is multiplied by 65534 and rounded, and with no pressure the value is 65535. The end of a recovery copy can also hold a text box draft that has not been committed.

A rejected operation cancels the undo and redo commands that depend on it.

## Staged saves

Large files and SSH files are not suited to being transferred between the plugin and Winc as JSON. A staged save has Winc provide local temporary files: a read-only snapshot for the plugin as input, and an empty output file at save time. The plugin reads and writes only these files, and Winc validates them and publishes them atomically to the target location, including uploading over SSH. A page that uses staged saves does not need the `file` permission and does not use `winc/writeFile`. For the save flow of an ordinary file page, see [File Pages](/docs/code-plugins/file-pages.md).

### Staged reads

A file page can request a complete staged copy of its own file, even without using a document view.

| Field | Type | Description |
| --- | --- | --- |
| `tab` | integer | The tab number of the page, required |
| `path` or `remote` | string or object | The file location, which must be this page's own file. An SSH file gives `{host, path}` in `remote` |
| `staged` | boolean | Must be `true`, and must not carry `offset` and `length` |

The response is `{content}`, and the fields of `content` are the same as the `content` of `winc/viewLayout`, including `token`, `path`, `remote` (always `null`) and `bytes`.

```text
<- winc/readFile #31 {"tab":42,"path":"/work/report.ipynb","staged":true}
-> #31 {"content":{"token":61,"path":"/stage/input","remote":null,"bytes":50000000}}
```

The rules are as follows.

- The file limit is 256 MiB (`fileBytes`), and the 16 MiB limit of ordinary reads does not apply.
- The plugin must finish reading the snapshot before the first `winc/setDirty`, after which Winc releases it.
- **A successful staged read puts this tab into staged saving.** Later `winc/save` requests carry `output` and no longer use `saveToken` and `winc/writeFile`. A tab with no successful read does not enter staged saving.
- When the tab has unsaved changes, another staged read already exists, or a save is in progress, Winc returns the error code `-32011`. When the quota shared by staged inputs and tiles (512 MiB per window) is used up, it returns `-32005`. It returns `-32007` when the file cannot be read and `-32006` when the workspace or connection changed.

### winc/save

For a staged save, Winc sends the plugin a `winc/save` with `output`.

| Field | Type | Description |
| --- | --- | --- |
| `page`, `tab` | string, integer | The page identifier and tab number |
| `version` | integer | The version to save. With a document view it is the version of the annotation history |
| `path`, `remote` | string or `null`, object or `null` | The target location of the save, which for Save As is the location the user chose. For an SSH target `path` is `null` |
| `saveToken` | string | Kept for compatibility. A staged save ignores it, and it must not be used to call `winc/writeFile` |
| `view`, `snapshot` | integer | Present only with a document view |
| `output` | object | `{token, path, remote, maxBytes}`, where `path` is an empty file created by Winc, `remote` is `null` and `maxBytes` is 268435456 |

The plugin writes the complete save result to `output.path`, filling it in place, and responds after closing the file.

| Field | Type | Description |
| --- | --- | --- |
| `version` | integer | Echoes the version of the request |
| `token` | integer | Echoes `output.token` |
| `bytes` | integer | The exact byte count of the file, at most `maxBytes`. The result of a document view is at least 1 byte |

Winc checks the response, checks that the output file is still the same regular file with a length that matches `bytes`, then checks the original version of the target, and on success atomically replaces the target file. A target with no known version, such as the target of a new Save As, can only create a new file. When publishing hits a conflict, for example when the target has changed since it was read, the user sees "The file has changed or its previous contents are unknown. Use Save As to save a new copy." and other failures show "The file page could not confirm the current changes. The tab remains open."

The plugin should keep the edits in the modified state until confirmation. The timeout of a save request is 60 seconds, counted from when the request is sent.

### winc/saveFinished

After Winc finishes publishing, it sends the plugin a notification reporting the save result for the `output.token`.

| Field | Type | Description |
| --- | --- | --- |
| `page`, `tab` | string, integer | The page identifier and tab number |
| `version` | integer | The saved version |
| `token` | integer | The output token |
| `saved` | boolean | Whether it was published |
| `reason` | string | Present only on failure: `timeout` (the deadline passed), `sessionLost` (the workspace or SSH connection changed) or `saveFailed` (any other reason) |
| `message` | string | Present only on failure, the reason for the failure, taken from the `error.message` of the plugin's response or the conflict message, and "The file page could not confirm the current changes. The tab remains open." when there is neither |

Success is valid only for the version that was saved. After receiving it, the plugin should compare the current history with the published version and then report with `winc/setDirty`: `dirty` is `false` when the history is still the published version, and stays `true` if there are new edits afterward. Until it reconciles, Winc keeps any history newer than the published version in the modified state.

```text
-> winc/save #20 {"page":"pdf","tab":42,"view":9,"snapshot":23,"version":1,"path":"/work/report.pdf","remote":null,"saveToken":"opaque","output":{"token":90,"path":"/stage/save","remote":null,"maxBytes":268435456}}
<- #20 {"version":1,"token":90,"bytes":9201}
-> winc/saveFinished {"page":"pdf","tab":42,"version":1,"token":90,"saved":true}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":false,"version":1}
```

The notification on failure is as follows.

```json
{"page": "pdf", "tab": 42, "version": 1, "token": 90, "saved": false, "reason": "saveFailed", "message": "The file page could not confirm the current changes. The tab remains open."}
```

### winc/revert

When the user chooses "Revert to the saved file" and chooses it again after the prompt "Choose Revert again to discard unsaved annotations.", Winc reads the file again and sends `winc/revert` to the plugin.

| Field | Type | Description |
| --- | --- | --- |
| `page`, `tab` | string, integer | The page identifier and tab number |
| `view` | integer | The view number |
| `snapshot` | integer | The number of the new snapshot, different from the current snapshot |
| `version` | integer | The current history version |
| `content` | object | The newly read file snapshot, with the same fields as the `content` of `winc/viewLayout` |

The response is a `winc/viewLayout` response. The new `version` must be greater than the `version` in the request, the history must be empty (`canUndo` and `canRedo` are `false`), and `readOnly` must be `false`. On success, Winc switches to the new snapshot, discards the cache and annotation history of the old snapshot, and sends `winc/releaseView` for the old snapshot. On failure the old snapshot stays usable. When the plugin returns an error, Winc shows `error.message` as an error notification. When the response is not acceptable, or still fails after retries, it shows "The file has changed or its previous contents are unknown. Use Save As to save a new copy." The timeout is 60 seconds, after which Winc retries with backoff, still using the original version.

```text
-> winc/revert #21 {"page":"pdf","tab":42,"view":9,"snapshot":26,"version":2,"content":{"token":92,"path":"/stage/fresh","remote":null,"bytes":9201}}
<- #21 {"pages":[{"width":612,"height":792}],"features":["text","links","annotations"],"version":3,"readOnly":false,"canUndo":false,"canRedo":false}
-> winc/releaseView {"view":9,"snapshot":23}
```

When a tab is closed and the user chooses not to save, a page with an editable document view does not receive `winc/revert`, and Winc discards the changes directly, so the modified state is cleared only when the user chooses "Revert to the saved file". When a file page without a document view discards its changes, the parameters of `winc/revert` are `page`, `tab`, `path`, `remote` and `version`, see [File Pages](/docs/code-plugins/file-pages.md).

## winc/viewMap

A preview view that declared `sourceMap` uses it to map between source document positions and page positions.

### Mapping request

| Field | Type | Description |
| --- | --- | --- |
| `view`, `snapshot` | integer | The view and snapshot |
| `purpose` | string | `scroll` or `jump` |
| `source` | object | The source document position `{document, revision, line, column}`, exclusive with `position` |
| `position` | object | The page position `{index, x, y}`, exclusive with `source` |

Each request contains only one of `source` and `position`. The plugin returns the position on the other side, or `null` when there is no corresponding position.

### Mapping response

A forward mapping (the request contains `source`) is as follows.

| Field | Type | Description |
| --- | --- | --- |
| `position` | object | `{index, x, y}`, the page number and in-page coordinates, with `x` and `y` not exceeding the page size. Winc also accepts `index`, `x` and `y` placed directly in the result |
| `anchors` | array | Optional, at most 128 items, each `{line, column, position}` |

A reverse mapping (the request contains `position`) is as follows.

| Field | Type | Description |
| --- | --- | --- |
| `source` | object | `{document, revision, line, column}`, with `line` and `column` starting at 1 |

For an included file other than the source file, `document` and `revision` in `source` are both `null`, and it carries `path` or `remote`, with the rules for the location the same as for file locations. This is valid only in `jump`.

```text
-> winc/viewMap #22 {"view":10,"snapshot":24,"purpose":"scroll","source":{"document":17,"revision":109,"line":38,"column":1}}
<- #22 {"position":{"index":2,"x":72,"y":164},"anchors":[{"line":34,"column":1,"position":{"index":2,"x":72,"y":112}},{"line":38,"column":1,"position":{"index":2,"x":72,"y":164}}]}
-> winc/viewMap #23 {"view":10,"snapshot":24,"purpose":"jump","position":{"index":2,"x":103.5,"y":165.25}}
<- #23 {"source":{"document":17,"revision":109,"path":"/work/report.typ","remote":null,"line":38,"column":7}}
```

The `sourceRange` of a layout response for a source that starts on the second page and ends on the fifth is as follows.

```json
{"start": {"index": 1, "x": 72, "y": 96}, "end": {"index": 4, "x": 72, "y": 530}}
```

### Purposes and behavior

- **`scroll`.** Sent when the user scrolls the editor or the preview, to make the other side follow. Winc keeps only the most recent target and sends at most 20 per view per second. The column of the `source` used for scrolling is fixed at 1.
- **`jump`.** Sent when the user clicks in the preview (without dragging and not on a link), runs "Go to Source", or runs "Reveal in Preview". A `jump` is sent immediately and is not rate limited, and the plugin should return the closest meaningful position.
- **`anchors`.** Adjacent anchor points within the same version. The `line` and `column` of each item start at 1, and `position` is as above. Winc requires all anchors to be within the document, the page positions to be valid, and both the line numbers and the vertical positions in the page to be strictly increasing, otherwise the whole list is discarded. When the scroll position falls between two anchors, Winc interpolates linearly and sends no more requests. `document`, `revision` and `path` must not appear in an anchor.
- **Ends of the source.** When the editor is scrolled to its top or bottom, or the preview to the start or the end of the source, Winc scrolls the other side to the matching end and sends no request. Without `sourceRange` in the layout response, the ends are those of all pages. When the source fills only some of the pages, such as a chapter shown in its whole document, set `sourceRange` to the positions where it starts and ends. The start is aligned with the top of the preview and the end with its bottom. While the preview shows pages before the start or after the end, the editor stays at its top or bottom. `x` must be valid but does not affect scrolling.
- In a reverse mapping, the returned `document` and `revision` must equal the source document and version currently displayed, and the line number must be within the document, otherwise it is ignored. This way a response for an old version does not cause a wrong jump.
- Only an explicit `jump` can open another file, and it is subject to the permission check of `winc/openFile`.
- The timeout is 5 seconds. When `null`, an error or an unacceptable response is returned, Winc neither scrolls nor jumps, and writes a rejection record to the output log.
- A request is sent only when the preview is showing the latest delivered version of the source document.

## Release and cancellation

### winc/releaseView

```json
{"view": 9, "snapshot": 23}
```

```json
{"view": 9}
```

- With `snapshot`, only that snapshot is released, without affecting its successors in the same view. Without `snapshot`, the whole view is released.
- A notification, with no response needed. On receiving it the plugin releases the corresponding resources immediately, including layout state that has not yet been answered.
- For when it is sent as snapshots are replaced and requests are cancelled, see [Document Views and Previews](/docs/code-plugins/document-views.md).

### $/cancelRequest

```json
{"id": 101}
```

- Cancels the request `id` that Winc sent earlier. A notification, with no response needed.
- Cancellation is only advisory. The plugin can respond with a result or return the error code `-32800` with the message `Cancelled`. The response to a cancelled request is discarded.
- The plugin uses the same notification to cancel requests it sent itself (`winc/run`, `winc/readFile`, `winc/showDiff`, `winc/showPick`, `winc/showInput`), see [Protocol](/docs/code-plugins/protocol.md).

## A typical edit and save flow

The following flow summarizes the example of the official plugin pdfium, omitting messages unrelated to document views.

```text
-> winc/viewLayout #11 {...}
<- #11 {"pages":[{"width":612,"height":792}],"features":["text","links","annotations"],"version":0,"readOnly":false,"canUndo":false,"canRedo":false}
-> winc/viewLayer #17 {"view":9,"snapshot":23,"index":0,"version":0,"kind":"objects","start":0}
<- #17 {"version":0,"objects":[],"next":null}
-> winc/viewEdit #18 {"view":9,"snapshot":23,"version":0,"sequence":1,"operation":{"kind":"add","index":0,"object":{...}}}
<- #18 {"sequence":1,"version":1,"dirty":true,"canUndo":true,"canRedo":false,"changes":[...]}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":true,"version":1}
-> winc/save #20 {"page":"pdf","tab":42,"view":9,"snapshot":23,"version":1,...,"output":{"token":90,"path":"/stage/save","remote":null,"maxBytes":268435456}}
<- #20 {"version":1,"token":90,"bytes":9201}
-> winc/saveFinished {"page":"pdf","tab":42,"version":1,"token":90,"saved":true}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":false,"version":1}
-> winc/pageMoved {"page":"pdf","tab":42,"path":"/work/moved.pdf","remote":null}
-> winc/revert #21 {"page":"pdf","tab":42,"view":9,"snapshot":26,"version":2,"content":{...}}
<- #21 {"pages":[...],"version":3,"readOnly":false,"canUndo":false,"canRedo":false}
-> winc/releaseView {"view":9,"snapshot":23}
-> winc/releaseView {"view":9}
-> winc/pageClosed {"page":"pdf","tab":42}
-> winc/exit {}
```

For the fields of `winc/pageMoved`, see [Pages](/docs/code-plugins/pages.md).
