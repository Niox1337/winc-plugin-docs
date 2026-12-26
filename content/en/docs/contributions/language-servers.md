---
title: "Language Servers"
weight: 50
---

Each entry in `languageServers` assigns a language server to a language. The entry must be covered by a process
permission.

| Field       | Type            | Required | Description                                                                 |
| ----------- | --------------- | -------- | --------------------------------------------------------------------------- |
| `language`  | string          | Yes      | Language identifier                                                         |
| `languages` | array of string | No       | Several language identifiers in place of `language`, see [More options](#more-options) |
| `command`   | string          | Yes      | Command line that starts the server. When `args` is written, it is only the program |
| `args`      | array of string | No       | Arguments passed to the server, each item becoming one argument as is, see [Arguments and environment variables](#arguments-and-environment-variables) |
| `env`       | object          | No       | Environment variables for this server process only, with string keys and values, see [Arguments and environment variables](#arguments-and-environment-variables) |
| `platforms` | array of string | No       | Platforms it applies to, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `localBin`  | array of string | No       | Project folders searched for the program before `PATH`, see [Programs in the project](#programs-in-the-project) |
| `when`      | object          | No       | Decides whether the entry is used based on plugin settings, see [Enabling by setting](#enabling-by-setting) |
| Other fields | | No | Selection, default options, project markers, installation and npm packages, see [More options](#more-options) |

## Behavior

- The server communicates over standard input and standard output using the LSP protocol, the same as a command
  entered in "Settings → Language Server".
- The command line does not go through a shell. It is split on whitespace into the program and its arguments. An
  argument that contains whitespace can be wrapped in single or double quotes. Shell syntax such as pipes,
  redirection and variable expansion is not available.
- The server runs on the host where the project lives. A local project runs it locally, a WSL project runs it
  inside the corresponding distribution, and a remote project runs it on the remote host. The program is looked
  up in the `PATH` of the user's login shell on that host, so `command` should be a program name and not an
  absolute path on the local machine.
- A server provided by a plugin is used once the plugin is turned on, and it starts under the same rules as a
  server entered in settings. Versions before 0.4.0 also need the "Language Server" module to be on.
- When the user has already set a server command for the language, the user's command is used. See
  [Priority and Conflicts](/docs/usage/priority.md).
- When the manifest has `requires`, those programs are looked up before the server starts. See
  [Required Programs](/docs/manifest/requires.md#when-programs-are-looked-up).
- In the language server settings, the row for the language notes "From \<plugin name>".
- A plugin can add its own rows to "Settings → Language Servers" by writing `"page": "languageServers"` in a
  setting, see [Settings](/docs/contributions/settings.md#language-servers-page).

## Supported features

Winc only uses features that the server declares when it initializes. Where a server does not declare a feature,
Winc keeps its built-in behavior.

| Feature | LSP request | Notes |
| ------- | ----------- | ----- |
| Completion | `textDocument/completion` | |
| Hover | `textDocument/hover` | |
| Signature help | `textDocument/signatureHelp` | |
| Go to definition, declaration, implementation, type definition | `textDocument/definition` and related | |
| Find references | `textDocument/references` | |
| Highlight the same symbol | `textDocument/documentHighlight` | |
| Document symbols and outline | `textDocument/documentSymbol` | |
| Rename | `textDocument/prepareRename`, `textDocument/rename` | |
| Code actions | `textDocument/codeAction` | |
| Formatting | `textDocument/formatting`, `textDocument/rangeFormatting` | |
| Diagnostics | `textDocument/publishDiagnostics`, `textDocument/diagnostic` | |
| Semantic highlighting | `textDocument/semanticTokens/*` | |
| Inlay hints | `textDocument/inlayHint` | |
| Folding ranges | `textDocument/foldingRange` | Once the server has answered, the fold arrows and fold commands use its ranges. Without an answer Winc uses its own ranges from indentation and headings |
| Linked editing | `textDocument/linkedEditingRange` | Requested when the caret stops inside a linked range such as a tag name. Editing one place changes the others too, and one undo reverts them together. Only with a single caret |

## Arguments and environment variables

`command` can be a command line with arguments, or only a program with the arguments written in `args`.

```jsonc
"languageServers": [
  {
    "language": "python",
    "command": "pylsp",
    "args": ["--log-file", "/tmp/my pylsp.log", ""],
    "env": { "PYLSP_LOG": "1" }
  }
]
```

- When `args` is written, `command` as a whole is the program name or program path and is no longer split on
  whitespace, and each item of `args` becomes one argument. Whitespace, quotes and empty strings in arguments are
  kept as is, and an argument starting with `~/` is not expanded. When `args` is not written, `command` is still
  split under the rules above.
- `args` can reference the plugin's own settings with `${setting:<key>}`, under the same rules as in `command`.
  See [Variables](/docs/manifest/variables.md#referencing-settings). Other variables cannot be used, and the entry is
  discarded and reported.
- The process permission is checked against the program, under the same rules as when `args` is not written.
- Variables in `env` are added to this one server process only and do not affect other servers. A variable name
  cannot be empty and cannot contain `=`. The values of `env` are passed to the process as is, with no variable
  substitution.
- Variables whose names start with `WINC_` are reserved by Winc, case-insensitively. An entry that writes such a
  variable is discarded and reported.
- Variables such as `PATH` and `NODE_OPTIONS`, which change how programs are looked up or make a program load
  other code, can be set only when the plugin declares `"process"`. The full list of these variables is in
  [Permissions](/docs/manifest/permissions.md#override-rules). When the condition is not met, the entry is discarded
  and reported.
- When the user writes a variable with the same name in the setting `lsp.servers.<program name>.env`, the user's
  value is used.

## Programs in the project

By default the server program is looked up only in `PATH`. When an entry writes `localBin`, Winc walks up from
the root directory of the server and checks the listed directories at each level, and looks in `PATH` only if
nothing is found.

```jsonc
"languageServers": [
  { "language": "typescript", "command": "typescript-language-server --stdio", "localBin": ["node_modules/.bin"] }
]
```

- The syntax, the extensions on Windows and the `Scripts` rule are the same as for formatting. See
  [Formatters and Fixers](/docs/contributions/formatters.md#programs-in-the-project). When the program in the command is
  written as a path, it is not looked up in the project.
- The lookup happens on the host where the server runs, and the program found starts with its path on that host.
- A server found in the project comes from the project itself. Even when "Start Language Servers for All
  Projects" is on, it does not start automatically. Winc first asks "Enable “\<server>” for “\<project>”?", and it
  starts automatically only after the user enables it for that project. Whether a server comes from the project
  is decided by the `localBin` lookup: a program counts only if it was found in a listed directory, and a program
  found through `PATH` does not count even if it lies under the project directory.

## Enabling by setting

The `when` of an entry can contain only `settings`. See [Conditions](/docs/manifest/when.md#settings) for the
syntax. The keys are settings of this plugin, and the values are the values that make the condition true. When the
condition is false, the entry is not used, as if the plugin did not provide it. Other keys in `when` are reported
as unknown fields and ignored.

The following example makes the server optional with a boolean setting that the user turns on or off in the
plugin's settings.

```jsonc
"settings": [
  { "key": "languageServer", "title": "Enable zls", "type": "boolean", "default": false }
],
"languageServers": [
  { "language": "zig", "command": "zls", "when": { "settings": { "languageServer": true } } }
]
```

- After a setting changes, the condition is evaluated again with the new value, and the server for the affected
  language stops or switches to the new command accordingly.
- A language can have several entries, and only those whose condition is true take part, for example to choose
  between two servers with an option setting. When several conditions are true at the same time, the entries are
  candidates, see [Several servers for one language](#several-servers-for-one-language).
- The `when` of formatter and fixer entries follows the same rules.

## More options

The fields in this section require Winc 0.4.0 or later. Winc's own language plugins use the same fields.

| Field                   | Type             | Description |
| ----------------------- | ---------------- | ----------- |
| `languages`             | array of string  | The languages the server handles, 1 to 32 different ones. Write either `language` or `languages` |
| `auto`                  | boolean          | Whether the server is used when the user chose no server for the language. The default is `true`. With `false` it is only offered in the server menu of the language |
| `versionArgs`           | array of string  | Arguments that make the program print its version and exit. The settings page uses them to check that the program runs. They must not read standard input or project files. Without them only the presence of the program is checked |
| `settingsSection`       | string           | The key in the settings under which the server reads its own options, for example `basedpyright` |
| `initializationOptions` | object           | Default initialization options, see [Default options](#default-options) |
| `settings`              | object           | Default settings sent to the server, see [Default options](#default-options) |
| `rootMarkers`           | array of object  | Files that mark the root folder of a project, see [Project root](#project-root) |
| `install`               | array of object  | Ways to install the server, see [Installation](#installation) |
| `features`              | array of string  | Requests outside the protocol that the server supports. `switchSourceHeader` is the request `textDocument/switchSourceHeader`, which switches between a source file and its header |
| `tools`                 | array of string  | Formatters and linters that the server provides itself, for example `clang-format`. When one of them is the format command of the language, Winc asks the running server instead of looking for the program |
| `npmPackage`            | object           | The npm package that contains the server, see [Servers from npm packages](#servers-from-npm-packages) |
| `companion`             | object           | Another server that works together with this one, see [Companion servers](#companion-servers) |

### Several servers for one language

A plugin can write several entries for one language. They are candidates in the order of the manifest, and the first one
whose program is installed is used. The user can choose another one in "Settings → Language Server". Entries with
`"auto": false` are never chosen by themselves.

### Default options

`initializationOptions` and `settings` give the default values. Options the user or the project writes in
`lsp.servers.<program name>` override them by name.

A string that is exactly `${project:python}` stands for the Python interpreter of the project. When no interpreter is
found, the member with that value is left out. Other variables cannot be used.

```jsonc
"languageServers": [
  {
    "language": "python",
    "command": "pyright-langserver",
    "args": ["--stdio"],
    "settingsSection": "python",
    "settings": { "python": { "pythonPath": "${project:python}" } }
  }
]
```

### Project root

`rootMarkers` is a list of groups. For each group, Winc looks for the names in `files` from the folder of the file up to
the opened folder or the repository. The first group with a match decides, and one matching name is enough.

| Field   | Type            | Required | Description |
| ------- | --------------- | -------- | ----------- |
| `files` | array of string | Yes      | Names of files or folders, without a path |
| `pick`  | string          | No       | Which folder is used when several levels have a marker |

| Value of `pick`  | Folder used |
| ---------------- | ----------- |
| `outermost`      | The outermost one. This is the default |
| `nearest`        | The one nearest to the file |
| `cargoWorkspace` | The nearest Cargo workspace that does not exclude the package, otherwise the nearest one |

When a language has several entries, the markers of the first entry that has them are used for all of them. Without a
match, the root is the opened folder, the repository or the folder of the file.

### Installation

When no server of the language is found, Winc offers to install one. `install` lists the ways in order of preference, and
the first one whose package manager is present is offered. The command runs in the terminal after the user agrees.

| Field     | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| `via`     | string | Yes      | The program the command needs, for example `npm`, `uv`, `brew` or `winget`. `apt`, `brew`, `winget`, `scoop` and `xcode-select` are used only on their own systems |
| `command` | string | Yes      | The command that installs the server |

The process permissions of the plugin must also cover the install commands. Otherwise the entry is discarded and reported.

```jsonc
"permissions": [
  { "kind": "process", "command": "gopls" },
  { "kind": "process", "command": "go" }
],
"contributes": {
  "languageServers": [
    {
      "language": "go",
      "command": "gopls",
      "rootMarkers": [{ "files": ["go.work"] }, { "files": ["go.mod"], "pick": "nearest" }],
      "install": [{ "via": "go", "command": "go install golang.org/x/tools/gopls@latest" }]
    }
  ]
}
```

### Servers from npm packages

`npmPackage` names the package the server comes from. Winc then checks what is really installed before it chooses the
server.

| Field     | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| `name`    | string | Yes      | Name of the package |
| `loads`   | object | No       | A file of another package that the server loads from the project or from next to its own package. A server that cannot find it is skipped |
| `without` | string | No       | Path of a file that usable versions of the package do not have. Only programs that belong to such a version are used, and `node_modules/.bin` of the project is searched first |

`loads` has these fields, all required. The two texts can be written as `%key%` from the translations of the plugin.

| Field            | Type   | Description |
| ---------------- | ------ | ----------- |
| `package`        | string | Name of the other package |
| `file`           | string | Path of the file in that package |
| `message`        | string | Shown when no server can be used because the file is missing |
| `installMessage` | string | Shown in place of the install action when the project does not have the file. `${command}` stands for the install command |

### Companion servers

Some servers need a second one for the same document. The Vue server, for example, hands its TypeScript questions to a
TypeScript server. `companion` names that server. Both use the same root folder, and the `tsserver/request` notifications
of this server are answered by the companion. An entry with `companion` must also write `npmPackage`.

| Field                   | Type   | Required | Description |
| ----------------------- | ------ | -------- | ----------- |
| `language`              | string | Yes      | Language of the other server |
| `server`                | string | Yes      | Program name of the other server |
| `initializationOptions` | object | Yes      | Initialization options for the other server. A string that is exactly `${server:package}` stands for the folder of this server's npm package |
| `dependency`            | string | No       | Name of an npm package. In a project that depends on it, documents of the other language use the same server with these options |
| `peer`                  | object | No       | Lowest version of an npm package of the project |
| `missing`               | string | Yes      | Shown when the other server is not installed |
| `unusable`              | string | Yes      | Shown when the other server is installed but cannot be used in the project |
| `packageMissing`        | string | Yes      | Shown when the npm package of this server is not found |

`peer` has these fields. Versions are compared by their major and minor numbers.

| Field     | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| `package` | string | Yes      | Name of the package |
| `minimum` | string | Yes      | Lowest version. A version in the `peerDependencies` of the server's own package takes precedence |
| `since`   | string | Yes      | Version of the server's own package from which `minimum` applies |
| `unless`  | string | No       | An initialization option of the other server, written as names joined by dots. The version is not checked when the user sets it |
| `message` | string | Yes      | Shown when the version is too low. `${required}` and `${found}` stand for the versions |

## Minimal example

```jsonc
{
  "id": "acme.zls",
  "name": "Zig language server",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "zls" }],
  "contributes": {
    "languageServers": [{ "language": "zig", "command": "zls" }]
  }
}
```

In "Settings → Language Server", the Zig row notes that it comes from this plugin.

![Plugin entry in the language server settings](/images/g54-language-servers.png)
