---
title: "Command Targets"
weight: 80
---

The `command` field of keybindings, menus, buttons and dialog buttons uses the same syntax, which specifies
what runs when it is triggered.

## Syntax

| Form | Target | Example |
| ---- | ---- | ---- |
| `<command identifier>` | A command of this plugin | `build` |
| `<plugin identifier>.<command identifier>` | A command of this plugin or of another enabled plugin | `acme.luatools.build` |
| `<built-in command identifier>` | A built-in command | `toggleComment` |
| `snippet:<plugin identifier>.<snippet name>` | Inserts a snippet | `snippet:acme.lua.func` |
| `dialog:<plugin identifier>.<dialog identifier>` | Opens a dialog | `dialog:acme.lua.setup` |
| `page:<plugin identifier>.<page identifier>` | Opens a page of a code plugin | `page:acme.notes.editor` |
| `main:<plugin identifier>.<action identifier>` | Hands an action to the process of a code plugin | `main:acme.notes.capture` |
| `picker:<plugin identifier>.<source identifier>` | Opens a Quick Open source | `picker:acme.branches.switch` |

## Targets available in each place

| Location | Commands | `snippet:` | `dialog:` | `page:`, `main:` and `picker:` |
| ---- | ---- | ---------- | --------- | ------------------ |
| Keybindings | Available | Available | Available | Available |
| Menus | Available | Only for `"editor"` and `"selection"` | Available | Available |
| Buttons | Available | Available | Available | Available |
| Dialog buttons | Available | Not available | Not available | Not available |

## Commands

- A name without `.` that equals a command identifier of this plugin points to that command, even when a
  built-in command with the same name exists. Otherwise it points to the built-in command.
- Such a name shadows the built-in command of the same name, and the manifest check reports it as a warning.
  To point to the built-in command, change the identifier of the plugin's command to one that does not share
  a name with a built-in command, for example change `format` to `format-file`.
- Built-in command identifiers are the command name in camel case with a lowercase first letter, for example
  `quickOpen` and `toggleComment`. Common identifiers are in
  [Identifier Reference](/docs/reference/identifiers.md#common-built-in-command-identifiers).
- When you bind a built-in command, the entry takes effect only where that command is available.
- When the plugin command it points to is unavailable, menu items and buttons are not shown and keybindings
  do nothing.

## Snippets

- A snippet name is a key in a snippet file, see [Snippets](/docs/contributions/snippets.md).
- A keybinding can also skip the snippet file and give the body directly in the `snippet` field, see
  [Keybindings](/docs/contributions/keybindings.md).
- When text is selected, the snippet receives it as `TM_SELECTED_TEXT`, which can be used to wrap the
  selection.

## Dialogs

`dialog:<plugin identifier>.<dialog identifier>` opens that dialog when triggered, see
[Dialogs](/docs/contributions/dialogs.md).

## Quick Open sources

`picker:` opens Quick Open with a source that this plugin declares in `contributes.pickerProviders`, and closes it when it already shows
that source. It can only point to the plugin itself, needs no `main`, and is invalid and reported when the source is not declared. See
[Quick Open Sources](/docs/contributions/quick-open.md).

## Pages and actions

`page:` and `main:` can only point to the plugin itself, and the plugin must have a valid `main`.

- `page:` opens a page that this plugin declares in `contributes.pages`. If the page is not declared, the
  entry is invalid and is reported.
- When `main:` is triggered, Winc sends a `winc/action` notification to the plugin process, carrying the
  source and the object of the trigger. The action identifier does not need to be declared beforehand.
- The dot in an identifier splits at the last one. For `main:acme.notes.capture`, the plugin is `acme.notes`
  and the action is `capture`.

For details see [Code Plugin Manifest](/docs/code-plugins/manifest.md#action-targets).

## Manifest check

Live checking in the editor and `winc plugin check` verify every `command`.

- A name that starts with this plugin's identifier followed by `.` must be a command of this plugin.
- A `dialog:` that references this plugin must be a dialog of this plugin.
- A name without `.` must be a command of this plugin or a built-in command.
- Commands and snippets that point to other plugins are not checked.

A mismatch is reported as an error. An entry whose target does not exist at run time is discarded.
