---
title: "Dialogs"
weight: 160
---

Each entry in `dialogs` declares a centered modal dialog. A dialog gathers some of a plugin's settings and runtime
inputs in one place and offers buttons that run commands, so users can adjust the plugin's values and then run a
command with one click. Buttons, menus, keybindings and the command palette can all open it. Winc draws the dialog
entirely. The plugin only decides which rows and which buttons it shows. Each plugin can have at most 16 dialogs.

| Field         | Type         | Required | Description                                                                |
| ------------- | ------------ | -------- | -------------------------------------------------------------------------- |
| `id`          | string       | Yes      | The dialog identifier within the plugin, with the same rules as a command identifier |
| `title`       | string       | Yes      | The dialog title, also its title in the command palette                    |
| `description` | string       | No       | A one-line description shown below the title                               |
| `fields`      | array        | No       | Rows in display order, see [Field rows](#field-rows), at most 32 rows          |
| `footer`      | object       | No       | Bottom buttons, see [Footer buttons](#footer-buttons)                            |
| `platforms`   | string array | No       | The platforms it applies to, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |

## Field rows

Each item in `fields` is one of the following two forms.

- A string, which is an identifier of a setting in this plugin's `settings` or an input in its `inputs`. Setting
  identifiers and input identifiers never overlap, so each identifier refers to exactly one of them. The same
  identifier cannot appear twice. To add a display condition, write an object `{ "key": "<identifier>", "when": { ... } }`.
  The object cannot contain other fields.
- A button row object. Like other rows, it shows a title and description on the left and a button where the control
  would be on the right. Its fields are as follows.

| Field         | Type   | Required | Description                                                          |
| ------------- | ------ | -------- | -------------------------------------------------------------------- |
| `title`       | string | Yes      | The title on the left                                                |
| `description` | string | No       | A description below the title                                        |
| `label`       | string | Yes      | The text on the button                                               |
| `command`     | string | Yes      | The command to run on click, see [Command targets](#command-targets)        |
| `when`        | object | No       | The condition for showing this row, see [Row display conditions](#row-display-conditions) |

## Row display conditions

A row with `when` is shown only when the condition is met. For the fields of `when`, see
[Conditions](/docs/manifest/when.md). In addition, `values` can be used.

| Field    | Type   | Condition met when                                                                                        |
| -------- | ------ | --------------------------------------------------------------------------------------------------------- |
| `values` | object | Each key is the identifier of a setting or input in the same dialog, and each value is a value or a set of values. The value the row currently shows equals one of them |

- `values` is evaluated against the values being edited in the dialog and updates as soon as a control changes, with
  no need to apply first. The other fields are evaluated when the dialog opens and after settings are applied.
- A hidden row keeps its value. Tab skips hidden rows, hidden rows are not validated, and they do not affect "Apply"
  or the buttons that run commands. When all rows are hidden, the footer buttons are still shown. When the row that
  has focus becomes hidden, focus moves to the first control after it.
- The dialog is invalid when `values` refers to an identifier that is not in this dialog, to a secret setting or
  input, or to a setting or input of type `flags`, or when a value is not one the setting or input can take (the wrong
  type, not in `options`, or out of range).

```jsonc
"fields": [
  "mode",
  { "key": "remoteHost", "when": { "values": { "mode": "remote" } } }
]
```

## Footer buttons

The left end of the footer is always the "Close" button provided by Winc. A plugin cannot remove, rename or replace
it. "Close" discards changes and closes the dialog. Pressing Esc or clicking outside the dialog does the same.

`footer` is `{ "left": <button>, "right": [<button>, ...] }`, and both items can be omitted. A plugin button is one of
the following two forms.

- `{ "title": string, "command": string }` is a button that runs a command, see [Apply and run](#apply-and-run).
- `{ "action": "apply", "title": string }` is the "Apply" button provided by Winc. `title` can be omitted and defaults
  to "Apply".

The rules for footer buttons are as follows.

- `left` holds at most one button, placed right after "Close".
- `right` is a list of buttons arranged from left to right at the right edge, with at most 6 buttons. Omitting `right`
  is the same as `[{ "action": "apply" }]`, and you can write `[]` for no buttons on the right. When `footer` is
  omitted, the left side has "Close" and the right side has "Apply".
- The last button in `right` is the primary button, which Return triggers when focus is not on another button. When
  `right` is empty, there is no primary button.
- The whole footer has at most one `apply`. The dialog is invalid when `action` has any other value, when both
  `action` and `command` are written, when neither is written, or when `left` is written as an array or `null`.

## Command targets

The `command` of a button row or footer button can only run commands. You can write a command identifier of this
plugin, the full identifier of a plugin command, or a built-in command identifier, in the form described in
[Command Targets](/docs/manifest/targets.md). The `snippet:`, `dialog:`, `page:`, `main:` and `picker:` targets cannot be used,
and `${input:...}` cannot appear. When a command does not exist, the dialog is unavailable. The plugin page reports
that the button's command is neither a built-in command nor a command of an enabled plugin, and the problem starts with
`dialogs[<index>]`.

A dialog with nothing usable in either `fields` or `footer` is invalid, that is, `fields` is empty and there is no
button that runs a command. Entries with a wrong or duplicate identifier, an empty `title`, an unknown or duplicate
field identifier, or a button row missing `label` or `command` are invalid, and they are discarded and reported.
Entries over the limit are reported in the same way. Unknown fields are ignored and reported as a problem, and the
entry still loads.

## Opening

- Write `dialog:<plugin id>.<dialog id>` in the `command` of a keybinding, menu or button to open the dialog. When the
  referenced dialog does not exist, the entry is handled as a command that does not exist.
- Each dialog has an entry "\<plugin name>: \<dialog title>" in the command palette. As with commands, you can change its
  keybinding directly from the button on the right of that row, see
  [Keybindings](/docs/contributions/keybindings.md#rebinding-by-users).
- A dialog of a disabled plugin cannot be opened. Opening a dialog does not run a program and needs no permission.

## Display

The dialog shows the following from top to bottom.

1. The title, the plugin name and `description`.
2. "Global Settings", with the subtitle "Applies to all projects.", listing the settings in the order of `fields`. It is
   not shown when there are no settings.
3. "This Project", with the current project name as the subtitle, or "Files outside a project" when no project is open,
   listing the runtime inputs in the order of `fields`. It is not shown when there are no inputs. The two groups are
   drawn separately, as on the plugin settings page.
4. The footer buttons. The left end is "Close", followed by `left`, and `right` is on the right side, where the last
   one is the primary button.

A button row does not belong to either scope. It is shown in the group of the closest identifier before it in
`fields`. A button row placed before all identifiers is shown above the two groups.

- A setting shows the current value of `plugins.settings` in `config.json`, or the default value of the setting when
  there is none. The controls for settings are the same as on the plugin settings page, so a boolean setting is shown
  as a switch and a `flags` setting as a group of checkboxes.
- An input shows the value remembered for the current project, or the default value when there is none. A
  `${setting:...}` default follows the global setting, see [Runtime Inputs](/docs/contributions/inputs.md).
- The validation rules are the same as in the runtime input dialog. While any value is invalid, "Apply" and the buttons
  that run commands are unavailable.
- Tab and Shift+Tab move between controls and buttons, including button rows. When focus is on a button, Return or
  Space triggers it.
- When there are many rows, the field area can scroll.

## Apply and run

- "Apply" validates all values and, when all are valid, saves them and keeps the dialog open.
  - Settings are written to `plugins.settings`, as on the plugin settings page. A setting equal to its default is
    removed from there.
  - Inputs are recorded for the current project under the rules in [Runtime Inputs](/docs/contributions/inputs.md).
    Only values that differ from the default are remembered, and other inputs the project has already remembered stay
    unchanged.
  - When no project is open, inputs are not saved and are used only by commands run from this dialog.
- A button that runs a command (a button row or a footer button) validates all values. When all are valid, it first
  applies them under the rules above, then closes the dialog, then runs the command.
  - A plugin command runs in the usual way, and the permission and approval rules are unchanged. When the command also
    references inputs outside the dialog, the runtime input dialog may still appear. Input values that could not be
    saved take effect for this one run and are used only by commands of the same plugin.
  - A built-in command behaves the same as a menu item.
  - When the command is currently unavailable, the button is shown as unavailable.
- "Close", Esc and clicking outside discard changes.

The dialog closes when the plugin is disabled or removed, or when the dialog no longer exists. When the declaration of
the dialog changes, the dialog is rebuilt from the new declaration and unapplied changes are not kept.

## Minimal example

```jsonc
{
  "id": "acme.studio",
  "name": "Build Studio",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "clang++" }],
  "contributes": {
    "settings": [
      { "key": "compiler", "title": "Compiler", "description": "Executable name", "type": "string", "default": "clang++" },
      { "key": "jobs", "title": "Parallel jobs", "type": "number", "default": 8 },
      { "key": "ccache", "title": "Use ccache", "type": "boolean", "default": true },
      { "key": "profile", "title": "Profile", "type": "choice", "options": ["Debug", "Release", "RelWithDebInfo"], "default": "RelWithDebInfo" }
    ],
    "inputs": [
      { "key": "target", "title": "Target name", "type": "text", "default": "demo" },
      { "key": "level", "title": "Opt level", "type": "number", "default": 2, "min": 0, "max": 3 },
      { "key": "strip", "title": "Strip symbols", "type": "boolean", "default": false }
    ],
    "commands": [
      { "id": "check", "title": "Studio: Check", "command": "clang++", "args": ["--version"], "in": "terminal" },
      { "id": "clean", "title": "Studio: Clean", "command": "clang++", "args": ["--clean"], "in": "terminal" },
      { "id": "test", "title": "Studio: Test", "command": "clang++", "args": ["--test", "${input:target}"], "in": "terminal" },
      { "id": "build", "title": "Studio: Build", "command": "clang++", "args": ["-O${input:level}", "-o", "${input:target}"], "in": "terminal" }
    ],
    "dialogs": [
      {
        "id": "studio",
        "title": "Build Configuration",
        "description": "Manage global toolchain settings and project build options",
        "fields": [
          "compiler",
          "jobs",
          "ccache",
          "profile",
          { "title": "Toolchain check", "description": "Verify compiler availability", "label": "Check", "command": "acme.studio.check" },
          "target",
          "level",
          "strip"
        ],
        "footer": {
          "left": { "title": "Clean", "command": "acme.studio.clean" },
          "right": [
            { "action": "apply" },
            { "title": "Test", "command": "acme.studio.test" },
            { "title": "Build", "command": "acme.studio.build" }
          ]
        }
      }
    ],
    "buttons": [
      { "command": "dialog:acme.studio.studio", "where": "statusBar", "title": "Build Configuration" }
    ]
  }
}
```

Click the button on the status bar to open the dialog. "Toolchain check" comes after the settings and is shown in the
"Global Settings" group. Clicking "Build" first saves the changes, then closes the dialog and runs `Studio: Build`.

![Plugin dialog](/images/g514-dialog.png)
