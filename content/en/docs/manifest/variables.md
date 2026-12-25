---
title: "Variables"
weight: 60
---

The command lines in a manifest can contain variables written as `${...}`. At run time Winc replaces them with
the current file, project, setting or a value the user entered.

## Variable overview

| Variable | Value |
| ---- | -- |
| `${file:path}` | The absolute path of the file that the current document corresponds to |
| `${file:dir}` | The folder that contains the file |
| `${file:name}` | The file name, including the extension |
| `${file:stem}` | The file name without its last extension |
| `${file:line}` | The line number of the primary cursor, starting at 1 |
| `${file:column}` | The column number of the primary cursor, starting at 1 |
| `${file:nearest:<name>}` | The nearest folder that contains the given name, searching upward from the folder of the current file |
| `${files:paths}` | The absolute paths of the items selected in the file tree |
| `${files:names}` | The names of the items selected in the file tree |
| `${selection:text}` | The text of the primary selection in the document the command acts on |
| `${selection:startLine}` | The line number of the start of the primary selection, starting at 1 |
| `${selection:startColumn}` | The column number of the start of the primary selection, starting at 1 |
| `${selection:endLine}` | The line number of the end of the primary selection, starting at 1 |
| `${selection:endColumn}` | The column number of the end of the primary selection, starting at 1 |
| `${project:root}` | The current project folder |
| `${host:os}` | The platform of the host where the command runs, one of `macos`, `linux` or `windows` |
| `${host:arch}` | The processor architecture of the host where the command runs, either `x86_64` or `aarch64` |
| `${plugin:dir}` | The folder of the plugin, used to start scripts that ship with the plugin |
| `${git:repository}` | The root folder of the repository that the Git menu belongs to |
| `${git:commit}` | The full commit hash that the Git menu refers to |
| `${git:branch}` | The branch name that the Git menu refers to |
| `${git:tag}` | The tag name that the Git menu refers to |
| `${git:stash}` | The stash that the Git menu refers to, for example `stash@{0}` |
| `${setting:<key>}` | The current value of a setting of this plugin, see [Settings](/docs/contributions/settings.md) |
| `${input:<key>}` | The value the user entered at run time, see [Runtime Inputs](/docs/contributions/inputs.md) |
| `${picker:query}` | The query in a Quick Open source, see [Quick Open Sources](/docs/contributions/quick-open.md) |
| `${picker:value}`, `${picker:label}`, `${picker:detail}` | The value, label and detail of the item chosen in a Quick Open source |

## Where variables can be used

