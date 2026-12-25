---
title: "Document Views and Previews"
weight: 180
---

A document view lets a code plugin display a document as a column of pages, such as a PDF, an image or a typeset document. The plugin does not draw pixels into the interface directly. Instead it places a `documentView` node in `winc/render`. Winc handles page layout, scrolling, zooming, text selection, search and caching, and requests tiles, text layers and annotation layers for the currently visible part from the plugin only when needed.

This page describes the node, negotiation, the life cycle of a view, how Winc schedules requests, user actions, preview pages and limits. For the fields, responses and complete examples of each message, see [Document View Messages](/docs/code-plugins/document-views-protocol.md).

## Overview

### Division of work

| Winc is responsible for | The plugin is responsible for |
| --- | --- |
| Vertical page arrangement, fit to width, scrollbars, zooming and horizontal panning | Parsing the document and giving the size of each page |
| Deciding which tiles to request, at what resolution and how many concurrent requests | Rendering the requested tiles and returning straight RGBA pixels or SVG |
| Caching tiles and text layers, and sharing snapshots between panes | Providing text layers, links and annotation objects |
| Selecting text, copying, search, link clicks and keyboard navigation | Keeping the annotation history and answering edit operations |
| Drawing the annotation toolbar and turning pointer actions into edit operations | Writing the complete save result into the staging file |
| Reading the input file, publishing the save result and handling SSH | Releasing closed views and snapshots |

### Three uses

| Use | Page | Input kind | Typical plugin |
| --- | --- | --- | --- |
| Reading and annotating a file | A file page, where `opens` in the manifest matches the file name | `file` | The official plugins pdfium and image-annotator |
| Previewing a source document | A preview page, where `where` in the manifest is `"preview"` | `document` | The official plugin typst |
| Displaying content the plugin generates itself | A tab page, sidebar page, section page, panel page or dock page, with no file | `generated` | None |

For how file pages save, see [File Pages](/docs/code-plugins/file-pages.md). For the general rules of pages and nodes, see [Pages](/docs/code-plugins/pages.md) and [Page Nodes](/docs/code-plugins/nodes.md).

### Identifiers

- `view` is the view number assigned by Winc. A view corresponds to one mounting of a `documentView` node in a page.
- `snapshot` is the snapshot number assigned by Winc. A view has only one current snapshot at a time. A preview page switches to a new snapshot each time it typesets a new version or a new `layoutRevision`, and a file page switches to a new snapshot after a revert.
- `version` is the version of the annotation history. It is managed by the plugin and appears only in editable views.
- `view` and `snapshot` are both positive integers no greater than 9007199254740991, and the plugin must treat them as integers. The plugin's own request ids and Winc's request ids are two independent sequences.

### Message overview

| Method | Direction | Kind | Purpose |
| --- | --- | --- | --- |
| `winc/viewLayout` | Winc to plugin | Request | Opens a snapshot and responds with the size of each page |
| `winc/viewTile` | Winc to plugin | Request | Renders a tile, or a whole page as SVG |
| `winc/viewLayer` | Winc to plugin | Request | Reads the text layer or annotation objects of a page |
| `winc/viewEdit` | Winc to plugin | Request | Performs one annotation edit |
| `winc/viewMap` | Winc to plugin | Request | Maps between positions in the source document and positions on the page |
| `winc/releaseView` | Winc to plugin | Notification | Releases a snapshot or a whole view |
| `$/cancelRequest` | Winc to plugin | Notification | Cancels a request that has not been answered |
| `winc/save` | Winc to plugin | Request | Writes out the staged save result |
| `winc/saveFinished` | Winc to plugin | Notification | Reports whether the staged save has been published |
| `winc/revert` | Winc to plugin | Request | Replaces the view with the new content on disk |
| `winc/readFile` | Plugin to Winc | Request | With `staged`, gets the staged copy of this page's file |
| `winc/setDirty` | Plugin to Winc | Notification | Reports the modified state caused by edits |
| `winc/click` | Winc to plugin | Notification | An identifier link in the text layer was clicked |

### Capability revisions

| `capabilities.revision` | What it adds |
| --- | --- |
| 17 | The `documentView` node, `winc/viewLayout`, `winc/viewTile`, `winc/viewLayer`, `$/cancelRequest`, `winc/releaseView` |
| 18 | Annotations, `winc/viewEdit`, staged reads for file pages, staged `winc/save` and `winc/saveFinished` |
| 19 | Preview placement, document input, typesetting diagnostics, `winc/viewMap`, restricted SVG pages |
| 20 | An editable annotation layout must belong to a file page |
| 22 | File pages are not bound by the manifest's file scope, and can read their own file and save to their own file or a Save As target |
| 24 | Each pane keeps its own viewport and hit testing, and panes share snapshots, annotation history and tile requests |
| 45 | `layoutRevision` of the node |

