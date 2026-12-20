---
title: "Discovering Values"
weight: 140
---

A `choice` setting and a `choice` runtime input can have `discover`, which looks for candidate values when the user
opens the menu, for example virtual environments in the project and interpreters on `PATH`. The manifest only
declares where to look. Winc searches on the host where the project lives: on the local machine for a local project,
inside the distribution for a WSL project, and on the remote host for a remote project.

| Field     | Type                                 | Description                                                                         |
| --------- | ------------------------------------ | ----------------------------------------------------------------------------------- |
| `files`   | string array, or object by platform  | File patterns, relative to the project folder, or to the home folder when starting with `~/` |
| `path`    | string array, or object by platform  | Program name patterns, searched in each folder of `PATH`                            |
| `command` | object                               | A command that lists candidate values, see [Listing command](#listing-command)             |
| `browse`  | `"file"` or `"folder"`               | Shows "Browse…" at the end of the menu, to choose a file or folder                  |
| `auto`    | string, or object by platform        | The value substituted when "Auto" is selected, see [The value substituted for Auto](#the-value-substituted-for-auto) |

- `discover` must have at least one of `files`, `path`, `command` and `browse`. A `choice` with `discover` can omit
  `options` and `default`. When `optionLabels` is written, `options` is still required.
- When `discover` is written incorrectly, the entry is invalid and reported, with the problem marked on the field at
  fault. `winc plugin check` reports the same problems.

## Files and program names

- Each item in `files` is separated by `/`, and `\` is also a separator. Each segment can use `*` to match any number
  of characters and `?` to match one character. A segment cannot be empty, `.` or `..`, and cannot contain variables
  or drive letters. When no project is open, patterns are relative to the home folder.
- Each item in `path` is a program name that can use `*` and `?` and cannot contain a path. Only executable files are
  listed.
- A file whose name starts with `.` matches only patterns that start with `.`. Comparison is case-insensitive on
  Windows.
- Both list only files that already exist, run no program and need no permission. Each group has at most 16 items,
  which cannot repeat. At most 1000 results are kept for each expanded segment of a pattern, and any more are not
  examined.
- When written as an object, the keys are `macos`, `linux`, `windows` and `default`. The value is chosen by the
  platform of the host where the project lives, and `default` is used when there is no key for that platform, see
  [Commands](/docs/contributions/commands.md#per-platform-values).
- Found files are ordered by the order of the patterns, with duplicates removed. A value is an absolute path on that
  host. In the menu, a file in the project folder is written relative to the project folder, a file in the home folder
  starts with `~/`, and any other file is written as an absolute path. When the shortened form would match another
  item, the absolute path is written. The current value and the collapsed control on the settings page are displayed
  the same way.

## Listing command

`command` is written like a plugin command. It can have `command`, `args`, `cwd`, `env`, `shell` and `platforms`, and
each of them can vary by platform, see [Commands](/docs/contributions/commands.md). Winc runs it in the background,
and each line of standard output is a candidate value.

```text
/opt/homebrew/bin/python3.12	Python 3.12 (Homebrew)
/usr/bin/python3
```

- A line is written as `value<Tab>display text`, and the display text can be omitted. The menu shows the display text
  and writes the value below it in small type. Empty lines and values that contain control characters or exceed 4096
  characters are skipped. At most 200 characters of the display text are kept.
- The command must be covered by the process permission declared in the manifest, with the same rules as for plugin
  commands, see [Permissions](/docs/manifest/permissions.md#override-rules). When it is not covered, the setting or input is
  invalid and reported. When the plugin is off or its permissions are not approved, the command does not run, and the
  menu shows only the results from files and program names.
- The command can only reference non-secret settings, `${project:root}`, `${plugin:dir}`, `${host:os}` and
  `${host:arch}`. When the menu opens there may be no current file and no input is asked for, so an entry that
  references other variables is invalid and reported.
- At most 256 KiB of output is read, and when it is exceeded only the complete lines within it are kept. The command
  runs for at most 10 seconds and is terminated on timeout, and the lines already output are listed as usual. For WSL
  and remote projects, the command inside the distribution or on the remote host also ends after a timeout or when the
  menu is closed. Standard error is discarded.

## Menu

- Values are looked up only when a menu is opened, whether on the settings page, in the input dialog or in a plugin
  dialog. When a command runs, the saved value is used directly and no lookup happens.
- The menu opens immediately and lists "Auto", the items in `options` and the current value, with a line below that
  reads "Searching…". When the search finishes, the items found are added. On macOS this kind of menu is also drawn
  inside the window so that it can be updated.
- "Auto" is always the first item and is saved as empty text. When `auto` is written, it is shown as "Auto (python3)".
  `options` are listed before the items found. The same value is listed only once, and at most 200 found values are
  listed.
- A current value that is not in the list is still listed, and it is marked "Not Found" if it is still not found when
  the search ends.
- When no item is found, "Not Found" is shown.
- When `browse` is written, "Browse…" appears at the end. It opens the system file chooser, starting from the folder
  of the current value or the home folder, and the absolute path you select becomes the value. When this value
  exists, it is listed above the items found and marked "Custom". When the project is in a WSL distribution or on a
  remote host, "Browse…" is not shown, because a path chosen in the local file chooser does not exist there. Choose
  from the items found instead.
- Closing the menu cancels the search, and a listing command that is still running is terminated.
- The values of runtime inputs are remembered per project, like other inputs, see
  [Runtime Inputs](/docs/contributions/inputs.md).

## The value substituted for Auto

`auto` gives the program name or path that is substituted when the value is empty ("Auto").

```jsonc
"discover": { "path": ["python3", "python3.?"], "auto": { "windows": "py", "default": "python3" } }
```

- `auto` is a program name, an absolute path, or a path starting with `~/`. It cannot be empty, cannot contain
  variables or control characters, and has at most 4096 characters.
- When written as an object, the keys are `macos`, `linux`, `windows` and `default`. The value is chosen by the
  platform of the host that runs the command, and `default` is used when there is no key for that platform. The host
  is the same as for `${host:os}`: the local machine for a local project, `linux` for a WSL project, and the remote
  host for a remote project, with `default` used while the platform of the remote host is not yet identified.
  Formatters, fixers, language servers and debug adapters choose by the host they run on. When there is no value to choose, it is the
  same as not writing `auto`.
- When the value is empty, `${setting:<key>}` in plugin commands, formatters, fixers, language servers and debug adapters, and
  `${input:<key>}` in plugin commands, are substituted with `auto`, the same as selecting that value. That is, when it
  stands alone as an item of `args` or as a word on a command line, it is substituted as one argument and is not
  dropped, and when the whole `command` of a command with `"shell": false` is written as a reference, this program is
  started. `~/` works as for `file` settings: it is expanded to the home folder when a plugin command runs locally and
  is passed unchanged in remote projects and WSL.
- "Auto" in the menu, the collapsed control on the settings page, the input dialog and remembered inputs are all
  written as "Auto (python3)", where the parentheses hold the value for the platform of the host where the project
  lives. When `auto` is not written, only "Auto" is shown.
- The saved value is still empty text. When updating a plugin changes `auto`, or when the project moves to a host on
  another platform, the substituted value changes accordingly.
- When an item in `requires` that references this setting is empty, `auto` is looked up, so `fallback` can be
  omitted, see [Required Programs](/docs/manifest/requires.md#referencing-settings).

When `auto` is not written, the value of "Auto" is empty text. When it stands alone as an item of `args` or as a word
on a command line, no argument is substituted, see [Variables](/docs/manifest/variables.md#expansion-into-arguments). So forms that
depend on argument position are error-prone.
With `"args": ["run.sh", "${setting:interpreter}", "${file:path}"]`, selecting "Auto" makes the file path the first
argument of `run.sh`, and when the whole `command` of a command with `"shell": false` is written as a reference, there
is no program to start. Write `auto` when this value is used to start a program or as a positional argument.

## Inputs that must be chosen

A runtime input can have both `discover` and `"required": true`. When the search ends with no item found and the value
is empty, the menu shows the same hint as for [Required Programs](/docs/manifest/requires.md), including the program
that was not found, the message and "How to Install…", and the dialog shows the same hint and link below the field.
The hint is taken from an item in the top-level `requires` of the manifest or in the `requires` of any command.

1. When the `default` of the input is `"${setting:<key>}"`, it is the item whose `program` is `${setting:<key>}`.
   When the setting is empty, the hint names the program looked up when it is empty, that is, `fallback` or the
   `auto` of the setting.
2. When there is no such item, it is the item whose `program` matches one of the patterns in `path`. For an item that
   references a setting, the program looked up when the setting is empty is compared.

When neither exists, the hint names the title of the field. This hint does not block running and does not affect
other actions in the dialog. A setting cannot have `required`.

## Example

```jsonc
{
  "id": "acme.pyrun",
  "name": "Python Run",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": ["process"],
  "requires": [
    {
      "program": "${setting:interpreter}",
      "message": "Install Python 3, or choose an interpreter in the plugin settings.",
      "url": "https://www.python.org/downloads/"
    }
  ],
  "contributes": {
    "settings": [
      {
        "key": "interpreter",
        "title": "Python interpreter",
        "type": "choice",
        "discover": {
          "files": {
            "windows": [".venv/Scripts/python.exe", "venv/Scripts/python.exe"],
            "default": [".venv/bin/python", "venv/bin/python", "~/.pyenv/versions/*/bin/python"]
          },
          "path": ["python3", "python3.?", "python3.??"],
          "auto": { "windows": "py", "default": "python3" },
          "browse": "file"
        }
      }
    ],
    "commands": [
      {
        "id": "run",
        "title": "Python: Run File",
        "shell": false,
        "command": "${setting:interpreter}",
        "args": ["-X", "utf8", "${file:path}"],
        "in": "terminal"
      }
    ]
  }
}
```

- When you open the menu for "Python interpreter", Winc lists `.venv` and `venv` in the project (`python.exe` in the
  `Scripts` folder on Windows), each version installed by pyenv, and programs on `PATH` such as `python3` and
  `python3.12`. `path` is not written as `python3*`, to avoid listing `python3-config`, which is also executable.
- When "Auto" is selected, the menu and the collapsed control show "Auto (python3)", or "Auto (py)" on a Windows host.
  At run time `${setting:interpreter}` is substituted with `auto`, so the command starts `python3 -X utf8 <file>`, or
  on Windows starts the Python launcher `py`.
- Before running, Winc looks up the program to start on the host that runs the command, which is the value of `auto`
  when "Auto" is selected, so `requires` does not need `fallback`. When it is not found, the command does not run and
  shows a hint.
- When a specific interpreter is selected, its absolute path is substituted. If that file is deleted later, the lookup
  before running reports that it does not exist, and the menu marks it "Not Found" when opened.
- "Browse…" can select an interpreter outside the list, and the selected path is marked "Custom".
- The program name is a reference as a whole, so the entry must be covered by `"process"`, see
  [Permissions](/docs/manifest/permissions.md#override-rules).