| Location | Available variables |
| ---- | ---------- |
| `command`, `args`, `cwd` and `env` of a plugin command | All variables except `${picker:...}`, with extra limits on a few, see the sections below |
| `command` and `accept` of a Quick Open source | See [Quick Open Sources](/docs/contributions/quick-open.md) |
| `command` and `args` of a language server or debug adapter, `command` of a formatter or fixer | Only `${setting:<key>}` |
| `program` of `requires` | Only the form where the whole value is `${setting:<key>}`, see [Required Programs](/docs/manifest/requires.md#referencing-settings) |
| An item of `when.gitHosts` | Only the form where the whole value is `${setting:<key>}`, see [Conditions](/docs/manifest/when.md) |
| `command` and `args` of a process permission | Only `${plugin:dir}`, see [Permissions](/docs/manifest/permissions.md#scripts-that-ship-with-the-plugin) |

- The command lines of formatters and fixers use their own placeholders, such as `{file}`.
  When `${file:...}`, `${files:...}`, `${project:...}`, `${selection:...}`, `${host:...}`, `${plugin:...}` or
  `${input:...}` appears in the command line of a language server, debug adapter, formatter or fixer, the entry is discarded and reported, and the description lists the forms that
  are available there. `${file:path}` in the command line of a formatter or fixer is an exception and is the
  same as `{file}`.
- When the name after `file:`, `files:`, `project:`, `selection:`, `host:`, `plugin:`, `git:` or `picker:` is not in the
  table above, the entry is discarded and reported. The same holds when it references a setting that is not
  declared.
- Other forms of `${...}`, such as `${HOME}`, are not substituted and are left to the shell. When a `command`
  also references variables, you cannot write `${HOME}` and can write `$HOME` instead, see
  [Commands](/docs/contributions/commands.md#execution).

## Substitution rules

| Location | Rule |
| ---- | ---- |
| `command` of a plugin command | Quoted by the rules of the shell in use, and the value is one whole argument |
| `command` of a language server, debug adapter, formatter or fixer | Quoted by the command splitting rules of Winc, and the value is one whole argument |
| Values of `args`, `cwd` and `env` | Substituted as they are |

- Values of strings and `choice` are substituted as text, booleans are substituted as `true` or `false`, and
  numbers are substituted in their decimal form. A few references expand into zero or more arguments, see
  [Expansion into arguments](#expansion-into-arguments).
- Paths take the form of the host where the command runs. In a remote project they are paths on the remote
  host.
- Approval records the declaration before substitution, so running the same command on a different file does
  not ask again.
- By default the current document is not saved before the command runs, so the command reads the contents of
  the file on disk. Use `save` when the latest contents are needed, see
  [Commands](/docs/contributions/commands.md#saving-before-running).
- The value of a variable must be valid UTF-8 text.

A few shells cannot pass certain values safely. In that case the command does not run and a notice is shown.
Commands that Winc starts directly do not have these limits.

| Terminal shell | Content that cannot be passed |
| ---------- | -------------- |
| `cmd.exe` | Values that contain `"`, `%`, `!` or a line break. The `command` that references a variable cannot contain `'`, `%`, `!` or `^` either |
| PowerShell | Values that contain `"`, values that contain whitespace and end with `\`, and empty values in `args` |
| Nushell | For a variable written inside single quotes, the value cannot contain a single quote |

## Variables and command availability

When a variable that a command references has no value at the moment, the command does not appear in the
command palette, its keybindings do not work, and the menu items, buttons and dialog buttons that reference it
are treated as if the command were unavailable.

| Referenced variable | Requirement |
| ---------- | ---- |
| `${file:...}` | The current document corresponds to a file on the host where the command runs |
| `${file:line}`, `${file:column}` and the line and column numbers of the selection | The file is open in the editor, and no selection is required |
| `${selection:text}` | The document the command acts on is open in the editor, has a non-empty selection, and the selected text is at most 64 KiB |
| `${project:root}` | A project is open |
| `${host:os}`, `${host:arch}` | The platform and architecture of the host are identified, and the architecture is one of the two in the table above |
| `${plugin:dir}` | The command runs on this machine, see [Plugin folder](#plugin-folder) |
| `${git:...}` | The command runs from a Git menu that provides the value, see [Git variables](#git-variables) |

When a command runs from a context menu, `${file:...}` describes the file, folder or tab that was clicked, and
the cursor and selection are those of that document. When it runs on a folder or on several files, there is no
selection, see [Menus](/docs/contributions/menus.md#the-clicked-object).

## Files and projects

- When `cwd` begins with `${file:dir}`, `${project:root}`, `${plugin:dir}` or `${file:nearest:<name>}`, that
  folder is the starting point, and the rest must still follow the
  [path rules](/docs/start/layout.md#path-rules).
- The name in `${file:nearest:<name>}` is a single file name or folder name and cannot contain `/` or `\`. The
  rest must follow the path rules, for example `${file:nearest:Cargo.toml}`, `${file:nearest:package.json}` and
  `${file:nearest:.git}`.
- The search starts at the folder of the current file and goes up one level at a time. It stops at the project
  folder when the current file is inside the project folder, and otherwise at the root of the file system. In a
  remote project the search runs on the remote host and asks all levels in one request. The search runs in the
  background at run time and does not block the interface. When nothing is found, the command does not run and
  a notice reads "The command is unavailable because no folder above the current file contains “\<name>”."
- `${files:paths}` and `${files:names}` can appear in `args` only as an item of their own, and they expand into
  one argument for each target. In `command` they expand into items quoted by the shell rules and separated by
  spaces. They cannot be used in `cwd`, `env` or `output.path`. When the command runs from the command palette,
  a keybinding, a tab or the editor area, the only target is the current file, and the command likewise
  requires the current document to correspond to a file.
- `${host:os}` and `${host:arch}` determine the host by the
  [host determination rules](/docs/manifest/platforms.md#how-the-host-is-determined).

## Cursor and selection

Line and column numbers both start at 1. The column number counts characters (Unicode scalar values) from the
start of the line, not bytes or UTF-16 units, and matches the column number shown in the status bar. When no
text is selected, the start and end of the selection are both the cursor.

The following command hands the cursor position to an external tool.

```jsonc
{
  "id": "blame-line",
  "title": "Blame Current Line",
  "shell": false,
  "command": "git",
  "args": ["blame", "-L", "${file:line},${file:line}", "--", "${file:path}"],
  "cwd": "${file:dir}",
  "in": "background",
  "output": "notify"
}
```

## Plugin folder

`${plugin:dir}` is the path of the plugin folder on this machine and is used to reference scripts that ship
with the plugin.

- It can be used only in `command`, `args` and `cwd`. When it is written in `env` or `output.path`, the entry
  is discarded and reported.
- A command that references it runs only on this machine. The command is unavailable when the plugin folder is
  not on this machine, when the base folder of the command is in a WSL distribution or on a remote host, or
  when the terminal shell is `wsl.exe`.
- `${file:nearest:...}` and `${plugin:dir}` cannot be used in the default value of an input.
- The permissions needed to start scripts that ship with the plugin are described in
  [Permissions](/docs/manifest/permissions.md#scripts-that-ship-with-the-plugin).

## Git variables

`${git:...}` has a value only when the command runs from a menu in the Git view. The `where` of these menus is
described in [Menus](/docs/contributions/menus.md#git-menus).

| Variable | Menus that provide a value |
| ---- | ---------- |
| `${git:repository}` | All Git menus |
| `${git:commit}` | Menus of a commit, and menus of a changed file that belongs to a commit |
| `${git:branch}` | Menus of a branch. The name of a remote branch includes the remote name, for example `origin/main` |
| `${git:tag}` | Menus of a tag |
| `${git:stash}` | Menus of a stash |

- A command is available only when every Git variable it references has a value. When it runs from the command
  palette, a keybinding, a button or another menu, these variables have no value and the command is
  unavailable. The plugin settings page gives the reason as "Only runs from a Git menu that has its Git
  values".
- A command that runs from a Git menu uses the host where the repository is. When the project folder and the
  repository are on the same host, the base folder is the project folder, and otherwise it is the root of the
  repository.
- `${git:repository}` expands into an absolute path and can be written only at the beginning of
  `output.path`.

## Referencing settings

`${setting:<key>}` references the current value of a setting that this plugin declares, and `${input:<key>}`
references the value of a runtime input. The substitution rules are the same.

- A secret setting can be referenced only in the `env` of a plugin command, see
  [Settings](/docs/contributions/settings.md#secret-settings).
- When a program name contains a reference, the entry must be covered by `"process"`, see
  [Permissions](/docs/manifest/permissions.md#override-rules). Plugin files that begin with `${plugin:dir}/` are
  excepted.

### Expansion into arguments

When the following references form an item of `args` on their own, or a single word in a `command` handed to
the shell, they expand into zero or more arguments. In `command` each argument is quoted separately by the
rules of the shell in use, and in `args` each argument is passed as it is.

| Referenced setting or input | Expands into |
| ---------------- | ------ |
| A `boolean` with `flag` | The items of `flag` when the value is `true`, and the items of `offFlag` when it is `false` |
| `flags` | The checked options, in the order of `options` |
| A `choice` whose value is empty text, including "Auto" when it has `discover` and no `auto` | No argument is substituted |

When there is no argument to substitute, this item of `args` and this word of the command line are removed, and
no empty argument is left. When a `choice` with `discover` has `auto`, "Auto" substitutes the value of `auto`
as one argument, see [Discovering Values](/docs/contributions/discover.md#the-value-substituted-for-auto).

```jsonc
{ "key": "optimize", "title": "Optimize", "type": "boolean", "default": true,
  "flag": "-O2", "offFlag": ["-O0", "-g"] }
```

`"args": ["${setting:optimize}", "main.c"]` passes `-O2 main.c` when it is on and `-O0 -g main.c` when it is
off.

```jsonc
{ "key": "warnings", "title": "Warnings", "type": "flags", "default": ["-Wall"],
  "options": ["-Wall", "-Wextra", "-Werror"], "optionLabels": ["All", "Extra", "As errors"] }
```

`"command": "cc ${setting:warnings} main.c"` runs `cc -Wall main.c` when only All is checked, and `cc main.c`
when all are cleared.

```jsonc
{ "key": "std", "title": "Standard", "type": "choice", "default": "",
  "options": ["", "-std=c11", "-std=c17"], "optionLabels": ["Compiler default", "C11", "C17"] }
```

`"args": ["${setting:std}", "main.c"]` passes only `main.c` when Compiler default is selected.

- A boolean setting or input with `flag`, and `flags`, can be referenced only in this way. The entry is
  invalid and reported when they are written in the middle of an item or a word (for example
  `-W${setting:warnings}`), inside quotes, in the `command` with `"shell": false`, in `cwd`, in the value of
  `env`, in `output.path`, in the default value of an input, or in the command of a language server,
  debug adapter, formatter or fixer. A `choice` is still substituted as text in these locations.
- A single word in `command` means a word that is surrounded by spaces, tabs or the start and end of the
  command and is not inside quotes. Only single quotes and double quotes are recognized as quotes.
- The options of `flag`, `offFlag` and `flags` are passed as they are and cannot reference variables. When
  `flag` and `offFlag` are written as arrays, they cannot be empty and have at most 32 items.
- `flags` cannot be used in `when.settings` or in the `when.values` of a dialog row. A boolean setting with
  `flag` is still compared as `true` or `false` in conditions.
- A process permission with arguments compares the beginning of `args` against the original text before
  substitution. A reference that expands into arguments is not equal to any item in a permission, even if the
  expansion yields the same text, so the arguments the permission requires must be written as they are before
  these references. When a `command` handed to the shell begins with such a reference, the expansion may leave
  no arguments and make the next word the program, and the entry must be covered by `"process"`.
