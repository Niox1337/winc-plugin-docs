---
title: "Settings"
weight: 130
aliases:
  - "/docs/settings/"
---

Each entry of `settings` declares a setting. The user changes its value in the plugin's settings, commands and tools reference it with `${setting:<key>}`,
and `when.settings` uses it to decide whether an entry takes effect.

## Declaration

| Field         | Type       | Required        | Description                                                                                            |
| ------------- | ---------- | --------------- | ------------------------------------------------------------------------------------------------------ |
| `key`         | string     | Yes             | Setting identifier within the plugin, unique within the plugin. Starts with an ASCII letter and consists of ASCII letters, digits, `.`, `-` and `_`, case-sensitive |
| `title`       | string     | Yes             | Title shown on the settings page                                                                       |
| `description` | string     | No              | Description                                                                                            |
| `type`        | string     | Yes             | See the table below                                                                                    |
| `default`     | same as type | Required except for `secret` and `choice` with `discover` | Default value, which must satisfy all constraints. Must not be written for `secret`. For a `choice` with `discover`, when omitted it is the empty text, shown as "Auto" |
| `options`     | string array | Required for `flags` and for `choice` without `discover` | Allowed values, without duplicates. Each item of `flags` is one argument passed as is, cannot be empty, cannot reference variables, and there are at most 32. Must not be written for other types |
| `optionLabels`| string array | No            | Display text for each option of `choice` and `flags`, with the same length as `options`, see [Localization](/docs/manifest/localization.md#option-text). Must not be written for other types |
| `discover`    | object     | No              | Looks up candidate values for `choice` when the menu opens, see [Discovering Values](/docs/contributions/discover.md). Must not be written for other types |
| `flag`        | string or string array | No  | The argument substituted when a `boolean` is referenced as a whole argument and its value is `true`, see [Variables](/docs/manifest/variables.md#expansion-into-arguments). Must not be written for other types |
| `offFlag`     | string or string array | No  | The argument substituted when a `boolean` value is `false`. Can only be used together with `flag`. When omitted, no argument is substituted |
| `placeholder` | string     | No              | Hint shown when the input is blank, used for `string`, `file`, `folder` and `secret`                   |
| `multiline`   | boolean    | No              | When `true` for `string`, a multi-line input is used                                                   |
| `extensions`  | string array | No            | Extensions `file` can choose, lowercase, without the leading dot, and can have multiple segments, such as `blade.php` |
| `min`, `max`  | finite number | No           | The range of `number`, and `min` must not be greater than `max`                                        |
| `integer`     | boolean    | No              | When `true` for `number`, only integers are accepted                                                   |
| `pattern`     | string     | No              | A regular expression that the whole value of `string` and `secret` must match, at most 1 KiB           |
| `patternMessage` | string  | No              | Description shown when the value does not match `pattern`, see [Localization](/docs/manifest/localization.md). Can only be used together with `pattern` |
| `page`        | string     | No              | `languageServers` also lists the setting in "Settings → Language Servers", in a group with the name of the plugin. See below |

| `type`    | Value              | Control on the settings page |
| --------- | ------------------ | ---------------------------- |
| `string`  | string             | Text box, or multi-line input |
| `boolean` | `true` or `false`  | Switch                       |
| `number`  | finite number      | Number input                 |
| `choice`  | one item of `options`, or any found value when it has `discover` | Menu |
| `flags`   | an array of any items of `options` | One checkbox per option |
| `file`    | file path          | Text box and "…" button      |
| `folder`  | folder path        | Text box and "…" button      |
| `secret`  | string             | Text box that masks its content, see [Secret settings](#secret-settings) |

- The value of `file` and `folder` must be an absolute path or start with `~/`, and empty text means not set. When plugin commands run locally, `~/` is expanded to the home folder,
  and in remote projects and WSL it is passed as is. In the commands of language servers, debug adapters, formatters and fixers, `~/` is the same as `~/` written directly in a command, and expands to
  the user's home folder. `${setting:<key>}` substitutes the expanded path. The "…" button opens the system picker, starting from the folder of the current
  value or the home folder, and the chosen path is shown as an absolute path.
- In a multi-line input, Enter inserts a line break and ⌘Enter submits. In a row of the settings page, a multi-line value is shown joined with "⏎".
- The value of `flags` is an array of the checked options, for example `["-Wall", "-Wextra"]`, the same option can appear only once, and it can be an empty array.
  On the settings page, the checkboxes of the options are arranged from top to bottom to the right of the title. After you select the row with the keyboard, ↑ and ↓ first move between options, and Space or
  Enter checks or unchecks the focused option.
- When an entered value does not satisfy the constraints, `patternMessage` or a generic range, integer or path message is shown below the control, and the value is not saved. While such a value exists in a plugin
  dialog, "Apply" and the buttons that run commands are unavailable.
- An entry is invalid when its `default` does not match the type or does not satisfy the constraints, its `options` are wrong, it contains a field that type does not allow, its `pattern` cannot be compiled, or its `key`
  is duplicated. `pattern` must compile on its own, for example `a)|(b` is invalid. Unknown fields are ignored and reported as problems, and the entry still loads.

## Language Servers page

A setting with `"page": "languageServers"` is listed in two places: in the settings of the plugin, and in "Settings → Language Servers" in a group whose title is the name of the plugin.
Both rows change the same value. The second row is shown only while the plugin is on and provides a [language server](/docs/contributions/language-servers.md).

"Settings → Language Servers" and "Settings → Debugger" appear only when at least one plugin provides a language server or a debug adapter.

## Storage

Values the user changes are saved in `plugins.settings` of the user `config.json`, organized by plugin identifier and setting identifier.

```jsonc
{
  "plugins": {
    "settings": {
      "acme.zig": { "optimize": "ReleaseSafe" }
    }
  }
}
```

- Settings that have not been changed use their defaults.
- The value of `flags` is saved as an array, written in the order of `options`.
- When a saved value does not match the declared type, is not in `options`, or does not satisfy the constraints, the default is used. A value that does not satisfy the constraints is reported once in the plugin's
  problems. A `choice` with `discover` accepts any text of up to 4096 characters.
- A saved `flags` value keeps being used as long as it is an array of strings. When a plugin update removes an option, only the items in the value that are no longer in `options` are dropped,
  the other checked items still take effect, and the next time it is changed on the settings page, only items still in `options` are saved.
- Secret settings are not written to `config.json`, see [Secret settings](#secret-settings).
- The project configuration `.winc/config.json` cannot set plugin setting values.

## Display

Settings are shown in two places, with the same content.

- The "Settings" tab of the details on the right after you select a plugin under "Settings → Plugins → Installed".
- The plugin's settings page. Choose "\<plugin name>: Open Plugin Settings" in the command palette, or select the plugin in the "Installed" list with the keyboard and press
  Enter. The path at the top of the page is "Settings › Plugins › \<plugin name>", and clicking "Plugins" or pressing Esc returns to the plugins page and restores the previous
  scroll position. "Settings" opens in a separate window, with only one for the whole app, and it is brought to the front when already open.

The plugin's settings page lists all information about the plugin on one page, in the following groups in order. Groups with no content are not shown.

| Group | Content |
| ---- | ---- |
| Heading | The plugin name, version, identifier, status, enable switch and "⋯" menu, with the plugin's description below, see [Enabling and Approving](/docs/usage/enable-approve.md#plugin-states) |
| "Problems" | Entry-level problems of the plugin |
| "Provides" | The content the plugin provides, listed by kind, and the programs it can start |
| "Required Programs" | The programs the plugin and its commands need and the lookup results, see [Required Programs](/docs/manifest/requires.md#display-on-the-plugin-page) |
| "Background Commands" | Running background commands and the output log, see [Commands](/docs/contributions/commands.md#run-status-and-output-log) |
| "Global Settings" | All settings declared by this plugin, with the subtitle "Applies to all projects." |
| "Shortcuts" | The plugin's keybinding rows and the keys in effect, see [Keybindings](/docs/contributions/keybindings.md#rebinding-by-users) |
| "Remembered for This Project" | Runtime inputs remembered in the current project, see [Runtime Inputs](/docs/contributions/inputs.md#remembered-values) |
| "Open File" | Pages of a code plugin that declare `opens`, and whether they are used to open matching files, see [Code plugin pages](/docs/code-plugins/pages.md) |
| "Buttons and Commands" | Notes for each button and command whether it is shown for the current tab, see [Diagnosing Problems](/docs/usage/diagnostics.md#when-buttons-and-commands-are-shown) |

The details under "Installed" place the same groups in several tabs. "Overview" shows the description, problems and provided content, "Settings" shows "Required Programs",
"Global Settings" and "Remembered for This Project", "Shortcuts" shows the keybinding rows, and "Runs" shows "Background Commands".

- A setting that differs from its default shows "Reset" next to it, and when anything has changed, "Reset All" is shown on the right of the group. Resetting deletes the corresponding value
  from `plugins.settings`.
- "Background Commands" is shown only when the plugin declares commands or its background commands have run in this window. When a command written to run in the terminal runs in the background because the terminal module is not
  turned on, the subtitle is "Running in the background because the terminal module isn't enabled". The last row is "Output Log", whose subtitle is the number of runs in this window,
  counting those in progress, and "Show" opens the log.
- The subtitle of "Shortcuts" is "Change these on the Shortcuts page.". Clicking a row or pressing Enter opens the "Shortcuts" page and locates that row. When the plugin is
  off, these rows say "The plugin is off, so these shortcuts don't work." and cannot be clicked.
- The subtitle of "Remembered for This Project" is the current project name, or "Files outside a project" when no project is open. On the right of the group is "Edit…", and when there are remembered values,
  also "Clear". When there are no such values, "This project uses the default values." is shown.
- Global settings apply to all projects and remembered values belong only to the current project. They are shown in separate groups and saved separately, and changing one does not change the values saved
  for the other. When the default of a runtime input references a setting, fields with no remembered value in the project follow the global setting.
- While the plugin is off, settings can still be changed. When the plugin is removed, the page returns to the plugins page.
- Settings search can find plugin settings by title and description. Selecting a search result opens that plugin's settings page, scrolls to the setting and highlights it.

## Referencing settings

The command lines of commands, language servers, debug adapters, formatters and fixers use `${setting:<key>}` to reference the current value of a setting. For the substitution rules, and the rules for how a switch with `flag`
and `flags` expand to arguments, see [Variables](/docs/manifest/variables.md#referencing-settings). `when.settings` decides by the value of a setting whether
an entry takes effect, see [Conditions](/docs/manifest/when.md#settings).

## Minimal example

```jsonc
{
  "id": "acme.zigbuild",
  "name": "Zig build",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "contributes": {
    "settings": [
      {
        "key": "optimize",
        "title": "Optimize mode",
        "type": "choice",
        "options": ["Debug", "ReleaseSafe", "ReleaseFast", "ReleaseSmall"],
        "default": "Debug"
      }
    ],
    "commands": [
      {
        "id": "build",
        "title": "Zig: Build",
        "command": "zig build",
        "args": ["-Doptimize=${setting:optimize}"],
        "in": "terminal"
      }
    ]
  }
}
```

Open the plugin's settings page, and "Optimize mode" appears under "Global Settings", and the command `Zig: Build` substitutes the selected value when it runs.
The figure below shows the settings page of another plugin, where one setting has been changed and the current project has remembered values.

![Plugin settings](/images/g65-plugin-setting.png)

## Secret settings

A setting with `type` set to `"secret"` is meant for values such as API tokens. The value of a secret setting is saved only in the operating system's credential store: the Keychain on macOS,
Credential Manager on Windows, and Secret Service on other platforms. The service name of the entry is "Winc Plugin", and the name is
`<plugin id>/<setting id>`. The value is not written to `config.json`, `state.json`, logs or other files.

- A secret setting cannot have a `default` in the manifest. A secret setting cannot appear in `when.settings` or in `when.values` of a dialog row,
  and cannot be used as a `${setting:...}` default of an input.
- When `${setting:<key>}` references a secret setting or `${input:<key>}` references a secret input, it can only be used in the values of `env` of a plugin command. Used in
  `command`, `args`, `cwd`, `stdin` or `output.path`, the command is invalid, so secret values do not appear in command lines, in commands echoed by the terminal or in
  process lists. When the value is not set, empty text is substituted.
- Winc reads the needed secret values in the background before starting a command, and does not access the credential store on the UI thread.
- On the settings page and in dialogs, a saved secret setting is shown as a fixed string of dots, and its content is never shown. When it has not been looked up yet or is not saved, it shows
  "Not set". When editing, the input box is empty, what you enter replaces the saved value as a whole, and submitting it empty leaves it unchanged. Saving happens in the background.
  After saving or clearing in one window, other windows look it up again and update the display when they gain focus.
- "Clear" next to a secret setting on the settings page deletes the saved value, and "Reset All" likewise deletes all secret settings of this plugin.
- When the system credential store is unavailable, the control cannot be edited and shows "The system credential store isn't available.", and commands get empty text.
- The plugin's own process can read the values with `winc/getSecret`, see [Other Capabilities](/docs/code-plugins/capabilities.md#secret-settings). `winc/initialize` and
  `winc/settingsChanged` do not include them.
- When a secret value used in this run appears in the failure notification, the end of the output or the problem locations of a background command, it is replaced with dots before being shown.
- In WSL projects, secret values are passed into the distribution through `WSLENV`, and in remote projects they are given to the script that starts the command through standard input, so they do not appear in process arguments.
  In these two kinds of projects, the names of the environment variables that carry secret values can only consist of letters, digits and underscores and must not start with a digit, otherwise the command does not run and shows ""\<name>" has a value that cannot be safely passed to the
  current shell.". When a command run in the terminal of a remote project uses a secret value, it runs in the background instead, with the message ""\<command>" uses a secret value,
  so it runs in the background in remote projects".
- Secret settings are kept when the plugin is disabled. When the plugin is removed, or reinstalled from a different source, all secret settings of that plugin are deleted. When a setting is removed
  from the manifest, the saved value is left unchanged.
- The plugin's secret settings are listed below the plugin's description.

```jsonc
"settings": [
  { "key": "token", "title": "API token", "type": "secret", "placeholder": "sk-..." }
],
"commands": [
  {
    "id": "upload",
    "title": "Upload",
    "command": "acme-upload ${file:path}",
    "env": { "ACME_TOKEN": "${setting:token}" },
    "in": "background"
  }
]
```
