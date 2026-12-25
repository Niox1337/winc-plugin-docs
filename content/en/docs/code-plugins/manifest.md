---
title: "Code Plugin Manifest"
weight: 30
---

A code plugin's manifest is an ordinary `plugin.json`. The format, `id`, `version`, `winc`, `platforms`,
`permissions`, localization and so on are the same as in [Basic Fields](/docs/manifest/fields.md). This page covers
only what code plugins add, including the top-level fields `main` and `contributes.pages`, and two new targets in
keybindings, menus and buttons.

## Fields of main

`main` is a top-level object in the manifest that declares the plugin process. A valid `main` is the prerequisite for
pages and `main:` actions.

| Field        | Type             | Required | Description                                                          |
| ------------ | ---------------- | -------- | -------------------------------------------------------------------- |
| `command`    | string or object | Yes      | The command line that starts the plugin process, or a command line chosen per platform, see [command](#command) below |
| `platforms`  | string array     | No       | The platforms the process can run on, with the values `"macos"`, `"linux"` and `"windows"`, which must be included in the top-level `platforms`. When omitted, the top level is used |
| `documents`  | string array     | No       | The language identifiers of the text documents the process tracks, where `"*"` means all languages. At most 64 items, see [documents](#documents) below |
| `documentPatterns` | string array | No | File name patterns such as `*.http` that decide which documents the process tracks, alone or together with `documents`. At most 32 items, see [documentPatterns](#documentpatterns) below |
| `completion` | object           | No       | The declaration that the process takes part in completion lists, see [completion](#completion) below |
| `formatting` | object           | No       | The declaration that the process formats documents, see [formatting](#formatting) below |
| `worktrees`  | boolean          | No       | Whether Winc starts the process when it creates a Git worktree, so that the process receives `winc/worktreeCreated`. Default `false`, see [Folders and Worktrees](/docs/code-plugins/capabilities.md#folders-and-worktrees) |
| `messages`   | boolean          | No       | Whether Winc starts the process when the same plugin in another window sends `winc/postMessage`, so that the process receives `winc/message`. Default `false`, see [Messages between windows](/docs/code-plugins/capabilities.md#messages-between-windows) |
| `binaries`   | object           | No       | Precompiled program archives declared per platform and architecture, see [binaries](#binaries) below |

Unknown fields in `main` are ignored and reported as problems, and `main` takes effect as usual.

When `main` is invalid, Winc reports the reason and ignores the whole `main`, and the plugin's declarative
contributions load as usual. In that case every `pages` entry is dropped with the report "the plugin has no valid
top-level "main", so it is ignored". `main:` targets are handled the same way, and `page:` targets are reported as
"is not a page of this plugin" because the page does not exist.

### command

`command` can be written as a string, or as an object with a value per platform.

```jsonc
// String
{ "main": { "command": "python3 ${plugin:dir}/main.py" } }

// Per-platform value
{
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/acme-viewer",
      "linux": "${plugin:dir}/.winc-bin/acme-viewer",
      "windows": "${plugin:dir}/.winc-bin/acme-viewer.exe"
    }
  }
}
```

- The command line is split into words on whitespace. Characters inside single quotes are kept as they are, and
  inside double quotes `\"` and `\\` are escapes. The first word is the program and the rest are arguments. A command
  with unpaired quotes is invalid.
- **It is not started through a shell.** Pipes, redirection and variable expansion have no effect, and anything
  written is just ordinary argument text.
- `${plugin:dir}` is substituted after the split, so it stays one argument even when the plugin folder's path
  contains spaces.
- When the program name has no path separator, it is looked up in the `PATH` of the user's login shell. On Windows, a
  program name without an extension is looked up as `<name>.exe`. A program that contains `/`, or on Windows contains
  `\` or `:`, is used as a path. When the program cannot be found, the process fails to start, see
  [Process Lifecycle](/docs/code-plugins/lifecycle.md).
- The keys of the object form can only be `"macos"`, `"linux"`, `"windows"` and `"default"`. Any other key makes
  `main` invalid, and at least one entry is required. The applicable platforms are taken from `platforms` (the
  top-level `platforms` when omitted, and all three platforms when that is omitted too). Each applicable platform uses
  the key written for it, or `default` when there is none. A platform with neither cannot start the process and no
  longer counts as an applicable platform. Writing a key for a platform that is not applicable makes `main` invalid.
- Only the variable `${plugin:dir}`, the plugin folder, can be referenced. Referencing any other variable makes `main`
  invalid.
- The program that starts must be covered by the plugin's process permissions, checked for every applicable platform,
  see [Permissions that cover main](#permissions-that-cover-main) below.

### Permissions that cover main

A permission must cover the first word of the command line, with the same rules as the direct launch of a declarative
command, see [Permissions](/docs/manifest/permissions.md#override-rules).

| Permission as written                                                     | `main.command` it covers                                  |
| ------------------------------------------------------------------------- | --------------------------------------------------------- |
| `"process"`                                                               | Any command                                               |
| `{ "kind": "process", "command": "python3" }`                             | Commands whose program is `python3`, with any arguments   |
| `{ "kind": "process", "command": "python3", "args": ["${plugin:dir}/main.py"] }` | Commands whose program is `python3` and whose arguments start with `${plugin:dir}/main.py` |
| `{ "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-viewer" }` | Commands whose program is exactly `${plugin:dir}/.winc-bin/acme-viewer` |

The comparison uses the original text from before `${plugin:dir}` is substituted. When the program is written as a
path, a permission for a bare program name does not cover it, so use the last form or `"process"`. When a program on
Windows has both a `.exe` form and an extensionless form, write one permission for each, as the official plugins do.

After the user revokes the permission that covers `main`, the process can no longer start and the plugin's
"Problems" reports "main: permission does not cover …". See
[Code Plugin Permissions](/docs/code-plugins/permissions.md).

### platforms

`platforms` is written the same way as the top-level `platforms` (see
[Platforms and Per-Platform Values](/docs/manifest/platforms.md)), but it can only list platforms that the top level
already lists, and it cannot be empty or contain duplicates. When this machine's platform is not among the process's
applicable platforms, the plugin still loads, but the process cannot start and pages and actions are unavailable. An
object-form `command` narrows the applicable platforms further to the platforms it gives a command for.

### documents

`documents` lists language identifiers, and the process subscribes to the content of text documents of those
languages.

- An array of non-empty strings, at most 64 items. `"*"` means all languages. Duplicate items are kept once. Language
  identifiers are not validated.
- The subscription covers text documents in the window that are already read into memory and no larger than 16 MiB.
  A document that has a path on disk must also pass the file permission check, see
  [Code Plugin Permissions](/docs/code-plugins/permissions.md).
- When a document matches, Winc starts the process and sends `winc/documentOpened`, `winc/documentChanged` and
  `winc/documentClosed`, see [Text Documents](/docs/code-plugins/documents.md). A process that is tracking documents
  does not exit when idle.
- While a preview page is shown, the process also subscribes to the source document the preview belongs to, without
  needing `documents`, see [Document Views and Previews](/docs/code-plugins/document-views.md).
- The languages in `formatting.languages` are tracked as well, as if they were listed in `documents`.

### documentPatterns

`documentPatterns` lists file name patterns. It suits files that have no language of their own in Winc, and plugins that care
about only a few files of a language. Supported since capability revision 45.

```jsonc
// Every file named *.http or *.rest, whatever its language is
{ "main": { "command": "node ${plugin:dir}/main.js", "documentPatterns": ["*.http", "*.rest"] } }

// Only the YAML files with these names
{ "main": { "command": "node ${plugin:dir}/main.js", "documents": ["yaml"], "documentPatterns": ["Taskfile.*", "*.compose.yml"] } }
```

- An array of 1 to 32 different patterns. A pattern is compared with the file name only, so it cannot contain `/`, `\` or `:`. `*` matches
  any number of characters and `?` matches one character. Case is ignored for files on Windows.
- Without `documents`, documents of every language are tracked when their file name matches a pattern. With `documents`, both the
  language and the file name must match.
- A document without a file does not match any pattern.
- The languages in `formatting.languages` are tracked whatever the file name is.
- The other rules for tracked documents are the same as for [documents](#documents).

### completion

`completion` lets the process add candidates to the completion list. For the protocol see
[Completion](/docs/code-plugins/completion.md).

| Field               | Type         | Required | Description                                                          |
| ------------------- | ------------ | -------- | -------------------------------------------------------------------- |
| `languages`         | string array | Yes      | The languages whose documents Winc asks the process about, where `"*"` means all languages. Non-empty, at most 64 items |
| `triggerCharacters` | string array | No       | Characters that open completion immediately after they are typed, each exactly one character. At most 16 items, and duplicates are kept once |
| `transform`         | boolean      | No       | When `true`, Winc also sends the language server's candidates to the process, which filters and reorders them. Default `false` |

`languages` only decides which documents are asked about. The process must also track those documents through
`documents` or `documentPatterns`, and documents that are not tracked are not asked about.

### formatting

`formatting` lets the process format documents for Format Document, Format Selection and format on save. For the order
in which formatters are chosen and for the protocol, see [Formatting](/docs/code-plugins/formatting.md).

| Field       | Type         | Required | Description                                                          |
| ----------- | ------------ | -------- | -------------------------------------------------------------------- |
| `languages` | string array | Yes      | The languages of the documents the process formats, where `"*"` means all languages. Non-empty, at most 64 items, and duplicates are kept once |

The process tracks the documents of these languages without listing them in `documents`. Winc starts the process when
it is not running and a document of these languages is formatted.

### binaries

`binaries` declares precompiled programs. Winc downloads and extracts them when the plugin is installed or updated, so
the plugin does not need to ship executables in its repository. The keys are combinations of platform and
architecture: `macos-arm64`, `macos-x64`, `linux-arm64`, `linux-x64`, `windows-arm64` and `windows-x64`. The platform
in a key must be among the applicable platforms.

| Field    | Type    | Required | Description                                                           |
| -------- | ------- | -------- | --------------------------------------------------------------------- |
| `url`    | string  | Yes      | The address of a ZIP archive, which must start with `https://`, contain no whitespace or control characters, and be at most 2048 bytes. Redirects are allowed |
| `sha256` | string  | Yes      | The SHA-256 of the archive content, 64 lowercase hexadecimal digits   |
| `size`   | integer | Yes      | The size of the archive in bytes, 1 to 268435456 (256 MiB)            |

Installing and updating behave as follows.

- When the source is a Git repository, a folder or a ZIP archive, Winc takes the manifest entry that applies to this
  machine's platform and architecture (the architecture must be arm64 or x64), downloads that archive, checks the byte
  count and the SHA-256, and extracts it into the plugin folder's `.winc-bin`. Any `.winc-bin` in the source is
  replaced. The download uses `curl`, or `wget` when `curl` is not installed, and waits at most 600 seconds.
- Files in the archive are placed directly under `.winc-bin`, so a program at the root of the archive is written in
  the manifest as `${plugin:dir}/.winc-bin/<program name>`. Files marked executable in the archive are executable after
  extraction on macOS and Linux. The `__MACOSX` folder and files starting with `._` are skipped. Entry names must
  follow the path rules in [Directory Layout and Paths](/docs/start/layout.md#path-rules).
  `.winc-bin` also contains a `.sha256` file that records the archive's SHA-256, which is used at update time to tell
  whether the program has changed.
- The selection dialog before installing and the replacement confirmation state "Downloads \<size> from \<host>".
- When `binaries` is declared but there is no entry for this machine, installation fails with "The plugin
  "\<plugin name>" has no program for \<platform> \<architecture>." A failed download reports "Couldn’t download the
  program for \<plugin name>: \<reason>", and a size or SHA-256 mismatch reports "The program downloaded for \<plugin
  name> doesn’t match the size or SHA-256 that the plugin declares, so nothing was changed."
- **When nothing is downloaded.** A development plugin is loaded in place from its folder, and Winc downloads nothing,
  so you must put the programs into `.winc-bin` yourself. A plugin that does not declare `binaries` downloads nothing
  either.
- Downloads happen only at install and update time. Winc does not download while the plugin is running.

A plugin that declares `binaries` usually uses a script after publishing to write the address, digest and size of each
platform's archive into the manifest, see [Localization, Icons and Packaging](/docs/code-plugins/packaging.md).

## Declaring pages

Each entry in the `contributes.pages` array declares one page. The page's content is drawn by the plugin process, and
without a valid `main` all pages are dropped. A plugin can declare at most 32 pages, and extra entries are ignored with
the report "exceeds the limit of 32 items and was ignored".

| Field     | Type         | Required    | Description                                                                          |
| --------- | ------------ | ----------- | ------------------------------------------------------------------------------------ |
| `id`      | string       | Yes         | The page identifier within the plugin, containing only lowercase letters, digits, `-` and `_`, with no dot, and unique within the plugin |
| `title`   | string       | Yes         | The page title, non-empty. It can be written as `%key%` to reference a translation. A tab page's tab shows it, and a file page's tab shows the file name |
| `where`   | string       | No          | Where the page is shown, one of `"tab"` (default), `"sidebar"`, `"section"`, `"panel"`, `"dock"` and `"preview"` |
| `opens`   | string array | No          | File name patterns of the files this page opens, which makes the page a file page. Non-empty, at most 32 items |
| `preview` | object       | Conditional | Required when `where` is `"preview"`, and cannot be written for other locations      |
| `icon`    | string       | No          | The icon, a built-in icon of the form `winc:<name>`, or the relative path of an SVG file in the plugin folder |

### Locations

| `where`     | Page kind    | Instances                                         | How it is opened                                         |
| ----------- | ------------ | ------------------------------------------------- | -------------------------------------------------------- |
| `"tab"`     | Tab page     | One tab without `opens`, one tab per file with `opens` | A `page:` target, the command palette, or opening a matching file |
| `"sidebar"` | Sidebar page | One per window                                    | A `page:` target, or selecting it in the sidebar's view switcher |
| `"section"` | Section page | One per window                                    | A `page:` target, or expanding the section below the file tree |
| `"panel"`   | Panel page   | One per window, and the panel shows one page at a time | A `page:` target shows or collapses the panel, and so does the button at the right end of the status bar |
| `"dock"`    | Dock page    | One tab per window in the terminal panel           | A `page:` target shows the terminal panel and selects the tab |
| `"preview"` | Preview page | One per preview                                   | Selecting it in the document's preview menu, or a `page:` target |

For how each location is drawn, opened, closed, numbered and persisted, see [Pages](/docs/code-plugins/pages.md). For
previews, see [Document Views and Previews](/docs/code-plugins/document-views.md).

### opens

`opens` lists file name patterns, where `*` matches any number of characters and `?` matches one character. After the
plugin is turned on and approved, when a matching file is opened from the file tree, quick open, the command line or a
restored session, Winc opens it in a tab of this page instead of the text editor. Each file gets one tab, and the tab's
title is the file name.

- Each item is a non-empty file name that contains no `/`, `\`, `:` or control characters. It cannot be `.` or `..` and
  cannot repeat.
- `opens` cannot be used together with `"sidebar"`, `"section"`, `"panel"`, `"dock"` or `"preview"` in `where`.
- For the choice when several pages match the same file, the "Open With" menu, the default viewer, and the switch that
  turns off file pages on the plugin's settings page, see [Pages](/docs/code-plugins/pages.md).

### preview

`preview` must be written when `where` is `"preview"`. It decides which documents the page appears as a preview for.

| Field       | Type         | Required | Description                                                          |
| ----------- | ------------ | -------- | -------------------------------------------------------------------- |
| `languages` | string array | No       | Language identifiers to match exactly, including unnamed documents. Non-empty, at most 32 items, no duplicates |
| `patterns`  | string array | No       | File name patterns to match, written the same way as in `opens`      |

At least one of `languages` and `patterns` must be written, otherwise `preview` is invalid. `preview` cannot be used
together with `opens`, and cannot be written on a page in any other location.

### icon

- A built-in icon is written as `winc:<name>`, and for the names see [Buttons](/docs/contributions/buttons.md#icons).
  When the name does not exist, the entry is invalid.
- A file icon must have the extension `.svg` (case-insensitive), with a path relative to the plugin folder that
  follows the path rules in [Directory Layout and Paths](/docs/start/layout.md#path-rules). It cannot pass through a
  symbolic link and must be no larger than 16 KiB. The icon uses only the opacity of its shapes, is drawn in the color
  of its location and follows the theme, with the same rules as button icons, see
  [Buttons](/docs/contributions/buttons.md#icons). When the file is missing, too large or cannot be parsed, the plugin's
  "Problems" reports "Couldn’t load plugin icon …: \<reason>.", and the page loads as usual with the default icon.
- The icon is used for the sidebar's view switcher, the tab of a tab page, and the status bar button of a panel page.
  When there is no icon, a stacked-layers icon, a package icon and a panel icon are used respectively. A file page's
  tab always shows the file's own icon, and a dock page's tab shows only the title.

## Action targets

In keybindings, menus and buttons, the `command` field gains two more targets besides commands, snippets and dialogs.
For how to write them see [Command Targets](/docs/manifest/targets.md).

| Form                              | Effect                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `page:<plugin id>.<page id>`      | Opens this plugin's page. A tab page opens or switches to its tab, a sidebar page shows that view, a section page shows the file view and expands the section, a panel page shows the panel or collapses it when already shown, a dock page shows the terminal panel and selects its tab, and a preview page is selected as the current document's preview |
| `main:<plugin id>.<action id>`    | Hands the action to the plugin process, which receives `winc/action` whose `context` describes the source and object of the trigger |

- `<plugin id>` must be this plugin's identifier. Referencing another plugin's page or action makes the entry invalid,
  with the report "is not a page of this plugin" or "is not an action of this plugin". The dot in an identifier is
  split at the last one, so for `main:acme.notes.capture` the plugin is `acme.notes` and the action is `capture`.
- The page id must be a declared page. Action ids are not declared in the manifest, and anything that matches
  `[a-z0-9_-]+` works, with the meaning decided by the process.
- Without a valid `main`, both targets make the entry invalid.
- When the plugin that owns the page or action is not turned on, not approved, or its process command is excluded by
  permissions or platform, the corresponding buttons and menu items are not shown and the keybindings do not work. The
  "Buttons and Commands" group on the plugin's settings page states the reason, see
  [Diagnosing Problems](/docs/usage/diagnostics.md#when-buttons-and-commands-are-shown).
- The meaning of `where`, `title`, `icon` and `when` on buttons and menu items is unchanged. The object of an action is
  passed to the process by the `context` of `winc/action`, and the position in a menu `where` (file, folder, tab,
  editor area, selection, project and the Git menus) decides the `target` in it, see
  [Protocol](/docs/code-plugins/protocol.md).
- Users can write entries for these two targets in `keyboard.shortcuts`, with the same rules for rebinding as for other
  targets, see [Keybindings](/docs/contributions/keybindings.md#rebinding-by-users).
- Declarative commands (`commands`) and dialog buttons cannot use these two targets. When a dialog button uses them,
  the dialog is unavailable and the plugin's "Problems" reports that the button's command is neither a built-in
  command nor a command of an enabled plugin. To trigger the process from a dialog, use a menu, button or keybinding
  instead.
- Actions do not appear in the command palette. Pages do, with the title `<plugin name>: Open “<page title>”`. The
  command palette also has "\<plugin name>: Restart Process" and "\<plugin name>: Show Output" for each code plugin.

## When the process starts

The plugin process does not start when Winc starts or when the plugin is turned on. It starts only the first time the
window needs it. The following situations start the process.

| Situation                                                              | Description                                                          |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Opening a page                                                         | Opening a tab page, showing a sidebar, panel or dock page for the first time, expanding a section for the first time, opening a file that matches `opens`, showing a preview page |
| Running a `main:` action                                               | Through a button, menu item or keybinding                            |
| The window has a text document that matches `documents` or `documentPatterns` | The document is already read into memory and no larger than 16 MiB. Deferred when the process crashed recently, see below |
| Formatting a document whose language is in `formatting.languages`      | Format Document, Format Selection or format on save, see [Formatting](/docs/code-plugins/formatting.md) |
| Winc creates a Git worktree in the window                              | Only when `main.worktrees` is `true`                                 |
| The same plugin in another window sends `winc/postMessage`             | Only when `main.messages` is `true`                                  |
| The user clicks "Restart" on a page, or uses "Restart process"         | A forced start, not subject to the crash count limit                 |
| Permissions or the start command change, or after switching folders, and the window still has pages of the plugin | Winc restarts the process and resends those pages |

After the start, Winc first sends `winc/initialize`, then tells the process again about the open pages, one by one,
with `winc/pageOpened`, and only then the other messages queued during startup. For when the process exits and how a
crash is handled, see [Process Lifecycle](/docs/code-plugins/lifecycle.md).

Merely turning on the plugin, merely starting Winc, or merely seeing the plugin in the plugin list does not start the
process. There is at most one process per plugin per window.

## Validation and errors

The manifest checks for a code plugin are the same as for a declarative plugin (see
[Validation and Editor Support](/docs/manifest/validation.md)). The problems are listed in the plugin's "Problems"
group under "Settings → Plugins", and are also printed by `winc plugin check`. Problems with `main` start with
`plugin.json:` and the path is written like `main.command` or `main.binaries.macos-arm64.url`. Problems with pages and
action targets are written like `pages[index] (page id): …` and `buttons[index] (command): …`.

One line of `winc plugin check` output looks like the following.

```text
plugin.json:8:23: Error: "main.command" runs "python3", which is not covered by "permissions". Add "process", or cover only this program with {"kind": "process", "command": "python3"}
```

| Location                         | Cause                                                          | Message                                                                    |
| -------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `main`                           | Not an object                                                  | "main" must be an object                                                   |
| `main.command`                   | Missing                                                        | Missing required field "main.command"                                      |
| `main.command`                   | Not a non-empty string or object, or the command line has unpaired quotes | "main.command" must be a non-empty string / "main.command" is not a single program call, and only the "process" permission can cover it |
| `main.command`                   | The object has a key other than `macos`, `linux`, `windows` and `default` | Ignored unknown key "main.command.…", the available keys are …  |
| `main.command`                   | The object has no applicable platform                          | "main.command" cannot be empty                                             |
| `main.command.<platform>`        | A key is written for a platform that is not applicable         | "linux" in "main.command.linux" is not in the top-level "platforms"        |
| `main.command`                   | References a variable other than `${plugin:dir}`               | … in "main.command" cannot be used in "main", which can only reference ${plugin:dir}. For an unknown variable: "… uses unknown variable …" |
| `main.command`                   | The program is not covered by a permission                     | "main.command" runs "…", which is not covered by "permissions". …          |
| `main.command`                   | The program has a permission with arguments but the arguments do not match | "main.command" starts "…", but its permission requires "args" to start with … |
| `main.platforms`                 | Not a string array, an invalid platform name, not in the top-level `platforms`, duplicated or empty | "main.platforms[N]" …, "main.platforms" cannot be empty |
| `main.documents`                 | Not a string array or contains an empty string                 | "main.documents" must be an array of strings / "main.documents[N]" must be a non-empty string |
| `main.documents`                 | More than 64 items                                             | Exceeds the limit of 64 items and was ignored                              |
| `main.documentPatterns`          | Not a string array, or empty                                   | "main.documentPatterns" must be an array of strings / "main.documentPatterns" cannot be empty |
| `main.documentPatterns`          | More than 32 items                                             | "main.documentPatterns" has more than 32 items                             |
| `main.completion`                | Not an object, or `languages` is missing                       | "main.completion" must be an object / Missing required field "main.completion.languages" |
| `main.completion.languages`      | Empty or more than 64 items                                    | "main.completion.languages" cannot be empty / Exceeds the limit of 64 items and was ignored |
| `main.completion.triggerCharacters` | More than 16 items, or an item is not a single character    | "main.completion.triggerCharacters" exceeds the limit of 16 items / "…[N]" must be a single character |
| `main.completion.transform`      | Not a boolean                                                  | "main.completion.transform" must be true or false                          |
| `main.formatting`                | Not an object, or `languages` is missing                       | "main.formatting" must be an object / Missing required field "main.formatting.languages" |
| `main.worktrees`                 | Not a boolean                                                  | "main.worktrees" must be true or false                                     |
| `main.messages`                  | Not a boolean                                                  | "main.messages" must be true or false                                      |
| `main.formatting.languages`      | Empty or more than 64 items                                    | "main.formatting.languages" cannot be empty / Exceeds the limit of 64 items and was ignored |
| `main.binaries`                  | Not an object or empty                                         | "main.binaries" must be an object / "main.binaries" cannot be empty        |
| `main.binaries.<key>`            | The key is not one of the six combinations                     | The value "…" of "main.binaries.…" is invalid, the available values are "macos-arm64", … |
| `main.binaries.<key>`            | The platform in the key is not among the applicable platforms  | "windows" in "main.binaries.windows-x64" is not in the top-level "platforms" |
| `main.binaries.<key>.url`        | Not an `https://` address, or contains whitespace or control characters | The value "…" of "…url" is invalid, it must be an address that starts with https:// and has no whitespace or control characters |
| `main.binaries.<key>.url`        | More than 2048 bytes                                           | "…url" exceeds the limit of 2048 bytes                                     |
| `main.binaries.<key>.sha256`     | Not 64 lowercase hexadecimal digits                            | The value "…" of "…sha256" is invalid, it must be 64 lowercase hexadecimal digits |
| `main.binaries.<key>.size`       | Missing, not an integer or out of range                        | Missing required field "…size" / The value … of "…size" is not an integer / "…size" must be an integer from 1 to 268435456 |
| `pages[N]`                       | There is no valid `main`                                       | the plugin has no valid top-level "main", so it is ignored                 |
| `pages[N]`                       | More than 32                                                   | Exceeds the limit of 32 items and was ignored                              |
| `pages[N].id`                    | Contains disallowed characters such as uppercase letters or spaces | The value "…" of "id" is invalid, an identifier can contain only lowercase letters, digits, - and _ |
| `pages[N].id`                    | Contains a dot                                                 | The value "…" of "id" contains a dot, … use - or _ instead                 |
| `pages[N].id`                    | Duplicates an earlier page                                     | The value "…" of "id" is already used by an earlier page                   |
| `pages[N].where`                 | Not one of the six values                                      | The value "…" of "where" is invalid, the available values are "tab", "sidebar", "section", "panel", "dock" or "preview" |
| `pages[N].preview`               | `where` is `preview` but there is no `preview`                 | Missing required field "preview"                                           |
| `pages[N].preview`               | `where` is not `preview` but `preview` is written              | "preview" cannot be used together with "where"                             |
| `pages[N].opens`                 | Used together with `sidebar`, `section`, `panel`, `dock` or `preview` | "opens" cannot be used together with "where"                               |
| `pages[N].opens[M]`              | Contains `/`, `\`, `:` or control characters, or is `.` or `..` | The value "…" of "opens[M]" is invalid, it must be a file name without / and cannot use names or characters that Windows disallows |
| `pages[N].opens`                 | Empty, more than 32 items or duplicated                        | "opens" cannot be empty / "opens" exceeds the limit of 32 items / … in "opens[M]" appears more than once |
| `pages[N].preview`               | Neither `languages` nor `patterns` is present                  | "preview" cannot be empty                                                  |
| `pages[N].icon`                  | Not a built-in icon, or the file extension is not `.svg`       | The value "…" of "icon" is not a built-in icon, the built-in icons are … / "icon" must be an SVG file |
| `command` of a keybinding, menu or button | The page is not declared by this plugin               | The value "…" of "command" is not a page of this plugin                    |
| Same as above                    | The action's plugin id is not this plugin                      | The value "…" of "command" is not an action of this plugin                 |
| Same as above                    | The referenced page has errors                                 | The value "…" of "command" is a page of this plugin that has errors, see pages[N] |

Problems with page icon files are reported in the plugin's "Problems" when Winc loads the plugin, in the form
"Couldn’t load plugin icon \<path>: \<reason>.", where the reason is "The file doesn't exist", "it isn't a regular file
inside the plugin folder", "it exceeds 16 KiB" or "it isn't a valid SVG image".

## Examples

### A script plugin with pages, actions and menus

A notes plugin written in Python, with a sidebar page, a tab bar button, a keybinding action and a file tree menu. The
process can only start `main.py` with `python3`, and can read and write files in the workspace.

```json
{
  "id": "acme.notes",
  "name": "Acme Notes",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "python3", "args": ["${plugin:dir}/main.py"] },
    "file"
  ],
  "main": { "command": "python3 ${plugin:dir}/main.py" },
  "contributes": {
    "pages": [
      { "id": "list", "title": "Notes", "where": "sidebar", "icon": "winc:list" },
      { "id": "editor", "title": "Note" }
    ],
    "buttons": [
      { "command": "page:acme.notes.editor", "where": "tabBar", "title": "New note", "icon": "winc:file" }
    ],
    "keybindings": [
      { "key": "ctrl+alt+n", "command": "main:acme.notes.capture" }
    ],
    "menus": [
      {
        "command": "main:acme.notes.add-file",
        "where": ["file"],
        "title": "Add to Notes",
        "when": { "extensions": ["md", "txt"] }
      }
    ]
  }
}
```

### A file page with a precompiled program

Adapted from the official plugin pdfium with `binaries` added. It uses its own viewer when `*.pdf` is opened, and the
program is downloaded when the plugin is installed. The plugin declares the `file` permission. A page does not need it
to read the very file it displays, see [Code Plugin Permissions](/docs/code-plugins/permissions.md).

```json
{
  "id": "acme.viewer",
  "name": "Acme Viewer",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-viewer" },
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-viewer.exe" },
    "file"
  ],
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/acme-viewer",
      "linux": "${plugin:dir}/.winc-bin/acme-viewer",
      "windows": "${plugin:dir}/.winc-bin/acme-viewer.exe"
    },
    "platforms": ["macos", "linux", "windows"],
    "binaries": {
      "macos-arm64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-macos-arm64.zip",
        "sha256": "aad318dfc7e559666848f13bb77a2b6f1e85bad6a53a32866dda7de761fdfd27",
        "size": 4194304
      },
      "macos-x64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-macos-x64.zip",
        "sha256": "528161b1768c8c4e2405591e8734e57acaaffc4b0f45aa74f14deb430d8b104c",
        "size": 4300800
      },
      "linux-arm64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-linux-arm64.zip",
        "sha256": "17d46d4991b2edd5e445342a72ba0cb7cf09e4849b5e98c16408ce11e05c7388",
        "size": 4096000
      },
      "linux-x64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-linux-x64.zip",
        "sha256": "2cc29203eb8483cf10595a15013d5b2e6305a1472b38c933ef0cbaaa27989735",
        "size": 4208640
      },
      "windows-arm64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-windows-arm64.zip",
        "sha256": "604d41bacaf2d2d45aa875439af0ee31dc84692ae22365e6111e38a3310c1c01",
        "size": 4412416
      },
      "windows-x64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-windows-x64.zip",
        "sha256": "627893b5f407bcb9d0f52cd7d440c7f09215ae3725f5600356554a73ae06efbd",
        "size": 4521984
      }
    }
  },
  "contributes": {
    "pages": [
      { "id": "pdf", "title": "PDF", "opens": ["*.pdf"], "icon": "icons/pdf.svg" }
    ]
  }
}
```

### A preview page

Adapted from the official plugin typst, which provides a live preview for typst documents. The page appears in the
document's preview menu and in the command palette only when the current document matches `preview`.

```json
{
  "id": "acme.typst-preview",
  "name": "Acme Typst Preview",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/typst-preview" },
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/typst-preview.exe" },
    "file"
  ],
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/typst-preview",
      "linux": "${plugin:dir}/.winc-bin/typst-preview",
      "windows": "${plugin:dir}/.winc-bin/typst-preview.exe"
    }
  },
  "contributes": {
    "pages": [
      {
        "id": "typeset",
        "title": "Typst preview",
        "icon": "icons/preview.svg",
        "where": "preview",
        "preview": { "languages": ["typst"], "patterns": ["*.typ"] }
      }
    ]
  }
}
```

### A panel plugin that tracks documents and takes part in completion

The process tracks Python documents, offers candidates when `.` or `(` is typed, and provides a panel page. The process
can read these documents and files in the workspace, but cannot modify them.

```json
{
  "id": "acme.hints",
  "name": "Acme Hints",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [{ "kind": "process", "command": "python3" }, "file"],
  "main": {
    "command": "python3 ${plugin:dir}/hints.py",
    "documents": ["python"],
    "completion": {
      "languages": ["python"],
      "triggerCharacters": [".", "("],
      "transform": false
    }
  },
  "contributes": {
    "pages": [
      { "id": "hints", "title": "Hints", "where": "panel", "icon": "winc:help" }
    ],
    "keybindings": [
      { "key": "ctrl+alt+h", "command": "page:acme.hints.hints" }
    ]
  }
}
```
