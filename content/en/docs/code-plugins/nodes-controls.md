---
title: "Control Nodes"
weight: 130
---

This page covers the nodes the user can interact with, including `button`, `input`, `checkbox`, `select`, `slider`
and `play`, and ends with several examples that combine the different kinds of nodes. For the rules for `id`, units,
colors, icons, limits and event fields, and for the layout nodes `box`, `tabs`, `tree` and `separator`, see
[Page Nodes](/docs/code-plugins/nodes.md). For the nodes that display content, see
[Content Nodes](/docs/code-plugins/nodes-content.md). For the notifications the controls produce, see
[Page Events and Focus](/docs/code-plugins/events.md).

In each field table, "Required" means the node is invalid when the field is missing. A node with an `id` must have
an `id` that satisfies the rules in [Node identifier id](/docs/code-plugins/nodes.md#node-identifier-id).

## Buttons and inputs

### button

A button. Clicking it sends `winc/click` to the plugin.

| Field      | Type    | Required                    | Default | Description                                                                                   |
| ---------- | ------- | --------------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `id`       | string  | Yes                         | None    | Node identifier, also the identifier of the click event and of keyboard focus                 |
| `text`     | string  | Yes when `icon` or `compact` is set | `id` | Button text, at most 2000 characters                                                  |
| `primary`  | boolean | No                          | `false` | Drawn in the accent color, for the most important action on the page                          |
| `disabled` | boolean | No                          | `false` | Dimmed, and clicks are ignored                                                                |
| `tooltip`  | string  | No                          | None    | Hover tooltip, at most 500 characters                                                         |
| `icon`     | string  | No                          | None    | Icon, `winc:<name>` or an SVG path inside the plugin folder, see [Icons](/docs/code-plugins/nodes.md#icons) |
| `compact`  | boolean | No                          | `false` | A square button that shows only the icon, requires a usable icon                              |

- The width of a button is the text width plus padding on both sides, plus room for the icon when there is one, with
  a fixed minimum width. In a column, adjacent buttons sit in the same row, and those that do not fit wrap to the
  next row. In a row container, buttons keep their own width.
- `compact` takes effect only when `icon` is usable. The button is then a square whose side equals the button height
  (28 logical pixels), and only the icon is drawn. The hover tooltip uses `tooltip`, or `text` when there is none,
  and these also serve as the accessible name.
- When the icon is invalid, the file is missing or too large, or rasterization has not finished, the button shows as a
  plain text button with `text`, and `compact` has no effect. Therefore `text` must be given whenever `icon` is set.
- When there is an icon, it is drawn to the left of the text, with its longest side at 16 logical pixels, in the
  button's text color.
- A `disabled` button sends no events.
- A click sends `winc/click`, and `id` is the button's `id`.

```json
{"type": "button", "id": "export", "text": "Export", "primary": true}
```

```json
{"type": "button", "id": "send", "text": "Send", "icon": "winc:send", "compact": true, "primary": true, "tooltip": "Send"}
```

The second example is the same as the send and stop buttons of the official plugin agent. The icon is a built-in icon,
and `text` is given as well, to be shown when the icon is unavailable.

### input

An input box. Winc keeps the text of the input box, and the plugin reads changes only when it needs them.

| Field         | Type    | Required | Default      | Description                                                                              |
| ------------- | ------- | -------- | ------------ | ---------------------------------------------------------------------------------------- |
| `id`          | string  | Yes      | None         | Node identifier. `winc/input`, `winc/submit` and `winc/setInput` use it to identify the input box |
| `kind`        | string  | No       | `"text"`     | `"text"`, `"password"`, `"int"` or `"float"`. Any other value makes the node invalid     |
| `value`       | string  | No       | Empty        | Initial text, at most 10000 characters, tabs are preserved                               |
| `placeholder` | string  | No       | Empty        | Hint shown when the text is empty, a single line, at most 2000 characters                |
| `label`       | string  | No       | Empty        | Description shown to the left of the input box, at most 2000 characters                  |
| `tooltip`     | string  | No       | None         | Hover tooltip, at most 500 characters                                                    |
| `disabled`    | boolean | No       | `false`      | Dimmed, ignores input, and `Tab` skips it. The text and undo history are kept            |
| `multiline`   | boolean | No       | `false`      | A multiline input box, valid only when `kind` is `"text"`                                |
| `submit`      | string  | No       | `"modifier"` | The submit key of a multiline input box. `"enter"` means `Enter` submits and `Shift+Enter` inserts a line break. Single-line input boxes ignore it |
| `images`      | boolean | No       | `false`      | When `true`, the input box accepts pasted images and dropped files, see [Images and files](#images-and-files) below |
| `keys`        | array of strings or `null` | No | None | Keys the plugin handles itself, at most 16 entries, with names taken from `up`, `down`, `tab`, `shift+tab`, `enter`, `escape`, see [Declaring keys](#declaring-keys) below. The node is invalid when a name is unknown, an entry is not a string, the value is not an array, or there are more than 16 entries |

- `value` is only the initial text. While an input box with the same `id` exists, rendering again does not overwrite the
  existing text, and the user's edits are kept. To replace the text, use `winc/setInput`. When the input box disappears
  from the tree, its text is discarded, and it starts again from `value` when it reappears. Changing `kind` or
  `multiline` keeps the text, and line breaks become spaces when the box turns single-line.
- A page can have at most 64 ordinary input boxes, and extra nodes are discarded. In addition, the input text of each
  window has a total limit of 16000000 characters. A render, update or `winc/setInput` that would push a tab over the
  limit is skipped and written to the output log.
- The kinds are as follows.
  - **`"text"`.** Ordinary text.
  - **`"password"`.** The text is masked, and the `value` sent to the plugin is still plain text.
  - **`"int"`.** Accepts only digits, `-` and `+`, and the `Up` and `Down` keys increment and decrement by 1.
  - **`"float"`.** Accepts only digits, `-`, `+`, `.`, `e` and `E`, and the `Up` and `Down` keys increment and
    decrement by 1.
  The `value` that `int` and `float` send to the plugin is still a string, which the plugin parses and validates
  itself.
- In a single-line input box, `Enter` sends `winc/submit`. In a multiline input box, `Enter` inserts a line break by
  default and `Cmd+Enter` (`Ctrl+Enter` outside macOS) submits. When `submit` is `"enter"`, `Enter` submits,
  `Shift+Enter` inserts a line break, and `Cmd+Enter` still submits.
- While an input method is composing text, the `Enter` that confirms the composition does not submit.
- After each change to the text, Winc sends at most one `winc/input` per frame, and `value` is the full current text.
  On submit, any change not yet sent is first sent as `winc/input`, and then `winc/submit` is sent, whose `value` is
  also the full text.
- `Escape` leaves editing and keeps focus on the input box, as the starting point for `Tab` and `Shift+Tab`. Keys
  declared in `keys` are an exception, see below.
- For what happens to an input box when the page closes or the process exits, see
  [Rendering and Partial Updates](/docs/code-plugins/rendering.md#local-state).
- All page input boxes share one 32 MiB undo and redo budget. When it is exceeded, the affected history is cleared, so
  an undo never skips over an edit.

#### Declaring keys

`keys` lists the keys that the input box wants to handle itself, for example using the arrow keys to select from a
suggestion list shown below the input box and Enter to accept. `capabilities.inputKeys` lists the names the current
Winc accepts.

- While the input box has focus, a declared key does not perform its default action, such as moving the cursor,
  incrementing a number, inserting a tab, moving focus, leaving the input box or submitting. Winc sends `winc/key`
  instead, with the parameters `page`, `tab`, `id` and `key`, where `key` is the declared name. Before it, Winc sends
  any `winc/input` of that input box that has not been sent yet. For event details, see
  [Page Events and Focus](/docs/code-plugins/events.md).
- A name matches exactly the key without modifiers. `Shift+Enter`, `Shift+Up` and keys with `Ctrl`, `Alt` or `Cmd`
  keep their default actions, and `shift+tab` matches only `Shift+Tab`.
- When `enter` is declared, it takes precedence over a `submit` of `"enter"` and over the default submit of a
  single-line input box, and `winc/submit` is not sent.
- Keys pressed while an input method is composing text are not sent. Keys that are not declared keep their default
  actions.
- A missing `keys` or a `null` means none. The list can be changed at any time by replacing this input box with
  `winc/update`, for example declaring the arrow keys and Enter only while the suggestion list is shown. Such an update
  keeps the existing text, cursor, selection, undo history, focus and composition state of the input box. `value` is
  only the initial text, so the update does not overwrite the text. When the update replaces exactly the input box that
  has focus, it is applied even during composition.
- An editable code box ignores `keys`.

#### Images and files

An input box with `images: true` can hand images and files to the plugin, for example screenshots pasted into a chat
input area and attachments dragged into it.

- When the input box has focus and the clipboard holds images or image files, pasting no longer inserts text into the
  input box. Instead it sends one `winc/paste` for each image, with the parameters `page`, `tab`, `id`, `mime`
  (`image/png` or `image/jpeg`) and `data` (the base64 encoding of the image content). Each one is sent after any
  `winc/input` of that input box that has not been sent yet.
- A bitmap on the clipboard is sent as PNG. A file on the clipboard counts only if its content is PNG or JPEG, and at
  most 8 are sent per paste (limit name `pastedImages`).
- An image larger than 3000000 bytes (limit name `image`), or a bitmap larger than 8000000 pixels, is not sent, and
  Winc shows a notice. When the clipboard has no usable image, pasting inserts text as usual.
- For files dragged onto this input box from the system file manager, the file tree of this window or the file tree of
  another window, each drop sends one `winc/drop`, with the parameters `page`, `tab`, `id` and `paths`. While files
  from the system or from another window are over the input box, Winc highlights it. `paths` holds at most 32 (limit
  name `dropFiles`) absolute paths of ordinary local files. Directories, remote files and paths that are not valid
  text are omitted, and nothing is sent when no path remains. A `disabled` input box does not accept dropped files.
- Dropped files count as handed to the plugin by the user. The plugin can read exactly those paths with
  `winc/readFile`, without being limited by the `file` permission scope in the manifest, see
  [Reading and Writing Files](/docs/code-plugins/files.md#files-the-user-hands-to-the-plugin).
- `winc/paste` and `winc/drop` both count as user actions, see [Page Events and Focus](/docs/code-plugins/events.md).

```json
{"type": "input", "id": "message", "multiline": true, "images": true, "placeholder": "Type a message, images can be pasted"}
```

```json
{"type": "input", "id": "command", "placeholder": "Command", "keys": ["up", "down", "tab", "enter", "escape"]}
```

```json
{"type": "input", "id": "filter", "placeholder": "Filter", "value": ""}
```

```json
{"type": "input", "id": "token", "label": "Token", "kind": "password"}
```

```json
{"type": "input", "id": "port", "label": "Port", "kind": "int", "value": "8080"}
```

The multiline input box below is the input area of the official plugin agent. Enter sends, and `Shift+Enter` inserts a
line break.

```json
{
  "type": "input",
  "id": "input",
  "multiline": true,
  "placeholder": "Type a message",
  "value": "",
  "submit": "enter"
}
```

## Selection and numeric controls

`checkbox`, `select`, `slider` and `play`, like `input`, need a valid and unique `id`, and accept the same three
fields.

| Field      | Type    | Description                                                         |
| ---------- | ------- | ------------------------------------------------------------------- |
| `label`    | string  | Description shown to the left of the control, at most 2000 characters |
| `tooltip`  | string  | Hover tooltip, at most 500 characters                               |
| `disabled` | boolean | Dimmed, ignores input, and `Tab` skips it                           |

The description of a control takes at most 40% of the available width. After the user changes a control, the change is
kept locally on the page until the plugin renders that control again. Multiple changes are merged by tab, `id` and
property, and one latest `winc/change` is sent per frame.

### checkbox

A checkbox.

| Field    | Type    | Required | Default | Description                                                                       |
| -------- | ------- | -------- | ------- | --------------------------------------------------------------------------------- |
| `value`  | boolean | No       | `false` | Whether it is checked                                                             |
| `toggle` | boolean | No       | `false` | Drawn as a toggle button that stays pressed, and looks pressed while checked      |

When the user clicks it, `winc/change` is sent, with `property` set to `value` and `value` set to the new boolean.

```json
{"type": "checkbox", "id": "open", "label": "Open after export", "value": true}
```

### select

A selection box.

| Field     | Type                | Required | Default      | Description                                                                              |
| --------- | ------------------- | -------- | ------------ | ---------------------------------------------------------------------------------------- |
| `kind`    | string              | No       | `"dropdown"` | Layout, see the table below. Any other value makes the node invalid                      |
| `options` | array of strings    | Yes      | None         | Option text. Cannot be empty, each entry is a string of at most 2000 characters. A dropdown keeps at most 1000 entries, and other layouts at most 100 |
| `value`   | integer, `null` or array | No  | None         | Index of the selected entry (from 0). For `multi`, an array of indexes. Out-of-range or non-integer indexes are treated as not selected |
| `compact` | boolean             | No       | `false`      | Valid only for a dropdown, drawn in a compact style without border or background         |
| `icon`    | string              | No       | None         | Valid only for a compact dropdown, an icon drawn before the current value, written the same as the `icon` of `button` |
| `opens`   | string              | No       | `"down"`     | Valid only for a dropdown. `"up"` points the arrow up and opens the menu above the control. Any other string makes the node invalid |

The values of `kind` are as follows.

| `kind`       | Appearance                                          | Selection |
| ------------ | --------------------------------------------------- | --------- |
| `"dropdown"` | A dropdown menu, showing the current value on one line | Single |
| `"radio"`    | Radio buttons, one line per entry                   | Single    |
| `"list"`     | A list, one line per entry                          | Single    |
| `"multi"`    | A list, one line per entry, with several entries checkable | Multiple |
| `"buttons"`  | Segmented buttons, split into several rows when one row is not enough | Single |

- The `value` of `multi` must be an array, otherwise the node is invalid. The indexes in the array are deduplicated and
  sorted. For the other layouts, `value` is one index or `null`.
- When the options exceed the limit, the extra options are omitted in a render, and in `winc/update` the replacement is
  rejected.
- The width of a compact dropdown is the current value plus a small arrow, and changes with the value. The text uses the
  secondary color until the pointer hovers or the menu is open. The menu itself is the same as an ordinary dropdown and
  lists all options.
- When `opens` is `"up"`, the distance from the lower edge of the menu to the control is the same as the distance from
  the upper edge when it opens downward. When there is no room above, it still opens downward.
- After the user selects, `winc/change` is sent, with `property` set to `value`. For single-selection layouts, `value`
  is the index, and for `multi` it is an array of indexes in ascending order.

```json
{"type": "select", "id": "format", "label": "Format", "options": ["PDF", "PNG", "SVG"], "value": 0}
```

```json
{"type": "select", "id": "tags", "kind": "multi", "options": ["Red", "Green", "Blue"], "value": [0, 2]}
```

The following is the model selection of the official plugin agent: a compact dropdown that opens upward, with a hover
tooltip giving the name and current value.

```json
{
  "type": "select",
  "id": "cfg:0",
  "compact": true,
  "opens": "up",
  "tooltip": "Model: sonnet",
  "options": ["sonnet", "opus"],
  "value": 0
}
```

### slider

A slider, either a single thumb or a range.

| Field      | Type                | Required | Default | Description                                                                     |
| ---------- | ------------------- | -------- | ------- | ------------------------------------------------------------------------------- |
| `min`      | number              | No       | 0       | Minimum value                                                                   |
| `max`      | number              | No       | 100     | Maximum value, must be greater than `min`                                       |
| `step`     | number              | No       | 1       | Tick spacing, must be greater than 0                                            |
| `value`    | number or `[lower, upper]` | No | `min`   | Current value. An array means a range slider, must have exactly two entries, and the two are swapped automatically when the lower is greater than the upper. Other types make the node invalid |
| `integer`  | boolean             | No       | `false` | When `true`, `min`, `max` and `step` must all be integers, otherwise the node is invalid |
| `vertical` | boolean             | No       | `false` | Drawn as a vertical slider                                                      |
| `readout`  | boolean             | No       | `true`  | Whether to show the current value. Only `false` hides it                        |

- The node is invalid when `min`, `max`, `step` or `value` is present but is not a number. It is also invalid when
  `max` is not greater than `min`, `step` is not greater than 0, or `(max - min) / step` is not a finite number.
- `value` snaps to the tick, to a position an integer number of `step` from `min`, and is clamped between `min` and
  `max`.
- The readout keeps the most decimal places among the start, end and step. The readout of a range slider is written as
  "lower … upper".
- Only the `Left` and `Right` keys adjust the slider, while `Home`, `End`, `PageUp` and `PageDown` still scroll the
  page. Use `Tab` to move between the two thumbs of a range slider.
- While dragging, Winc merges changes and sends the final value on release. During the drag, the value of this slider
  coming from a re-render by the plugin is ignored. The window losing focus ends the drag.
- A change sends `winc/change`, with `property` set to `value`, and `value` is a number, or `[lower, upper]` for a range
  slider.

```json
{"type": "slider", "id": "quality", "label": "Quality", "min": 10, "max": 100, "step": 5, "value": 80, "integer": true}
```

```json
{"type": "slider", "id": "range", "label": "Range", "min": 0, "max": 1, "step": 0.1, "value": [0.2, 0.7]}
```

### play

A playback control. During playback, it increases the value by one step at a fixed interval, to drive content that
changes frame by frame or over time.

| Field        | Type    | Required | Default | Description                                                              |
| ------------ | ------- | -------- | ------- | ------------------------------------------------------------------------ |
| `min`        | number  | No       | 0       | Start                                                                    |
| `max`        | number  | No       | 100     | End, must be greater than `min`                                          |
| `step`       | number  | No       | 1       | Amount of each increment, must be greater than 0                         |
| `value`      | number  | No       | `min`   | Current value, clamped between `min` and `max`                           |
| `interval`   | number  | No       | 100     | Interval between increments, in milliseconds, rounded to an integer, minimum 30 |
| `playing`    | boolean | No       | `false` | Whether it is playing                                                    |
| `repeat`     | boolean | No       | `false` | Whether to return to the start and continue after reaching the end       |
| `showRepeat` | boolean | No       | `true`  | Whether to show the repeat button, only `false` hides it                 |

- The control consists of a play or pause button, an optional repeat button and a readout of the current value. The
  hover tooltips are "Play", "Pause" and "Repeat".
- The node is invalid when `min`, `max`, `step`, `value` or `interval` is present but is not a number, or when `max` is
  not greater than `min` or `step` is not greater than 0. An `interval` below 30 is treated as 30.
- During playback, while the page is open, the value increases by `step` every `interval` milliseconds, and each time
  one `winc/change` is sent (with `property` set to `value`). On reaching `max`, if `repeat` is true the next value
  returns to `min`, otherwise playback stops and a `winc/change` is sent (with `property` set to `playing` and `value`
  set to `false`).
- When the user clicks play or pause, a change of `playing` is sent, and clicking the repeat button sends a change of
  `repeat`, with boolean values in both cases.
- Playback controls with the same interval share one clock, so when joining a clock that is already running, the first
  interval can be shorter than `interval`. Controls in background tabs also play as usual. Each wake-up advances at
  most 512 controls.
- Each window can play at most 4096 controls at the same time (including tabs that are not shown). Starting one more
  leaves it paused, with the notice "This window has reached the playback limit."
- Playback stops when the process stops or fails.

```json
{"type": "play", "id": "frame", "label": "Frame", "min": 0, "max": 59, "step": 1, "value": 0, "interval": 40, "playing": true, "repeat": true}
```

## Combined examples

The examples below combine containers, content nodes and controls, and every field is written according to the rules in
[Page Nodes](/docs/code-plugins/nodes.md), [Content Nodes](/docs/code-plugins/nodes-content.md) and the sections of this
page.

### Settings form

A heading, a card with several kinds of controls and a row of buttons. The buttons are adjacent in a column, so they sit
in the same row.

```json
[
  {"type": "heading", "text": "Export Settings"},
  {"type": "box", "id": "form", "style": "card", "gap": 10, "children": [
    {"type": "input", "id": "name", "label": "File name", "placeholder": "Without extension", "value": "report", "tooltip": "Name of the exported file"},
    {"type": "select", "id": "format", "label": "Format", "options": ["PDF", "PNG", "SVG"], "value": 0},
    {"type": "select", "id": "scope", "label": "Scope", "kind": "radio", "options": ["Current page", "All pages"], "value": 0},
    {"type": "slider", "id": "quality", "label": "Quality", "min": 10, "max": 100, "step": 5, "value": 80, "integer": true},
    {"type": "checkbox", "id": "open", "label": "Open after export", "value": true},
    {"type": "checkbox", "id": "dark", "label": "Dark background", "toggle": true, "value": false},
    {"type": "input", "id": "note", "label": "Note", "multiline": true, "submit": "enter", "placeholder": "Enter submits, Shift+Enter inserts a line break"},
    {"type": "progress", "id": "state", "value": 0, "text": "Not exported yet"}
  ]},
  {"type": "button", "id": "export", "text": "Export", "primary": true},
  {"type": "button", "id": "reset", "text": "Reset"}
]
```

When the user changes a control, Winc sends `winc/change` (`format`, `scope`, `quality`, `open` and `dark`) and
`winc/input` (`name` and `note`). Clicking a button sends `winc/click`. While the export runs, the plugin uses
`winc/update` to replace only the `state` node.

```json
{"page": "main", "id": "state", "node": {"type": "progress", "value": 0.6, "text": "Exporting 60%", "tone": "info"}}
```

### List with cards

At the top of the page is a fixed filter box, and below it is a scrollable list that fills the remaining height, where
each entry is an activatable card. When a card is double-clicked, or focused and Enter is pressed, the plugin receives
`winc/activate`.

```json
[
  {"type": "input", "id": "filter", "placeholder": "Filter", "value": ""},
  {"type": "box", "id": "results", "grow": true, "gap": 8, "children": [
    {"type": "box", "id": "item:1", "style": "card", "selected": true, "activate": true, "gap": 4, "children": [
      {"type": "text", "spans": [{"text": "main.rs", "bold": true}, {"text": "  src/app", "dim": true}]},
      {"type": "text", "muted": true, "text": "Line 12 fn main()"},
      {"type": "box", "direction": "row", "gap": 8, "children": [
        {"type": "button", "id": "open:1", "text": "Open"},
        {"type": "link", "id": "copy:1", "text": "Copy Path"}
      ]}
    ]},
    {"type": "box", "id": "item:2", "style": "card", "activate": true, "gap": 4, "children": [
      {"type": "text", "spans": [{"text": "lib.rs", "bold": true}, {"text": "  src", "dim": true}]},
      {"type": "text", "muted": true, "text": "Line 3 pub mod app"},
      {"type": "box", "direction": "row", "gap": 8, "children": [
        {"type": "button", "id": "open:2", "text": "Open"},
        {"type": "link", "id": "copy:2", "text": "Copy Path"}
      ]}
    ]}
  ]}
]
```

`results` is a column `box` at the top level of the page, so `grow` takes effect, the page no longer scrolls as a whole,
the list scrolls inside its container, and the filter box stays visible. The `selected` of a card draws an accent-colored
border to mark the current entry. Buttons and links inside a card keep their own behavior and do not trigger `activate`.

### Toolbar

A row of compact icon buttons plus a compact dropdown and a progress bar, in a row `box`.

```json
{
  "type": "box",
  "id": "toolbar",
  "direction": "row",
  "gap": 4,
  "children": [
    {"type": "button", "id": "run", "text": "Run", "icon": "winc:run", "compact": true, "primary": true, "tooltip": "Run"},
    {"type": "button", "id": "stop", "text": "Stop", "icon": "winc:stop", "compact": true, "disabled": true, "tooltip": "Stop"},
    {"type": "button", "id": "refresh", "text": "Refresh", "icon": "winc:refresh", "compact": true, "tooltip": "Refresh"},
    {"type": "select", "id": "mode", "compact": true, "icon": "winc:settings", "tooltip": "Mode", "options": ["Debug", "Release"], "value": 0},
    {"type": "progress", "id": "build", "value": 0.4}
  ]
}
```

In a row, buttons and selection boxes keep their own width, and the progress bar gets the remaining width, at least 160
logical pixels. When one row is not enough, the extra nodes wrap to the next row.

### Chart, table and notes

First send the chart with `winc/putImage`, then reference it.

```json
{"jsonrpc": "2.0", "method": "winc/putImage", "params": {"key": "chart-1", "mime": "image/svg+xml", "data": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0ODAgMjQwIj48cmVjdCB4PSIyMCIgeT0iNDAiIHdpZHRoPSI2MCIgaGVpZ2h0PSIxODAiIGZpbGw9ImN1cnJlbnRDb2xvciIvPjwvc3ZnPg=="}}
```

```json
[
  {"type": "heading", "text": "Monthly Statistics"},
  {"type": "svg", "key": "chart-1", "width": 480, "height": 240, "alt": "Bar chart", "hotspots": [
    {"x": 20, "y": 40, "w": 60, "h": 180, "tooltip": "January 120", "id": "bar:1"},
    {"x": 100, "y": 80, "w": 60, "h": 140, "tooltip": "February 90"}
  ]},
  {"type": "table", "caption": "Details", "head": [["Month", {"text": "Count", "align": "right"}]], "body": [
    ["January", {"text": "120", "align": "right"}],
    ["February", {"text": "90", "align": "right"}]
  ]},
  {"type": "markdown", "source": "## Notes\n\n- The data comes from the [statistics page](https://example.com/stats)\n- Click a bar to see that month's details\n"}
]
```

The first hotspot of the chart has an `id`, so clicking it sends `winc/click` with `id: "bar:1"`, and the second has only
a hover tooltip. When the whole page of the second example is rendered with `"width": "wide"`, the table and chart have
more horizontal space, see [Page width](/docs/code-plugins/nodes.md#page-width).
