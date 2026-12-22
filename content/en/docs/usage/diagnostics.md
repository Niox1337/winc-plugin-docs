---
title: "Diagnosing Problems"
weight: 70
aliases:
  - "/docs/diagnostics/"
---

Problems encountered while loading and running plugins are shown in the plugins page. This page lists what these
messages mean, the order in which to troubleshoot, and the reasons buttons and commands are not shown.

## Messages in the plugins page

Problems are shown in the "Problems" group of the plugin's "Overview" in "Settings → Plugins", and the plugin settings
page has a group with the same name. Problems at run time are shown as notifications. In the example in the figure
below, the manifest of the first plugin is not valid JSONC, the command of the second plugin is not covered by a
permission, and the key notation of a keybinding is wrong.

![Problem messages in the plugins page](/images/g111-problems.png)

| Message | Cause |
| --------------------------------------------------- | --------------------------------------------------------------------------- |
| The folder needs a regular plugin.json file. | The file does not exist, is misnamed, or is a symbolic link or a folder |
| plugin.json is not valid JSONC, line … column …: … | The file is not valid JSONC, and the message gives the position where parsing stopped and the reason, for example a missing comma |
| The top level of plugin.json must be an object | The top level of the file is an array or another value |
| The value … of "id" is invalid. A plugin id may only contain … | The id contains characters that are not allowed, ends with a dot or is a reserved Windows name. See [Basic Fields](/docs/manifest/fields.md#id) |
| The value … of "version" is not a semantic version … | The version is not a three-part semantic version |
| The value … of "winc" is not a valid version range … | The version range is written incorrectly |
| "platforms" … | The top-level `platforms` is written incorrectly. See [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| Only supports … | The top-level `platforms` does not include this machine's platform. The plugin can still be turned on and used for remote projects |
| "permissions" … The value … is invalid and must be "file", "process", "edit", "keys", "commands", "projects" or … | `permissions` contains a permission that is not recognized |
| "permissions" … The value … has arguments. A permission is written with only the program name … | A single-program permission has arguments after the program name. See [Permissions](/docs/manifest/permissions.md#kinds-of-permissions) |
| requires[N] (\<program>): … | An item of the top-level `requires` in the manifest is written incorrectly. That item is ignored and the other items take effect as usual. See [Required Programs](/docs/manifest/requires.md) |
| plugin.json: … | A problem that belongs to no entry, for example an unknown top-level field in the manifest |
| Another installed plugin uses the id … | Two plugin folders have the same manifest id |
| Requires Winc … | The current Winc version is not within the `winc` range |
| \<contribution>[N] (\<name>): \<reason> | A problem in an entry. N starts at 1, and the name is the entry's id, key, language, path or command, and is omitted when there is none. The reason states the field that is wrong and the notation that is allowed. See [Validation and Editor Support](/docs/manifest/validation.md) |
| … is not a platform name. A per-platform value may only use "macos", "linux", "windows" and "default" | A per-platform object has other keys. See [Commands](/docs/contributions/commands.md#per-platform-values) |
| … has no value for … and no "default" | A per-platform object lacks one of the platforms the entry applies to |
| … is not used on any platform the entry runs on | A per-platform object has a key that is never used, and the entry loads as usual |
| … has arguments. With "shell": false, write only the program … | A command that is started directly has arguments in `command`. See [Commands](/docs/contributions/commands.md#direct-launch) |
| … the … searched for is not a single file or folder name | The name in `${file:nearest:<name>}` contains `/` or `\`, or does not follow the path rules in [Directory Layout and Paths](/docs/start/layout.md#path-rules) |
| … references …. Permissions may only reference ${plugin:dir} | A permission references another variable. See [Permissions](/docs/manifest/permissions.md#scripts-that-ship-with-the-plugin) |
| … references the problem pattern …, which is not defined. Available: … | The problem pattern name referenced by a command is not in this plugin's `problemPatterns` and is not a built-in pattern |
| … the problem pattern … it references has errors, see … | The named problem pattern referenced by a command is itself wrong, and the errors are reported in the listed `problemPatterns` entry |
| … a named problem pattern cannot reference another named problem pattern | A pattern in `problemPatterns` references a name of this plugin, including itself |
| … references ${plugin:dir}. Only "command", "args" and "cwd" can reference it | `${plugin:dir}` is written in the `env` or `output.path` of a command. See [Variables](/docs/manifest/variables.md) |
| … sets … which changes how programs are found or loaded and needs the "process" permission | The `env` of a command sets a variable such as `PATH` and the plugin does not declare `"process"`. See [Permissions](/docs/manifest/permissions.md#override-rules) |
| … runs … through a shell, but the permission for … covers only commands with "shell": false | A permission with arguments covers only commands that are started directly. See [Permissions](/docs/manifest/permissions.md#override-rules) |
| … starts …, but its permission requires "args" to start with … | The `args` of the command do not match the permission with arguments. See [Permissions](/docs/manifest/permissions.md#override-rules) |
| … sets …, which starts with "WINC_". That prefix is reserved by Winc | The `env` of a command or language server has a variable whose name starts with `WINC_`, case-insensitively. See [Commands](/docs/contributions/commands.md#execution) |
| … cannot contain … when it references variables. Shells read it differently … | A `command` handed to a shell references variables and also contains text such as backslashes, backticks, `#`, line breaks, or `$` followed by a non-variable name. See [Commands](/docs/contributions/commands.md#execution) |
| … the value … is not a built-in language. "extends" can only be the id of a built-in language | The `extends` of a language definition is not the id of a built-in language. See [Language Definitions](/docs/contributions/language-definitions.md#extending-a-built-in-language) |
| … cannot be used together with "…" | For example, a language definition writes both `extends` and `grammar` |
| … the value … is not a command of this plugin | The value of `install` in `requires` is not a command of this plugin. See [Required Programs](/docs/manifest/requires.md#install-commands) |
| … the value … is invalid. An extension has no leading dot and may contain several segments … | The extension starts or ends with a dot, has an empty segment, `/`, or characters that Windows file names do not allow. See [File Types](/docs/contributions/file-types.md) |
| … cannot use … this way. It expands to complete arguments … | A boolean reference with `flag` or a `flags` reference is not a separate item in `args` or a separate word in the command line. See [Variables](/docs/manifest/variables.md#expansion-into-arguments) |
| … cannot reference … Switch arguments are passed as written | A variable is written in the options of `flag`, `offFlag` or `flags` |
| … a condition cannot read a setting or input of the "flags" type … | `when.settings` or `when.values` of a dialog row references a `flags` value |
| … is not a built-in icon. The built-in icons are … | The `winc:` icon name of a button or menu item is wrong. See [Buttons](/docs/contributions/buttons.md#icons) |
| … must be a built-in icon, for example "winc:run" | The `icon` of a menu item is not a name that starts with `winc:` |
| Ignored the unknown key "…" … | An entry or the top level of the manifest has an unknown field, and loading continues as usual. When the name is close to an available field, that field is given |
| "…" appears more than once, and only the last one takes effect | The same object has a duplicate key, and the earlier values are ignored |
| \<field>: the permission does not cover \<command> | The user revoked the permission that covers this entry. See [Enabling and Approving](/docs/usage/enable-approve.md#revoking-a-single-permission) |
| Unknown language … | The language referenced by `languages` in a file type, tool, keybinding, snippet or condition, or by `newDocument` output, is neither a built-in language nor a language defined by an enabled plugin |
| The language definition capacity has been reached and … cannot be registered | The languages defined by the plugin exceed the capacity. See [Language Definitions](/docs/contributions/language-definitions.md) |
| Syntax highlighting: \<file>:\<line>: … | The rule file cannot be read or parsed, exceeds the capacity, has a wrong inheritance relationship, or fails to compile. See [Language Definitions](/docs/contributions/language-definitions.md) |
| Syntax highlighting: \<file>:1: expected the grammar of language …, but the id is … | The `language` of the rule file differs from the `id` in the manifest |
| Syntax highlighting: \<file>:1: the grammar file exceeds … bytes | The rule file or fragment file exceeds 64 KiB |
| Overridden by development plugin | A registered development plugin uses the same id. See [Development Plugins](/docs/usage/dev-plugins.md) |
| The command needs a value for "…". | A runtime variable has no usable value, for example the selected text exceeds 64 KiB or the path is not valid UTF-8 text |
| The value of "…" cannot be passed safely to the current shell. | The value of a variable contains characters that the current shell cannot pass through unchanged. See [Commands](/docs/contributions/commands.md) |
| The working folder "…" does not follow the path rules. | The substituted `cwd` does not follow the path rules in [Directory Layout and Paths](/docs/start/layout.md#path-rules) |
| The program name "…" contains a backslash, which the current shell treats as an escape character. | The program name of a command on macOS, Linux or WSL contains `\` |
| There is no "…" in the parent folders of the current file, so the command is unavailable. | `${file:nearest:<name>}` was not found. See [Variables](/docs/manifest/variables.md) |
| …: "…" was not found, and "…" did not run | A program the command needs cannot be found, and the command does not run. Below it is the explanation given by the plugin. The "How to Install" button opens the page the plugin gives, and when the program comes from a setting that has a value, the button is "Open Settings". When the program has `install`, there is also an "Install" button that runs the plugin's install command. See [Required Programs](/docs/manifest/requires.md#install-commands) |
| "…" was not found | A program that a formatter, fixer or language server needs cannot be found, and that tool is skipped. The explanation and buttons are the same as in the previous row. See [Required Programs](/docs/manifest/requires.md) |
| A program that starts with "…" cannot be started safely on Windows. | The program name of a command on Windows contains shell special characters. See [Permissions](/docs/manifest/permissions.md#override-rules) |
| Another plugin already provides … in … | Conflicts with another enabled plugin |
| This plugin provides … more than once in …. Only the first entry is used where they overlap. | Two entries in the same plugin overlap, for example two forms of the same command whose conditions are not mutually exclusive, or the same extension written twice |
| Another plugin already provides … for … in … | A keybinding limited to languages conflicts with another enabled plugin on the listed languages, and takes effect as usual on the other languages |
| \<field>: \<command> references a value that cannot be obtained, so it was skipped. | A setting value referenced by the command of a language server, debug adapter, formatter or fixer cannot be substituted, and the entry is not enabled |
| The keybinding … for the command … is invalid. | The key notation is wrong, or the target command or snippet does not exist |
| The snippet body of the keybinding … is invalid | The inline `snippet` of the keybinding does not follow the snippet syntax |
| … is used for typing text and cannot be the keybinding for …. | The first step of the keybinding is a character key with no modifier or only `shift`, a keypad key or `space`. See [Keybindings](/docs/contributions/keybindings.md) |
| … the value … of "command" is neither a built-in command nor a command of a plugin that is on | The `command` of a menu item, button or dialog button is neither a command, snippet or dialog of a plugin that is on, nor a built-in command. The problem starts with the entry, for example `menus[2] (acme.tools.build):` |
| … the setting … it references has errors, see … | The setting, input, command or dialog referenced by the entry is itself invalid, so the entry is discarded. See [Validation and Editor Support](/docs/manifest/validation.md) |
| The value … of \<field> runs this plugin's command of the same name, not the built-in command. | A warning. A target without `.` has the same name as both a built-in command and a command of this plugin. See [Keybindings](/docs/contributions/keybindings.md) |
| \<field>: item N exceeds the limit of … | Inputs, dialogs, dialog field rows or bottom buttons exceed the quantity limit |
| Invalid language file: … | The language file is not valid JSONC, its top level is not an object, or it contains an invalid key or a non-string value. See [Localization](/docs/manifest/localization.md) |
| The language file … exceeds … bytes | The language file exceeds 64 KiB |
| Missing locale key: … | A `%key%` referenced by the manifest does not exist in any language file |
| The translation of … is blank, so the reference is shown instead | The translation found for a required text such as a name or title is blank. See [Localization](/docs/manifest/localization.md) |
| The translation of … exceeds … characters, so the reference is shown instead | The translation found for `confirm` exceeds 500 characters |
| A plugin can add at most … buttons to each bar. … was skipped. | The plugin declares more than 4 buttons on the same bar. See [Buttons](/docs/contributions/buttons.md) |
| Couldn't load plugin icon …: \<reason>. | The icon file does not exist, is a symbolic link or not a regular file, exceeds 16 KiB or is not a valid SVG image, and the button shows text instead |
| Syntax highlighting: \<file> does not exist, Snippets: \<file> does not exist, \<file> does not exist | A grammar rule file, snippet file or theme file referenced by the manifest does not exist. `winc plugin check` reports it on the field in the manifest that writes the path |
| The file … that "\<field>" points to does not exist in the plugin folder | Output only by `winc plugin check`. A file referenced by the manifest does not exist, including files that commands, commands that list candidate values and process permissions reference with `${plugin:dir}/`. The position is on the string that references it, and it is not checked when the path has a segment that starts with a dot. `winc plugin pack` then does not package. See [Command-Line Tool](/docs/usage/cli.md) |
| Snippets: \<file>:\<line>: invalid JSON object | The snippet file is not valid JSONC, or its top level is not an object |
| Snippets: the snippet file exceeds … bytes | The snippet file exceeds 64 KiB |
| \<file>: the snippet "…" needs a valid prefix, body and optional fields | The snippet lacks `prefix` or `body`, or a field type does not match |
| \<file>: the body of the snippet "…" is invalid | The snippet body does not follow the snippet syntax, for example `${` is not closed |
| \<file>: there is no language with the id "…", so its snippets will not be used | The file name of a user or project snippet file is neither a language id nor `all`. See [Snippets](/docs/contributions/snippets.md) |
| The plugin package contains an invalid path or entry. | A path is invalid, the archive structure does not match, or a theme file lies outside the plugin folder |
| The name of … cannot be used on all platforms. Rename it and try again. | The name of an entry in the installed folder or archive does not follow the rules in [Directory Layout and Paths](/docs/start/layout.md#path-rules) |
| … is a symbolic link, and plugins cannot contain links. | When installing from a folder, the folder contains a symbolic link |
| … is not a file or folder and cannot be part of a plugin. | When installing from a folder, the folder contains a special file |

## Troubleshooting methods

- **Commands.** First run it with `"in": "terminal"`, check the output and exit code in the terminal, and change it to
  `"background"` as needed once it is correct. The output and exit status of background runs are recorded in the
  plugin's "Runs". See [Commands](/docs/contributions/commands.md#run-status-and-output-log).
- **Formatters and fixers.** First run it in a terminal as `<command> < file`, and confirm that the command reads its
  content from standard input and writes the result to standard output.
- **Language servers.** First test starting it with the same command in "Settings → Language Server".
- **Keybindings.** In "Settings → Shortcuts", confirm that the key is not already taken by a user binding.
- **Menus and buttons.** First look at the "Buttons and Commands" group of the plugin settings page, which notes the
  reason a button or command is not shown, including the item in `when` that does not hold. See
  [When buttons and commands are shown](#when-buttons-and-commands-are-shown). When a command does not appear in the command
  palette, the menu items and buttons that reference it are not shown either.
- **Project configuration.** Format errors in the plugin section of `.winc/config.json` are written to Winc's standard
  error, which you can see by launching Winc from a terminal.

## Cross-platform requirements

- Use only `/` in paths, keep `: * ? " < > |` out of file names, and do not use reserved Windows names.
- The case of file names matches the notation in the manifest.
- Tool commands use a program name and not an absolute path.
- When the name or usage of a program differs between platforms, provide them separately with the entry's
  `platforms`. See [Platforms and Per-Platform Values](/docs/manifest/platforms.md).
- On Windows, a program name without an extension means an `.exe` file. A program provided as `.cmd` or `.bat` (for
  example a command-line tool installed by npm) must be written with its extension and needs its own permission. See
  [Permissions](/docs/manifest/permissions.md#override-rules).
- The shell syntax of plugin commands should work in both POSIX shells and PowerShell. Otherwise limit the platforms
  with `platforms`.
- A plugin that supports only some platforms writes `platforms` at the top level.
- Keybindings should take into account what `cmd` means on macOS and on other platforms.
- Test plugin commands in remote projects, or state in the documentation that they apply only to this machine.

## When buttons and commands are shown

The last group of the plugin settings page, "Buttons and Commands", lists the buttons and commands the plugin declares
one by one according to the current tab, with buttons first in manifest order and then commands. Each row shows the
title, with "Shown" or "Hidden" on the right, and the subtitle is the kind (plugin bar button, tab bar button, status
bar button or command) and the explanation. The explanation comes from the same place as the judgment Winc makes when
deciding whether to show it, and updates immediately after switching tabs, resizing the window or changing settings.

- Buttons or commands with the same title are merged into one row, including entries written separately per platform
  and entries with different `when`. If any entry in the group is shown, the row counts as shown, and is explained by
  that entry. When none is shown, the explanation is that of the first entry that is not hidden because of a platform
  mismatch, and when every entry is hidden because of a platform mismatch, the explanation is "Runs only on …". When
  the platforms the entries apply to together are fewer than the platforms the plugin supports, those platforms are
  written after the kind, for example "Command (macOS)". Commands with per-platform values and commands with the same
  id whose `platforms` do not overlap are both in this case. See
  [Commands](/docs/contributions/commands.md#per-platform-values).
- A language in a condition is written with its display name, for example "Shown only in these languages: Python".
- When the plugin is off, not approved, overridden by a plugin with the same id or has a duplicate id, each row writes
  only the kind and not whether it is shown. The reason is written once under the title of the group, as "\<reason>, so
  none of these are shown.", for example "The plugin is off, so none of these are shown."

The explanations when shown are as follows.

| Explanation | Meaning |
| ------------------ | ------------------------------------- |
| None | The button is shown on the bar |
| Collapsed into "More Buttons" | The plugin bar button was collapsed into "More Buttons" |
| Can be run from the command palette | The command appears in the command palette and can run now |

The explanations when hidden are as follows. The first five rows are written under the title of the group, not on
each row, when the plugin is unavailable.

| Explanation | Cause |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| The plugin is off, the plugin is off in this project, this project requests the plugin and it has not been allowed yet, the project's plugin switches are still loading | See [Plugin states](/docs/usage/enable-approve.md#plugin-states) and [Project configuration](/docs/usage/enable-approve.md#project-configuration) |
| The plugin or the permissions it asks for aren't approved yet | See [Enabling and Approving](/docs/usage/enable-approve.md#approval) |
| A development plugin with the same id overrides this plugin | See [Development Plugins](/docs/usage/dev-plugins.md) |
| Another installed plugin uses the same id | Two plugin folders have the same manifest id |
| The plugin manifest cannot be read, the plugin does not support the current Winc version | See [Messages in the plugins page](#messages-in-the-plugins-page) |
| The plugin's permissions don't cover the program this command runs | The user revoked the permission that covers this command. See [Enabling and Approving](/docs/usage/enable-approve.md#revoking-a-single-permission) |
| An earlier command with the same id already uses these platforms | Several entries of the same command apply to overlapping platforms, and only the first is used. See [Commands](/docs/contributions/commands.md#identifier-and-display) |
| The button's target does not exist | `command` is neither a command, snippet or dialog of an enabled plugin, nor a built-in command |
| Runs only on … | The button or command applies only to other platforms |
| The plugin already has 4 buttons on this bar | Each plugin can provide at most 4 buttons on the same bar. See [Buttons](/docs/contributions/buttons.md) |
| The current tab is not a document | The button acts on the current document, and the current tab is a terminal or the Git log |
| Shown only in …, not shown in remote projects, the current value of the plugin setting … is not among the values the condition lists | The item in the `when` of the button or command that does not hold. See [Conditions](/docs/manifest/when.md) |
| Needs an open file, needs selected text, needs an open project, and so on | A variable the command references currently has no value. See [Variables](/docs/manifest/variables.md#variables-and-command-availability) |
| Only runs from a Git menu that has its Git values | The command references a `${git:*}` variable and can only run from the matching Git menu. See [Menus](/docs/contributions/menus.md#git-menus) |
| The platform of the host it runs on is not identified yet, the processor architecture of the host it runs on is not identified yet | The host information the command needs has not been obtained yet, and it updates as soon as it is |
| References the plugin folder and can only run on this machine | The command references `${plugin:dir}` and the current project is on a remote host or in WSL |
| "…" is currently unavailable | The target of the button is a built-in command that is currently unavailable |
| Snippets can only be inserted into an editable document | The target of the button is a snippet and the current document is not editable |
| This bar already shows the first 4 plugin buttons | The tab bar and the status bar each show at most 4 plugin buttons at the same time |
| There is no space left on the bar | The width of the bar cannot fit this button |
| Another pane is in the foreground | Buttons on the plugin bar and the tab bar follow the current pane and are not shown for now when another pane is in the foreground |
| The status bar is hidden | Status bar buttons are not shown while the status bar is hidden |
