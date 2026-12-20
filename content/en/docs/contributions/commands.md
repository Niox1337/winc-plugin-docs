---
title: "Commands"
weight: 80
---

Each entry of `commands` adds a command that runs a program to the command palette. An entry must be covered by process permissions.

| Field       | Type            | Required | Description                              |
| ----------- | --------------- | -------- | ---------------------------------------- |
| `id`        | string          | Yes      | Command identifier within the plugin, containing only lowercase letters, digits, `-` and `_` |
| `title`     | string          | Yes      | Title shown in the command palette       |
| `command`   | string or object | Yes     | Command line executed by the shell. When `shell` is `false`, the program to start |
| `shell`     | boolean         | No       | When `false`, the program is started directly without a shell. Defaults to `true`, see [Direct launch](#direct-launch) |
| `args`      | string array or object | No | Arguments appended after the command line, each passed to the program as is |
| `cwd`       | string, `null` or object | No | Working directory, relative to the base folder |
| `env`       | object          | No       | Extra environment variables, with string keys and values |
| `in`        | string          | Yes      | How to run, `"terminal"` or `"background"` |
| `platforms` | string array    | No       | Platforms it applies to, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `stdin`     | string          | No       | Text written to standard input, see [Standard input and output](#standard-input-and-output). Values other than the default apply only to background runs |
| `output`    | string or object | No      | Where standard output goes, see [Standard input and output](#standard-input-and-output). Values other than the default apply only to background runs |
| `save`      | string          | No       | What to save before running, see [Saving before running](#saving-before-running) |
| `problemPattern` | string, object or array | No | Recognizes problem locations in the output, see [Problem Patterns](/docs/contributions/problem-patterns.md) |
| `runOnSave` | boolean or object | No     | Runs automatically after a document is saved, see [Running on save](#running-on-save) |
| `confirm`   | string          | No       | Text asking the user to confirm before running, see [Confirming before running](#confirming-before-running) |
| `requires`  | array           | No       | Programs the command needs, see [Required Programs](/docs/manifest/requires.md) |
| `when`      | object          | No       | Conditions under which the command is available, see [Availability conditions](#availability-conditions) |

Except for `id`, `title`, `in`, `shell`, `platforms`, `confirm`, `requires` and `when`, the fields are the same as in the run configuration file `.winc/run.json`.
When `command`, `args`, `cwd` and `env` are written as objects, their values are taken per platform, see [Per-platform values](#per-platform-values). Per-platform values and the names of problem patterns
apply only to plugins. Unknown fields in an entry are ignored and reported as problems, and the entry still loads.

## Identifier and display

The full identifier of a command is `<plugin id>.<command id>`. A command identifier contains no `.`, so everything before the last `.` in the full identifier is the plugin identifier.
The command palette shows the title and the plugin name, and you can search by title, plugin name or full identifier.

Several entries in the same plugin can use the same command identifier, as different forms of the same command. Entries whose platforms do not overlap,
or whose `when` conditions are mutually exclusive, do not conflict. Two entries have mutually exclusive `when` conditions when both write one of the following fields and the values have no overlap.

- The same key in `settings`.
- `extensions`, case-insensitive and compared as whole items, so `php` and `blade.php` count as different values.
- `languages`.
- `fileNames`, case-insensitive when both entries apply to Windows.
- `remote`.
- `platforms` in `when`.

Different fields are not compared with each other. For example, when one entry writes `extensions` and another writes `languages`, they still conflict. On a conflict, the plugin page reports
"This plugin provides … more than once in commands", and only the first entry is used where they overlap. At run time, the first entry whose conditions are met is used.
The command palette, the "Shortcuts" page and user keybindings list only one item per command identifier, and after a setting changes, keybindings, menu items and buttons use the
entry whose conditions are met.

The example below chooses a compiler by setting, and the three entries share the identifier `compile-file`.

```jsonc
"commands": [
  { "id": "compile-file", "title": "%command.compileFile%", "command": "gcc",
    "args": ["-fsyntax-only", "${file:path}"], "in": "background",
    "when": { "extensions": ["c"], "settings": { "cCompiler": "gcc" } } },
  { "id": "compile-file", "title": "%command.compileFile%", "command": "clang",
    "args": ["-fsyntax-only", "${file:path}"], "in": "background",
    "when": { "extensions": ["c"], "settings": { "cCompiler": "clang" } } },
  { "id": "compile-file", "title": "%command.compileFile%", "command": "g++",
    "args": ["-fsyntax-only", "${file:path}"], "in": "background",
    "when": { "extensions": ["cpp"], "settings": { "cxxCompiler": "g++" } } }
]
```

## Execution

- `command` is executed by a shell, and which shell depends on the [run mode](#run-mode). For commands with `"shell": false`, see
  [Direct launch](#direct-launch).
- When `command` references plugin variables (for example `${file:path}` or `${setting:<key>}`), the rest of the command line cannot contain text that different shells read differently, otherwise the value cannot be guaranteed to reach the program as is.
  This covers backslashes, backticks, `#`, newlines and carriage returns, `((`, `[[`, curly quotes, and a `$` that is not followed by a variable name (letters, digits or underscore), such as
  `$(`, `${HOME}` and `$?`. An entry containing such text is discarded and reported. You can rewrite it with `"shell": false` and put the arguments in `args`,
  or put the value in `env` and read it in a script. Command lines and `args` that reference no variables are not subject to this restriction.
- Each item in `args` is quoted according to the rules of the shell in use and appended to the end of the command line, and the argument content reaches the program as is.
  Anything that needs shell expansion belongs in `command`. A reference to a switch, multi-select or empty option that forms an item on its own expands to zero or more arguments,
  see [Variables](/docs/manifest/variables.md#expansion-into-arguments).
- The base folder is the current project folder. When no project is open, it is the folder of the current file, and when there is no current file either, it is the user's home folder.
  `cwd` is relative to the base folder and must follow the [path rules](/docs/start/layout.md#path-rules). When `cwd` is `"."` or `null`, the base folder itself is used.
- Variables in `env` are added on top of Winc's environment variables. A variable name cannot be empty and cannot contain `=`. Variables whose names start with `WINC_` are reserved by Winc,
  case-insensitively, and an entry that writes such a variable is discarded and reported.

### Direct launch

With `"shell": false`, `command` holds only the program to start, the arguments go in `args`, and the command line is not interpreted by a shell.

- `command` is a program name or a program path. A path containing `/` or `\` can contain spaces. A value without a path separator that contains whitespace is treated as having arguments,
  and the entry is discarded and reported. A word starting with `-` or `${` written after the program path is likewise treated as having arguments. A relative program path is relative to
  the working directory of the command. `${files:paths}` and `${files:names}` cannot be used in `command`.
- Each item in `args` becomes one argument of the program. Variables are substituted verbatim, and characters such as `*`, `$` and `|` have no special meaning. A reference that expands to arguments
  becomes one argument per value, see [Variables](/docs/manifest/variables.md#expansion-into-arguments). Such references cannot be used in `command`.
- Local background commands are started directly by Winc, with the same environment as background runs, see [Run mode](#run-mode). Commands run in the terminal and commands in WSL and remote
  projects are still started through the shell in use, but the program and every argument are written as one word according to that shell's rules with no expansion, and the shell configuration
  loaded in the terminal (for example `PATH`) still applies. A program with the same name as a shell builtin (for example `eval` or `cd`) is started through `env`, so
  the program from `PATH` runs. In `cmd.exe`, the program name is always double-quoted, and the program is not looked up in the current folder.
- On Windows, a program without an extension is looked up as `<program name>.exe`, with the same rules as [permissions](/docs/manifest/permissions.md#override-rules), and `.cmd` and `.bat` programs must include the
  extension. If the program name contains control characters, or contains `"`, `%` or `!` when the terminal shell is `cmd.exe`, the command does not run and a message is shown.
- Process permissions are judged by program and arguments, see [Permissions](/docs/manifest/permissions.md#override-rules). When the program name contains a variable, the entry must be covered by `"process"`, except for plugin files starting with `${plugin:dir}/`.
  A reference that expands to arguments does not count as the leading argument of a permission requirement that has arguments.

```jsonc
{
  "id": "check",
  "title": "Cargo Check",
  "shell": false,
  "command": "cargo",
  "args": ["check", "--message-format=short"],
  "in": "background",
  "save": "all",
  "problemPattern": "winc:rustc"
}
```

### Per-platform values

`command`, `args`, `cwd` and `env` can be written as objects keyed by platform, with the keys `macos`, `linux`, `windows` and `default`.
On each platform the command takes the value for that platform, and `default` when there is no key for it. The command below starts `rebar3.cmd` on Windows
and `rebar3` on other platforms.

```jsonc
{
  "id": "compile",
  "title": "Rebar3: Compile",
  "shell": false,
  "command": { "default": "rebar3", "windows": "rebar3.cmd" },
  "args": ["compile"],
  "cwd": "${project:root}",
  "in": "background"
}
```

- When a value of `env` is an object, it is taken per platform, and the value for each platform is a set of environment variables. For a platform that needs no extra variables, write an empty object, for example
  `"env": { "default": {}, "windows": { "PYTHONUTF8": "1" } }`.
- The platforms a command applies to are determined by `platforms`, and all platforms when it is omitted. When an applicable platform has neither its own key nor `default`,
  the entry is discarded and reported. An entry is likewise discarded when a key is none of the four above, and the report lists the keys that are available. A key that would not be used on any applicable
  platform is only reported as a problem.
- An entry with per-platform values is equivalent to several entries split by `platforms` that share the same command identifier. The values for each platform are checked separately by the rules in this section,
  and the problem report states which platform's value is wrong. Process permissions are also judged by the program actually started on each platform, so the example above must declare permissions for both
  `rebar3` and `rebar3.cmd`.

## Run mode

| `in`           | Behavior                                                                                                                             |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `"terminal"`   | Runs in a terminal tab, with the same behavior as a run configuration. The command line is shown above the output, the exit code is shown after the program ends, and the original tab is reused on the next run. When the terminal module is off, it runs in the background instead |
| `"background"` | Runs in the background. On success, the output is handled according to `output`, see [Standard input and output](#standard-input-and-output). On failure, a notification is shown with the message "\<title> failed · \<how it ended>", where how it ended is worded as in the output log, for example "Exited with code 1", followed by the last 3 non-empty lines of output, and "Show Output" in the notification opens the plugin's output log. The run time limit is 1 hour, after which the process is terminated |

- A terminal run uses the user's shell. On macOS and Linux it is `$SHELL` (`/bin/sh` when unset), on Windows it is PowerShell,
  and when the user has specified a terminal shell in settings, that shell is used. The shell starts interactively and loads the user's shell configuration. In fish and
  Nushell, variable values are quoted by that shell's rules.
- A background run does not use the user's shell or the terminal shell setting. On macOS and Linux it is executed by `/bin/sh`, and on Windows by PowerShell.
  The environment variables are the same as for language servers and formatters, taken on macOS and Linux from the user's login shell environment, so `PATH` includes
  programs the user installed. `NO_COLOR=1` is also set in the environment.
- Commands in a WSL project run inside the distribution. The user's login shell sets up the environment first, and then the command line is executed by `/bin/sh`, so the command line
  is written by POSIX shell rules regardless of which login shell is in use. For remote projects, see [Remote projects](#remote-projects).

### Run status and output log

Commands that run in the background register their run status in this window, whether they are run from the command palette, a keybinding, a menu, a button or a dialog, or on save.
Commands run in the terminal are not registered and are not written to the output log.

- Under "Settings → Plugins → Installed", in the "Runs" section of the plugin, the "Background Commands" group lists each running command, and each item has "Stop" on its right, which stops only that run. For the run
  status of buttons and which runs a button stops, see [Buttons](/docs/contributions/buttons.md#running-commands).
- On stop, Winc ends the entire process group started by the command and shows "Stopped “\<title>”.". The output of a stopped run is not handled according to `output`,
  and the diagnostics for problem locations are not updated.
- In WSL projects and remote projects, after a stop or timeout, the command inside the distribution or on the remote host and the processes it started also end. Processes that the command moved to the
  background and detached from the process group are not affected.
- At the start of each run, the plugin's output log gets one line with the start time and the command title. Standard output and standard error read during the run are written
  line by line as they arrive, and at the end a line with the end time and how it ended is written, for example "Exited with code 1" or "Stopped". The values of the plugin's secret settings in the output are
  replaced with dots.
- When several runs of the same plugin are in progress at once, output is written in the order it is read. Before switching to the output of another run, a line
  `"<title>" (continued)` is written first to mark which run the following content belongs to.
- The log of each plugin keeps at most 256 KiB. When it is exceeded, whole lines are deleted from the beginning, and a note is added at the beginning.
- When a line exceeds 16 KiB, only the first 16 KiB are written, "…" is added at the end, and the rest of that line up to the next newline is not written.
- "Show" on the "Output Log" row of the "Background Commands" group, and "Show Output" in a failure notification, open the log in a read-only tab
  titled `"<name>" output`. Once the log is open, failure notifications of this plugin that have "Show Output" are closed. It can be opened as soon as a run starts, and while the tab is open, new output is appended to the end right away. After a plugin is renamed,
  the tab uses the new name the next time output is appended. After a plugin is removed, the tab stays but is no longer updated.
- When a window is closed, background commands still running in it are ended just like "Stop".
- The log is kept only in the current window and is not kept after the window is closed.

## Variables

The values of `command`, `args`, `cwd` and `env` can use variables such as `${file:path}`, `${project:root}`, `${setting:<key>}` and
`${input:<key>}`. For all variables, the substitution rules and how each variable affects the availability of a command, see [Variables](/docs/manifest/variables.md).

- In `command`, the value of a variable is quoted by the rules of the shell in use and becomes one complete argument. In the values of `args`, `cwd` and `env`, it is
  substituted as is.
- When a variable the command references has no value at the moment, the command does not appear in the command palette and its keybindings do nothing. For example, a
  command that references `${file:path}` requires the current document to correspond to a file.
- When run from a context menu, `${file:...}` describes the clicked object, see [Menus](/docs/contributions/menus.md#the-clicked-object).
- For values the user must fill in at run time, use `${input:<key>}`, see [Runtime Inputs](/docs/contributions/inputs.md).

The plugin below exports the current Markdown file to a PDF file with the same name in the same folder.

```jsonc
{
  "id": "acme.mdpdf",
  "name": "Markdown to PDF",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "pandoc" }],
  "contributes": {
    "commands": [
      {
        "id": "export",
        "title": "Export to PDF",
        "command": "pandoc",
        "args": ["${file:path}", "-o", "${file:dir}/${file:stem}.pdf"],
        "cwd": "${file:dir}",
        "in": "background"
      }
    ]
  }
}
```

After the export completes, the generated PDF appears in the file tree and can be opened with Winc's PDF preview.

## Standard input and output

A command that runs in the background can read text from the current document and put its output back into the editor, which suits text processing such as sorting, format conversion and calling `jq`.

Values of `stdin`.

| Value         | Content written to standard input                |
| ------------- | ------------------------------------------------ |
| `"none"`      | Nothing is written, the default                  |
| `"selection"` | The text of the primary selection. The command requires the current editor to have a non-empty selection |
| `"document"`  | The entire text of the current document. The command requires a current document |

The text is written as UTF-8, standard input is closed after writing, and the limit is 16 MiB.

`output` can be written as a string or as an object `{ "to": ..., ... }`, and a string is shorthand for an object containing only `to`.

| `to`                 | Where standard output goes after a successful exit                  | Extra fields                   |
| -------------------- | ------------------------------------------------------------------- | ------------------------------ |
| `"notify"`           | Shows the last 4 KiB of standard output in a notification, the default | `title`, an optional boolean. When `false`, a success notification does not include the command title |
| `"replaceSelection"` | Replaces the primary selection. The command requires a non-empty selection | None                    |
| `"replaceSelectionAndKeep"` | Same as `replaceSelection`, and selects the text written afterwards, keeping the direction of the selection. Requires Winc 0.3.978 or later | None |
| `"insert"`           | Inserts at the primary cursor                                       | None                           |
| `"replaceDocument"`  | Replaces the entire document, keeping the cursor at its original line and column | None              |
| `"newDocument"`      | Creates a new untitled document                                     | `language`, an optional language identifier |
| `"clipboard"`        | Writes to the clipboard and shows a message                         | None                           |
| `"open"`             | Opens a file generated by the command. Files Winc can open are opened in Winc, and other files are handed to the system default program | `path`, required, relative to the base folder |
| `"openFolder"`       | Opens the folder named by the last non-empty line of standard output | None                          |
| `"popup"`            | Shows the last 4 KiB of standard output in a card in the editor area | None                          |

- Output is read as UTF-8 with invalid bytes replaced, the limit is 16 MiB, and the run fails when it is exceeded. Only standard output is used, and standard error appears only in failure notifications and the output log.
- `notify` shows the output with leading and trailing whitespace removed, and the notification message is "\<title> · \<output>". When `title` is `false`, the message is only the output, which suits
  commands whose output already says where it comes from. `title` can only be written together with `notify`, and an entry that writes it on another destination is invalid. The output is not shown when it is empty or when the command has a `problemPattern`, in which case a command run manually from the command palette or elsewhere
  shows a completion message in the status bar, and a command that declares `runOnSave` shows no message.
- `replaceSelection`, `replaceSelectionAndKeep` and `insert` remove a single trailing newline from the output. The first two keep it when the selected text itself ends with a newline.
- `popup` shows the output in the editor area where the command was started, in the same kind of card as the hover documentation of language servers, with plain text content, only the last
  4 KiB, and trailing whitespace removed. The card is attached to the end of the selection, or to the cursor when there is no selection. It suits lookup commands, for example looking up the definition of the selected word.
  - When the output arrives, if the document has been modified, the selection has moved, focus is not in the editor area or the window has no focus, the output is not shown and no message appears. It is likewise not shown
    when the output is empty.
  - While the card is shown, if the document or the selection changes, focus leaves the editor area or the window loses focus, the card is dismissed right away. No new
    hover lookup is started while the card is shown.
  - When the command did not act on the current document, for example when no document is open or it was run on another file from the file tree, the output is shown in the `notify` way,
    with the command title.
  - Like `notify`, a failed run shows a failure notification and no card.
- The four destinations that modify the editor are combined into a single undo step. When the document is modified or closed during the run, the output is not written and a message is shown.
- On a nonzero exit, a timeout or a failure to start, the output is not used and a failure notification is shown as usual.
- The `path` of `open` is relative to the base folder and can use [variables](/docs/manifest/variables.md), including `${input:<key>}`. Variables that expand to absolute paths, such as `${file:dir}`, `${file:path}` and
  `${project:root}`, can only be written at the start, and the expanded path must lie inside the base folder. The part after the base folder must follow the
  [path rules](/docs/start/layout.md#path-rules). A message is shown when the run succeeds but the file does not exist.
- `openFolder` takes the last non-empty line of standard output, removes leading and trailing whitespace, and uses it as the folder path, which suits commands that clone a repository or create a project from a template. The path can be absolute
  or relative to the working directory of the command. After symbolic links are resolved, the folder must already exist and must be the working directory itself or lie inside it. When there is no such line, the path is outside the working directory,
  does not exist or is not a folder, a message is shown and no folder is opened.
- When the current window has no folder open, `openFolder` opens the folder in the current window, and otherwise opens it in a new window and leaves the current window unchanged. When the folder
  is already open in a window, that window is switched to. In WSL projects and remote projects, the output is a path inside the distribution or on the remote host, and the folder is opened on the same
  distribution or host, the same as "Open in New Window" in the file tree.
- A command with `"in": "terminal"` can only use the default `"stdin": "none"` and `"output": "notify"` without `title`, and other values
  can only be used in commands with `"in": "background"`.

The command below formats the selected JSON with `jq` and puts it back in place.

```jsonc
{
  "id": "format-json",
  "title": "Format JSON Selection",
  "command": "jq",
  "args": ["."],
  "in": "background",
  "stdin": "selection",
  "output": "replaceSelection"
}
```

If you add `"output": { "to": "open", "path": "${file:dir}/${file:stem}.pdf" }` to the PDF export command in the [Variables](#variables) section, the PDF opens when the export completes.

## Saving before running

| `save`   | Behavior                                 |
| -------- | ---------------------------------------- |
| `"none"` | Nothing is saved, the default            |
| `"file"` | Saves first when the current document has unsaved changes and corresponds to a file |
| `"all"`  | Same as "Save All"                       |

Untitled documents are not saved. When saving fails or the user cancels, the command does not run. Saving happens first when the command is run from the command palette, a keybinding, a menu, a button or a dialog.

## Confirming before running

A command with `confirm` shows a prompt before running, with the text of `confirm` as the body, the command title below it, and the buttons "Run" and
"Cancel". The command runs only after "Run" is chosen, and nothing happens when "Cancel" is chosen or Esc is pressed.

```jsonc
{
  "id": "deploy",
  "title": "Deploy to Production",
  "command": "./deploy.sh",
  "in": "terminal",
  "save": "all",
  "confirm": "This will deploy the current branch to the production server."
}
```

- `confirm` must be a non-empty string of at most 500 characters, and can be written as `%key%` to be translated by locale files. Otherwise the entry is discarded and reported.
- The order before running is to ask for [runtime inputs](/docs/contributions/inputs.md) first, then confirm, then save according to `save`, and finally run. On cancel, the
  document is not saved, and remembered input values are kept.
- Confirmation happens when the command is run from the command palette, a keybinding, a menu, a button or a dialog. A button in a dialog that runs a command first applies the values in the dialog,
  then confirms, and the applied values are kept on cancel.
- A window has only one confirmation at a time. While a confirmation is waiting for an answer, running a command with `confirm` again does nothing.
- A command with `confirm` cannot run on save. When `runOnSave` is also written, `runOnSave` is ignored and reported, and the command itself is kept.

## Required programs

`requires` lists the programs that must be found before the command runs, written the same way as the top-level `requires` of the manifest. When a program cannot be found, the command does not run and
a message with installation instructions is shown. For the fields, when and where the lookup happens, and the install commands, see [Required Programs](/docs/manifest/requires.md).

## Problem locations

`problemPattern` recognizes problem locations in the output, and can be a pattern object, a pattern name, or an array of at most 4 items.

```jsonc
{
  "id": "check",
  "title": "Cargo Check",
  "shell": false,
  "command": "cargo",
  "args": ["check", "--message-format=short"],
  "in": "background",
  "problemPattern": "winc:rustc"
}
```

For the fields of a pattern object, named patterns and built-in patterns such as `winc:gcc` and `winc:rustc`, see
[Problem Patterns](/docs/contributions/problem-patterns.md).

## Running on save

When `runOnSave` is `true`, the command runs after each successful save of a document, with the just-saved document as the current file. When `false`, it is the same as omitting it,
and nothing runs on save. When written as an object, the fields of the object are the same as `when`, see [Conditions](/docs/manifest/when.md), and the command runs only when the conditions hold for the just-saved document.

- It can only be used in commands with `"in": "background"`, `output` can only be `"notify"` and can carry `title`, it cannot reference `${input:...}` or
  `${selection:text}`, and `stdin` cannot be `"selection"`.
- Save, Save As, Save All and the command's own `save` all trigger it. After formatting on save finishes, it triggers only once. When the command saves the document through its own
  `save`, the same command runs only once for that document.
- The same command runs for the same file only once at a time. If another save happens during a run, one more run is made after it ends, and several saves in between still cause only one more run.
  Stopping the current run also cancels the pending run.
- It takes effect only for plugins that are turned on and approved, and is subject to `platforms` and process permissions. On failure a notification is shown, which does not take focus away.
- When no plugin declares `runOnSave`, saving causes no extra work.

## Availability conditions

`when` restricts the files and projects for which the command is available, for the fields see [Conditions](/docs/manifest/when.md).

- When the conditions do not hold, the command does not appear in the command palette, its keybindings do nothing, and the menu items, buttons and dialog buttons that reference it are treated as having an unavailable command.
- The command palette and keybindings are judged by the current document and the current project, and context menus by the clicked object.
- Several entries with the same command identifier can be distinguished by mutually exclusive `when` conditions, see [Identifier and display](#identifier-and-display).

## Remote projects

When the current project is on a remote host, the command runs on the remote host over SSH, with the remote project folder as the working directory. On POSIX hosts, the remote user's
login shell sets up the environment and then the command line is executed by `/bin/sh`, so the command line is written by POSIX shell rules. Windows hosts use PowerShell.
The programs the command needs must be installed on the remote host.

## When disabled

After a plugin is disabled or removed, its commands are removed from the command palette immediately, queued runs are cancelled with a notification, and processes that are already running are not affected.
When the command declarations or permissions change after a plugin update, queued runs are cancelled the same way. When only setting values change, queued runs still run with the values they had when queued.

## Minimal example

```jsonc
{
  "id": "acme.build",
  "name": "Acme build",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "make" }],
  "contributes": {
    "commands": [
      { "id": "build", "title": "Build", "command": "make", "args": ["all"], "in": "terminal" }
    ]
  }
}
```

Type Build in the command palette, and the command is listed with the plugin name on the right. After you run it, the command runs `make all` in the terminal panel.

![Plugin command in the command palette](/images/g58-palette.png)