`capabilities.revision` in `winc/initialize` is decided by the current Winc, and a plugin relies on the negotiated result in `capabilities.documentView` rather than judging by the revision number. For newer revisions, see [Capability revisions](/docs/code-plugins/protocol.md#capability-revisions).

## Capability negotiation

`capabilities.documentView` in `winc/initialize` tells the plugin the document view version, the available placements, transfer formats, features and limits. What Winc currently sends is as follows.

```json
{
  "version": 1,
  "placements": ["tab", "sidebar", "section", "panel", "dock", "preview"],
  "features": ["text", "links", "annotations", "sourceMap"],
  "formats": ["rgbaFile", "rgbaBase64", "svg"],
  "limits": {
    "mounts": 32,
    "layoutSeconds": 60,
    "editSeconds": 30,
    "readSeconds": 5,
    "cancelGraceSeconds": 120,
    "hiddenSeconds": 300,
    "pages": 4096,
    "pageSide": 1000000,
    "pixelSide": 131072,
    "tileSide": 512,
    "inlineTileSide": 256,
    "tileRequests": 4,
    "layerBytes": 524288,
    "pageTextBytes": 262144,
    "pageClusters": 65536,
    "pageLinks": 4096,
    "pageObjects": 2048,
    "strokePoints": 4096,
    "textBoxCharacters": 10000,
    "fileBytes": 268435456
  }
}
```

| Field | Type | Description |
| --- | --- | --- |
| `version` | integer | The document view version, currently 1. The node's `version` must equal it |
| `placements` | array of strings | The page placements where a `documentView` can be placed. `tab`, `sidebar`, `section`, `panel` and `dock` correspond to the five placements of [Pages](/docs/code-plugins/pages.md), and `preview` corresponds to preview pages |
| `formats` | array of strings | The available transfer formats: `rgbaFile`, `rgbaBase64` and `svg` |
| `features` | array of strings | The available features: `text`, `links`, `annotations` and `sourceMap` |
| `limits` | object | The limits, see [Limits](#limits) below |

A plugin should read the negotiated result during `winc/initialize` and then decide the `formats` and `features` to declare in the node. The shared library the official plugins use first checks that `protocol` is 1 and `documentView.version` is 1, and then intersects the formats with the ones it supports. When the intersection is empty or the required placement is missing, it does not render a document view. For example, when negotiation fails, the official plugin typst renders a text node in the error color instead, which asks the user to upgrade Winc.

A plugin should declare only the formats and features that are present in the negotiated result. A node with no usable format (`rgbaFile`, `rgbaBase64`, `svg`) is invalid, and Winc rejects the whole `winc/render` or `winc/update`.

## The documentView node

`documentView` is a leaf node and cannot have `children`. The node below is taken from the official plugin pdfium.

```json
{
  "type": "documentView",
  "id": "output",
  "version": 1,
  "formats": ["rgbaFile", "rgbaBase64"],
  "features": ["text", "links", "annotations"],
  "maxTileRequests": 1,
  "tools": [
    {"kind": "select"},
    {"kind": "pen", "color": "#2563eb", "width": 2},
    {"kind": "highlighter", "color": "#facc15", "width": 14, "opacity": 0.4},
    {"kind": "text", "color": "#111827", "fontSize": 14},
    {"kind": "eraser"}
  ]
}
```

### Fields

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `type` | `"documentView"` | Yes | The node type |
| `id` | string | Yes | The node identifier, unique within the page and not equal to that of any other node. The rules are the same as for other nodes with identifiers, see [Page Nodes](/docs/code-plugins/nodes.md) |
| `version` | integer | Yes | Must be `1` |
| `formats` | array of strings | Yes | The transfer formats the plugin can provide. It must include at least one of `rgbaFile`, `rgbaBase64` and `svg`, every element must be a string, and Winc ignores other names |
| `features` | array of strings | No | The requested features, empty by default. Names other than `text`, `links`, `annotations` and `sourceMap` are ignored |
| `maxTileRequests` | positive integer | No | The upper limit of concurrent tile requests for the same plugin process. The default and maximum are 4, a larger value is treated as 4, and it cannot raise the negotiated limit |
| `height` | integer | No | The embedded height in logical pixels, from 96 to 4096. Omitting it means filling the page |
| `layoutRevision` | integer | No | The number of the layout, from 0 to 9007199254740991, 0 by default. Another number asks for a new layout of the same source version. Effective only in previews, see [Refreshing an unchanged source](#refreshing-an-unchanged-source). Supported since capability revision 45 |
| `tools` | array of objects | No | The annotation tools, at most 32. Effective only when `features` contains `annotations`. For the format, see [annotation tools](/docs/code-plugins/document-views-protocol.md) |

The meaning of `formats` is as follows.

| Format | Meaning |
| --- | --- |
| `rgbaFile` | The tile is written into an empty file supplied by Winc, and the response returns the token and the byte count. The maximum tile side is 512 |
| `rgbaBase64` | The tile is placed in the response as standard base64 and no file is used. The maximum tile side is 256 |
| `svg` | The plugin can provide a restricted SVG for a whole page, and Winc rasterizes it on demand on a worker thread |

Among the raster formats, Winc prefers `rgbaFile`, regardless of the order in `formats`. Winc prefers vector pages only when `svg` is first in the list or no raster format is listed. When a vector page cannot be displayed, Winc falls back to a listed raster format. When only `svg` is listed, a page whose vector page cannot be displayed fails to display.

The meaning of `features` is as follows.

| Feature | Meaning |
| --- | --- |
| `text` | The plugin provides a text layer. Winc uses it to support selection, copying and search |
| `links` | The plugin provides links in the text layer |
| `annotations` | The view can edit annotations. It requires `tools` as well, and an editable history in the layout |
| `sourceMap` | The preview can map positions between the source document and the page, see [Document View Messages](/docs/code-plugins/document-views-protocol.md) |

The `features` in the layout response can only narrow the set the node declared and cannot add to it.

### Placement and count

- A page tree has at most 8 `documentView` nodes.
- A view without `height` fills the page and must be the only root node in the page tree. It cannot be placed in a container. A view with `height` can be placed in a container and scrolls together with other nodes.
- An embedded view receives keyboard input only after the user clicks it, and a view that fills the page receives it with the page's focus.
- A file page can have only one editable view. Preview pages and pages without a file can return only read-only layouts.

### Sessions across re-rendering

When `winc/render` and `winc/update` provide a node with the same `id` again, the view's session is kept if the following are the same, including the scroll position, zoom, annotation history and unfinished edits.

- The node's `id`.
- The three conditions derived from `formats`: whether `rgbaFile` is usable, whether a raster format is usable, and whether vector pages are used.
- Whether `features` contains `text`, `links` and `sourceMap`.
- Whether valid `tools` are declared.

`height`, `maxTileRequests`, `layoutRevision` and the appearance of tools, such as their titles, icons, colors, line widths and font sizes, can change without remounting. A selected tool stays selected if it still exists in the new tool list. When one of the conditions above changes, or the node disappears from the page, the old view is released and the new node is mounted as a new view.

## Life cycle of a view

1. When the page first draws the node, Winc mounts the view and assigns `view` and the initial `snapshot`. The plugin process must be running.
2. After the view is still visible on the next frame, Winc sends `winc/viewLayout`. The content of a file input is first copied into a local staged snapshot, and the request is sent only after the copy completes.
3. After a valid layout response, Winc sends requests for tiles, text layers and annotation layers by visible page.
4. When a preview page has a new version or a new `layoutRevision`, or a file page is reverted successfully, Winc switches to a new snapshot and sends `winc/releaseView {view, snapshot}` for the old snapshot. The old snapshot stays available until the new snapshot is ready.
5. When a view has not been drawn for 300 seconds (`hiddenSeconds`) in a row and can be released, Winc sends `winc/releaseView {view}` to release the whole view. When the view becomes visible again, Winc mounts a new `view`, sends `winc/viewLayout` again, and restores the scroll position, zoom and selected tool.
6. A window can mount at most 32 views at the same time (`mounts`). When a 33rd view needs to be mounted, Winc first releases a hidden view that can be released. When none can be released, the new view cannot be opened and shows "Could not open the document view.".
7. When the page closes, the node disappears, re-rendering invalidates the session, or the plugin process restarts, Winc cancels all requests of the view and, if the process is still the same launch, sends `winc/releaseView {view}`.

The following views are not released automatically: views with undo or redo history, with unsaved changes, with an unfinished edit or revert, being saved, whose page has input fields with uncommitted changes, whose page has detached from the plugin process, or that still have page requests and messages in flight.

A plugin must record state by `(view, snapshot)` and release it immediately when it receives `winc/releaseView`. With only `view`, all snapshots of that view are released, and with `snapshot`, only that one is released, and an outdated snapshot does not affect its successor. When a request arrives for a released or unknown snapshot, the plugin should return an error. Neither notification needs a response.

## The flow of opening a document

The order of messages for a file page, from opening to showing the first page, is as follows. `->` means Winc sends to the plugin, `<-` means the plugin sends to Winc, and the number after `#` is the id of a JSON-RPC request. The content below is taken from the protocol examples of the official plugin pdfium, with unrelated fields omitted.

```text
-> winc/pageOpened {"page":"pdf","tab":42,"path":"/work/report.pdf","remote":null}
<- winc/render {"page":"pdf","tab":42,"nodes":[{"type":"documentView","id":"output","version":1,"formats":["rgbaFile","rgbaBase64"],"features":["text","links"]}]}
-> winc/viewLayout #11 {"view":9,"snapshot":23,"page":"pdf","tab":42,"id":"output","input":{"kind":"file","path":"/work/report.pdf","remote":null,"content":{"token":61,"path":"/stage/input","remote":null,"bytes":8412}}}
<- #11 {"pages":[{"width":612,"height":792}],"features":["text","links"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
-> winc/viewTile #12 {"view":9,"snapshot":23,"index":0,"size":[1224,1584],"rect":[0,0,512,512],"scale":2,"devicePixelRatio":2,"format":"rgbaFile","target":{"token":78,"path":"/stage/tile","remote":null}}
<- #12 {"token":78,"bytes":1048576}
-> winc/viewLayer #13 {"view":9,"snapshot":23,"index":0,"kind":"text","start":0,"geometry":true}
<- #13 {"start":0,"text":"","runs":[],"next":null}
```

The flow for preview pages is given in the section [Preview pages](#preview-pages).

## Request scheduling

Winc sends requests only for visible content and cancels requests when the content is no longer needed. A plugin should treat every request as one that can be cancelled, can be sent repeatedly, and may never arrive.

### Tiles

- Pages are arranged vertically. The width fits the widest page to the pane width (leaving 32 logical pixels on each side, with the fitted width not exceeding 860 logical pixels), then multiplies by the zoom ratio. In a file page of a picture (a bitmap or an SVG file) the fitted width does not exceed the width of the page itself, so a small picture is not enlarged and a wide one can use the whole pane. There is a 16 logical pixel gap between pages.
- The raster size of each page is the page size times `scale`, where `scale` is the number of physical pixels per page unit. `size` is the width and height of the whole page raster, and `rect` is `[x, y, width, height]`. `x` and `y` are always integer multiples of the tile side, and tiles at the edge can be smaller.
- **Winc first requests a low-resolution tile.** Its longer side does not exceed the tile side, and one tile covers the whole page. It is used to show the page before the fine tiles arrive. Tiles at the target resolution are requested afterwards. While zooming is in progress, Winc waits for zooming to settle for 80 milliseconds before requesting fine tiles, and reuses existing tiles in the meantime.
- The target resolution is decided jointly by the pane's `devicePixelRatio` and the cache budget. When the total of visible tiles exceeds the cache budget, Winc lowers `scale`, so `scale` can be lower than the display's actual resolution. Each side of a whole-page raster is at most 131072 pixels, and each side of a page is at most 1000000 page units.
- Visible tiles are requested first, and then prefetch tiles outside the viewport. The prefetch range is half the viewport height, in the direction of scrolling. Each pane keeps at most 64 pending tile requests, with those nearer the viewport center first. Tiles of the first visible page are sent before other pages.
- Completed tiles go into a cache shared by the window, and are not requested again while they remain in the cache. The cache holds about 56 MiB and at most 512 tiles, and tiles not used within two frames are evicted first. A plugin should not assume the same tile is requested only once.
- When a tile is rejected (an error is returned, or the response is invalid), Winc records it as failed and does not request the same tile again for 5 seconds, after which it can be requested again.
- When a view is hidden, its tiles, text layers and pending requests are all discarded.
- **Vector pages.** Winc first sends a `winc/viewTile` whose `format` is `svg`, with no `size`, `rect` or similar fields in the request. After it gets the SVG of the whole page, it renders the regions locally. Winc keeps at most 8 parsed SVG pages locally. Vector pages are not used when the longer side of the target raster exceeds 8192 pixels. When an SVG is rejected, that page switches to a raster format in the current snapshot, and when there is no raster format, "This vector page cannot be displayed." is shown.

### Text layers and annotation layers

- The pages needed for copying and search are requested first, with text only (`geometry` is `false`). Visible pages then request text layers with geometry, used for selection, highlighting and links. When the visible set changes, Winc reallocates the geometry cache, and some pages can keep only text without geometry and links.
- The text layer cache holds at most 16 MiB and 128 pages, of which geometry takes at most 13 MiB. Pages beyond that keep text until the visible set changes.
- An editable view requests annotation objects on each visible page, one chunk at a time. Text layer and annotation layer requests together are limited to 2 at the same time for each plugin process, and the text layer requests of one view to 1 at the same time.
- A text layer or annotation layer response whose JSON exceeds 524288 bytes is invalid, and the plugin should return it in chunks.

### Concurrency and timeouts

| Item | Value |
| --- | --- |
| Requests in flight at the same time per window | 12. Preparing files and cancelled requests do not count |
| Requests at the same time per plugin process | 8 active requests, plus 8 cancelled requests that have not yet been answered. Once the limit is reached, Winc stops sending new requests to that plugin |
| Tile requests at the same time per window | 8, and per plugin process no more than the smaller of `tileRequests` and `maxTileRequests`, at most 4 |
| Layout requests at the same time per view | 1, and at most 2 at the same time per plugin process |
| Map requests at the same time per view | 1, and at most 2 at the same time per plugin process |
| Edit requests at the same time per view | 1, sent one after another in order |

| Request | Timeout |
| --- | --- |
| `winc/viewLayout`, `winc/revert` | 60 seconds (`layoutSeconds`) |
| `winc/viewEdit` | 30 seconds (`editSeconds`) |
| `winc/viewTile`, `winc/viewLayer`, `winc/viewMap` | 5 seconds (`readSeconds`) |

A plugin can process requests serially. When sending, Winc adds the timeouts of that plugin's earlier unanswered requests to the deadline of the new request, so a request queued behind others does not time out early because of the time they take. When a save is waiting, the deadline is no earlier than the save's deadline plus this request's timeout. The stage in which an SSH file is copied to the local machine has its own time limit, with 2 seconds added per MiB, and the request timeout starts counting only after the copy completes.

After a request times out, Winc writes "Document view request N timed out." in the output log, sends `$/cancelRequest` to the plugin, and makes the view back off and retry.

### Retry and cancellation

- When the plugin responds with error code `-32005` (busy), Winc retries after 250 milliseconds and doubles the wait each time, up to 8 seconds. When a layout request is busy, Winc also releases ahead of time the hidden views on the same plugin that can be released.
- When a layout request responds with `-32001` (limit exceeded), Winc releases another hidden view on the same plugin that can be released and retries. When no view can be released, it does not retry automatically, and the error message is shown in the view until one of that plugin's views is released. A preview also requests the layout again for a new version or a new `layoutRevision`.
- When an edit request times out or is busy, Winc retries, and the retry keeps the original `version` and `sequence`. The plugin must reject an outdated version and must not apply the same edit twice.
- When Winc cancels a request, it sends `$/cancelRequest {id}` and at the same moment stops later requests from waiting for it. A cancelled request still occupies the plugin's quota until the response arrives, the grace period (`cancelGraceSeconds`, 120 seconds) ends, or the process exits. A late response is discarded, and "Winc discarded the late response to document view request N." is written in the output log.
- Cancellation is only a suggestion. The plugin can still respond as usual, or return error code `-32800`. When Winc cancels a layout request of a preview, it also sends `winc/releaseView` for that request's snapshot at the same time, and the plugin should release the half-finished typesetting state.

## Panes and caching

- The same document can be shown in several panes, and can also be shown at the same time in a view that fills the page and in a preview. The panes share snapshots, annotation history, tile requests and cached tiles, and each pane has its own scroll position, horizontal offset and zoom.
- The display resolution of a pane is decided by the highest `devicePixelRatio` among the visible panes and the cache budget, and all panes share the same resolution.
- When drawing annotations, Winc uses the coordinates of the pane the pointer touches.
- When switching between panes, Winc restores that pane's scroll position and zoom. When a pane closes, the positions it saved are discarded with it.
- A split preview stays open as long as any visible pane showing the source document can hold the split.

## User actions

The following actions are handled by Winc, and the plugin does not receive a corresponding message unless noted otherwise.

| Action | Behavior |
| --- | --- |
| Wheel, trackpad, dragging the scrollbar | Scrolls the page, and horizontal scrolling pans the page |
| Font size shortcuts for zoom in, zoom out and reset, or the zoom buttons of the toolbar | Zooms, changing step by step through 50%, 67%, 80%, 100%, 125%, 150% and 200%, and resets to 100%. Pictures use the steps of the built-in picture preview, from 50% to 3200%. The anchor is the center of the viewport, and the status bar shows the new level |
| Scrolling the wheel while holding Ctrl or Command, two-finger pinch | Zooms proportionally, from 50% to 200%, or to 3200% for pictures, and the anchor is the pointer position |
| Pressing and dragging on text | Selects text, and scrolls automatically when it reaches the viewport edge |
| Double-click, triple-click | Selects a word or a line, and Shift plus click extends the selection to the click position |
| Copy | Copies the selected text, and the selection can span pages. The copied total does not exceed 64 MiB, and when it is exceeded or the text of a page is unavailable, "Could not copy the complete selection." is shown |
| Select all | Selects the text of the whole document |
| Find | Searches the text of the whole document, starting from the first visible page and going page by page in logical page order, keeping at most 10000 matches. It requires negotiating `text`, and the view that currently has focus is used |
| Clicking a link | It counts as a click only when pressing and releasing hit the same link. An internal link scrolls to its target, a URL link shows the prompt "Open { url } in your browser?" and opens only after confirmation, and an identifier link sends `winc/click` to the plugin |
| Tab, Shift+Tab, Enter | In a view that fills the page, focuses the visible links in turn, and Enter follows one. Keyboard activation uses the center point of the link |
| Arrow keys, Page Up, Page Down, Home, End, Space | The up and down arrows scroll 48 logical pixels, the left and right arrows pan 48 logical pixels, Page Up, Page Down and Space scroll by the viewport height minus 96 logical pixels, Shift plus Space goes up, and Home and End go to the top and the bottom |
| Shift plus the left or right arrow | Extends the selection by grapheme |
| Esc | Clears the selection, and when the find bar is open, closes the find bar first |
| A single click in a preview (without dragging, not on a link, with the view declaring `sourceMap`) | Jumps to the corresponding position in the source document |

An identifier link is a link in the text layer whose `target.kind` is `id`. When it is clicked, Winc sends `winc/click` to the plugin, with the parameters `page`, `tab`, `id`, `view`, `snapshot` and `position`.

```json
{
  "page": "pdf",
  "tab": 42,
  "id": "chart",
  "view": 9,
  "snapshot": 23,
  "position": {"index": 0, "x": 10, "y": 20}
}
```

`position` is the page number of the click point (starting from 0) and the coordinates within the page, in page units. For the remaining fields of this notification, see [Page Events and Focus](/docs/code-plugins/events.md). Internal links and the anchors of `winc/viewMap` also use the same `position` form, and in messages it receives, Winc also accepts `index`, `x` and `y` placed directly at the outer level.

For the pointer actions of annotations, see [Document View Messages](/docs/code-plugins/document-views-protocol.md).

## Preview pages

A preview page shows the typeset result of the source document next to the editor. The plugin renders it with `documentView` and updates it as the source document changes. The official plugin typst is an example.

### Declaration and matching

A preview page is declared in `contributes.pages` of the manifest, with `where` set to `"preview"` and a `preview` object. For the full description of the declaration fields, see [Code Plugin Manifest](/docs/code-plugins/manifest.md). Below is the declaration of the official plugin typst.

```json
{
  "id": "typeset",
  "title": "%page.title%",
  "icon": "icons/preview.svg",
  "where": "preview",
  "preview": {
    "languages": ["typst"],
    "patterns": ["*.typ"]
  }
}
```

| Field | Description |
| --- | --- |
| `preview.languages` | An array of language identifiers, matched exactly against the document's language. It must not be an empty array or contain duplicates, with at most 32 entries |
| `preview.patterns` | An array of file name patterns that match only the file name. `*` matches any number of characters and `?` matches one character, and a pattern cannot contain path separators. It must not be an empty array, with at most 32 entries |

At least one of them must be given, and a document that satisfies either condition can use this preview. A page whose `where` is `"preview"` cannot also declare `opens`, and `preview` cannot be used in other placements.

The source document of a preview must satisfy all of the following conditions. It is not a read-only tab with a title, its text has been read in, it is not a hex view, it is not a large file, and its text does not exceed 16 MiB. An unnamed document can be matched only by language.

### Display modes and selection

- A preview has three display modes: "Show Source Only", "Show Source and Preview" and "Show Preview Only". The command "Preview With…" opens the provider menu, whose items are "Winc built-in preview" (when the document has a built-in preview) and each matching plugin, with a check mark on the one currently in use.
- When the document has no built-in preview, the first matching plugin is selected by default, and the source is shown initially. The provider and the display mode are remembered by file extension, or by language when there is no extension. They are independent of the choice under "Open With".
- A preview page has its own tab number. The source document still uses its original document number. A preview page is created only when it is visible in a pane and there is enough space, and only then is an approved plugin process started. When the source is selected, the preview is not visible, or the pane is too narrow, the preview page closes, the plugin receives `winc/pageClosed`, and the view is released.
- A preview can render ordinary nodes and is not limited to `documentView`.
- The command "Reveal in Preview" maps the position of the cursor in the source document to the preview, and "Go to Source" maps the position of the most recent click in the preview back to the source document. Like a single click in the preview, they use the `jump` purpose of `winc/viewMap`.

### Document input

The `winc/pageOpened` of a preview page carries a `preview` object, and the path information comes from the source document.

| Field | Type | Description |
| --- | --- | --- |
| `preview.document` | integer | The number of the source document, that is, the `document` in notifications such as `winc/documentOpened` |
| `preview.revision` | integer | The version of the source document when the page was opened |
| `preview.language` | string | The language identifier of the document at the time of matching |
| `path` | string or `null` | The local path of the source file. `null` for an unnamed document |
| `remote` | object or `null` | `{host, path}` for an SSH file, in which case `path` is `null`. `null` for an unnamed document |

A preview does not read the disk. Winc opens a document subscription for this plugin and the source document, and sends the content of the source document to the plugin as `winc/documentOpened` and `winc/documentChanged`. The rules are the same as for the manifest's `main.documents` subscription, and when both exist they share one subscription, so `main.documents` itself can be omitted. The usual file permissions, the 16 MiB text limit and the document events still apply, and large files are not previewed. For the event fields, see [Text Documents](/docs/code-plugins/documents.md).

After a version of the source document is queued, Winc sends a layout request for that version, and the input in the request is the document input.

```json
{
  "view": 10,
  "snapshot": 24,
  "page": "typeset",
  "tab": 43,
  "id": "output",
  "input": {"kind": "document", "document": 17, "revision": 109}
}
```

A typical preview sequence is as follows, with the content taken from the official plugin typst.

```text
-> winc/pageOpened {"page":"typeset","tab":43,"preview":{"document":17,"revision":108,"language":"typst"},"path":"/work/report.typ","remote":null}
<- winc/render {"page":"typeset","tab":43,"nodes":[{"type":"documentView","id":"output","version":1,"formats":["svg","rgbaFile","rgbaBase64"],"features":["text","links","sourceMap"]}]}
-> winc/documentOpened {"document":17,"revision":108,"name":"report.typ","path":"/work/report.typ","remote":null,"language":"typst","readOnly":false,"modified":false,"text":"..."}
-> winc/viewLayout #21 {"view":10,"snapshot":24,"page":"typeset","tab":43,"id":"output","input":{"kind":"document","document":17,"revision":108}}
<- #21 {"pages":[{"width":595.3,"height":841.9}],"features":["text","links","sourceMap"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
-> winc/documentChanged {"document":17,"revision":109,"modified":true,"baseRevision":108,"changes":[...]}
-> winc/viewLayout #22 {"view":10,"snapshot":25,"page":"typeset","tab":43,"id":"output","input":{"kind":"document","document":17,"revision":109}}
-> $/cancelRequest {"id":22}
```

The key points are as follows.

- Each layout request uses a new `snapshot`. When a new version arrives, Winc cancels the layout requests and map requests that have not been answered, sends `winc/releaseView` for the snapshots of the cancelled requests, and then sends a new layout request for the new version. Winc does no debouncing, and the plugin can delay compilation itself. Late responses are ignored.
- A view has only one active layout request at a time. After a successful layout, the new snapshot replaces the old one, and the old snapshot is released. Until the new snapshot arrives, the view keeps the previous preview image to avoid flicker.
- The layout of a preview view must be read-only and must not return an editable history.
- When a page carries `stamp`, Winc can reuse identical tiles and text layers between the old and new snapshots. For the conditions, see the description of the layout response in [Document View Messages](/docs/code-plugins/document-views-protocol.md).
- When the plugin has no permission to read the source document, the preview shows "The preview plugin cannot read this document. Check its file permissions.". For permissions, see [Code Plugin Permissions](/docs/code-plugins/permissions.md).

### Refreshing an unchanged source

The result of a preview can depend on more than the source document, for example on an included file, an image or a setting of the plugin. When such an input changes, the source document keeps its version and Winc sends no layout request on its own. The plugin asks for one by giving the node another `layoutRevision` with `winc/render` or `winc/update`.

A typical case is an included file that changed. The plugin watches the files with [`winc/watchFiles`](/docs/code-plugins/capabilities.md#wincwatchfiles), discards what it keeps of the changed file when `winc/filesChanged` arrives, and renders the page again with the next number. In the example below, the preview shows snapshot 26 of version 109.

```text
-> winc/filesChanged {"files":[{"path":"/work/chapter.typ","remote":null}],"rescan":false}
<- winc/render {"page":"typeset","tab":43,"nodes":[{"type":"documentView","id":"output","version":1,"formats":["svg","rgbaFile","rgbaBase64"],"features":["text","links","sourceMap"],"layoutRevision":1}]}
-> winc/viewLayout #24 {"view":10,"snapshot":27,"page":"typeset","tab":43,"id":"output","input":{"kind":"document","document":17,"revision":109}}
<- #24 {"pages":[{"width":595.3,"height":841.9}],"features":["text","links","sourceMap"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
-> winc/releaseView {"view":10,"snapshot":26}
```

- The value is an integer from 0 to 9007199254740991, and omitting it means 0. Any other value makes the node invalid. Winc only checks whether the number differs from the one of the last layout, so it does not have to increase. Keep sending the current number when the page is rendered for another reason, because leaving it out counts as a change to 0.
- The new `winc/viewLayout` has the same `document` and `revision` as before and a new `snapshot`. It does not contain `layoutRevision`. The view and its zoom are kept, and the previous preview image stays on screen until the new snapshot is ready.
- A layout request that is already running for the same version is not cancelled. Winc sends the next one after its response, and numbers that arrive in the meantime are combined into that one request.
- When the source version changes as well, one layout request covers both.
- A view that is not visible requests the layout when it is shown again.
- After a layout that failed, a new number requests the layout again without a new version of the source document. The error bar stays until the response arrives. While Winc waits to retry a busy plugin (`-32005`), the wait still applies.
- Only previews use the number. Views in file pages and in pages without a file ignore it.

You can detect this feature by checking whether `nodeProperties["documentView"]` contains `layoutRevision`. Versions of Winc without it ignore the field.

### Diagnostics and the error bar

When typesetting fails, the plugin returns an error for `winc/viewLayout` and can give diagnostics in `error.data.diagnostics`.

```json
{
  "code": -32007,
  "message": "Compilation failed",
  "data": {
    "diagnostics": [
      {
        "path": "/work/report.typ",
        "remote": null,
        "line": 18,
        "column": 12,
        "endLine": 18,
        "endColumn": 18,
        "severity": "error",
        "message": "Unknown variable"
      }
    ]
  }
}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `path`, `remote` | string or object | No | The file the diagnostic is in, with the same rules as file locations. When both are omitted or both are `null`, it means the source document itself |
| `line` | integer | Yes | The start line, starting from 1 |
| `column` | integer | Yes | The start column, counted in Unicode characters, starting from 1 |
| `endLine`, `endColumn` | integer | No | The end position, exclusive, equal to the start position by default |
| `severity` | string | No | `error`, `warning`, `information` (`info` is also accepted) or `hint`, `error` by default |
| `message` | string | Yes | The diagnostic text, at most 1024 characters, with control characters replaced by spaces |

- `diagnostics` takes at most the first 100 entries, and entries missing required fields are discarded.
- Diagnostics that belong to the source document are also shown in the editor, with the plugin's identifier as the source. Diagnostics that do not belong to the source document appear only in the error bar's list.
- When typesetting fails, the most recent successful snapshot stays displayed. An error bar appears at the top of the preview, with `error.message` as its text. When a successful snapshot exists, it changes to "Revision { revision } { message } Show diagnostics ({ count })", where the version is the one still displayed. When there is no successful snapshot, the error bar expands automatically.
- Clicking the error bar expands or collapses the diagnostics list, the wheel scrolls the list, and clicking an entry jumps to the corresponding position. Entries that belong to other files are opened under the checking rules of `winc/openFile`. Each row of the list is 26 logical pixels high, and at most 100 rows are shown.
- When a new version arrives, old errors and diagnostics are cleared. For how layout requests that return error code `-32005` or `-32001` are handled, see [Retry and cancellation](#retry-and-cancellation) above. Other error codes are not retried automatically, and it waits for the next version or a new `layoutRevision`.

### Position mapping

A preview that declares `sourceMap` and keeps that feature in its layout can synchronize positions between preview scrolling, editor scrolling, clicks and jump commands. For the fields of the message `winc/viewMap`, see [Document View Messages](/docs/code-plugins/document-views-protocol.md). Scroll synchronization happens only in split display, and only when the preview shows the most recently delivered version of the source document. When the source fills only some of the pages, the layout response gives its start and end in `sourceRange`, so that the ends of the editor match the right pages.

A new snapshot alone does not scroll the preview, whether it comes from a new version or from a new `layoutRevision`. The preview keeps its scroll position when the editor has not scrolled since the two sides were last aligned or the user last scrolled the preview. Otherwise the preview is aligned with the editor again.

## Limits

The values in the table below come from `capabilities.documentView.limits` and Winc's implementation.

| Name | Value | Meaning |
| --- | --- | --- |
| `mounts` | 32 | The number of views mounted at the same time per window |
| `hiddenSeconds` | 300 | The time before a hidden releasable view is released |
| `layoutSeconds` | 60 | The timeout of layout and revert requests |
| `editSeconds` | 30 | The timeout of edit requests |
| `readSeconds` | 5 | The timeout of tile, text layer, annotation layer and map requests |
| `cancelGraceSeconds` | 120 | The longest time a cancelled request occupies quota |
| `pages` | 4096 | The number of pages of a document, at least 1 page |
| `pageSide` | 1000000 | The upper limit of page width and height, in page units, and it must be positive |
| `pixelSide` | 131072 | The upper limit of pixels on each side of a whole-page raster |
| `tileSide` | 512 | The upper limit of the side of an `rgbaFile` tile |
| `inlineTileSide` | 256 | The upper limit of the side of an `rgbaBase64` tile |
| `tileRequests` | 4 | The number of concurrent tile requests per plugin process |
| `layerBytes` | 524288 | The JSON byte limit of one text layer, annotation layer or edit response |
| `pageTextBytes` | 262144 | The UTF-8 byte limit of the text layer of one page |
| `pageClusters` | 65536 | The upper limit of clusters on one page |
| `pageLinks` | 4096 | The upper limit of links on one page |
| `pageObjects` | 2048 | The upper limit of annotation objects on one page |
| `strokePoints` | 4096 | The upper limit of points in one stroke |
| `textBoxCharacters` | 10000 | The upper limit of characters in one text annotation |
| `fileBytes` | 268435456 | The limit for file input and staged saves, 256 MiB |

There are also window budgets related to views. Staged input files and tiles together occupy at most 512 MiB, and files published when saving have another 512 MiB. Before copying, a file input reserves its known file size, and reserves 256 MiB when the size is unknown. When the quota is insufficient, the request waits.

## Errors and prompts

When a plugin returns an error for different requests, Winc reacts differently. `error.message` is shown to the user when it can be displayed.

| Request | Error or invalid response | Winc's reaction |
| --- | --- | --- |
| `winc/viewLayout` | Any error code, with the busy and limit exceeded cases described above | Shows `error.message` and pops up an error notification with the same content. A preview shows the error bar instead |
| `winc/viewLayout` | The response format is invalid, the page count or size exceeds the limits, or the input file exceeds 256 MiB | Shows "Could not open the document view." and writes the rejection record "Winc rejected document view request N or its response. The response format is invalid or exceeds the view limits." in the output log |
| `winc/viewTile` | An error, or a byte count that does not match | Does not request the same tile again for 5 seconds |
| `winc/viewTile` (`svg`) | An error, or the SVG is rejected | That page switches to a raster format, and when only vector pages can be used, shows "This vector page cannot be displayed." |
| `winc/viewLayer` (text) | An error or an invalid response | Does not request the text layer of that page again, and shows "Text is unavailable on this page." the first time |
| `winc/viewLayer` (annotations) | An error or an invalid response | Does not request the annotation layer of that page again, and shows "Could not open the document view." |
| `winc/viewEdit` | An error | Discards this edit and shows `error.message` as an error notification. The text box draft is restored so it can be edited further |
| `winc/viewEdit` | The response format is invalid, or the version or sequence does not match | The annotation state cannot be verified, so it shows "The annotation state could not be verified. Close and reopen the file to reload it." and sends no more edits afterwards |
| `winc/revert` | An error | Keeps the original snapshot and shows `error.message` as an error notification |
| `winc/revert` | An invalid response | Keeps the original snapshot and shows "The file has changed or its previous contents are unknown. Use Save As to save a new copy." |
| `winc/viewMap` | An error, `null`, or an invalid response | Ignores it, neither scrolling nor jumping, and writes the rejection record in the output log |

When the typesetting of the page itself exceeds the window's memory budget, the top of the page shows "This page exceeds the window's layout memory limit.". This is a limit common to all pages, see [Page Nodes](/docs/code-plugins/nodes.md).

The prompts triggered by user actions are as follows.

| Prompt | When it appears |
| --- | --- |
| The annotation queue is full. Wait for the current edits to finish. | More than 32 edits or 2 MiB are waiting to be sent |
| Choose Revert again to discard unsaved annotations. | The first time "Revert to the saved file" is chosen |
| This page can no longer be saved. The last recovery copy may lack recent edits. | The plugin process has stopped and the page keeps unsaved content |

All view requests, responses and the reasons for rejection outside the plugin process can be viewed in the plugin's output log, and the records are written as follows.

| Record | Meaning |
| --- | --- |
| Winc rejected document view request N or its response. Reason | The response was rejected, and the reason is the plugin's `error.message` or "The response format is invalid or exceeds the view limits." |
| Document view request N timed out. | The request timed out |
| Winc discarded the late response to document view request N. | The request was cancelled before the response arrived |

## Implementation checklist

When writing a code plugin that uses document views, you can check against the list below.

- Read `capabilities.documentView` in `winc/initialize`, take the intersection of formats and features, and render a prompt node when the requirements are not met.
- Declare in the manifest the permissions needed to start the process. Reading the input file Winc provides and filling in staged tiles and output files does not need the `file` permission, and the manifest of the official plugin image-annotator has only the `process` permission. It is needed only when a preview or the plugin itself reads other files, see [Code Plugin Permissions](/docs/code-plugins/permissions.md).
- For each `winc/viewLayout`, finish reading the input file before responding, and do not access it afterwards.
- Page sizes are positive finite numbers given in visual order after rotation and cropping. The unit is your choice, but it must be consistent across the whole view.
- The byte count of a tile is exactly width times height times 4.
- Record the state of each `(view, snapshot)` and release it immediately on `winc/releaseView`.
- Stop work early on cancelled requests, and return `-32005` when busy.
- An edit request must validate `snapshot`, `version` and `sequence`, and an outdated request returns an error without modifying the document.
- When saving, write only `output.path`, respond with the exact byte count, and do not publish the file yourself.
- Send `winc/setDirty` after the `winc/viewEdit` response, with the same `version` in its parameters as in the response.

See also [Process Lifecycle](/docs/code-plugins/lifecycle.md) for how views are handled when the process exits and restarts, and [Protocol](/docs/code-plugins/protocol.md) for the transport, error codes and limits.
