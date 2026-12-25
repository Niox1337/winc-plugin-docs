---
title: "Rendering and Partial Updates"
weight: 90
---

The plugin process uses `winc/render` to set the whole content of a page, `winc/update` to replace or delete one node in it,
and `winc/setTitle` and `winc/setInput` to change the title of a tab and the text of an input. This page describes the
parameters and rules of these four notifications, the local state that Winc keeps for each tab, and the page-level
limits. For how pages are declared, placed and managed through their lifecycle, see [Pages](/docs/code-plugins/pages.md). For node types and fields,
see [Page Nodes](/docs/code-plugins/nodes.md). For the notifications that user actions produce, see
[Page Events and Focus](/docs/code-plugins/events.md).

All messages on this page are notifications and have no response. When the parameters are invalid, a limit is exceeded or the target
does not exist, Winc returns no error code. It writes one line of explanation to the plugin's output log and, where it applies, counts
the message as an invalid message (see [Limits and discarding](#limits-and-discarding) below).

## Rendering model

A plugin changes a page in two ways.

- Rendering (`winc/render`) sets the whole content of the page.
- A partial update (`winc/update`) replaces or deletes one node in the page by node identifier and leaves the rest unchanged.

Both act on the tabs of the page. When `tab` is omitted, they act on every tab of the page that was open when Winc started processing the message, and tabs
opened later are not affected. When `tab` is given, they act only on that tab, and nothing happens if the tab does not exist. When the tabs of a page share
content, Winc keeps only one node tree, while the text of inputs, the values of controls, the scroll position and the focus are stored separately for each tab.

When delivering content to several tabs, Winc first validates all target tabs and then publishes. Validation and publishing each proceed in batches of
at most 64 tabs, and when a batch is not finished, later messages from the same process are queued behind it.
Validation of a partial update covers all target tabs together, and if any tab fails, every tab keeps its original content. A full-page render checks the limits
for text, play controls and the window per tab when it publishes, so a tab that exceeds them keeps its original content and the other tabs update as usual.
When the rendered content would push the image budget shared by the process (64 MiB) over the limit, the whole render is rejected, and the output log gets
"page … would exceed the shared 64 MiB image budget".

A page is in the "rendered" state only after it has received one `winc/render`. Before that, the page shows "Starting "plugin name"…", does not accept
control events, and does not send `winc/click`, `winc/input` or other notifications to the plugin.

## `winc/render`

A notification from the plugin to Winc that sets the complete content of a page.

| Field | Type | Required | Description |
| ------- | ------ | ---- | ---------------------------------------------------------------------------------------------------- |
| `page`  | string | Yes  | The page identifier                                                                                  |
| `tab`   | integer | No  | Sets only this tab. When omitted or `null`, sets every tab of the page. It cannot be negative       |
| `nodes` | array  | Yes  | The top-level nodes of the page, arranged from top to bottom. For node types and fields, see [Page Nodes](/docs/code-plugins/nodes.md) |
| `width` | string | No   | `"wide"` makes the body column at most 1200 logical pixels wide. When omitted or any other value, the default 720 logical pixels is used |

```json
{"jsonrpc":"2.0","method":"winc/render","params":{"page":"database","tab":7,"width":"wide","nodes":[
  {"type":"select","id":"object","label":"Table","options":["albums","artists"],"value":0},
  {"type":"tabs","id":"view","selected":0,"titles":["Data","Structure"],"children":[
    {"type":"box","children":[{"type":"text","text":"1 - 20 of 342"}]},
    {"type":"box","children":[{"type":"heading","text":"Columns"}]}]}]}}
```

The example above is adapted from the official plugin sqlite-viewer, which sends one render with `tab` and `"width": "wide"` for the tab of each file page.

The rules are as follows.

- The message body is at most 4 MiB (4194304 bytes). This limit applies only to `winc/render`, `winc/update` and `winc/putImage`, and other messages are at most 1 MiB (1048576 bytes).
- The message is invalid when `page` is missing, `nodes` is not an array, `tab` is not a non-negative integer, or the position of a document view or canvas node does not meet the requirements (see [Document Views and Previews](/docs/code-plugins/document-views.md)). Winc writes one line to the output log, for example
  "Ignored a message: invalid parameters for winc/render: "nodes" is missing or has the wrong type", and counts it as an invalid message.
- A render always replaces the whole page content and is not merged with the old content. When the content is exactly the same as the current content of the tab, Winc keeps the old node tree and only repaints.
- **Every render decides the page width again.** When `width` is `"wide"`, the column is wide, and otherwise it has the default width.
- Invalid nodes, nodes that exceed a limit and nodes with duplicate identifiers are discarded, and the rest of the content is shown as usual. See [Limits and discarding](#limits-and-discarding) below.
- After a render, the local state that Winc keeps for each tab is handled as described in [Local state](#local-state) below.
- A full-page render makes `winc/scrolled` of that tab report again. See `winc/scrolled`.

## `winc/update`

A notification from the plugin to Winc that replaces the node with the identifier `id` in a page, or deletes it.

| Field | Type | Required | Description |
| ------- | ------------- | ---- | --------------------------------------------------------------------------------------------- |
| `page`  | string        | Yes  | The page identifier                                                                           |
| `tab`   | integer       | No   | Updates only this tab. When omitted or `null`, updates every tab of the page                  |
| `id`    | string        | Yes  | The identifier of the node to replace, 1 to 128 characters, not starting with a NUL character |
| `node`  | object or `null` | Yes | The replacement node. When `null`, the node is deleted. Child nodes are read as well, and the node must be complete and valid |
| `width` | string        | No   | `"wide"` makes the body column wide. When omitted, the current width is kept, and a partial update cannot change a wide column back to the default width |

```json
{"jsonrpc":"2.0","method":"winc/update","params":{"page":"counter","tab":12,"id":"count","node":{"type":"text","text":"1"}}}
```

To delete a node:

```json
{"jsonrpc":"2.0","method":"winc/update","params":{"page":"counter","tab":12,"id":"hint","node":null}}
```

The rules are as follows.

- **The replacement node inherits the identifier of the target.** When it omits `id`, or when its own `id` duplicates that of a node outside the replaced subtree, the `id` of the target is used. When its `id` does not
  duplicate that of any node outside the subtree, it can use its own `id` instead.
- Duplicate optional identifiers in child nodes are removed and the nodes are kept. When a node that requires an identifier (a button, a link without `url`, an input, an editable code box, a checkbox, a select, a slider,
  a play control, a tree, a canvas or a full-page document view) has a missing or duplicate identifier, the whole update is rejected.
- **A partial update requires a complete new subtree.** When a child node cannot be read, a required identifier cannot be determined, or the content would be truncated by a limit, Winc rejects the whole update, and the page content and input state stay unchanged.
  The only exception is the read-only preview that an editable code box shows when it is too long.
- When the new subtree cannot be read (a node type or field is invalid, or a node that requires an identifier lacks one or duplicates one inside the new subtree), the message is treated as having invalid parameters (`"node"` is missing or has the wrong type) and counts as an invalid message.
  When the new subtree is valid but the page after replacement would exceed the limits for nodes, depth, text or controls, or the identifier of a node that requires one duplicates that of a node outside the subtree, the update is ignored,
  the output log gets "1 node or tree item of the page "…" was dropped because it is invalid or over the limit", and the page stays as it was.
- When the target does not exist, the update is ignored. When `tab` is given, or none of the tabs of the page has the identifier, the output log gets "Ignored winc/update: page "…" has no open node "…"".
  When `tab` is omitted and only some tabs contain the identifier, the tabs without it are skipped silently.
- When a child node of a tab group is deleted, its title is deleted with it, and the selection afterwards shifts forward with the content. When the deleted child is the one that is open, a collapsible panel collapses, and a tab group selects the next tab,
  or the previous one when the deleted tab was the last. The selection index in a `winc/change` that has not been sent yet is converted to the position after the deletion in the same way.
- Partial updates are applied in the order they arrive. Several updates to the same tree can be sent one after another, and Winc checks the inputs and display state together before it processes the next message that is not a partial update.
- Deleting or replacing a node clears only the local values of controls inside that subtree. Local state outside the subtree is not affected. See [Local state](#local-state) below.

## Node identifiers

Any node in a page can carry an `id`, 1 to 128 characters long, not starting with a NUL character, and unique within one page tree, including child nodes of tab groups that are not shown.

| Node | Identifier |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| Buttons, links without `url`, inputs, editable code boxes, checkboxes, selects, sliders, play controls, trees, canvases, full-page document views | Required and unique. When it is missing or duplicate, a render discards the node and a partial update is rejected |
| Other nodes                                                      | Optional. When it is duplicate, a render keeps the node but removes the `id` of the later node |

In addition, the identifier of a control or input cannot end with U+0001 followed by `hi`. Winc uses this suffix internally as the focus key of the upper thumb of a range slider, and a node that uses it is discarded.

An identifier is the in-page address that the plugin and Winc agree on. Events use it to say which node they happened on, `winc/update` uses it to locate a node, `winc/setInput` and `winc/focus` use it to find an input,
and local state uses it to decide whether a control is "the same control". An identifier should therefore be stable and should not be regenerated on every render. When the same identifier is given to a node of a different type, the local state that belonged to it no longer applies, and the new node is initialized from scratch.

## `winc/setTitle`

A notification from the plugin to Winc that changes the title of a page tab.

| Field | Type | Required | Description |
| ------- | ------ | ---- | ------------------------------------------------------------------------------------- |
| `page`  | string | Yes  | The page identifier                                                                   |
| `tab`   | integer | No  | Changes only this tab. When omitted or `null`, changes every tab of the page          |
| `title` | string | Yes  | The new title. Control characters become spaces, leading and trailing whitespace is removed, and the first 80 characters are kept. An empty string restores the default title |

```json
{"jsonrpc":"2.0","method":"winc/setTitle","params":{"page":"counter","tab":12,"title":"Counter: 1"}}
```

The default title is the `title` in the manifest, and for a file page it is the file name. `winc/setTitle` works only for pages in editor area tabs and has no effect on sidebar pages, section pages, panel pages, dock pages and preview pages.
The tab is repainted only when the title changes.

## `winc/setInput`

A notification from the plugin to Winc that replaces the text of an input in a page. Text the user is typing is not overwritten by `value` in `winc/render`, so use this notification when the plugin needs to set it.

| Field | Type | Required | Description |
| ------- | ------ | ---- | ---------------------------------------------------------------------------------------- |
| `page`  | string | Yes  | The page identifier                                                                      |
| `tab`   | integer | No  | Changes only this tab. When omitted or `null`, changes every tab of the page             |
| `id`    | string | Yes  | The identifier of the input. It applies only to `input` nodes and not to editable code boxes |
| `value` | string | Yes  | The new text, at most 10000 characters. When it is longer, the message is invalid and the input does not change |

```json
{"jsonrpc":"2.0","method":"winc/setInput","params":{"page":"agent","id":"prompt","value":""}}
```

- Carriage return plus line feed and a lone carriage return in `value` become `\n`, tabs are kept, and other control characters become spaces. A single-line input then turns line feeds into spaces.
- After the replacement, any `winc/input` of that input that has not been sent yet is void.
- When the input is composing text with an input method, `winc/setInput` for it is ignored.
- When the input cannot be found, the output log gets "Ignored winc/setInput: page "…" has no open input "…"".
- When the added text would make the page exceed 1,000,000 characters or the window exceed 16,000,000 characters (`windowFieldText`), the tab keeps its original content, and the output log gets "page "…" exceeds the text or
  play control limit, and the affected tabs keep their original content."

## Local state

Winc keeps some display state for each tab. The plugin does not need to store this state, and the effects of renders and partial updates on it are as follows. In the "Partial update" column, the state refers to the replaced or deleted subtree,
and state outside the subtree is not affected.

| State | Full-page render | Partial update |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Text, cursor and undo history of an input | Kept when the identifier matches. `value` in the node is used as the initial value only when the input first appears and is ignored afterwards, so use `winc/setInput` to change the text. When the input no longer appears, the state is discarded, and when it appears again it is initialized from `value`. When `kind` or `multiline` changes, the text is kept and converted | Same as a full-page render. An input with the same identifier in the replaced subtree is kept |
| Text of an editable code box | Same as an input. `text` is used only when the box first appears, and later `text` values are ignored until it is removed or its identifier changes | Same as a full-page render |
| Values of checkboxes, selects, sliders and play controls | Cleared, and the values from the render are used. A slider that is being dragged keeps its drag position and snaps to the new step when the steps change | Only those inside the replaced subtree are cleared |
| Selection of tab groups and collapsible panels | The user's selection is kept until the plugin renders a different `selected` or the tab group no longer exists | Same as a full-page render |
| Selection and expanded items of trees | Kept by item `id` until the plugin renders a different `selected` or `expanded`, or the tree no longer exists. When the selected item is gone, its nearest remaining parent is selected | Same as a full-page render |
| Scroll position | Kept and limited to the range of the new content. Winc anchors on the focused control, or on the first visible node that has an identifier, and keeps it at its original position, except at the top of the page and when the user has scrolled manually. When that node is a tree, its first fully visible item is the anchor | Same as a full-page render |
| Scrolling inside a container with `maxHeight` or `grow` | Kept while the container still exists. A container with `anchor` set to `"end"` follows the end until the user scrolls up | Same as a full-page render |
| Keyboard focus | Kept when the node still exists and can take focus, otherwise cleared | Same as a full-page render |
| Input method composition | The input that is composing is kept. Renders that would interrupt the composition and partial updates to that input or its ancestors are deferred, see below | Same as a full-page render |
| Text selection | Kept only when the node that holds the selection still exists | Same as a full-page render |
| Open or closed state of Markdown collapsible blocks | Stored separately for each `markdown` node, and it becomes void when the content is replaced | Same as a full-page render |
| Playback position of animations | Kept. The frame index is limited to the new frame count, and playback stops when only one frame remains | Same as a full-page render |
| Clock of play controls | Controls whose interval is unchanged keep their original time | Same as a full-page render |

When the content of a full-page render is exactly the same as the original content, Winc only repaints, but it still clears the local values of checkboxes, selects, sliders and play controls.

The key points are as follows.

- The content of a page should describe the state that the plugin believes in. After the user changes a control, the plugin learns the new value from `winc/change` and writes that value in the next render, so the page and the local copy agree.
  If the plugin does not accept the user's change, it writes the original value in the render, and the local change is cleared.
- **The text of an input is shared by the user and the plugin.** When the user edits, Winc sends the text to the plugin through `winc/input`, and when the plugin wants to rewrite it, it uses `winc/setInput` and not a re-render of `value`.
- When the process stops, pages with no unsaved changes discard the local values of inputs and controls and are initialized again from a new render after the process restarts. File pages with unsaved changes are kept, see [Process stop and plugin shutdown](/docs/code-plugins/pages.md#process-stops-and-plugin-shutdown).

### Input method composition

An input that is composing text with an input method belongs to a tab that is "composing". Winc handles it as follows.

- `winc/setInput` for an input that is composing is ignored.
- Full-page renders that would make the input disappear, become disabled, change type or stop being visible, and partial updates that replace the input or one of its ancestors, are deferred. Only this one tab is deferred, and other tabs and saved responses
  are handled as usual.
- Deferred operations are queued in the order they arrive and are applied one by one after the composition ends. Each process queues at most 1024 operations and 16 MiB. Deliveries beyond that are discarded, and the output log gets "The queue for a page using an input method is full. Winc skipped an update for that tab."
- Until the composition ends, saving and closing this file page are both refused with the message "Finish composing text before saving or closing this page."

## Limits and discarding

The table below lists the page-level limits. For the complete node limits, see [Page Nodes](/docs/code-plugins/nodes.md). All the values are also reported to the plugin in `capabilities.limits` of `winc/initialize`.

| Limit | Value | `limits` field | When exceeded |
| ---------------------------- | --------------------- | ------------------------ | ---------------------------------------------------------------------------------------- |
| Pages declared by one plugin | 32 | `pages` | The manifest check reports a problem, and the extra pages are invalid |
| Plugin page tabs in one window | 1024 | `pageTabs` | Opening a page shows "This window already has 1024 plugin pages open. Close one first.", counting sidebar, section, panel and dock pages |
| Nodes in a page | 4096 | `nodes` | Extra nodes are discarded |
| Depth of nested nodes | 8 | `depth` | Deeper containers are discarded |
| Nodes checked in one message | 16384 | `scannedNodes` | The extra nodes are no longer read |
| Controls in a page | 4096 | `controls` | Extra controls are discarded |
| Ordinary inputs | 64 | `inputs` | Extra inputs are discarded |
| Editable code boxes | 1024 | `codeInputs` | Extra code boxes are discarded |
| Text of a page | 1,000,000 characters | `pageText` | Nodes that do not fit are discarded. The text currently in inputs is counted as well |
| Items of all trees in a page | 10,000 | `treeItems` | Extra items are discarded |
| Depth of nested tree items | 32 | `treeDepth` | Deeper items are discarded |
| Page metadata | 8 MiB | `pageMetadata` | Nodes beyond the budget are discarded |
| Text of an input | 10,000 characters | `fieldText` | A `winc/setInput` value that is too long makes the message invalid |
| Input text in a window | 16,000,000 characters | `windowFieldText` | The render, partial update or `winc/setInput` for that tab is skipped, the original content is kept and a line is written to the output log |
| Controls playing at the same time | 4096 | `playTimers` | Newly started playback stays paused |
| Page title | 80 characters | `title` | Truncated |
| Body of render and partial update messages | 4 MiB | `message` | The message is skipped |
| Body of other messages | 1 MiB | `messageOther` | The message is skipped |
| Page trees and input structures in a window | 128 MiB | | Changes that increase usage are skipped, and the user's local edits are not limited |
| Deferred page operations | 1024 items, 16 MiB | | Extra deliveries are discarded |

### Discarded nodes

During a render, Winc reads the nodes one by one. Nodes with an unknown type, invalid fields, a missing required identifier, a duplicate identifier or that exceed any limit are discarded, and the other nodes are kept as usual. The child nodes of a discarded node are discarded with it,
while its parent is kept. The number of discarded nodes is written to the plugin's output log.

```text
3 nodes or tree items of the page "database" were dropped because they are invalid or over the limit
```

The number includes nested nodes and the items discarded from trees. Nothing is written when no node is discarded. The output log can be viewed under "Output Log" on the plugin settings page, and the placeholder page shown after the process stops also has a "Show Output" button.

A partial update does not discard nodes and is rejected as a whole instead, see `winc/update`. Validation is done for all target tabs together, and if any tab fails validation, every tab keeps its original content.

### Invalid messages

A page notification with missing parameters or parameters of the wrong type is ignored, the output log gets "Ignored a message: …", and it counts as an invalid message. After one process accumulates more than 1000 invalid messages, Winc stops it
and shows "The plugin "plugin name" sent too many invalid messages and was stopped." When the body of `winc/render` or `winc/update` exceeds 4 MiB, the whole frame is skipped, and the output log gets "message is too large or not UTF-8, skipped (N bytes)". When another message exceeds 1 MiB, the output log gets "… only accepts messages of up to 1 MiB (N bytes)". Both count as invalid messages.

For the rate limits on prompts and notifications, see [Protocol](/docs/code-plugins/protocol.md).
