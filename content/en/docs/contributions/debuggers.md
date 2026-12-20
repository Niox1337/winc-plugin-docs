---
title: "Debug Adapters"
weight: 55
---

Each entry in `debuggers` provides a debug adapter for a language. Winc talks to it over the Debug Adapter Protocol
(DAP). Requires Winc 0.3.978 or later.

Debugging is an experimental module and is off by default. Adapters provided by plugins are used only after the
"Debugger" module is turned on in "Settings". Winc has four built-in types, `python`, `go`, `node` and `lldb`, and
plugins provide the others.

| Field       | Type            | Required | Description                                                                 |
| ----------- | --------------- | -------- | --------------------------------------------------------------------------- |
| `type`      | string          | Yes      | Debugger type, the value of `type` in a debug configuration, see [Types](#types) |
| `language`  | string          | Yes      | Language identifier                                                         |
| `command`   | string          | Yes      | Command line that starts the adapter. When `args` is written, it is only the program |
| `args`      | array of string | No       | Arguments passed to the adapter, each item becoming one argument as is      |
| `env`       | object          | No       | Environment variables for this adapter process only, with string keys and values |
| `port`      | boolean         | No       | When `true`, Winc connects to the port the adapter listens on. By default standard input and standard output are used, see [Communication](#communication) |
| `arguments` | object          | No       | Default launch arguments, see [Launch arguments](#launch-arguments)         |
| `program`   | string          | No       | The launch argument `program` used to debug the current file without a debug configuration, see [Debugging the current file](#debugging-the-current-file) |
| `platforms` | array of string | No       | Platforms it applies to, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `localBin`  | array of string | No       | Project folders searched for the program before `PATH`, for the syntax see [Formatters and Fixers](/docs/contributions/formatters.md#programs-in-the-project) |
| `when`      | object          | No       | Decides whether the entry is used based on plugin settings. It can contain only `settings`, see [Language Servers](/docs/contributions/language-servers.md#enabling-by-setting) |

`command`, `args` and `env` follow the same rules as for language servers, see
[Arguments and environment variables](/docs/contributions/language-servers.md#arguments-and-environment-variables).

## Permission

The plugin must declare `"process"`. A permission for a single program does not cover entries in `debuggers`, and such
an entry is discarded and reported.

## Behavior

- The adapter runs on the host where the project lives. A local project runs it locally, a WSL project runs it inside
  the corresponding distribution, and a remote project runs it on the remote host.
- The program is looked up in the `PATH` of the user's login shell on that host, so `command` should be a program name
  and not an absolute path on the local machine.
- When an entry writes `localBin`, an adapter found in the project starts directly. Unlike a language server, the user
  is not asked to enable it for that project first.
- The programs in the `requires` of the manifest are not looked up before the adapter starts.

## Types

- A debug configuration selects an adapter by `type`. The built-in types come first and those of plugins after them.
  When a plugin uses the name of a built-in type, the built-in adapter is still the one used, so choose another name.
- A plugin can write one entry per language with the same `type`. When all fields other than `language` and `when` are
  the same, these entries are merged into one adapter. Otherwise they are reported as duplicates.
- For two plugins that provide the same `type`, see
  [Priority and Conflicts](/docs/usage/priority.md#conflicts-between-plugins).

## Communication

By default the adapter reads messages from standard input and writes messages to standard output.

When `port` is `true`, the adapter chooses a port, listens on it and writes the address to standard output, and Winc
then connects to that port.

- The address is at the end of a line, written as `<host>:<port>`, for example
  `DAP server listening at: 127.0.0.1:54321`.
- The host must be an IP address or `localhost`, and the port cannot be 0. Other lines are skipped.
- When no address is written within 30 seconds, the adapter is terminated and debugging fails.
- Winc connects to `127.0.0.1` on the host where the adapter runs, so the adapter must listen on that address.

## Launch arguments

`arguments` gives the default arguments of the launch request, and what they can contain is up to the adapter.
Arguments with the same name in a debug configuration take precedence.

| Variable | Value |
| ---- | ---- |
| `${file}` | Path of the current file |
| `${fileDirname}` | Folder of the current file |
| `${workspaceFolder}` | Folder the debug configuration belongs to |

- The variables can be written in any string value of `arguments`, `program` and a debug configuration, including
  nested objects and arrays. [Manifest variables](/docs/manifest/variables.md) cannot be used in `arguments` and
  `program`.
- When `${file}` or `${fileDirname}` is referenced and no file is open, debugging does not start and a message is
  shown.
- A relative `program` or `cwd` is relative to the folder the debug configuration belongs to. When `cwd` is not
  written, it is that folder.
- When attaching to an existing process (`"request": "attach"`), `arguments` is not used and `cwd` is not filled in.

## Debugging the current file

When an entry writes `program`, the user can open a file of that language and debug it directly, without a debug
configuration. It is usually `"${file}"`, or `"${fileDirname}"` for an adapter that debugs a folder. Without
`program`, the user has to write a debug configuration first.

## Debug configurations

Users write debug configurations in `debug` of the project's `.winc/run.json` and select an adapter by `type`.

```json
{
  "debug": [
    {
      "name": "Run main",
      "type": "acme-ruby",
      "program": "main.rb",
      "args": ["--verbose"]
    }
  ]
}
```

| Field | Description |
| ---- | ---- |
| `name` | The name shown |
| `type` | The debugger type |
| `request` | `launch` starts a program and `attach` attaches to an existing process. The default is `launch` |
| `build` | A command run in the terminal before debugging. Debugging starts only after it succeeds |
| `adapter` | The command that starts the adapter, replacing the `command` of the plugin. When it is written, the `args`, `env` and `localBin` of the plugin are not used |
| Other fields | Passed to the adapter as is |

A debug configuration from a project asks the user to confirm before its first use and after its content changes.

## Adapter commands in user settings

Requires a Winc version later than 0.3.978.

Where an adapter is installed differs from machine to machine, while `.winc/run.json` may be shared with the
repository. Users can set the command of an adapter for their own machine in `debug.adapters` of the user
`config.json` instead, with the debugger type as the key.

```json
{
  "debug": {
    "enabled": true,
    "adapters": {
      "lldb": "/opt/homebrew/opt/llvm/bin/lldb-dap",
      "acme-ruby": "acme-ruby-dap --log-level warn"
    }
  }
}
```

- The command replaces the `command` of the plugin. As with `adapter`, the `args`, `env` and `localBin` of the plugin
  are not used.
- The `adapter` of a debug configuration takes precedence over it.
- It applies only to projects on the local machine. WSL and remote projects keep using the command of the plugin.
- The "Debugger" page of "Settings" lists the built-in types. Commands for the types of plugins are written in
  `config.json`.

## Minimal example

```jsonc
{
  "id": "acme.ruby-debug",
  "name": "Ruby debugger",
  "version": "1.0.0",
  "winc": ">=0.3.978",
  "permissions": ["process"],
  "contributes": {
    "debuggers": [
      {
        "type": "acme-ruby",
        "language": "ruby",
        "command": "acme-ruby-dap",
        "program": "${file}"
      }
    ]
  }
}
```

`acme-ruby-dap` stands for any debug adapter that communicates over standard input and standard output. With the
plugin and the "Debugger" module turned on, open a Ruby file to start debugging it.
