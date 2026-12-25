---
title: "Page Events and Focus"
weight: 100
---

When the user clicks, types, presses keys, pastes, drops files, changes the value of a control, moves the focus or scrolls on a page, Winc sends these actions to the plugin process as notifications.
This page describes the parameters and sending rules of each event notification, the keyboard navigation of pages, and the requests `winc/focus` and `winc/reveal` that move the focus and the scroll position.
For how pages are declared, placed and managed through their lifecycle, see [Pages](/docs/code-plugins/pages.md). For rendering and partial updates of content, see
[Rendering and Partial Updates](/docs/code-plugins/rendering.md). For the event-related fields on nodes, see [Page Nodes](/docs/code-plugins/nodes.md).

Event notifications have no response. `winc/focus` and `winc/reveal` are requests and have responses and error codes.

## Event sending rules

Winc sends the notifications below to the plugin process, and their parameters all include `page` and `tab`.

- Control events are sent only for pages that have been rendered. They are not sent while the page shows "Starting" or after the process has stopped.
- A click that lands on stale page content (the content, display state, controls or scroll position changed between press and release) is ignored.
- **Input comes before other events.** Before sending `winc/click`, `winc/activate`, `winc/submit`, `winc/key`, `winc/paste`, `winc/focused` and `winc/pageClosed`, Winc first sends the `winc/input` of the related tab that has not been sent yet,
  and then the `winc/change` that has not been sent yet. So when the plugin receives `winc/click`, the earlier content of the input has already arrived through `winc/input`.
- **Coalescing.** Consecutive edits of the same input produce at most one `winc/input` per frame, carrying the latest full text. The same property of the same control produces at most one `winc/change` per frame, carrying the latest value,
  and when a slider drag ends, the final value is sent.
- Events are all notifications, and the plugin does not need to respond.

Events authorize user actions differently.

| Event | Counts as a user action | Description |
| ------------------ | ---------- | ------------------------------------------------------------------------------------- |
| `winc/click`       | Yes        |                                                                                       |
| `winc/activate`    | Yes        |                                                                                       |
| `winc/submit`      | Yes        |                                                                                       |
| `winc/key`         | Yes        |                                                                                       |
| `winc/paste`       | Yes        |                                                                                       |
| `winc/drop`        | Yes        |                                                                                       |
| `winc/change`      | Yes when changed manually | A `winc/change` produced by a play control advancing on its clock does not count. A change of the selection of a tab group that has an `id` counts. A selection or expansion the user makes in a `tree` counts, and one Winc makes by itself does not |
| `winc/input`       | No         |                                                                                       |
| `winc/focused`     | No         |                                                                                       |
| `winc/scrolled`    | No         |                                                                                       |

An event that counts as a user action lets the process use `winc/openUrl` and `winc/openFile` once within the next 5 seconds and the permission to modify a document once within 30 seconds. For details, see
[Protocol](/docs/code-plugins/protocol.md) and [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md).

`winc/click`, `winc/activate`, `winc/input`, `winc/submit` and `winc/change` can carry an integer `version`. Only file pages that have enabled saving with `winc/setDirty` carry `version` on events that modify the document, and each such event raises
the version by one. The plugin should report the same version in `winc/setDirty` to acknowledge it. By default, changes to inputs, checkboxes and selects modify the document, and clicks, activations, submits, sliders,
play controls, tab group selections and changes of a `tree` do not. After the `edits` array of `winc/setDirty` lists the identifiers of controls or actions, only the listed identifiers modify the document, and the list stays in effect until it is replaced.
Changes of play controls never modify the document. For versions and the saving flow, see [File Pages](/docs/code-plugins/file-pages.md).

## `winc/click`

Sent when the user clicks or uses the keyboard to activate a button, a link, an image hotspot, a document link, a row of a `tree`, or a `box` whose `click` is `true`.

