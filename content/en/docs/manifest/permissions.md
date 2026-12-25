---
title: "Permissions"
weight: 30
aliases:
  - "/docs/permissions/"
---

`permissions` lists the permissions a plugin needs. When the user turns the plugin on, they see this list and
decide whether to approve it. Winc loads only the entries that the permissions cover.

## Kinds of permissions

| Form | Meaning | Shown on approval |
| ---- | ---- | ------------ |
| `"process"` | Can start any program | Start programs |
| `{ "kind": "process", "command": "<program name>" }` | Can start only the named program | Start \<program name> |
| `{ "kind": "process", "command": "<program>", "args": [...] }` | Can start only the named program, without a shell, and the arguments must begin with the listed items | Start \<program> \<arguments…> |
| `"file"` or `{ "kind": "file", "scope": "workspace" }` | Read and write files inside the current workspace folder | Read and write files in the workspace folder |
| `{ "kind": "file", "scope": "all" }` | Read and write all accessible files on this machine and on the host of the workspace | Read and write all accessible files locally and on the workspace SSH host |
| `"edit"` | Modify text files in the workspace through the editor | Change files in this workspace |
| `"keys"` | Read the keys typed in a text editor | Read the keys you type in the editor |
| `"commands"` | Run editor commands, type keys into the editor and set its selections | Run editor commands and type keys into the editor |
| `"projects"` | List the recent projects and the projects open in other windows, and open them | See your recent projects and the projects open in other windows, and open them |

- Process permissions apply to every entry that starts an external program: language servers, debug
  adapters, formatters, fixers, commands, the listing commands of options, the commands of Quick Open sources, and the `main` of a code plugin. This page describes
  process permissions.
- `file`, `edit`, `keys`, `commands` and `projects` matter only for code plugins. They limit the requests a code plugin makes through the
  protocol, see [Code Plugin Permissions](/docs/code-plugins/permissions.md).
- `permissions` can list several items at once, and duplicates are merged. A permission that is not recognized
  makes the manifest invalid.
- On approval, `${plugin:dir}` is shown as "\<plugin folder>". Program names and arguments that contain
  whitespace, quotes, `<` or `>` are shown in quotes so that the boundaries between items are clear. The
  manifest is invalid when a permission contains control characters.
- The "Programs It Can Start" row in the "Provides" group of the plugin settings page and the community plugin
  confirmation dialog list only the programs, without "Start", and write `"process"` as "Any program".

## Override rules

An entry that starts a program is covered when any of the following conditions holds.

1. The plugin declares `"process"`.
2. The plugin declares `{ "kind": "process", "command": P }`, and the command line of the entry is a single
   program whose program name is the same as `P`.
3. The plugin declares `{ "kind": "process", "command": P, "args": A }`, the entry is a command with
   `"shell": false`, its program is the same as `P`, and the beginning of its `args` matches `A` item by item.

