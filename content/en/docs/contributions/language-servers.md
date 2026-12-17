---
title: "Language Servers"
weight: 50
---

Each entry in `languageServers` assigns a language server to a language. The entry must be covered by a process
permission.

| Field       | Type            | Required | Description                                                                 |
| ----------- | --------------- | -------- | --------------------------------------------------------------------------- |
| `language`  | string          | Yes      | Language identifier                                                         |
| `command`   | string          | Yes      | Command line that starts the server. When `args` is written, it is only the program |
| `args`      | array of string | No       | Arguments passed to the server, each item becoming one argument as is, see [Arguments and environment variables](#arguments-and-environment-variables) |
| `env`       | object          | No       | Environment variables for this server process only, with string keys and values, see [Arguments and environment variables](#arguments-and-environment-variables) |
| `platforms` | array of string | No       | Platforms it applies to, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `localBin`  | array of string | No       | Project folders searched for the program before `PATH`, see [Programs in the project](#programs-in-the-project) |
| `when`      | object          | No       | Decides whether the entry is used based on plugin settings, see [Enabling by setting](#enabling-by-setting) |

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
- A server provided by a plugin is used only when the "Language Server" module is on, and it starts under the
  same rules as a server entered in settings.
- When the user has already set a server command for the language, the user's command is used. See
  [Priority and Conflicts](/docs/usage/priority.md).
- When the manifest has `requires`, those programs are looked up before the server starts. See
  [Required Programs](/docs/manifest/requires.md#when-programs-are-looked-up).
- In the language server settings, the row for the language notes "From \<plugin name>".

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
  between two servers with an option setting. Entries whose conditions are true at the same time are reported as
  duplicates.
- The `when` of formatter and fixer entries follows the same rules.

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