| Field | Type | Required | Description |
| ---------- | ------ | ---- | -------------------------------------------------------------------------------------------------------- |
| `page`     | string | Yes  | The page identifier                                                                                      |
| `tab`      | integer | Yes | The tab number                                                                                           |
| `id`       | string | No   | The identifier of the clicked button, link without `url`, text span link with an `id`, image hotspot with an `id`, document link, `tree` or clickable `box` |
| `item`     | string | No   | The `id` of the clicked item. Present only for a `tree`. Sent since capability revision 44               |
| `url`      | string | No   | The address of the clicked Markdown link. Sent only when the address is not http, https or mailto, and then there is no `id` |
| `version`  | integer | No  | See [Event sending rules](#event-sending-rules)                                                                 |
| `view`     | integer | No  | The document view number. Present only for document links                                                |
| `snapshot` | integer | No  | The snapshot number of the view at the time of the click. Present only for document links                |
| `position` | object | No   | Present only for document links. Written as `{ "index": page index, "x": ..., "y": ... }`, where `index` starts at 0 and `x` and `y` are in page units |

```json
{"jsonrpc":"2.0","method":"winc/click","params":{"page":"counter","tab":12,"id":"inc"}}
```

```json
{"jsonrpc":"2.0","method":"winc/click","params":{"page":"files","tab":12,"id":"changes","item":"src/main.rs"}}
```

```json
{"jsonrpc":"2.0","method":"winc/click","params":{"page":"report","tab":43,"id":"chart","view":10,"snapshot":24,"position":{"index":2,"x":72,"y":164}}}
```

- Buttons and links can be clicked with the mouse, or focused and activated with Enter, and buttons can also be activated with Space.
- For a `tree`, a click on a row, or Enter or Space on the selected row, sends this notification. A click on an item with an arrow also expands or collapses it, see [tree](/docs/code-plugins/nodes.md#tree).
- A link whose target is an http, https or mailto address is opened by Winc in the system default app, and `winc/click` is not sent.
- The `position` of a document link is the position of the click on the document page, or the center of the link when it is activated with the keyboard. For document views, see [Document Views and Previews](/docs/code-plugins/document-views.md).

## `winc/activate`

Sent when the user double-clicks a `box` or `markdown` node that has `"activate": true`, or focuses it and presses Enter.

| Field | Type | Required | Description |
| --------- | ------ | ---- | ---------------------------- |
| `page`    | string | Yes  | The page identifier          |
| `tab`     | integer | Yes | The tab number               |
| `id`      | string | Yes  | The identifier of the innermost node that was activated |
| `version` | integer | No  | See [Event sending rules](#event-sending-rules) |

```json
{"jsonrpc":"2.0","method":"winc/activate","params":{"page":"notebook","tab":12,"id":"cell-3"}}
```

A double-click sends this notification and no longer selects a word. Links, inputs and buttons inside the node keep their own behavior, and single clicks, drag selection and triple clicks are not affected.

## `winc/input`

Sent when the user changes the text of an input.

| Field | Type | Required | Description |
| --------- | ------ | ---- | ---------------------------- |
| `page`    | string | Yes  | The page identifier          |
| `tab`     | integer | Yes | The tab number               |
| `id`      | string | Yes  | The identifier of the input or editable code box |
| `value`   | string | Yes  | The current full text of the input |
| `version` | integer | No  | See [Event sending rules](#event-sending-rules) |

```json
{"jsonrpc":"2.0","method":"winc/input","params":{"page":"database","tab":7,"id":"filter","value":"Ada"}}
```

At most one is sent per input per frame. Only text committed by the input method enters the input, and candidate text during composition is not sent.

## `winc/submit`

Sent when the user submits text in an input. Before sending, if the input has changes that have not been sent yet, `winc/input` is sent first.

| Field | Type | Required | Description |
| --------- | ------ | ---- | ---------------------------- |
| `page`    | string | Yes  | The page identifier          |
| `tab`     | integer | Yes | The tab number               |
| `id`      | string | Yes  | The identifier of the input or editable code box |
| `value`   | string | Yes  | The full text at the time of submission |
| `version` | integer | No  | See [Event sending rules](#event-sending-rules) |

The keys that submit are as follows.

- **Single-line inputs.** Enter.
- **Multi-line inputs.** Cmd+Enter (macOS) or Ctrl+Enter (other platforms). When the `submit` of the input is `"enter"`, Enter submits instead and Shift+Enter inserts a line break.
- **Editable code boxes.** Shift+Enter, Cmd+Enter or Ctrl+Enter.
- When Enter is used to confirm input method composition, nothing is submitted.

```json
{"jsonrpc":"2.0","method":"winc/submit","params":{"page":"database","tab":7,"id":"filter","value":"Ada"}}
```

## `winc/key`

Sent when an input has declared `keys` and the user presses one of those keys while the input has focus. The key does not perform its default action. Before sending, if the input has changes that have not been sent yet, `winc/input` is sent first.

| Field | Type | Required | Description |
| ------ | ------ | ---- | -------------------------------------------------------------------- |
| `page` | string | Yes  | The page identifier                                                  |
| `tab`  | integer | Yes | The tab number                                                       |
| `id`   | string | Yes  | The identifier of the input                                          |
| `key`  | string | Yes  | The declared name, which is `up`, `down`, `tab`, `shift+tab`, `enter` or `escape` |

It is not sent while the input method is composing. `winc/key` carries no `version`. For which keys can be declared and their matching rules, see [Control Nodes](/docs/code-plugins/nodes-controls.md#declaring-keys).

```json
{"jsonrpc":"2.0","method":"winc/key","params":{"page":"agent","tab":3,"id":"input","key":"down"}}
```

## `winc/paste`

Sent when an input whose `images` is `true` has focus and the user pastes while the clipboard contains images. Winc sends one notification per image and no longer inserts text into the input. Before sending, if the input has changes that have not been sent yet, `winc/input` is sent first.

| Field | Type | Required | Description |
| ------ | ------ | ---- | -------------------------------------------- |
| `page` | string | Yes  | The page identifier                          |
| `tab`  | integer | Yes | The tab number                               |
| `id`   | string | Yes  | The identifier of the input                  |
| `mime` | string | Yes  | `image/png` or `image/jpeg`                  |
| `data` | string | Yes  | The image content, standard base64 encoded   |

Bitmaps are sent as PNG. Files on the clipboard are sent only when their content is PNG or JPEG, and at most 8 are sent per paste. An image over 3000000 bytes or a bitmap over 8000000 pixels is not sent, and Winc shows a message.

## `winc/drop`

Sent when the user drops files onto an input whose `images` is `true` or a container whose `drop` is `true`, once per drop.

| Field | Type | Required | Description |
| ------- | ---------- | ---- | --------------------------------------------------------------------- |
| `page`  | string     | Yes  | The page identifier                                                   |
| `tab`   | integer    | Yes  | The tab number                                                        |
| `id`    | string     | Yes  | The identifier of the input or container                              |
| `paths` | string array | Yes | The absolute paths of at most 32 regular files on the local machine  |

The source can be the system file manager, the file tree of this window or the file tree of another window. Directories, remote files and entries whose path is not valid text are omitted, and nothing is sent when no path remains.
`winc/drop` authorizes the plugin to read exactly these files, see [Reading and Writing Files](/docs/code-plugins/files.md#files-the-user-hands-to-the-plugin).

```json
{"jsonrpc":"2.0","method":"winc/drop","params":{"page":"agent","tab":3,"id":"message","paths":["/Users/me/notes/todo.md"]}}
```

## `winc/change`

Sent when the user changes the value of a checkbox, select, slider, play control or tab group, or selects, expands or collapses an item of a `tree`.

| Field | Type | Required | Description |
| ---------- | ------ | ---- | -------------------------------------------------------- |
| `page`     | string | Yes  | The page identifier                                      |
| `tab`      | integer | Yes | The tab number                                           |
| `id`       | string | Yes  | The identifier of the control. Not sent for a tab group without an `id` |
| `item`     | string | No   | The `id` of the expanded or collapsed item. Present only when `property` is `expanded`. Sent since capability revision 44 |
| `property` | string | Yes  | The property that changed, see the table below           |
| `value`    | any    | Yes  | The new value, with the type given in the table below    |
| `version`  | integer | No  | See [Event sending rules](#event-sending-rules)                 |

| Control | `property` | `value` |
| ---------- | ---------- | ------------------------------------------------------------------------------------ |
| Checkbox     | `value`    | A boolean                                                                            |
| Select       | `value`    | For single selection, the index of the selected item (starting at 0). For multiple selection (`multi`), an array of indexes in ascending order |
| Slider       | `value`    | A number, or `[lower, upper]` for a range slider                                     |
| Play control | `value`    | The current number, sent each time it advances by a step                             |
| Play control | `playing`  | A boolean, sent when the user plays or pauses, and when playback stops by itself at the end |
| Play control | `repeat`   | A boolean, sent when the user toggles repeat                                         |
| Tab group    | `selected` | The index of the open child node, or `null` when all panels of a collapsible panel are collapsed |
| Tree         | `selected` | The `id` of the selected item, or `null` when nothing is selected                    |
| Tree         | `expanded` | A boolean, whether the item given in `item` is expanded                              |

```json
{"jsonrpc":"2.0","method":"winc/change","params":{"page":"database","tab":7,"id":"object","property":"value","value":1}}
```

- The change happens only in Winc's local copy. For the page to show the new state, the plugin must render again or send a partial update. Until then, the local change stays visible, see [Local state](/docs/code-plugins/rendering.md#local-state).
- For a `tree`, Winc also sends `selected` when the selected item is gone and the selection moves to a parent or is cleared, and `expanded` for each collapsed parent it opens for `winc/focus` or `winc/reveal`.
- While a slider is being dragged, Winc ignores new values for that slider from the plugin, and the final value is sent when the drag ends. The window losing focus ends the drag.
- When `playing` is true and the page has been rendered, a play control adds `step` to `value` every `interval` milliseconds (100 by default, at least 30). When it reaches the maximum, it returns to the minimum if `repeat`
  is true, and otherwise stops and sends `playing` as `false`. At most 4096 controls can play at the same time in each window, and at most 512 are advanced in one round.
  When the limit is full and the user clicks play, playback does not start and the message "This window has reached the playback limit." is shown. When a render or update would push the number over the limit, the affected tabs keep their original content. All playback stops when the process stops.

## `winc/focused`

Sent when the control that has keyboard focus in the page changes.

| Field | Type | Required | Description |
| ------ | --------------- | ---- | ------------------------------------------------------- |
| `page` | string          | Yes  | The page identifier                                     |
| `tab`  | integer         | Yes  | The tab number                                          |
| `id`   | string or `null` | Yes | The identifier of the control that gained focus, or `null` when no control has focus |

```json
{"jsonrpc":"2.0","method":"winc/focused","params":{"page":"agent","tab":31,"id":"prompt"}}
```

- **Only controls that have an `id` are reported.** These are buttons, links without `url`, inputs, checkboxes, selects, sliders, play controls, tab groups, trees, animations, canvases, and nodes with `activate`.
- The focus counts only when the keyboard belongs to this page. When the page is covered, the window loses focus, the settings page or a dialog is open, or the page is closed, `null` is reported.
- Before sending, the `winc/input` of that tab that has not been sent yet is sent first, so the plugin never sees the focus move away before it sees the text of the earlier input.
- It is sent only when the focus actually changes. The two thumbs of a range slider share the identifier of the control.

## `winc/scrolled`

Sent when the scroll state of the page content changes, so that the plugin can append content on demand.

| Field | Type | Required | Description |
| --------- | ------ | ---- | ------------------------------------------------------------ |
| `page`    | string | Yes  | The page identifier                                          |
| `tab`     | integer | Yes | The tab number                                               |
| `nearEnd` | boolean | Yes | `true` when the remaining scrollable distance is at most the height of the visible area of the page |

```json
{"jsonrpc":"2.0","method":"winc/scrolled","params":{"page":"notebook","tab":12,"nearEnd":true}}
```

- The current state is reported after the page completes its first full layout and after every full-page render. A page that does not need to scroll reports `true`. A partial update does not make it report again.
- After that, it is sent only when the state changes. Two notifications for the same tab are at least 100 milliseconds apart, changes within the interval are merged, and the latest state is sent when the time comes.
- When content is laid out in frames, nothing is reported until layout is complete.

The official plugin ipynb uses it to load on demand. When `nearEnd` is `true`, it appends a batch of cells at the end of the page, and when it is `false`, it only records the state.

## Focus and keyboard

The keyboard navigation of a page is bound to keyboard focus. A tab page receives keys when it is the current tab and the focus is in the editor area, sidebar pages, section pages, panel pages and dock pages receive keys when the focus is in the sidebar, the section, the panel or the page's tab of the terminal panel respectively,
and a preview page receives keys when it occupies the pane alone or the most recent click landed in the preview. When focus is not in an input, the page does not receive text.

| Key | Effect |
| --------------------------- | ----------------------------------------------------------------------------------------------- |
| Up, Down                    | Scrolls two lines, or moves the selection when focus is on a tree                               |
| PageUp, PageDown, Space     | Scrolls by ninety percent of the visible height of the page. Shift+Space scrolls up. When focus is on a control, Space acts on the control. On a tree, PageUp and PageDown move the selection by one screen |
| Home, End                   | Scrolls to either end, unless the focused control uses these keys itself                        |
| Tab, Shift+Tab              | Moves focus in document order among buttons, links, inputs, controls, tab groups, trees, animations, canvases and activatable nodes, wrapping around at the ends |
| Enter                       | Activates the focused node. A button sends `winc/click`, an activatable node sends `winc/activate`, a collapsible panel expands or collapses, and a tree acts as if the selected row were clicked |
| Left, Right                 | Switches child nodes when focus is on a tab group, steps frames back and forth on an animation, adjusts the value on a slider, and collapses or expands an item on a tree |
| Esc                         | Removes focus and the selection. In an input or code box it only leaves editing, and that input remains the starting point for Tab |

A focused [canvas](/docs/code-plugins/canvas.md#keyboard) receives all of these keys except Tab and Esc, and characters too. Keys with Ctrl, Alt or Cmd are not handled by the page. When a sidebar page, section page, panel page or dock page has no focused node and Esc is pressed, keyboard focus returns to the editor area.

The key points are as follows.

- Hidden controls (for example controls inside child nodes of a tab group that are not open) cannot receive keyboard actions. When the title of a tab group or collapsible panel is selected, keyboard focus moves to that title.
- When navigation reaches a link, the page scrolls to the line that contains the link. At most 64 links in rich text and Markdown combined count in the focus order, and each occurrence of the same link takes one focus stop.
- Disabled controls are dimmed, do not receive input, and are skipped by Tab.
- Clicking an input with the mouse gives the keyboard to the input, and clicking a button or link takes the keyboard away from the input.
- The plugin can use the requests `winc/focus` and `winc/reveal` to move the focus and scroll position of a page. For the parameters of the requests, see [winc/focus and winc/reveal](#wincfocus-and-wincreveal) below.
  They act only on a page that the user operated most recently, that is being shown and that has keyboard focus. `winc/reveal` also acts on a page of the plugin in an expanded sidebar section, whether or not it has keyboard focus. When the page has no such node, error code -32602 is returned. When the page does not meet these conditions, or the node is not visible or not available, -32010 is returned. When the input method is composing, -32011 is returned.
- Keyboard navigation produces `winc/focused`, and it is reported when Tab reaches an input, when `winc/focus` focuses an input and when the mouse clicks an input.

## winc/focus and winc/reveal

These two requests move the focus and the scroll position within the plugin's own pages, and can be used for file pages and other pages.

| Field | Type | Required | Applies to | Description |
| ------ | ------ | ---- | ------------ | ------------------------------------------------------------------------------------------ |
| `page` | string | Yes  | Both         | The page identifier, not empty                                                             |
| `id`   | string | Yes  | Both         | The node identifier. It must be a node that currently exists in the page, otherwise error code -32602 |
| `tab`  | integer | No  | Both         | The tab number. When given, it must be exactly the tab the user is operating, or for `winc/reveal` the number of the shown section page |
| `at`   | string | No   | `winc/focus` | `"start"` or `"end"`, whether the cursor in an input goes to the start or the end of the text. The default is `"end"`. Any other value gives error code -32602 |

Both requests respond with `null`. `winc/focus` moves keyboard focus to a focusable node in the page, such as a button, an input or a box whose `activate` is true,
and `winc/reveal` only scrolls to the node without moving the focus.

For a `tree`, both requests show the selected item, or the first row when nothing is selected. Winc expands the collapsed parents of the selected item and sends `winc/change` for each.

In general they work only for a page that the user operated most recently, and only when that page is currently visible and has keyboard focus in the pane or sidebar where it is. It must not be covered by a settings overlay, a dialog or a picker, and the window must be in the foreground.

`winc/reveal` has one exception. It also scrolls a page of the plugin whose `where` is `section` while the sidebar shows the file view and the section is expanded. The page needs neither keyboard focus nor a previous operation by the user, so an outline can follow the cursor of the editor. Keyboard focus stays where it is, and no tab, section or panel is opened or switched. A collapsed section, a hidden sidebar and pages of other plugins are still refused. `winc/focus` has no such exception.

| Error code | Case |
| ------ | ----------------------------------------------------------------------------------------- |
| -32010 | The page is covered, has no keyboard focus, is no longer the target of the most recent operation (none of these apply to `winc/reveal` on a shown section page), `tab` does not match it, or the node is hidden, unavailable or not focusable. The message is "Check that the page has keyboard focus and the control is visible and available." |
| -32011 | The input method is composing. For `winc/reveal` on a shown section page this applies only while that page has keyboard focus. The message is "Finish composing text before moving to another control." |
| -32602 | The parameters are invalid, or the page has no such node                                  |

The following is taken from the official plugin agent, which returns the focus to the input after a reply is sent.

```json
{"jsonrpc":"2.0","id":9,"method":"winc/focus","params":{"page":"agent","id":"composer","at":"end"}}
```

The following keeps the entry of the current symbol visible in an outline section.

```json
{"jsonrpc":"2.0","id":10,"method":"winc/reveal","params":{"page":"outline","id":"item-24"}}
```