A debug adapter can be covered only by `"process"`, see
[Debug Adapters](/docs/contributions/debuggers.md#permission).

An entry that is not covered is discarded, and the plugin page states the reason. Examples are that a
permission with arguments covers only commands with `"shell": false`, or that the `args` of a command do not
match the beginning that the permission requires. An entry that applies to several platforms must be covered
under the rules of every platform.

### Program names

The program name is the first word of the command line.

- The program name `P` in a permission can contain only letters, digits and `. _ - +`, and it covers only the
  program of the same name that is looked up in `PATH`.
- When the program name of an entry contains `/` or `\`, or contains `:` on Windows, it is a program path. A
  program name permission does not cover it, even when the last part of the path is the same as `P`. An entry
  that starts a program path must be covered by `"process"`. For programs that ship with the plugin, use the
  form in [Scripts that ship with the plugin](#scripts-that-ship-with-the-plugin) below.
- When the program name itself references a setting value, the entry can be covered only by `"process"`, see
  [Variables](/docs/manifest/variables.md#referencing-settings).
- On Windows, the comparison is case-insensitive, and a program name without an extension is compared as
  `<program name>.exe`. So `zls` covers `zls` and `zls.exe` but not `zls.cmd`, and `prettier.cmd` covers only
  `prettier.cmd`. A suffix made up only of digits is not an extension, so `python3.12` is compared as
  `python3.12.exe`.

### Single program

What counts as a "single program" depends on how the command line is run.

- The command line of a **plugin command** is run by a shell. Only a command line made up of one program and
  ordinary arguments counts as a single program. A command line that contains any of the following does not
  count as a single program and must be covered by `"process"`. These are pipes and command separators (such as
  `|` and `&&`), redirections (`<` and `>`), command substitution and variables (`$`, backticks and `%`),
  wildcards (`*`, `?` and `[`), other special shell characters, and line breaks. Quotes can be used to enclose
  an argument that contains spaces.
- The command lines of **language servers, debug adapters, formatters and fixers** do not go through a shell. Winc splits them
  into arguments. The first argument is the program name, and the other arguments and placeholders such as
  `{file}` are all treated as ordinary arguments.
- A **plugin command with `"shell": false`** uses `command` as the program name, and every item in `args` is
  treated as an ordinary argument, see [Commands](/docs/contributions/commands.md#direct-launch).
- The **listing command of an option**, which is the `command` in `discover`, is judged by the rules for plugin
  commands, including the shell, `"shell": false` and per-platform value rules. When it is not covered, the
  setting or input is invalid and the plugin page states the reason. `files` and `path` only list existing
  files, do not start a program and need no permission. See
  [Discovering Values](/docs/contributions/discover.md).

### Environment variables

When the `env` of a plugin command, language server or debug adapter sets any of the following variables, the entry can be
covered only by `"process"`, because these variables change how programs are looked up or make a program and
the interpreters it starts load other code.

- `PATH`, `PATHEXT`, `ComSpec`, `PSModulePath`, `HOME`, `ZDOTDIR`, `ENV`, `BASH_ENV`, `SHELLOPTS`,
  `BASHOPTS`, `PS4`, `XDG_CONFIG_HOME`, `XDG_CONFIG_DIRS`, `XDG_DATA_DIRS`, `GCONV_PATH`.
- `NODE_OPTIONS`, `NODE_PATH`, `VSCODE_INSPECTOR_OPTIONS`, `PYTHONPATH`, `PYTHONHOME`, `PYTHONSTARTUP`, `PERL5OPT`, `PERL5LIB`,
  `PERLLIB`, `RUBYOPT`, `RUBYLIB`, `LUA_INIT`, `JAVA_TOOL_OPTIONS`, `JDK_JAVA_OPTIONS`, `_JAVA_OPTIONS`.
- Variables that begin with `LD_`, `DYLD_` or `BASH_FUNC_`.

Variable names are compared case-insensitively. After the user revokes `"process"`, commands that set these
variables are likewise no longer covered.

### Programs actually started on Windows

The program that a plugin entry starts on Windows follows the comparison rules above, and a local Windows host
behaves the same as a remote one.

- A program without an extension is looked up only as `<program name>.exe`. Winc does not try extensions such
  as `.cmd` and `.bat` according to `PATHEXT`. A `.cmd` or `.bat` file of the same name that appears earlier in
  `PATH` is not used.
- A program written with an extension, such as `prettier.cmd` or `gradlew.bat`, is looked up only as that file.
- Before a plugin command is handed to the shell, Winc replaces the first word of the command line with the
  file described above. An alias, function or script of the same name in PowerShell does not run in its place.
- The "Not Found" notice in the language server and formatting settings uses the same lookup rule.
- Commands that the user enters in settings are not affected by this rule and are still looked up according to
  `PATHEXT`.

## Scripts that ship with the plugin

A longer command can be written as a script in the plugin folder and referenced with `${plugin:dir}`. A
permission with `args` then allows only the specified interpreter to start that script.

```jsonc
{
  "id": "acme.rust-tests",
  "name": "Rust tests",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "sh", "args": ["${plugin:dir}/scripts/test.sh"] },
    { "kind": "process", "command": "powershell",
      "args": ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "${plugin:dir}/scripts/test.ps1"] }
  ],
  "contributes": {
    "commands": [
      {
        "id": "test-file",
        "title": "Test Current File",
        "shell": false,
        "command": { "default": "sh", "windows": "powershell" },
        "args": {
          "default": ["${plugin:dir}/scripts/test.sh", "${file:path}", "${file:nearest:Cargo.toml}"],
          "windows": ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                      "${plugin:dir}/scripts/test.ps1", "${file:path}", "${file:nearest:Cargo.toml}"]
        },
        "in": "terminal",
        "problemPattern": "winc:rustc"
      }
    ]
  }
}
```

- A permission with `args` covers only commands with `"shell": false`. When `P` is a program name, it is
  compared by the program name rules above. When `P` begins with `${plugin:dir}/`, it must be identical to the
  original text of the `command` of the command. In that case `args` can be omitted, which means the file is
  started directly with any arguments.
- `args` is compared item by item against the original text before variables are substituted. The arguments of
  the command must begin with these items, and other arguments can follow. The example above allows only
  `sh <plugin folder>/scripts/test.sh …`, not `sh -c …` or starting another script.
- A reference that expands into arguments is not equal to any item in a permission, even if the expansion
  yields the same text, see [Variables](/docs/manifest/variables.md#expansion-into-arguments). For example,
  `{ "kind": "process", "command": "git", "args": ["status"] }` covers `"args": ["status", "${setting:format}"]`
  but does not cover `"args": ["${setting:format}", "status"]`.
- A permission can reference only `${plugin:dir}`, and referencing any other variable makes the manifest
  invalid. `${plugin:dir}` can appear in any item of `args`. In `command` it can appear only at the beginning,
  and the part after it must follow the [path rules](/docs/start/layout.md#path-rules).
- A command run by a shell is not covered by a permission with `args`. A single-program permission such as
  `{ "kind": "process", "command": "sh" }` still covers starting `sh` with any arguments, and only declaring a
  permission with `args` restricts `sh` to the scripts that ship with the plugin.
- A script is part of the plugin files and is installed and updated together with the manifest.
  `winc plugin pack` packages the scripts that commands and permissions reference through `${plugin:dir}/` and
  keeps their executable bit, see [Command-Line Tool](/docs/usage/cli.md#pack). A command that references
  `${plugin:dir}` runs only on this machine.
- When the script in the example above runs cargo, adding `--message-format=short` is recommended so that `winc:rustc` can take
  the severity and description of the problem from each line, see
  [Problem Patterns](/docs/contributions/problem-patterns.md#built-in-patterns).

## Minimal example

The following plugin allows only `zls` and `zig` to start.

```jsonc
{
  "id": "acme.zig",
  "name": "Zig tools",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "zls" },
    { "kind": "process", "command": "zig" }
  ],
  "contributes": {
    "languageServers": [{ "language": "zig", "command": "zls" }],
    "formatters": [{ "language": "zig", "command": "zig fmt --stdin" }]
  }
}
```

When you turn on this plugin, the confirmation dialog lists the two permissions one by one.

![Confirmation dialog when turning on acme.zig](/images/g43-consent-permissions.png)

## Declaration principles

- A plugin should declare only the permissions it actually needs. A plugin that contains only themes, file
  types, language definitions or keybindings should not declare a process permission.
- When a permission for a single program is enough, prefer it over `"process"`.
- The plugin description should list the programs the plugin starts and the software the user must install
  beforehand.
- When a non-development plugin is turned on, Winc first asks the user to check a confirmation box once for
  every version, whether or not the plugin declares permissions, see
  [Enabling and Approving](/docs/usage/enable-approve.md#approval).
