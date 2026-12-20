---
title: "Keybindings"
weight: 100
---

Each entry in `keybindings` binds a key combination to a command target, a snippet or several steps that run in
order.

A keybinding is only an extra entry point. Every feature of a plugin should be usable without a keybinding: make
common operations [buttons](/docs/contributions/buttons.md), put the rest in [menus](/docs/contributions/menus.md),
and the command itself always appears in the command palette. Do not provide a keybinding as the only way to reach a
feature. Users can bind keys to any plugin command separately in settings.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `key` | string | Yes | The key notation |
| `command` | string | One of the three | The command target, see [Command Targets](/docs/manifest/targets.md) |
| `snippet` | string or string array | One of the three | The inline snippet body, an array is joined line by line, for the syntax see [Snippets](/docs/contributions/snippets.md#body-syntax) |
| `steps` | array | One of the three | The steps to run in order, see [Several steps](#several-steps) |
| `language` | string or string array | No | Language identifiers. The binding takes effect only in documents of these languages |
| `platforms` | string array | No | The platforms it applies to, judged by the local platform, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `when` | object | No | The condition for taking effect, see [Conditions](/docs/manifest/when.md) for the fields |

## Key notation

The key notation is the same as for the user setting `keyboard.shortcuts`.

- One stroke is made of modifiers and a key name joined with `+`, for example `cmd+shift+p`.
- A two-stroke chord separates the strokes with one space, for example `ctrl+k ctrl+s`, with at most two strokes.
- The modifiers are `ctrl` (or `control`), `shift`, `alt` (or `option`, `opt`) and `cmd` (or `command`, `meta`, `win`,
  `super`). `cmd` corresponds to the ⌘ key on macOS and to the Win or Super key on other platforms.
- A key name is a single visible character, `f1` to `f12`, `enter`, `tab`, `space`, `escape`, `backspace`, `delete`,
  `up`, `down`, `left`, `right`, `home`, `end`, `pageup`, `pagedown`, or a numeric keypad key from `numpad0` to
  `numpad9`, `numpad_add`, `numpad_subtract`, `numpad_multiply`, `numpad_divide` and `numpad_decimal`. When the key
  name is `+`, write `ctrl++`.
- The notation is case-insensitive.
- The first stroke cannot be a character key, keypad key or `space` with no modifier or only `shift`, for example `a`
  or `shift+1`. These keys are used to type text, so such an entry does not take effect and is reported as a problem.
  The second stroke of a two-stroke chord is not subject to this limit, for example `ctrl+k a`.

## Limiting by language

A keybinding that specifies `language` takes effect only in documents of those languages, and in other documents the
same key keeps its original behavior. `language` applies to all targets, including built-in commands and plugin
commands. A keybinding without `language` takes effect in all documents.

## Conditions for taking effect

`when` is evaluated against the current document and the current project, the same as for buttons. When it is written
incorrectly, the entry is invalid, discarded and reported.

- When the condition is not met, the entry is skipped, as when `language` does not match, and the key goes to the
  following plugin entries, the user keybindings and the default keybindings. When the condition of an entry for a
  two-stroke chord is not met, the first stroke does not start the chord.
- When focus is not in the editor area (the terminal, file tree, settings and so on), `languages`, `extensions` and
  `fileNames` are not met, while `projectFiles`, `settings`, `remote` and `platforms` are judged as usual.
- `when.platforms` is judged by the host that runs the command, while the `platforms` of the entry itself is still
  judged by the local platform.
- When both `language` and `when` are written, both must be met.
- When the bound plugin command has its own `when`, the conditions in both places must be met.

The following entry inserts a piece of text with `cmd+/` in `.txt` documents, and in other documents `cmd+/` still
toggles comments.

```jsonc
"keybindings": [
  { "key": "cmd+/", "snippet": "Note: $0", "when": { "extensions": ["txt"] } }
]
```

## Several steps

`steps` lets one keybinding run several built-in commands and snippets in order in the current document. Requires Winc
0.3.978 or later.

The following example moves the cursor to the end of the line and then inserts a semicolon.

```jsonc
"keybindings": [
  { "key": "ctrl+alt+enter", "steps": [{ "command": "cursorLineEnd" }, { "snippet": ";" }] }
]
```

- The array cannot be empty. Each step is an object with only `command` or only `snippet`, and the whole entry is
  invalid when a step has any other field.
- `command` can only be a built-in command that is available in the editor area or
  `snippet:<plugin id>.<snippet name>`. Plugin commands and dialogs cannot be used.
- `snippet` is written the same way as the `snippet` of an entry.
- The keybinding takes effect only when focus is in the editor area and the current document can be edited. When steps
  reference named snippets that are limited to languages, it takes effect only in the languages all of them apply to.
- When a step cannot run, focus leaves the editor area, another document becomes current or a dialog appears, the
  remaining steps do not run. Steps that have already run are not reverted.
- When any step is invalid, the whole entry is discarded and reported.

## Behavior

- A plugin keybinding that conflicts with a user-defined keybinding does not take effect.
- Plugin keybindings take priority over the default keybindings of Winc.
- When a built-in command is bound, the keybinding takes effect only where that command is available.
- When text is selected, a snippet keybinding passes it as `TM_SELECTED_TEXT`, which can be used for snippets that
  wrap the selected content.
- When the terminal has focus, plugin keybindings follow the same rules as built-in keybindings, and combinations that
  contain `cmd` always take effect. On platforms other than macOS, `ctrl+shift` combinations take effect at the shell
  prompt and are passed to the terminal while a program is running or when the user has set the terminal program to
  take priority.
- Entries with an invalid notation or a target that does not exist are discarded.
- For how identical keys between plugins are handled, see
  [Priority and Conflicts](/docs/usage/priority.md#conflicts-between-plugins).

## Rebinding by users

Users can change plugin keybindings in the "Plugins" group at the bottom of the "Settings → Shortcuts" page, or write
entries by target directly in `keyboard.shortcuts`. The command name is written the same way as the `command` of a
keybinding.

```json
{
  "keyboard": {
    "shortcuts": {
      "acme.tools.build": ["ctrl+alt+b"],
      "snippet:acme.tools.header": ["ctrl+alt+h"],
      "dialog:acme.tools.release": [],
      "acme.tools.lint": []
    }
  }
}
```

- One entry replaces the whole set of keys that the plugin specifies for that target, and an empty array means the
  target has no keybinding. The plugin's original keys then stop working, and pressing them runs the default
  keybinding.
- A key specified by the user is not limited by the `language` and `when` of the plugin entry, but still follows the
  rules of the target itself. A command is judged available by its own `when` and applicable platforms, and a named
  snippet is inserted only in the languages the snippet declares.
- Entries for a plugin that is not installed or not turned on have no effect and are not reported. They stay in the
  configuration file and take effect once the plugin is turned on. When a plugin that is turned on does not provide
  the target that was written, it is reported in that plugin's problems. A command name written incorrectly is
  reported in the settings problems.
- The "Plugins" group lists only plugins that are turned on, ordered by plugin name, and the title of each row is
  "\<plugin name>: \<title>". The rows that can be changed are each command and each dialog of the plugin, and the named
  snippets, pages and actions that a keybinding points to or that the user has written an entry for. Changing,
  conflict handling and "Reset" are the same as for built-in commands.
- In the command palette, a row for a built-in command, a plugin command or a plugin dialog shows a button with a
  keyboard icon on the right when the pointer is over it or it is selected. Its hint is "Edit". Clicking it closes the
  command palette, opens the "Shortcuts" page and starts changing the keybinding of that row directly.
- Under "Settings → Plugins → Installed", the "Shortcuts" of the plugin lists the same rows, with the plugin name
  omitted from the titles, and a row with no key shows "Not set" on the right.
- A key that a plugin specifies for a built-in command, an inline snippet or `steps` is shown as a read-only row marked
  "Assigned by the plugin". To replace such a key, assign that key to another command.
- Switching the keymap scheme and importing the keymap of another editor only change the entries of built-in commands.
  "Reset All" keeps the entries of plugins that are not turned on.

## Minimal example

```jsonc
{
  "id": "acme.keys",
  "name": "Acme keys",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "contributes": {
    "keybindings": [
      { "key": "ctrl+k ctrl+c", "command": "toggleComment" },
      {
        "key": "cmd+k",
        "language": "markdown",
        "snippet": "[${1:text}](${2:link})$0"
      }
    ]
  }
}
```

The second entry inserts a link when you press `cmd+k` in a Markdown document. `text` is selected first, press Tab to
move to `link`, and press Tab again to move to the end. In other languages `cmd+k` is not affected.

After you press `cmd+k` at the end of a Markdown document, the link is inserted and `text` is selected.

![Inserting a Markdown link with a keybinding](/images/g57-markdown-link.png)
