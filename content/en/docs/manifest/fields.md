---
title: "Basic Fields"
weight: 10
---

## Format

The manifest file is named `plugin.json` and sits at the top level of the plugin folder. It is JSONC encoded
as UTF-8. JSONC extends JSON by allowing `//` and `/* */` comments and trailing commas at the end of objects
and arrays. The file size cannot exceed 1 MiB.

## Structure

```jsonc
{
  "$schema": "https://winc.si/schema/plugin.schema.json",
  "id": "acme.zig",
  "name": "Zig tools",
  "version": "1.2.0",
  "winc": ">=0.3.601",
  "description": "Zig language support",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "platforms": ["macos", "linux", "windows"],
  "requires": [],
  "problemPatterns": {},
  "main": { "command": "zig run ${plugin:dir}/main.zig" },
  "contributes": {
    "themes": [],
    "languages": [],
    "grammarFragments": [],
    "fileIcons": [],
    "localizations": [],
    "languageServers": [],
    "debuggers": [],
    "formatters": [],
    "fixers": [],
    "snippets": [],
    "keybindings": [],
    "commands": [],
    "menus": [],
    "buttons": [],
    "pickerProviders": [],
    "settings": [],
    "inputs": [],
    "dialogs": [],
    "pages": []
  }
}
```

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `$schema` | string | No | The address of the schema, used by editors and ignored when Winc reads the manifest, see [Validation and Editor Support](/docs/manifest/validation.md#schema) |
| `manifestVersion` | number | No | The version of the manifest format, only `1` |
| `type` | string | No | The type of the plugin, only `"declarative"`. Leave it out for a code plugin |
| `license` | string | No | The license of the plugin, for example `"MIT"`. It cannot be empty |
| `id` | string | Yes | The plugin identifier |
| `name` | string | Yes | The display name |
| `version` | string | Yes | The plugin version |
| `winc` | string | Yes | The range of supported Winc versions |
| `description` | string | No | The plugin description |
| `categories` | array | No | The categories in the plugin list, see [categories](#categories) |
| `permissions` | array | No | The list of permissions, see [Permissions](/docs/manifest/permissions.md) |
| `platforms` | array | No | The supported platforms, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `requires` | array | No | The programs the plugin needs, see [Required Programs](/docs/manifest/requires.md) |
| `problemPatterns` | object | No | Named problem patterns that commands reference by name, see [Problem Patterns](/docs/contributions/problem-patterns.md#named-patterns) |
| `main` | object | No | The process of a code plugin, see [Code Plugin Manifest](/docs/code-plugins/manifest.md) |
| `contributes` | object | No | The contributions, see [Contributions](/docs/contributions/_index.md) |

`manifestVersion`, `type` and `license` are available since Winc 0.3.978, and earlier versions ignore them as unknown
fields. The manifest is invalid when a value does not follow the table above.

A quick reference of all fields is in [Manifest Field Reference](/docs/reference/manifest-fields.md).

## id

The plugin identifier is used to record the enabled state, approval records, setting values, theme identifiers
and command identifiers.

- It contains only lowercase letters `a-z`, digits `0-9`, `.`, `-` and `_`.
- It is not empty, does not end with `.`, and does not use the Windows reserved names listed in the
  [path rules](/docs/start/layout.md#path-rules).
- The form "publisher.name" is recommended, for example `acme.zig`.
- Do not change the identifier after the plugin is published. If the identifier changes, Winc treats the
  plugin as a different plugin.

## name and description

`name` is shown in the plugin list, the command palette and tool source descriptions. It cannot be empty or
contain only whitespace. `description` is shown in the plugin list and the plugin details. Both can be written
as `%key%` and translated by the locale files, see [Localization](/docs/manifest/localization.md).

## version

The plugin version must conform to Semantic Versioning 2.0.0.

- It has the form `major.minor.patch`, where all three parts are non-negative integers without leading zeros,
  for example `1.2.0`.
- A prerelease identifier and build metadata can be appended, for example `1.2.0-beta.1` and `1.2.0+20261205`.
- `1.02.0`, `1.2` and `v1.2.0` are all invalid.

The user's approval is bound to the plugin version. After the version changes, an installed plugin must be
turned on again, see [Enabling and Approving](/docs/usage/enable-approve.md#approval).

## winc

`winc` declares the range of Winc versions the plugin supports. It consists of one or more comparisons
separated by `,`. The plugin is compatible with the current Winc when all comparisons hold.

| Comparison | Meaning |
| ------ | ---- |
| `>=X.Y.Z` | At least |
| `>X.Y.Z` | Greater than |
| `<=X.Y.Z` | At most |
| `<X.Y.Z` | Less than |
| `=X.Y.Z` or `X.Y.Z` | Equal to |

- The version in a comparison must be a complete three-part version. Spaces are allowed around a comparison.
- Forms such as `^`, `~`, `*` and `||` are not supported.
- The manifest is invalid if the syntax is wrong.
- When the current Winc version is outside the range, the plugin is still listed on the plugins page with the
  status "Incompatible", its contributions are not loaded, and the plugin cannot be turned on.

For example, `">=0.3.601,<0.4.0"` means versions from 0.3.601 up to but not including 0.4.0.

Write the lower bound as the lowest version you developed and tested with. An older Winc ignores fields it
does not recognize as unknown fields. If the lower bound is too low, the plugin appears to load but is missing
some of its contributions. With a correct lower bound, an older Winc marks the plugin as "Incompatible" and
the user can see the reason.

## categories

`categories` states the categories of the plugin. A plugin can have several of them.

```jsonc
"categories": ["languages", "formatters"]
```

| Value | Name in Winc |
| ---- | ---- |
| `languages` | Programming Languages |
| `localizations` | Interface Languages |
| `themes` | Themes and Icons |
| `snippets` | Snippets |
| `formatters` | Formatters |
| `debuggers` | Debuggers |
| `source-control` | Source Control |
| `viewers` | File Viewers |
| `databases` | Databases |
| `ai` | AI |
| `tools` | Tools |

- The plugin details show the names of the categories.
- When at least one plugin in the list has a category, users can choose a category to show only its plugins. The
  search box also finds plugins by the name of a category.
- Choose the categories that describe what users look for. They have no effect on what the plugin can do.
- An unknown or repeated value is reported as an error and ignored. The other values still apply.
- A plugin without `categories` still appears in the full list, but not when a category is chosen.

Winc 0.3.1030 and earlier ignore `categories` as an unknown field.

## contributes

`contributes` is an object in which every field is an array corresponding to one kind of contribution. The
fields of each kind of contribution are in [Contributions](/docs/contributions/_index.md).

- Unknown field names are reported as problems and do not affect other fields. Unknown fields at the top level
  of the manifest are likewise ignored and reported.
- For compatibility with later versions, do not add custom fields to the manifest.
- `contributes.pages` declares the pages of a code plugin. It takes effect only when the manifest has a valid
  `main`, see [Code Plugin Manifest](/docs/code-plugins/manifest.md).
