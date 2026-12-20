---
title: "Required Programs"
weight: 40
---

`requires` declares the programs a plugin needs. When the user runs a command, Winc first checks that these
programs exist. If one cannot be found, Winc does not run the command and shows a notice. Winc only checks
that a program or file exists and does not run it.

`requires` can be written at the top level of the manifest, where it applies to the whole plugin, or inside a
command, where it applies only to that command.

## Fields

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `program` | string | Yes | The program name, without a path or arguments, for example `cargo`. It can also be written entirely as `${setting:<key>}`, see [Referencing settings](#referencing-settings) |
| `fallback` | string or object keyed by platform | No | The program name to look up when the referenced setting is empty. It can be used only together with a `program` that references a setting |
| `message` | string | No | The description shown in the notice and on the plugin page, at most 500 characters. It can be written as `%key%` and translated by the locale files |
| `url` | string | No | The address of an installation or help page, which must be an `https://` address with a host name |
| `install` | string | No | The identifier, without the plugin identifier, of the command in this plugin that installs the program, see [Install commands](#install-commands) |

- `requires` has at most 16 items, and the same `program` text cannot appear twice in one list.
- The rules for program names are the same as those for program names in
  [process permissions](/docs/manifest/permissions.md#program-names).
- A top-level item that is written incorrectly is ignored and reported as a problem, and the other items take
  effect as usual. The problem is marked on the faulty field. This covers unknown keys, an empty or invalid
  `program`, a `url` that is not `https://`, and a duplicate `program`. `winc plugin check` reports the same
  problems.
- When the `requires` of a command is written incorrectly, the command is invalid and is reported as a
  problem.

## Notice when a program is not found

When a program cannot be found, the command does not run and Winc shows a notice. The message states the plugin
name, the program that was not found and the command that did not run, and below it is the description from
`message`. The buttons in the notice depend on how the item is written.

| Case | Buttons |
| ---- | ---- |
| `url` is written | "How to Install", which opens the address in the browser |
| `install` is written | "Install", which runs the install command. "How to Install" remains when `url` is written |
| The program comes from a setting that has a value | "Open Settings", which opens the plugin settings page and locates the setting. "Install" is not offered |

## Top-level and command lists

The programs a command actually needs are the top-level list of the manifest plus the list of the command
itself. When a command writes the same `program` as the top level, the item of the command replaces the
top-level item, so a command can give a more specific description.

```jsonc
{
  "id": "typecheck",
  "title": "Type Check",
  "command": "mypy",
  "args": ["."],
  "in": "background",
  "output": "notify",
  "requires": [
    {
      "program": "mypy",
      "message": "%requires.mypy%",
      "url": "https://mypy.readthedocs.io/en/stable/getting_started.html"
    }
  ]
}
```

## When programs are looked up

- When the user runs a command. The lookup happens when the command runs from the command palette, a
  keybinding, a menu, a button or a dialog, and it comes before runtime input, confirmation and saving. A
  command that runs on save (`runOnSave`) is likewise looked up first.
- When a formatter, fixer or language server that the plugin provides is about to be used. When the program is
  not found, the item is skipped and does not run. Formatting before a commit also skips the item.
- When the plugin settings page is opened, see [Display on the plugin page](#display-on-the-plugin-page).
- Programs are not looked up when Winc starts, when a project is opened or when plugins are loaded. Commands,
  menu items and buttons are not hidden because a program is not found.

When the user runs a command, formats or fixes manually, or asks for a language server to start, the notice
appears every time. For commands that run automatically on save, formatting and fixing on save, and language
servers that start when a file is opened, the notice appears only once per program per project in the same
window, and it is not repeated on every save.

## Where programs are looked up

The lookup happens on the host where the command runs. For a local project that is this machine, for a WSL
project it is inside the distribution, and for a remote project it is the remote host. Formatters and fixers
are looked up on the host where the file is, and language servers on the host where the server root is. When a
command of a local project runs through the WSL shell, the distribution cannot be determined, so no lookup
happens.

A program name is looked up in the project first and then by `PATH`, in the same way as the lookup tool itself.

- Commands and the plugin page check all the directories listed in the `localBin` of the plugin's language
  servers, debug adapters, formatters and fixers. When the plugin does not write `localBin`, the lookup uses only `PATH`.
- Formatters and fixers check their own `localBin`. When it is not written, they check `node_modules/.bin`,
  `.venv/bin` and `venv/bin`, see
  [Formatters and Fixers](/docs/contributions/formatters.md#programs-in-the-project).
- Language servers check their own `localBin`, see
  [Language Servers](/docs/contributions/language-servers.md#programs-in-the-project).

When the lookup cannot be made, for example because the remote host does not answer, it does not prevent the
command from running.

## Referencing settings

When `program` is written entirely as `${setting:<key>}`, what is looked up is determined by the current value
of that setting. The referenced setting must be of type `file`, or of type `choice` in which every option is a
program name, an absolute path or a path that begins with `~/`. An option can also be empty text. When the item
references any other setting, an undeclared setting, or only a part of the value, the item is invalid.

- When the value of the setting is an absolute path or a path that begins with `~/`, that file must exist.
  `~/` is relative to the home directory of the user on the host where the command runs.
- When the value of the setting is a relative path, it is relative to the project folder on the host where the
  command runs, not to the working directory of Winc itself. When no project is open on that host, commands,
  formatters and fixers are relative to the folder of the current file, and when there is no current file
  either, to the user's home directory. Language servers are relative to the server root.
- A path that begins with `~` followed by a user name, for example `~alice/bin/python3`, cannot be verified and
  does not prevent the command from running.
- When the value of the setting is a program name, it is looked up in the same way as when `program` is written
  as a program name.
- When the setting is empty, `fallback` is looked up. When there is no `fallback`, the `discover.auto` of the
  setting is looked up, which is the same value that is substituted at run time, see
  [Discovering Values](/docs/contributions/discover.md#the-value-substituted-for-auto). When neither exists, the item needs no
  lookup.
- `fallback` can be written as an object keyed by `macos`, `linux`, `windows` and `default`, where every value
  is a program name. The value is chosen by the platform of the host where the lookup happens, and `default` is
  used when there is no key for that platform or when the platform of the host has not been identified yet.
  When there is no value to take, it behaves as if `fallback` were not written, and `discover.auto` is looked
  up. For example, `"fallback": { "windows": "py", "default": "python3" }`.
- The notice and the plugin page state what is actually looked up. That is the value of the setting when it has
  one, and `fallback` or `discover.auto` when it is empty.
- Duplicates are judged by comparing the text of `program`, so two items can reference different settings.

The following plugin makes a script use the Python interpreter from a setting, and uses `python3` from `PATH`
when it is not set. When the setting is a `choice` and `discover.auto` is written, `fallback` is not needed,
see [Discovering Values](/docs/contributions/discover.md#example).

```jsonc
{
  "id": "acme.pyscripts",
  "name": "Python scripts",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": ["process"],
  "requires": [
    {
      "program": "${setting:python}",
      "fallback": "python3",
      "message": "%requires.python%",
      "url": "https://www.python.org/downloads/"
    }
  ],
  "contributes": {
    "settings": [
      { "key": "python", "title": "Python Interpreter", "type": "file", "default": "", "placeholder": "python3" }
    ],
    "commands": [
      {
        "id": "report",
        "title": "Project Report",
        "command": "sh",
        "args": ["${plugin:dir}/report.sh"],
        "env": { "PYTHON": "${setting:python}" },
        "in": "terminal"
      }
    ]
  }
}
```

```jsonc
// locales/zh-CN.json
{
  "requires.python": "插件的脚本需要 Python 3.11 或更高版本。"
}
```

`report.sh` runs the script with `"${PYTHON:-python3}"`. When no interpreter is set, `python3` is looked up in
`PATH` before the command runs. When the setting is `/opt/homebrew/bin/python3.12` and that file does not
exist, the command does not run. The notice reads "Python scripts: /opt/homebrew/bin/python3.12 was not found,
so Project Report did not run", with the description below it and an "Open Settings" button that locates the
"Python Interpreter" setting.

## Install commands

An item of `requires` can have `install`, whose value is the identifier, without the plugin identifier, of the
command in this plugin that installs the program. It is written in the same form as the `id` of a command. It
can be written in the top-level `requires` of the manifest and in the `requires` of a command.

```jsonc
{
  "id": "acme.typecheck",
  "name": "Type check",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "mypy" },
    { "kind": "process", "command": "pipx" }
  ],
  "requires": [
    { "program": "mypy", "install": "install-mypy", "url": "https://mypy.readthedocs.io/en/stable/getting_started.html" }
  ],
  "contributes": {
    "commands": [
      { "id": "install-mypy", "title": "Install mypy", "command": "pipx install mypy", "in": "terminal" },
      { "id": "typecheck", "title": "Type Check", "command": "mypy", "args": ["."], "in": "background" }
    ]
  }
}
```

- "Install" is the same as running this command from the command palette, and permissions, approval, runtime
  input and confirmation proceed as usual. When it is clicked in the settings page, the settings page closes
  first, and a standalone settings window hands the command to the editor window so that the terminal and
  dialogs are visible.
- An install command does not require the program that it installs itself, so it can still run when that
  program cannot be found.
- After the install command ends with exit code 0, Winc refreshes the `PATH` used for program lookup on the
  host where the command ran, and once all windows have refreshed, it looks up the programs on the plugin page
  again. The window that ran the command shows "“\<program>” is now available" in the status bar. When the program still
  cannot be found, it shows "The install command finished, but \<program> still wasn't found. Check that its
  folder is on PATH." and also collapses the "Install" notice for this program. A run that is stopped or fails
  does not trigger a new lookup.
- When the value of `install` is not a valid command identifier, the item is invalid and reported. When the
  command does not exist, the manifest check (`winc plugin check` and the live check in the editor) reports
  "\<key> is …, which is not a command of this plugin", and the notice does not show "Install" and keeps only
  "How to Install".

## Display on the plugin page

The "Required Programs" group of the plugin settings page lists the programs that the plugin and its commands
need, and each program is listed once. Each row states the program name or path and the lookup result, which
is "Searching…", "Found", "Not Found" or "Could Not Check".

- Rows that are not found or could not be checked show a description below. A row that has a `url` carries a
  "How to Install…" link that opens in the browser when clicked. Rows that are found or being searched show no
  description or link.
- A row that has `install` carries "Install" next to "How to Install…", and clicking it runs that command.
- A row that references a setting notes its source. When the setting has a value, it reads "From setting
  "Python Interpreter"", and when the setting is empty and `fallback` is looked up, it reads "Python
  Interpreter: Auto (python3)".

The lookup runs in the background when the plugin settings page is opened and when the plugin settings change,
and it does not affect how the page is displayed. The lookup happens on the host of the current project, or on
this machine when no project is open. It checks the directories listed in the `localBin` of the plugin first
and then looks up `PATH`.
