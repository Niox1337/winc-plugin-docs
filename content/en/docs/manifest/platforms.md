---
title: "Platforms and Per-Platform Values"
weight: 20
---

A plugin can restrict the platforms that it or one of its entries supports, and it can let the same entry use
different values on different platforms.

## platforms

`platforms` declares the platforms the plugin supports. The value is an array of `"macos"`, `"linux"` and
`"windows"`. If omitted, all three platforms are supported.

Each entry of `languageServers`, `debuggers`, `formatters`, `fixers`, `commands`, `keybindings` and `dialogs` can also have
`platforms`, which restricts the platforms the entry applies to. An entry that omits it inherits the top-level
`platforms`. The platforms listed by an entry must be contained in the top-level list.

- The array cannot be empty and cannot contain duplicate or unrecognized values. If the top-level value is
  wrong, the manifest is invalid. If an entry's value is wrong, only that entry is discarded.
- Entries that do not apply to the current platform are not loaded and are not reported as problems.
  Permission coverage is still checked for every platform an entry lists, see
  [Permissions](/docs/manifest/permissions.md#override-rules).
- Entries whose platforms do not overlap do not conflict, see
  [Priority and Conflicts](/docs/usage/priority.md#conflicts-between-plugins). The same language or the same command
  identifier can therefore be provided separately for each platform.
- Menu items and buttons have no `platforms` field and are resolved by the command they reference. When the
  command does not apply to the current platform, the menu item or button is not shown and is not reported as
  a problem. To show something on specific platforms only, write `platforms` in `when`, see
  [Conditions](/docs/manifest/when.md).
- When the top-level `platforms` does not include the local platform, the plugin list notes "Only supports …".
  The plugin can still be turned on so that it can be used for remote projects.

## How the host is determined

The "current platform" is the platform of the host where the program actually runs, which is not necessarily
the platform Winc runs on.

| Item | Host for language servers, debug adapters, formatters, fixers and commands |
| ---- | ------------------------------------ |
| A local project, or no project open | The local machine |
| A WSL project | Linux, with the same processor architecture as the local machine |
| A remote project | The remote host |

- While the platform of a remote host is not yet identified, only entries that apply to both macOS and Linux
  take effect, and they are updated once the platform is identified.
- The `platforms` of a keybinding entry is always evaluated against the local platform.
- The variables `${host:os}` and `${host:arch}`, `platforms` in `when`, and objects keyed by platform all use
  the same determination.

## Providing different entries per platform

On Windows, `typescript-language-server` is installed by npm as a `.cmd` file, so it must be provided as a
separate entry.

```jsonc
{
  "id": "acme.typescript",
  "name": "TypeScript language server",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "typescript-language-server" },
    { "kind": "process", "command": "typescript-language-server.cmd" }
  ],
  "contributes": {
    "languageServers": [
      {
        "language": "typescript",
        "command": "typescript-language-server --stdio",
        "platforms": ["macos", "linux"]
      },
      {
        "language": "typescript",
        "command": "typescript-language-server.cmd --stdio",
        "platforms": ["windows"]
      }
    ]
  }
}
```

## Per-platform values

The `command`, `args`, `cwd` and `env` of a command can be written as an object keyed by platform, with the
keys `macos`, `linux`, `windows` and `default`. The command takes the value for each platform, or `default`
when there is no key for that platform. The following command starts `rebar3.cmd` on Windows and `rebar3` on
other platforms.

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

- When a value in `env` is an object, it is resolved per platform. The value for each platform is a set of
  environment variables, and the value for one platform replaces `default` entirely. A platform that needs no
  extra variables is written as an empty object, for example
  `"env": { "default": {}, "windows": { "PYTHONUTF8": "1" } }`.
- The platforms a command applies to are determined by `platforms`, or all platforms if omitted. If an
  applicable platform has neither its own key nor `default`, the entry is discarded and reported. If a key is
  not one of the four above, the entry is likewise discarded, and the report lists the available keys. If a
  key is not used by any applicable platform, it is only reported as a problem.
- An entry with per-platform values is equivalent to several entries split by `platforms` that share the same
  command identifier. The value for each platform is checked separately, and the problem report names the
  platform whose value is wrong. Process permissions are also judged against the program each platform
  actually starts, so the example above must declare permissions for both `rebar3` and `rebar3.cmd`.

The following places also accept an object keyed by platform, with the same rules.

| Location | Fields |
| ---- | ---- |
| `discover` in [Discovering Values](/docs/contributions/discover.md) | `files`, `path`, `auto`, and `command`, `args`, `cwd`, `env` inside `command` |
| `requires` in [Required Programs](/docs/manifest/requires.md#referencing-settings) | `fallback` |
| `main` in [Code Plugin Manifest](/docs/code-plugins/manifest.md#command) | `command` |

When you only need to write the platform or architecture in a command line, you can also reference the
variables `${host:os}` and `${host:arch}`, see [Variables](/docs/manifest/variables.md).
