---
title: "Pages"
weight: 80
---

Pages are how a code plugin shows content to the user. The plugin process describes the content of a page with nodes, and Winc takes
care of layout, drawing, scrolling, focus, text input and input methods, and sends the user's actions back to the plugin process as
notifications. The plugin process draws no pixels and does not store the display state of the page. It only needs to resend the
content when it changes and to update its own data when events arrive.

This page explains how a page is declared, opened and placed, the tab number, the lifecycle notifications, and how a page is kept
across processes and sessions. For content rendering, partial updates, the local state that Winc keeps on the user's behalf, and
limits, see [Rendering and Partial Updates](/docs/code-plugins/rendering.md). For the notifications produced by user actions,
focus and the keyboard, see [Page Events and Focus](/docs/code-plugins/events.md). For node types and fields, see
[Page Nodes](/docs/code-plugins/nodes.md). For message transport, the frame format and error codes, see
[Protocol](/docs/code-plugins/protocol.md). For starting and stopping the process, see
[Process Lifecycle](/docs/code-plugins/lifecycle.md).

All messages on this page are notifications and have no response. When the parameters are invalid, a limit is exceeded or the target
does not exist, Winc returns no error code. It only writes one line of explanation to the plugin's output log and, where it applies,
counts the message as an invalid message (see [limits and dropping](/docs/code-plugins/rendering.md#limits-and-discarding)).

## Declaring and opening

### Page declaration

Pages are declared in `contributes.pages` in the manifest. For the fields, value checks and count limits of each entry, see
[Code Plugin Manifest](/docs/code-plugins/manifest.md). The fields related to placement are as follows.

| Field     | Type         | Description                                                                                   |
| --------- | ------------ | --------------------------------------------------------------------------------------------- |
| `id`      | string       | Page identifier, used in the `page` field of `winc/*` notifications                           |
| `title`   | string       | Title of a tab page, and also the name in the command palette, the sidebar view and the status bar button tooltip |
| `where`   | string       | Placement, one of `tab` (default), `sidebar`, `section`, `panel`, `dock` or `preview`                    |
| `opens`   | string array | File name patterns that make the page a file page, cannot be used together with `sidebar`, `section`, `panel`, `dock` or `preview` |
| `preview` | object       | Required when `where` is `preview`, contains `languages` and `patterns`, at least one of them must be written, cannot be used together with `opens` |
| `icon`    | string       | Built-in icon `winc:<name>` or an `.svg` file inside the plugin folder                        |

A plugin declares at most 32 pages, and each list in `opens` and `preview` has at most 32 entries.

### Page targets

`page:<plugin id>.<page id>` is a command target that can be written in the `command` of a button, menu item or keybinding. For
how to write it, see [Command Targets](/docs/manifest/targets.md). A page can only be referenced by the plugin that declares it. Each
declared page also appears in the command palette automatically, with the title "\<plugin name>: Open “\<page title>”". A preview page appears in the command palette only when the current document matches its `preview` condition.

When a target runs, Winc handles it according to the placement.

| Placement | Effect of the target                                                                            |
| --------- | ----------------------------------------------------------------------------------------------- |
| Tab       | Opens the page's tab and switches to it, and only switches when the tab already exists          |
| File page | Opens a tab that shows no file, and `winc/pageOpened` carries no `path` and `remote`            |
| Sidebar   | Expands the sidebar (if it is collapsed), switches to the page's view, and gives keyboard focus to the page |
| Section   | Expands the sidebar (if it is collapsed), switches to the file view, expands the section, and gives keyboard focus to the page |
| Panel     | Collapses the panel when the page is already shown in the expanded panel, otherwise expands the panel and shows the page, and gives keyboard focus to the page |
| Dock      | Shows the terminal panel, selects the page's tab in it, and gives keyboard focus to the page    |
| Preview   | Selects this preview page for the current document, keeps the current mode when it is "Preview", and otherwise switches to "Split". Has no effect when the current document does not match |

When the page's process is not running yet, opening the page starts the process. When the process is already running, only the newly
opened page is sent to it. Opening a page and clicking a control in a page both count as user actions, and they allow the process to
use `winc/openUrl` and `winc/openFile` once in the following 5 seconds, see [Protocol](/docs/code-plugins/protocol.md).

A page is usable only when the plugin is enabled, `main` is approved and the process can start. When a `page:` target references a
page that is not declared, the manifest check reports a problem, and at runtime the target is unavailable too.

## Placement

### Tab pages

`where` is omitted or `tab`, and there is no `opens`. The page is shown in a tab in the editor area, one tab per window. Opening it
again switches to the existing tab and does not create a new one. The tab's title is the `title` in the manifest, and its icon is
`icon`, or the built-in package icon when there is no `icon`. When a window has two tabs with the same name, Winc marks the name of
the owning plugin next to the tab name in small text.

The `winc/pageOpened` of a tab page contains only `page` and `tab`.

### File pages

A page that declares `opens` is a file page. Each entry of `opens` is a file name pattern, where `*` matches any number of characters
and `?` matches one character, and the pattern cannot contain `/`, `\` or `:`. File names are compared without distinguishing ASCII
case on local Windows and on Windows remote hosts.

When the user opens a matching file from the file tree, quick open, the command line or a restored session, Winc opens it in a tab of
this page instead of the text editor, and this applies to images and PDFs as well. Ways of opening that jump to a line or a column
(for example search results and go to definition) still use the text editor. The same page has only one tab for the same file. When
the file is already in a tab of some page, an ordinary open only switches to that tab, while choosing another page with "Open With"
opens a separate tab. A window can hold at most 1024 plugin tabs at the same time.

The tab's title and icon come from the file: the title is the file name, and the icon is the file type icon of that file.
`winc/pageOpened` carries the file's `path` and `remote`.

When the `opens` of several pages match the same file, the page listed first takes priority, unless the user has already chosen a
default way of opening this kind of file. The user's choices are as follows.

- Choosing "Open With" in the right-click menu of the file tree or of a tab lists, in order, Winc's own viewers ("Text Editor", "Winc
  image preview" or "Winc PDF preview") and every matching page in the submenu, and the current way of opening cannot be selected.
  After a choice, the new tab stays at the position of the original tab and the original tab is closed. When the original tab is a
  text tab with unsaved changes, it is kept and the new tab is opened at the end.
- "Choose Default Opener for `*.extension`" in the same submenu records the choice by extension, and later every file with the same
  extension is opened with it. This item is not offered when the file has no extension. At most 256 choices are recorded.
- When the recorded page is no longer available, Winc shows "The preferred plugin is unavailable. Winc will open this file." and
  uses its own viewer instead.
- In the "Open File" group of the plugin's settings page, each page that declares `opens` has a switch. When it is turned off, the
  page no longer opens files and is no longer listed in "Open With". Tabs that are already open stay as they are.

### Sidebar pages

`where` is `sidebar`, and there cannot be an `opens`. The page is placed as a view in the sidebar view switcher, after the views that
come with Winc. The view's icon is `icon`, or the built-in layers icon when there is no `icon` or it cannot be read, and the hover
tooltip is the page title. The page's nodes, input and interaction are the same as for a tab page.

There is one copy of each sidebar page per window. Winc registers the page only when it is shown for the first time, at which point it
starts the process (if not running yet) and sends `winc/pageOpened`. When the user switches to another view, the page is kept, and its
content and local state are not lost. When the window closes, `winc/pageClosed` is sent. A sidebar page has no tab in the tab bar,
so `winc/setTitle` has no effect on it.

### Section pages

`where` is `section`, and there cannot be an `opens`. The page is a collapsible section in the file view of the sidebar, below the
file tree and Winc's own outline. Its nodes, input and tab number rules are the same as for a sidebar page. Supported since
capability revision 41.

- The header of the section shows the page `title` and is always visible in the file view. Clicking it expands or collapses the
  section. Sections are collapsed at first and are arranged in the order of plugins and of pages in the manifest.
- The page is registered when the section is first expanded, at which point Winc starts the process (if not running yet) and sends
  `winc/pageOpened`. Collapsing the section keeps the page, its content and its local state. When the window closes,
  `winc/pageClosed` is sent.
- The user can expand several sections at once and drag the top edge of a section to change its height. All folders and windows
  share the height, and Winc remembers for each folder whether the section is expanded. A section left expanded starts the process when the folder opens with the file
  view shown.
- When a section is collapsed, text composition and keyboard focus in its inputs end with it.
- The user can turn Winc's outline off and on in the settings, or with "Show Outline" in the right-click menu of the outline header
  and of every section header. Sections stay when the outline is off. A plugin can fill a section with the result of
  [`winc/getSymbols`](/docs/code-plugins/documents.md#wincgetsymbols) to provide an outline of its own.
- `winc/setTitle` has no effect on a section page.

```json
{
  "contributes": {
    "pages": [{ "id": "calls", "title": "Calls", "where": "section" }]
  }
}
```

### Panel pages

`where` is `panel`, and there cannot be an `opens`. The panel docks to the right of the editor area, at the far right of the window.
When the terminal panel is also on the right, it sits between the editor area and the plugin panel. The panel is independent of the
sidebar and the terminal panel, there is one panel per window, and it shows one page at a time.

- The default width of the panel is 420 logical pixels, and the minimum is 280 logical pixels. The user drags the gap between the
  editor area and the panel to adjust the width, and Winc records the width in the state file, which windows opened later and the
  next launch both reuse. When the editor area cannot fit the minimum panel width after keeping its own minimum width of 360 logical
  pixels, the panel is not shown.
- The right end of the status bar provides one button for each panel page, to the left of the terminal panel button, arranged from
  left to right in the order of plugins and of pages in the manifest. The button's icon is the page's `icon`, or the built-in panel
  icon when there is none, and the hover tooltip is the page title. The button is highlighted while the page is shown in the panel.
  Clicking the button has the same effect as a `page:` target: it collapses the panel when the page is already shown, and otherwise
  expands the panel and shows the page.
- The page is registered when it is shown for the first time, and `winc/pageOpened` is sent. When the panel is collapsed or replaced
  by another page, the page is kept. When the window closes, `winc/pageClosed` is sent. `winc/setTitle` has no effect on a panel
  page.
- When the panel is collapsed, text composition and keyboard focus in its inputs end with it.

### Dock pages

`where` is `dock`, and there cannot be an `opens`. The page is shown as a tab in the terminal panel, next to the terminal tabs,
and uses the same nodes, input and tab number rules as a panel page.

- The tab shows the page `title`. The page follows the terminal panel to the bottom or the right of the window and uses its size,
  maximizing and dragging. Moving the page's tab to the other side moves the terminal panel with it.
- The page is registered when it is shown for the first time, at which point Winc starts the process (if not running yet) and sends
  `winc/pageOpened`. When the user switches to another tab of the terminal panel or collapses the terminal panel, the page is kept.
  When the terminal panel is collapsed, text composition and keyboard focus in its inputs end with it.
- Closing the tab closes the page and sends `winc/pageClosed`. Opening the page again registers a new page with a new number. When
  the window closes, `winc/pageClosed` is sent.
- `winc/setTitle` has no effect on a dock page.

### Preview pages

A page whose `where` is `preview` is a live preview of a text document. It must have `preview`, where `languages` matches the
language identifier exactly (including unnamed documents) and `patterns` matches file names with the same rules as `opens`. At least
one of the two must be written, and satisfying either one is a match. A preview page does not need `main.documents`, but it needs an
approved process.

The user chooses "Source", "Split" or "Preview" in the preview control. A preview page exists only under "Split" and "Preview", and
is closed when "Source" is chosen. The "Preview With…" menu of the preview control lists both "Winc built-in preview" (when the
document has a built-in preview) and every matching page, with a check mark before the current provider. The choice of display mode
and provider is recorded by file extension, or by language when the document has no extension, and it is independent of "Open With"
for file pages. When a recorded choice no longer applies, Winc ignores it.

Each source document has at most one preview page. The page's number is its own, and the source document keeps its original number.
Large files and text larger than 16 MiB get no preview. The page is allocated and its process started only when the split has enough
space. `winc/pageOpened` carries the source document's `path` and `remote` (both are `null` for an unnamed document), plus a `preview` object.

| Field      | Type    | Description                                |
| ---------- | ------- | ------------------------------------------ |
| `document` | integer | Number of the source document              |
| `revision` | integer | Version of the source document when the page was opened |
| `language` | string  | Language identifier at the time of matching |

A preview page can use ordinary nodes, and can also use a whole-page document view, see
[Document Views and Previews](/docs/code-plugins/document-views.md). A preview page likewise has no tab in the tab bar, and
`winc/setTitle` has no effect on it.

### Placement comparison

| Placement | Instances                          | Source of the tab number    | When the first `winc/pageOpened` is sent | Fields of `winc/pageOpened`            |
| --------- | ---------------------------------- | --------------------------- | ---------------------------------------- | -------------------------------------- |
| Tab       | One tab per window                 | Allocated when the tab opens | The tab opens                           | `page` `tab`                           |
| File page | One tab per file                   | Allocated when the tab opens | The tab opens                           | `page` `tab` `path` `remote`           |
| Sidebar   | One per window                     | Allocated on first display  | The view is shown for the first time     | `page` `tab`                           |
| Section   | One per window                     | Allocated on first display  | The section is expanded for the first time | `page` `tab`                         |
| Panel     | One per panel page per window      | Allocated on first display  | The page is shown for the first time     | `page` `tab`                           |
| Dock      | One per dock page per window, until its tab is closed | Allocated on first display  | The page is shown for the first time | `page` `tab`        |
| Preview   | One per visible source document    | Allocated when the preview appears | The preview appears               | `page` `tab` `path` `remote` `preview` |

Every `winc/pageOpened` also carries `width` and `height`, see [`winc/pageOpened`](#wincpageopened) below.

## Tab number

Each page instance has an integer number `tab`, which is unique within the window, comes from the same sequence as the document
numbers in the window, increases by one with each allocation, and is never reused within the window. The same page can have several
tabs at the same time (a file page has one per file), so the plugin must use `tab` to tell them apart.

- `tab` does not change during the whole lifecycle of the page, including after the plugin process restarts. When the process
  restarts, Winc resends `winc/pageOpened` for every page that is still open, with the same number.
- After a file is renamed or moved, the number of its file page does not change either (see `winc/pageMoved`).
- Numbers are not saved across sessions, and after a session is restored the pages get new numbers.
- The `tab` in page notifications is always optional, and when it is omitted the notification applies to every tab the page
  currently has open. A page that manages several tabs (file pages and preview pages) should always write `tab`, otherwise one
  `winc/render` overwrites all tabs of the same page.

## Page lifecycle notifications

### `winc/pageOpened`

A notification from Winc to the plugin process that tells it that a page tab has been opened. After receiving it, the plugin should
send the first `winc/render` for that tab.

| Field     | Type             | Required | Description                                                                              |
| --------- | ---------------- | -------- | ---------------------------------------------------------------------------------------- |
| `page`    | string           | Yes      | Page identifier                                                                          |
| `tab`     | integer          | Yes      | Number of the page tab                                                                   |
| `path`    | string or `null` | No       | Absolute path on this machine of the file shown by a file page or preview page, `null` when the file is on an SSH host or there is no file |
| `remote`  | object or `null` | No       | `{ "host": ..., "path": ... }` when the file is on an SSH host, otherwise `null`         |
| `preview` | object           | No       | Present only on preview pages, see [Preview pages](#preview-pages) above                      |
| `width`   | number or `null` | No       | Width of the page's body column in logical pixels, `null` while the page is not shown. Supported since capability revision 40 |
| `height`  | number or `null` | No       | Height of the page's body column in logical pixels, `null` while the page is not shown. Supported since capability revision 40 |

`width` and `height` are the size of the column the node tree is laid out in, without the padding around it. The width is at
most 720 logical pixels, or 1200 when the page renders with `"width": "wide"`, see
[Rendering and Partial Updates](/docs/code-plugins/rendering.md). Both are `null` when the page is not shown at that moment, and
also in the `winc/pageOpened` that a starting process receives for pages that are still open. Later sizes arrive with
[`winc/pageResized`](#wincpageresized).

Only file pages and preview pages carry `path` and `remote`. They always appear together, and at most one of them is not `null` (a
file on an SSH host has only `remote`, and the preview of an unnamed document has both as `null`). `remote.host` is the connection
target that Winc displays, and `remote.path` starts with `/`. For reading remote files, see
[Reading and Writing Files](/docs/code-plugins/files.md).

```json
{"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"database","tab":7,"path":"/work/shop.db","remote":null,"width":1200,"height":742}}
```

It is sent at these times.

- When a page tab opens, or when a sidebar, section, panel or dock page is shown for the first time. When the process is already running, only the
  newly opened page is sent.
- When a process starts or restarts, one for each page still open in the window. These messages are sent in batches of at most 64
  pages, before queued actions, and do not count toward the 256-message and 16 MiB limits of the startup queue.
- When a file is renamed or moved and the page cannot change its location in place, Winc first sends `winc/pageClosed`, and then
  sends `winc/pageOpened` with the same `tab` and the new location.
- It is not sent for pages that have detached from the process (see [process stops and plugin shutdown](#process-stops-and-plugin-shutdown) below).

### `winc/pageClosed`

A notification from Winc to the plugin process that tells it that a page tab has been closed.

| Field  | Type    | Required | Description                 |
| ------ | ------- | -------- | --------------------------- |
| `page` | string  | Yes      | Page identifier             |
| `tab`  | integer | Yes      | Number of the closed tab    |

```json
{"jsonrpc":"2.0","method":"winc/pageClosed","params":{"page":"database","tab":7}}
```

- It is sent only for tabs that the process has already been told about through `winc/pageOpened`.
- Before it is sent, Winc first sends the `winc/input` of that tab that has not been sent yet, then the last `winc/change` of every
  property of every control, and `winc/pageClosed` comes last.
- After closing, `winc/render`, `winc/update`, `winc/setTitle` and `winc/setInput` for that tab find no target and are ignored.
- When the window closes, `winc/pageClosed` is sent for all pages (including sidebar, section, panel, dock and preview pages).
- When a tab is closed or its file is rebound, a `main:` action triggered by that tab and still waiting in the startup queue for the
  first render is cancelled with it.

### `winc/pageMoved`

A notification from Winc to the plugin process that tells it that the file shown by an editable file page has been renamed or moved
(including when one of its parent folders is renamed).

| Field    | Type             | Required | Description                          |
| -------- | ---------------- | -------- | ------------------------------------ |
| `page`   | string           | Yes      | Page identifier                      |
| `tab`    | integer          | Yes      | Number of the tab, unchanged         |
| `path`   | string or `null` | Yes      | Absolute path of the new location on this machine |
| `remote` | object or `null` | Yes      | Location when the new location is on an SSH host |
| `width`  | number or `null` | No       | Width of the body column, the same as in `winc/pageOpened`. Supported since capability revision 40 |
| `height` | number or `null` | No       | Height of the body column, the same as in `winc/pageOpened`. Supported since capability revision 40 |

```json
{"jsonrpc":"2.0","method":"winc/pageMoved","params":{"page":"notebook","tab":12,"path":"/work/b.ipynb","remote":null,"width":720,"height":640}}
```

Only file pages that have enabled saving with `winc/setDirty` receive `winc/pageMoved`. The plugin should keep its current editing
model and only update the file location. Other file pages receive `winc/pageClosed` and a `winc/pageOpened` with the new location,
and the number does not change. The tab's title is updated with the new file name. When the file is deleted, a page tab without
changes is closed, and a page with unsaved changes or one that is saving stays open. For the flow that enables saving, see
[File Pages](/docs/code-plugins/file-pages.md).

### `winc/pageResized`

A notification from Winc to the plugin process that tells it that the size of a shown page changed.

| Field    | Type    | Required | Description                                   |
| -------- | ------- | -------- | --------------------------------------------- |
| `page`   | string  | Yes      | Page identifier                               |
| `tab`    | integer | Yes      | Number of the page tab                        |
| `width`  | number  | Yes      | Width of the body column in logical pixels    |
| `height` | number  | Yes      | Height of the body column in logical pixels   |

```json
{"jsonrpc":"2.0","method":"winc/pageResized","params":{"page":"agent","tab":3,"width":380,"height":615}}
```

- It is sent when the size of a shown page differs from the size last told to the process, for example after the window, the
  sidebar, the panel or the terminal panel is resized, or after a render switches the column between the default and the wide width.
  A shown page is the current tab, the shown sidebar, section, panel or dock page, or the preview.
- While the size keeps changing, it is sent at most once every 100 milliseconds for each page, and the final size is always sent.
- A hidden page gets nothing. When it is shown again with a different size, it gets one `winc/pageResized`.
- It is sent only after the process has received `winc/pageOpened` for that tab. When that `winc/pageOpened` carried `null`, the
  first size arrives as `winc/pageResized` once the page is shown.

## Process stops and plugin shutdown

A page does not own the process, and a process stopping does not close the page.

- While the process is starting, the page shows "Starting "\<plugin name>"…".
- After the process exits or fails to start, the state of the page becomes failed. Sidebar pages, section pages, panel pages, dock pages and preview pages show
  the failure reason and a "Restart" button in the page area, and the tabs of tab pages and file pages are replaced with a
  placeholder page that has two buttons, "Restart" and "Show Output". Clicking "Restart" restarts the process, every page that is
  still open receives one `winc/pageOpened`, and the plugin must render again. A plugin that has recently crashed repeatedly in the
  window is no longer started automatically, and the same button is used to retry, for the rules see
  [Process Lifecycle](/docs/code-plugins/lifecycle.md).
- Pages without unsaved changes discard the local values of their inputs and controls and wait for the new process to render.
- File pages with unsaved changes (pages detached from the process) stay open and keep their local content, and Winc shows "The
  plugin stopped. Your unsaved pages remain open. Use Save to recover a supplied text snapshot or copy your changes before closing.
  A new process cannot save these pages." The new process does not receive these pages and cannot change or save them, animations in
  them stop, and images are kept. For the recovery flow, see [File Pages](/docs/code-plugins/file-pages.md).

Turning a plugin off in the settings behaves as follows.

- Its process stops, and the pages that are already open no longer have a process. If there are modified file pages, Winc refuses to
  turn it off and shows "Save or close the edited file pages first. Wait for any saves to finish."
- The sidebar view being shown is removed and the sidebar returns to the file tree, and when keyboard focus was on the page it is
  given to the file tree.
- Panel pages are removed, and when the page was shown in the panel, the panel collapses.
- The tabs of dock pages are closed.
- The tabs of tab pages and file pages stay open and show the message "\<plugin name> is no longer available.", with two buttons, "Restart"
  and "Show Output".
- Preview pages are closed and matched again against the current declarations.

When the whole plugin feature is turned off, the records of all pages are removed except for pages detached from the process, and the
tabs that are still open show "The plugin for this page is no longer available." Likewise, Winc refuses to turn it off when there are
modified file pages.

## Session restore and retention

- Only file pages are written into the session. When Winc reopens a window, these files are first opened as text tabs, and after the
  plugin has read them they are replaced by the original pages in place, with the tabs staying in their original panes. Text tabs
  with unsaved changes, files that are no longer on disk, pages whose plugin is unavailable or no longer opens the file, and
  everything when the plugin feature is off, stay as text tabs. When the same file appears more than once in the session, it is kept
  as a text tab. Files given on the command line are replaced with file pages in the same way.
- Tab pages without a file, sidebar pages, section pages, panel pages, dock pages and preview pages are not written into the session and are not restored when
  the window reopens. The panel width is recorded separately in the state file. Winc restores
  which sections were expanded, and their pages are opened again as new pages.
- When a process restarts, all pages that are still open (except pages detached from the process) receive `winc/pageOpened` again,
  sent in batches of at most 64 pages, before queued actions.
- A window has at most 1024 plugin tabs, including sidebar, section, panel and dock pages, and no more can be opened beyond that.
- The local state of pages, inputs and controls is not kept across processes, and data that must be kept is stored by the plugin
  itself. Unsaved file pages are the exception, see above.
- Recovering an unsaved file page uses the recovery text that the plugin submitted. For limits, versions and the save flow, see
  [File Pages](/docs/code-plugins/file-pages.md).

## Complete example

The following is the complete process of a tab page, including the manifest declaration, the first render, click handling and a
partial update. The example plugin is named `acme.counter`, and the page identifier is `counter`.

### Manifest

```jsonc
{
  "id": "acme.counter",
  "name": "Counter",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-counter" },
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-counter.exe" }
  ],
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/acme-counter",
      "linux": "${plugin:dir}/.winc-bin/acme-counter",
      "windows": "${plugin:dir}/.winc-bin/acme-counter.exe"
    },
    "platforms": ["macos", "linux", "windows"]
  },
  "contributes": {
    "pages": [
      { "id": "counter", "title": "Counter", "icon": "winc:run" }
    ],
    "buttons": [
      { "command": "page:acme.counter.counter", "where": "toolbar", "title": "Counter", "icon": "winc:run" }
    ],
    "keybindings": [
      { "key": "ctrl+alt+c", "command": "page:acme.counter.counter" }
    ]
  }
}
```

When the user clicks the toolbar button, presses the keybinding or chooses "Counter: Open “Counter”" in the command palette, the target
`page:acme.counter.counter` runs. When the process is not running yet, Winc starts it first and sends the page notification after
`winc/initialize`.

### Message flow

The `Content-Length` frame headers are omitted, `->` means the plugin sends to Winc, and `<-` means Winc sends to the plugin. Each
message is one line on the wire, and is wrapped here for readability.

```text
<- {"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"counter","tab":12}}
-> {"jsonrpc":"2.0","method":"winc/render","params":{"page":"counter","tab":12,"nodes":[
     {"type":"heading","text":"Counter"},
     {"type":"text","id":"count","text":"0"},
     {"type":"box","direction":"row","gap":8,"children":[
       {"type":"button","id":"dec","text":"-1"},
       {"type":"button","id":"inc","text":"+1","primary":true}]},
     {"type":"input","id":"name","label":"Name","placeholder":"Name"}]}}
<- {"jsonrpc":"2.0","method":"winc/click","params":{"page":"counter","tab":12,"id":"inc"}}
-> {"jsonrpc":"2.0","method":"winc/update","params":{"page":"counter","tab":12,"id":"count","node":{"type":"text","text":"1"}}}
-> {"jsonrpc":"2.0","method":"winc/setTitle","params":{"page":"counter","tab":12,"title":"Counter: 1"}}
<- {"jsonrpc":"2.0","method":"winc/input","params":{"page":"counter","tab":12,"id":"name","value":"Ada"}}
<- {"jsonrpc":"2.0","method":"winc/submit","params":{"page":"counter","tab":12,"id":"name","value":"Ada"}}
<- {"jsonrpc":"2.0","method":"winc/pageClosed","params":{"page":"counter","tab":12}}
```

The notes are as follows.

1. When `winc/pageOpened` arrives, the plugin has no content to show yet, and the page shows "Starting "Counter"…". After the plugin
   sends the first `winc/render` with the same `tab`, the page becomes rendered and can receive events.
2. The user clicks "+1", and Winc sends `winc/click`, where `id` is the button's identifier. The plugin increments the count and
   replaces only the text node with the identifier `count`, using `winc/update`. The replacement node omits `id` and inherits the
   target's `count`. The rest of the page, the text already typed into the input and the focus are all unaffected.
3. `winc/setTitle` changes the tab title to "Counter: 1".
4. The user types "Ada" in the input and presses Enter. Winc first sends `winc/input` and then `winc/submit`, both carrying the full
   text, and `winc/input` always comes first.
5. The user closes the tab, and Winc sends `winc/pageClosed`. The input and control changes that had not been sent before have
   already been sent first, so the plugin can safely release the data for that `tab`.

### Usage in official plugins

- sqlite-viewer keeps one session for each tab of a `winc/pageOpened`. It uses the `value` of `winc/change` to switch tables and
  sorting, `winc/input` to save the filter draft, `winc/submit` to apply the filter and `winc/click` to turn pages, and then renders
  the whole page again for the same `tab`. The session is discarded at `winc/pageClosed`.
- agent is a panel page with one tab, and it does not write `tab` when rendering. After it renders the whole page, it uses
  `winc/update` to replace the changed parts by node identifier, `winc/setInput` to set the text of the input, and `winc/focus` with
  `"at": "end"` to put the cursor back at the end of the input.
- ipynb uses `winc/scrolled` to append cells when the page nears the end, `winc/focused` to learn which cell's control got focus and
  select that cell, `winc/activate` (double-click or Enter) to enter editing of a cell, and updates the file location in
  `winc/pageMoved` without reopening the notebook.
