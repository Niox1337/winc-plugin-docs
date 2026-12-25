---
title: "Enabling and Approving"
weight: 20
aliases:
  - "/docs/enable-approve/"
---

A plugin is off after installation. The user turns it on in the plugins page and approves its permissions in a
confirmation dialog.

## Module switch

The plugin feature is controlled by the "Plugins" switch in "Settings → Module", and can also be turned on in the
module switches on the start page. The corresponding configuration key is `plugins.enabled` in the user's
`config.json`, and it defaults to `false`. When the module is turned off, all plugin contributions are revoked
immediately and no restart is needed. The enabled state, approval records and setting values of plugins are kept.

## The plugins page

After the module is turned on, the "Plugins" page appears in settings. The top of the page has three tabs.

| Tab | Contents |
| ---- | ---- |
| "Marketplace" | The community plugin list. See [Installing, Updating and Removing](/docs/usage/install.md#marketplace) |
| "Installed (N)" | Installed plugins, with the list on the left and the details of the selected plugin on the right |
| "Settings" | The "Sources and Updates" group, with the "Check for Plugin Updates" switch and "GitHub Token" |

To the right of the tabs are the search box and the "Add Plugin" button. The search box filters the plugins in the
current tab by name, id and description, and Esc clears it. The "Add Plugin" menu offers "Choose Plugin Folder",
"Choose ZIP Archive", "Install from Git URL", "Load Development Plugin", "New Plugin", "New Code Plugin" and
"Open Plugins Folder".

![The plugins page](/images/g9-plugins-page.png)

### Installed plugins

Each row of the list on the left of "Installed" shows the plugin name and state, and the right side has the enable
switch and the "⋯" menu. A plugin whose state is "Error", "Incompatible" or "Overridden by development plugin" shows
no switch but still shows the "⋯" menu. Clicking a row shows the details of that plugin on the right.

The top of the details shows the name, version, id and state, and an "Update" button when an update is available.
Below it the content is divided into tabs. A tab with no content is not shown, and when only "Overview" exists the
tab bar is not shown.

| Tab | Contents |
| ---- | ---- |
| "Overview" | The plugin's description, source, problems and conflicts, what it provides, and the overview document in the plugin folder |
| "Settings" | "Required Programs", "Global Settings" and "Remembered for This Project" |
| "Shortcuts" | The plugin's keybinding rows |
| "Runs" | Background commands that are running and the output log |

In the command palette, choose "\<plugin name>: Open Plugin Settings", or select the plugin in the list with the
keyboard and press Return, to open the plugin's settings page. That page lists all the groups above on one page, plus
a "Buttons and Commands" group. See [Settings](/docs/contributions/settings.md#display).

The "⋯" menu offers the following actions.

- "Open Folder".
- "Overview", "README" and "Release Notes", shown according to the files that exist in the plugin folder. See
  [Publishing](/docs/usage/publish.md#documentation-files).
- "Update from Git", shown only for plugins installed from Git.
- "Restart process" and "Show Output", shown only for code plugins.
- "Remove".
- Revoking or restoring a single permission. See [Revoking a single permission](#revoking-a-single-permission).

Settings opens in a separate window. Document tabs and output logs opened from the plugins page, and install
commands that are run, are opened or executed by the most recently active editor window, and a new one is created
if there is no editor window.

When no plugin is installed yet, "Installed" shows two more rows besides the hint.

- "Install…" of "Official Plugins" installs official plugins from `https://github.com/DEEIX-AI/winc-plugins`,
  through the same flow as "Install from Git URL", where you first choose the plugins to install. See
  [Installing, Updating and Removing](/docs/usage/install.md#multiple-plugins-in-one-source).
- "Browse" of "Community Plugins" loads the community plugin list and switches to "Marketplace".

## Plugin states

| State | Meaning |
| ---- | ---- |
| On | The plugin is approved and enabled, and its contributions take effect |
| Off | The plugin is not enabled, or is waiting to be enabled again after its version or declared permissions changed |
| Off in this project | The plugin is enabled globally, but the current project's configuration turns it off |
| Requested by this project | The plugin is off globally, the current project's configuration requests it on, and the user has not allowed it yet. See [Project configuration](#project-configuration) |
| Incompatible | The current Winc version is not within the `winc` range |
| Error | The manifest has a manifest-level error |
| Overridden by development plugin | A development plugin with the same id exists. See [Development Plugins](/docs/usage/dev-plugins.md) |

## What a plugin provides

The "Provides" group lists what the plugin provides by kind, one row per kind, with the kind on the left and the
names of the items on the right, for example the "Commands" row reads "Cargo: Build, Cargo: Test". When a row does
not fit on one line, the items are arranged in columns, up to four. A row lists at most 200 names and gives the number
of the rest.

- The kinds are, in order, commands, buttons, menu items, shortcuts, replaced shortcuts, snippets, dialogs, pages,
  languages, file types, file icons, themes, interface languages, language servers, debuggers, formatters, fixers, editor defaults, format on save,
  settings, discovered options and file access. Kinds the plugin does not have are not listed.
- Items with the same name are listed only once, so several forms of the same command appear only once. Invalid
  entries that are ignored are not listed, for example a menu item that points to a command that does not exist.
  They are listed only in the problems.
- A command title has its leading plugin name and colon removed. A menu item that runs this plugin's command is
  already listed under "Commands" and is not repeated under "Menu Items".
- A shortcut is written as "Keys → Heading", for example "^⌥T → Cargo: Test". When it is bound to a built-in action,
  the name of the action is written, and for an inline snippet only the keys are written.
- "Replaced Shortcuts" lists cases where a plugin shortcut takes a key that another command uses on this machine,
  written as "key (was "command name")", so the user sees which keys will be replaced before turning the plugin on.
  Keys the user set themselves are not affected by plugins and are not listed.
- "Snippets" lists the number of snippets per language, written as "Language (count)", and "All languages (count)"
  for snippets that apply to all languages. Language servers, debuggers, formatters and fixers are written as
  "Language (program)", for example "Rust (rust-analyzer)".
- "Editor Defaults" lists the languages for which the plugin gives default values in `editor`. See
  [Language Definitions](/docs/contributions/language-definitions.md#editor-defaults). "Format on Save" lists the
  languages where a formatter has `"formatOnSave": true`. See
  [Formatters and Fixers](/docs/contributions/formatters.md#format-on-save-by-default).
- "Discovered Options" lists the settings and runtime inputs whose candidate values are discovered when the options
  menu is opened. See [Discovering Values](/docs/contributions/discover.md).
- "Pages" lists the titles of the pages declared by a code plugin. "File access" shows the display text of the `file`
  and `edit` permissions, for example "Read and write files in the workspace folder". "Keyboard" shows the display text
  of the `keys` and `commands` permissions, for example "Read the keys you type in the editor". "Projects" shows the display text of the
  `projects` permission. See
  [Code Plugins](/docs/code-plugins/_index.md).
- The last row, "Programs It Can Start", is always shown and lists, one by one, the programs that the declared
  permissions allow to start, for example "cargo, rustfmt", with `"process"` written as "Any program". The programs
  started by commands, tools and commands that list candidate values must all be covered by these permissions. A
  permission used only by commands and tools on some platforms is followed by those platforms, for example "py
  (Windows)". When no permissions are declared, "None" is written.

## Approval

A newly discovered plugin is off. When the user turns a plugin on, there are two cases depending on the source of
the plugin.

**Development plugins.** When no permissions are declared, the plugin is turned on directly. When permissions are
declared, Winc shows a confirmation dialog titled "Turn on '\<plugin name>'?" that lists each permission, for
example "Start programs" or "Start zls". The plugin is turned on after the user confirms. See
[Development Plugins](/docs/usage/dev-plugins.md).

**Other plugins.** All are treated as community plugins. Whether or not permissions are declared, Winc shows the
community plugin confirmation dialog, titled "Turn on community plugin "\<plugin name>"?". The dialog lists the
following in order.

1. A risk statement.
2. The Git source, shown only for plugins installed from Git, written as "Source: \<address>".
3. The programs the plugin can start, titled "Programs it can start:", one program per line, written as in the
   "Programs It Can Start" row, for example "• black" and "• py (Windows)".
4. What the plugin provides, with each row written as "Kind: names", the same as in the "Provides" group. At most 6
   names are listed per kind, and the rest are written as "N more". For code plugins, "Pages", "File access",
   "Keyboard" and "Projects" are also listed.

- For a plugin that starts programs, the dialog says "Community plugins are published by third parties and are not
  reviewed by Winc. The following permissions apply to requests on this machine and on the workspace SSH host.
  Programs run as the current user and can read and write any file the current user can access. Confirm that you
  trust the author before turning it on." The "Turn On" button becomes available only after the user checks "I
  understand the risks and trust this plugin's author". Pressing Return does nothing while it is unchecked.
- A plugin that starts no programs can only add things such as themes, languages, snippets and keybindings. The dialog
  says "Community plugins are published by third parties and are not reviewed by Winc. This plugin does not start
  programs. It only adds the following." It lists no programs and shows no checkbox, and clicking "Turn On" or
  pressing Return turns the plugin on.
- Enabling a plugin in the project's `.winc/config.json` shows no dialog and cannot replace the confirmation. See
  [Project configuration](#project-configuration).
- The approval of a development plugin is recorded separately for each plugin folder and does not affect an
  installed plugin with the same id. A development plugin does not inherit the approval or granted permissions of an
  installed plugin and must be turned on and confirmed separately. Turning on, modifying or removing a development
  plugin never changes the approval record of an installed plugin, and after the development plugin is removed the
  installed plugin keeps working under its original approval.

![The community plugin confirmation dialog, unchecked](/images/settings-plugins-consent-unchecked.png)

![The community plugin confirmation dialog, checked](/images/settings-plugins-consent-checked.png)

### Approval records

Approval records are stored in `state.json` and contain the plugin id, the version, the declared permissions and the
permissions the user granted. The approval record of a development plugin is also stored per plugin folder, and
includes new permissions that have not been allowed yet. A community plugin that declares no permissions also gets an
approval record, so the confirmation dialog appears only once for each plugin version. If such a plugin declares
permissions in a new version, the user sees the dialog with the checkbox when turning it on again.

The enabled state is stored in `plugins.active` in the user's `config.json`.

```jsonc
{
  "plugins": {
    "enabled": true,
    "active": { "acme.zig": true }
  }
}
```

A plugin takes effect only when its enabled state is on and the version and declared permissions in the approval
record match the current manifest.

- After the plugin version changes, the plugin returns to the off state, and the user confirms again when turning it
  on again.
- When the declared permissions change, it likewise needs to be turned on again.
- Development plugins are an exception. They stay on after a version change and after a permission declaration
  change, and newly declared permissions are allowed in the prompt. See
  [Development Plugins](/docs/usage/dev-plugins.md#behavior).
- When a plugin is removed, its approval record is deleted with it.
- When a plugin with the same id is installed from a different source, for example a different Git repository, or
  when switching between a Git repository and a folder or archive, the approval record and secret settings are
  deleted together, and the plugin must be confirmed again. An update from the same source keeps the secret
  settings.
- When an installed plugin is replaced from a folder or an archive and the content differs from the installed
  content, the approval record is likewise deleted and the plugin must be turned on again, while secret settings are
  kept. These sources have no origin that can be checked, so this applies even if the version and permissions did not
  change. When the content is the same, the approval record is kept. See
  [Installing, Updating and Removing](/docs/usage/install.md#installing).

## Revoking a single permission

In a plugin's "⋯" menu, the user can revoke one granted permission. The menu item is written "Revoke Permission:
\<permission>", and the permission can later be restored with "Restore Permission: \<permission>".

- After revoking, entries that lost permission coverage are discarded and the reason is noted in the problems. In the
  "Buttons and Commands" group these commands are marked "The plugin's permissions don't cover the program this
  command runs", and the rest of the plugin's contributions keep working.
- When the plugin is turned on again after its version or declared permissions changed, a revoked permission that is
  still declared stays revoked, and only newly declared permissions are granted.

## Project configuration

A project can enable or turn off plugins per project in `.winc/config.json`.

```jsonc
{
  "plugins": {
    "active": {
      "acme.zig": true,
      "acme.themes": false
    }
  }
}
```

- With the value `false`, the plugin is off in that project.
- With the value `true`, the project requests that the plugin be enabled in that project, provided the user has
  approved the current version and permissions of that plugin. Project configuration comes from a code repository
  and is untrusted content, so it cannot approve permissions and cannot install plugins. For a plugin that is not
  approved, `true` has no effect.
- For a plugin the user has turned on globally, `true` does not change its state.
- For a plugin the user has turned off, `true` in the project does not turn it on directly. The plugin's state is
  "Requested by this project", its buttons and commands are not shown, and when the project is opened Winc prompts
  once "This project asks to turn on “…”. Allowing turns it on in this project only." After
  "Allow" is clicked, the plugin is turned on in this project and the user's global setting does not change.
  Turning on the switch of an approved plugin in the plugins page also counts as allowing it. The decision to allow
  is recorded in `state.json` per project and plugin, and the prompt appears only when no decision has been made.
- For a plugin that the project configuration sets to `true`, the switch can be turned off in the plugins page
  without modifying the project configuration. Winc records this decision, does not prompt again, and the plugin
  stays off.
- The project configuration is read in the background, and until the read completes, plugins in the project are
  treated as off.
- The project configuration of a remote project is equally effective.
- Project configuration cannot set the values of plugin settings.

With the configuration above, the plugins page shows that Acme Themes is off in the current project.

![A plugin turned off by project configuration](/images/g75-project-config.png)
