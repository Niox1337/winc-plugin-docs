---
title: "Debug Adapters"
weight: 55
---

Each entry in `debuggers` provides a debug adapter for a language. Winc talks to it over the Debug Adapter Protocol
(DAP). Requires Winc 0.3.978 or later.

Debugging is experimental. From Winc 0.4.0 it is available as soon as a plugin that provides an adapter is turned on, and
it needs the "Terminal" module. Earlier versions also need the "Debugger" module in "Settings". Winc's own language
plugins provide the types `python`, `go`, `node` and `lldb`, and Winc offers to install a missing one when debugging
starts. Other plugins provide further types.

| Field       | Type            | Required | Description                                                                 |
| ----------- | --------------- | -------- | --------------------------------------------------------------------------- |
| `type`      | string          | Yes      | Debugger type, the value of `type` in a debug configuration, see [Types](#types) |
| `language`  | string          | Yes      | Language identifier                                                         |
| `languages` | array of string | No       | Several language identifiers in place of `language`, see [More options](#more-options) |
| `command`   | string          | Yes      | Command line that starts the adapter. When `args` is written, it is only the program |
| `args`      | array of string | No       | Arguments passed to the adapter, each item becoming one argument as is      |
| `env`       | object          | No       | Environment variables for this adapter process only, with string keys and values |
| `port`      | boolean         | No       | When `true`, Winc connects to the port the adapter listens on. By default standard input and standard output are used, see [Communication](#communication) |
| `arguments` | object          | No       | Default launch arguments, see [Launch arguments](#launch-arguments)         |
| `program`   | string          | No       | The launch argument `program` used to debug the current file without a debug configuration, see [Debugging the current file](#debugging-the-current-file) |
| Other fields | | No | Several commands, shared arguments, project interpreter and install hint, see [More options](#more-options) |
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

- A debug configuration selects an adapter by `type`. An adapter with the name of a type from Winc's own language plugins
  replaces that adapter, so choose another name unless this is intended. Before Winc 0.4.0 the built-in adapter was used.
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

## More options

The fields in this section require Winc 0.4.0 or later.

| Field                | Type                      | Description |
| -------------------- | ------------------------- | ----------- |
| `languages`          | array of string           | The languages the adapter debugs, 1 to 32 different ones. Write either `language` or `languages` |
| `commands`           | array of string or object | Command lines tried in order, in place of `command`. The first one whose program is found starts the adapter. Can be one list per system, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md). A command is skipped when its first argument is a `.js` file that does not exist. Cannot be combined with `args` |
| `commonArguments`    | object                    | Arguments of both launch and attach requests. `arguments` and the debug configuration override them by name. The variables of [Launch arguments](#launch-arguments) can be used |
| `envFormat`          | string                    | The form in which the adapter expects the argument `env`. `object`, the default, passes names and values as written in the debug configuration. `list` passes an array of `NAME=value` texts |
| `interpreter`        | object                    | An interpreter of the project that runs the adapter, see [Project interpreter](#project-interpreter) |
| `rootMarkers`        | array of string           | Names of files and folders that mark the project folder of a program. The nearest folder above the program that contains one of them is used, up to the opened folder |
| `importPathVariable` | string                    | The environment variable with the folders modules are imported from, for example `PYTHONPATH`. Launch requests append the project folder found by `rootMarkers`, the working directory and the opened folder |
| `nativePrograms`     | boolean                   | Uses this adapter in the debug configurations Winc generates for C, C++ and Rust source files |
| `install`            | string or object          | The command that installs the adapter, or one per system. It is only shown as a hint when the adapter does not start and is never run |

### Project interpreter

Some adapters are modules that belong to the interpreter of the project. `interpreter` makes that interpreter run the
adapter in place of the commands.

| Field         | Type            | Required | Description |
| ------------- | --------------- | -------- | ----------- |
| `language`    | string          | Yes      | Language of the interpreter. The one the user chose for the language comes first |
| `paths`       | array of string | Yes      | Paths relative to a project folder, tried in order in the folder found by `rootMarkers` and then in the opened folder |
| `args`        | array of string | No       | Arguments that make the interpreter start the adapter |
| `installArgs` | array of string | No       | Arguments that make the interpreter install the adapter, shown only in the install hint |

When no interpreter is found, the commands are tried. A command from the settings or the debug configuration takes
precedence.

```jsonc
"debuggers": [
  {
    "type": "acme-python",
    "language": "python",
    "commands": {
      "windows": ["python -m acme_dap"],
      "default": ["python3 -m acme_dap", "python -m acme_dap"]
    },
    "program": "${file}",
    "interpreter": {
      "language": "python",
      "paths": [".venv/bin/python", ".venv/Scripts/python.exe"],
      "args": ["-m", "acme_dap"],
      "installArgs": ["-m", "pip", "install", "acme-dap"]
    },
    "rootMarkers": ["pyproject.toml", ".venv"],
    "importPathVariable": "PYTHONPATH",
    "install": "python3 -m pip install acme-dap"
  }
]
```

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
- The "Debugger" page of "Settings" lists the types of Winc's own language plugins. Commands for other types are written in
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
plugin and the "Terminal" module turned on, open a Ruby file to start debugging it.
