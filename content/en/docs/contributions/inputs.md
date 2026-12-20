---
title: "Runtime Inputs"
weight: 150
---

Some values can only be given by the user at run time, for example the output file of a compile, include folders or a target name. `inputs` declares these fields,
and before a command that references them runs, Winc shows a dialog asking the user to fill them in. The dialog is drawn entirely by Winc, and the plugin supplies only each field's
type, identifier, title and default value, and cannot specify layout or style. `inputs` is shared by all commands of the plugin, with at most 16 items per plugin.

| Field         | Type       | Required | Description                                                                              |
| ------------- | ---------- | -------- | ---------------------------------------------------------------------------------------- |
| `key`         | string     | Yes      | Input identifier within the plugin, with the same rules as setting identifiers, and cannot be the same as a setting identifier of this plugin |
| `title`       | string     | Yes      | Title shown in the dialog                                                                |
| `description` | string     | No       | Description shown below the title                                                        |
| `type`        | string     | Yes      | See the table below                                                                      |
| `default`     | same as type | No     | Default value, which can also reference a setting of this plugin. `file` and `folder` can also be an array of candidate paths, see [Candidate defaults](#candidate-defaults) |
| `required`    | boolean    | No       | Whether it must be filled in, `true` by default. Valid only for `text`, `file`, `folder`, `saveFile` and `secret`. For a `choice` with `discover`, when it is `true` and no value is found, the required program is reported, see [Discovering Values](/docs/contributions/discover.md#inputs-that-must-be-chosen) |
| `remember`    | boolean    | No       | Whether it can be remembered per project, `true` by default. When `false`, the field is never saved and is asked every time it runs |

| `type`     | Value                | Control in the dialog  | Extra fields                                     |
| ---------- | -------------------- | ---------------------- | ------------------------------------------------ |
| `text`     | string               | Text box               | `placeholder` is the hint shown when blank. For `pattern` and `patternMessage`, see [Settings](/docs/contributions/settings.md#declaration) |
| `number`   | finite number        | Number input           | `min` and `max` are an optional range, and `min` must not be greater than `max`. When `integer` is `true`, only integers are accepted |
| `boolean`  | `true` or `false`    | Checkbox               | `flag` and `offFlag` are the arguments substituted when referenced as a whole argument, see [Variables](/docs/manifest/variables.md#expansion-into-arguments) |
| `choice`   | one item of `options`, for `discover` see [Discovering Values](/docs/contributions/discover.md) | Menu | `options` is required when there is no `discover`, and must be non-empty and without duplicates. `optionLabels` is optional display text, see [Localization](/docs/manifest/localization.md#option-text). `discover` looks up candidate values when the menu opens |
| `flags`    | an array of any items of `options` | One checkbox per option | `options` is required, with the same rules as the `flags` setting, see [Settings](/docs/contributions/settings.md#declaration). `optionLabels` is the same as for `choice` |
| `file`     | path of an existing file | Text box and "Browse" button | `extensions` is optional, a list of lowercase extensions without the leading dot, and can have multiple segments |
| `folder`   | path of an existing folder | Text box and "Browse" button | None                                    |
| `saveFile` | file to be created or overwritten | Text box and "Browse" button | `extensions` as above |
| `secret`   | string               | Text box that masks its content | `placeholder`, `pattern` and `patternMessage` are the same as for `text` |

- The `default` of `text`, `file`, `folder` and `saveFile` can use `${file:...}`, `${project:root}`, `${host:...}` and `${setting:<key>}` from
  [Variables](/docs/manifest/variables.md), expanded when the dialog opens. `${selection:text}` and `${input:...}`
  cannot be used in defaults. When a variable is unavailable at that moment, the field is left blank.
- The `default` of `number`, `boolean`, `choice` and `flags` can be written as the string `"${setting:<key>}"`, and the whole value can only be this single
  reference. The referenced setting must be of the same type: `number` references a `number` setting, `boolean` references a `boolean` setting, `choice`
  references a `choice` or `string` setting, and `flags` references a `flags` setting. When the current value of the setting does not satisfy the field's range or is not in `options`,
  it is treated as having no default.
- The `default` of `flags` can also be written directly as an array of options, and the same option can appear only once.
- When there is no default, `boolean` is unchecked, `choice` is the first item, `choice` with `discover` is the empty text "Auto", `flags`
  checks no item, `text` and path fields are empty, and `number` is empty.
- A `secret` input cannot have a `default`, and `remember` can only be omitted or `false`. The field is empty each time the dialog opens, and the value is never
  saved. When `${input:<key>}` references a secret input, it can only be used in the values of `env`, see [Settings](/docs/contributions/settings.md#secret-settings).
- An entry is invalid, discarded and reported when its `key` is invalid or duplicated, its `title` is missing, its `type` is unknown, its `default` does not match the type, range, `integer` or `pattern`, its `options` are wrong, its `min` is greater than
  `max`, or it contains a field that type does not allow. Entries beyond 16 are also reported. Unknown fields are ignored and reported as problems, and the entry still loads.

## Candidate defaults

The `default` of `file` and `folder` can be written as a string array that lists 1 to 16 candidate paths, and the first one that exists is taken as the default.

```jsonc
"inputs": [
  { "key": "entry", "title": "Entry file", "type": "file", "extensions": ["py"],
    "default": ["main.py", "app.py", "manage.py", "src/*/__main__.py"] }
]
```

- Each candidate path is written the same way as `projectFiles` of `when`, see [Conditions](/docs/manifest/when.md#projectfiles). Paths are relative to the project folder, separated by `/`,
  with at most 8 segments, and each segment can use `*`. They cannot contain variables, cannot start with `~` and cannot be absolute paths.
- The first candidate that has a match is taken in array order. When a `*` in one segment matches several entries, they are tried one by one in byte order of the names, and the first path that meets
  the requirements is taken.
- `file` matches only regular files and must satisfy `extensions`. `folder` matches only directories. Entries whose kind or extension does not match are skipped.
  Symbolic links passed through in the middle segments are treated as directories, and a symbolic link in the last segment is judged by what it points to.
- Candidate paths are checked in the background together with `projectFiles`, share the limit of at most 256 directories listed per check, and are updated when entries in a directory change.
  Opening the dialog and running a command only read the check result and do not access the disk. This also applies to remote projects and WSL projects.
- When no candidate exists, the check has not finished or no project is open, the field has no default. A required field therefore shows the dialog for the user to choose.
- The dialog shows paths relative to the project, and the command receives absolute paths. When the chosen value is the same as the candidate result at that time, it is not saved, and it
  keeps following the candidates afterward.
- A dialog that is already open does not update with check results, and the next time it opens or a command runs, the new result is used.
- When the array is empty, has more than 16 items, or an item is written wrongly, that input is invalid and reported. Inputs of other types cannot be written as arrays.

## References

`${input:<key>}` can only be used in `command`, `args`, the values of `cwd` and `env`, and the `path` of `output` in plugin commands, and the substitution rules are the same as for
`${setting:...}`, see [Variables](/docs/manifest/variables.md#referencing-settings). A boolean is substituted as `true` or `false`, and a number as its
decimal form. A boolean input with `flag`, a `flags` input, and a `choice` input whose value is empty text expand to
zero or more arguments when they stand alone as an item or a word, see [Variables](/docs/manifest/variables.md#expansion-into-arguments).

For example, the input below lets the user choose warning options at run time, checks by default the options that are checked in the global setting `warnings`, and runs
`cc -fsyntax-only -Wall -Wextra <file>` when All and Extra are checked.

```jsonc
"inputs": [
  { "key": "extra", "title": "Extra warnings", "type": "flags", "default": "${setting:warnings}",
    "options": ["-Wall", "-Wextra", "-Werror"], "optionLabels": ["All", "Extra", "As errors"] }
],
"commands": [
  { "id": "check", "title": "C: Check", "in": "terminal", "shell": false, "command": "cc",
    "args": ["-fsyntax-only", "${input:extra}", "${file:path}"] }
]
```

- `file`, `folder` and `saveFile` substitute absolute paths. A relative path the user enters is relative to the project folder, or to the folder of the current file when no project
  is open. The dialog shows and saves paths in the form the user entered, and paths chosen inside the project folder are shown as
  relative paths.
- A path starting with `~/` is relative to this machine's home folder, and a string `default` can also be written this way, for example `"default": "~/"` defaults
  to the home folder. In WSL projects and remote projects, `~/` is not expanded and is treated as an ordinary relative path.
- When an undeclared input is referenced, the command is discarded and reported.
- When `${input:...}` appears in a language server, debug adapter, formatter, fixer, menu, button or keybinding, that entry is discarded and reported.
  In these places no user is present at run time, or the entry is not a command itself.
- When a program name contains an input reference, the entry must be covered by `"process"`, see [Permissions](/docs/manifest/permissions.md#override-rules).

## Running

When a command is run from the command palette, a keybinding, a menu or a button, the process is as follows.

1. Winc collects the inputs the command references, in declaration order. When there are none, it runs as usual.
2. When the current project has already saved inputs for this plugin and no field has `remember` set to `false`, the command runs directly without showing the dialog. Fields with a remembered value
   use the remembered value, and the other fields use the default at that time. When any field's value is invalid or has no usable value, the dialog is shown instead.
3. Otherwise the dialog is shown. Remembered fields are filled with the remembered values, and the other fields with the defaults. When a remembered value is no longer valid, for example the file has been
   deleted, the option is no longer in `options` or the number is out of range, that field is marked with an error and must be filled in again. Items in a remembered `flags` value that are no longer in
   `options` are dropped, and the remaining items are used as usual without showing the dialog because of this.
4. Clicking "Run" validates all fields, saves them if "Remember these values for this project" is checked, and then runs the command. When run from a context menu,
   the command still acts on the clicked object. "Cancel" or Esc runs nothing.

Holding ⌥ (Alt on Windows and Linux) while choosing the command in the command palette, or clicking a menu item or button, always shows the dialog,
even when all values are remembered.

The dialog behaves as follows.

- The title is the command title, and the subtitle is the plugin name. Each field takes one row, with the title on the left and the control on the right, the description shown below the title,
  and validation errors shown below the control. "Run" is unavailable while any field is invalid.
- When a required text or path field is empty, the hint in the input says "Required". When the field has no `placeholder`, the hint is just "Required",
  and when it has one, it reads "\<placeholder> (Required)".
- Above the buttons, "Runs: …" shows the command line with the currently entered values substituted, updated as you type. `${plugin:dir}` is substituted with the plugin folder,
  variables of the current file and project such as `${file:path}` and `${project:root}` are substituted with the values at the time the dialog opened, and variables with no value, selected text and
  variables for multiple files are shown as they are. Secret settings are shown as dots. Empty arguments and arguments containing whitespace or quotes are shown quoted.
- When the command has `cwd` or `env`, "Working directory: …" and "Environment variable: …" are shown on separate lines below the command line, with values substituted by the same rules.
- Tab and Shift+Tab move between fields, Enter runs when all fields are valid, and Esc cancels.
- A `choice` field with `discover` looks up candidate values when the menu opens, see [Discovering Values](/docs/contributions/discover.md). When the value is empty, the control shows
  "Auto", and when `discover.auto` is written it shows "Auto (value)", and `auto` is substituted at run time.
- Each option of a `flags` field has its own checkbox row. While the field has focus, ↑ and ↓ move between options, Space checks or unchecks the focused
  option, and clicking an option also toggles it. In the preview, each checked option becomes one argument.
- "Browse" opens the system file or folder dialog, starting from the folder of the current value or the project folder. In remote projects, only `folder`
  shows "Browse", using Winc's remote folder picker, and `file` and `saveFile` can only be typed as paths directly.
- In remote projects, typing a path checks only the format and extension, and whether the file or folder exists is checked when "Run" is clicked.
- At most 8 fields are shown at the same time, and the field area can scroll when there are more.
- When the plugin is disabled, removed or its contributions change, the dialog closes. The dialog for running a command also closes when the folder it was opened in is closed or replaced by another
  folder.

## Remembered values

Remembered values are saved by Winc in `pluginInputs` of `state.json`, organized by project folder, plugin identifier and input identifier,
and are not written to the user's `config.json`. Single files opened without a project share one set of remembered values. At most 50 projects are kept, and when exceeded, the
least recently used project is discarded. Saved values that no longer match the field type are ignored. The value of `flags` is saved as an array in `options` order,
and "Remembered for This Project" lists the display text of the checked options, or "None" when none is checked.

On save, only fields that differ from their defaults are recorded, and fields equal to their defaults are not saved and keep following the defaults afterward. When a default references a setting,
such fields follow the global setting, so after the plugin setting is changed, the next run uses the new value. Changing a field back to its default and saving removes that project's override
of the field. When all fields equal their defaults, Winc still records that the project has confirmed the inputs, and later runs no longer ask.

Remembered values can be changed or cleared in the following places.

- The "Remembered for This Project" group on the plugin settings page, see [Settings](/docs/contributions/settings.md#display). "Edit…" opens the same dialog, whose primary button is "Save",
  which only saves and does not run. "Clear" deletes all remembered values of that plugin in the current project.
- In the command palette, every enabled plugin that declares inputs has an item "\<plugin name>: Edit Remembered Values", which opens the same save dialog.
- A dialog declared by the plugin, see [Dialogs](/docs/contributions/dialogs.md).
- Running the command while holding ⌥ or Alt.

## Minimal example

```jsonc
{
  "id": "acme.cpp",
  "name": "C++ Tools",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "clang++" }],
  "contributes": {
    "settings": [
      { "key": "defaultJobs", "title": "Parallel jobs", "type": "number", "default": 4 }
    ],
    "inputs": [
      { "key": "output", "title": "Output file", "type": "saveFile", "default": "build/${file:stem}" },
      { "key": "std", "title": "C++ standard", "type": "choice", "options": ["c++17", "c++20", "c++23"], "default": "c++20" },
      { "key": "jobs", "title": "Parallel jobs", "type": "number", "default": "${setting:defaultJobs}", "min": 1, "max": 64 },
      { "key": "message", "title": "Message", "type": "text", "remember": false }
    ],
    "commands": [
      {
        "id": "compile",
        "title": "C++: Compile",
        "command": "clang++",
        "args": ["${file:path}", "-std=${input:std}", "-o", "${input:output}", "-j${input:jobs}"],
        "in": "terminal"
      }
    ]
  }
}
```

Parallel jobs defaults to the value of the global setting `defaultJobs`. When a project changes it to another number and remembers it, that project always uses
the changed value, and other projects still follow the global setting.

Running `C++: Compile` shows the input dialog. In the figure below, Parallel jobs is out of range, an error is shown below the control, and "Run" is unavailable.

![Runtime inputs dialog](/images/g513-inputs-dialog.png)
