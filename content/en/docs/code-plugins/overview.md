---
title: "Code Plugin Overview"
weight: 10
---

## What a code plugin is

A code plugin is a plugin that adds a main process on top of a declarative plugin. Besides `contributes`, the manifest has a top-level field `main`
that names a program. When needed, Winc starts this program as a separate process, called the plugin process. The plugin process and Winc communicate
over standard input and standard output with JSON-RPC 2.0, and each message carries a `Content-Length` header. For the format, see [Protocol](/docs/code-plugins/protocol.md).

The responsibilities are divided as follows.

- **Winc is responsible for the interface.** The plugin process draws no controls and cannot access Winc's memory. It sends Winc page content made of nodes
  (`winc/render` and `winc/update`), Winc draws it with its own layout, fonts and theme, and sends events back to the process when the user clicks, types
  or scrolls. For nodes, see [Page Nodes](/docs/code-plugins/nodes.md).
- **The plugin process is responsible for content and logic.** It keeps its own state, decides what a page shows, handles events, reads and writes files and runs programs
  as needed, subscribes to document changes and provides completions, colors and markers.
- **Winc is responsible for permissions and lifecycle.** Everything the process does that involves files, programs and the editor is carried out by Winc and checked against the approved
  permissions, see [Code Plugin Permissions](/docs/code-plugins/permissions.md). For starting the process, idle exit and crash handling, see
  [Process Lifecycle](/docs/code-plugins/lifecycle.md).

```text
Winc window                                    Plugin process
  page tab / sidebar / panel / preview   <-- winc/render, winc/update ---   page content (nodes)
  click, input, scroll, keybinding       --- winc/click, winc/input ...-->  event handling
  files, programs, editor, permissions   <-- winc/readFile, winc/run ...--  requests sent as needed
```

Winc itself still does not run plugin code in its own process and does not give plugins a programming interface. The code of a code plugin runs in a separate process
and exchanges messages with Winc through the protocol.

## Differences from declarative plugins

[Overview](/docs/start/overview.md#what-a-plugin-is) explains that a declarative plugin contains no running code and can only start command-line programs. A code plugin adds
the following capabilities on top of that, and the rest is the same as a declarative plugin.

| Aspect               | Declarative plugin                                 | Code plugin                                                      |
| -------------------- | -------------------------------------------------- | ---------------------------------------------------------------- |
| Manifest             | The contributions under `contributes`              | Also a top-level `main`, and `contributes.pages`                 |
| Programs that run    | Commands, language servers and formatters are started by Winc when needed | Also a plugin process, started on demand and kept running, which exits after five idle minutes |
| Interface            | Fixed controls such as the command palette, menus, buttons and dialogs | Pages made of nodes sent by the plugin process, which can appear in tabs, the sidebar, collapsible sections below the file tree, panels, the terminal panel and previews |
| Relationship to documents | Commands run on file paths                    | Can subscribe to the content of text documents, provide completions, formatting, colors and line markers, and act as a viewer for a file type |
| Permissions          | Process permissions                                | Process permissions, plus `file`, `edit`, `keys`, `commands` and `projects`. Programs started by `main` must also be covered by process permissions |
| Data                 | Settings, runtime inputs                           | Same. The values of non-secret settings are sent to the process on initialization and when settings change |

What stays the same is as follows.

- **Declarative contributions work as usual.** A code plugin can also declare themes, languages, file types, snippets, keybindings, commands, menus,
  buttons, dialogs, settings and inputs. Their behavior, validation and priority are the same as in a declarative plugin, see [Contributions](/docs/contributions/_index.md).
- **The approval flow is unchanged.** The user must turn on and approve the plugin, and approval is tied to the plugin version and the declared permissions, see
  [Enabling and Approving](/docs/usage/enable-approve.md#approval). The confirmation dialog for community plugins also lists the programs it can start, and the main process
  program of a code plugin is listed there.
- **The rules for installing, updating, development plugins, localization and the `winc` version range are unchanged**, see [Installing, Updating and Removing](/docs/usage/install.md),
  [Development Plugins](/docs/usage/dev-plugins.md), [Localization](/docs/manifest/localization.md) and [Basic Fields](/docs/manifest/fields.md#winc).
- **The module switch is unchanged.** When the plugin module is off, no plugin, code plugins included, is read or started.

## Choosing between them

First decide whether a declarative plugin can meet the need. A declarative plugin does not need a program published for each platform, has a smaller permission scope and has fewer ways to fail.

| Need                                                       | Choice                   |
| ---------------------------------------------------------- | ------------------------ |
| Themes, file types, language definitions, syntax highlighting, snippets, keybindings | Declarative plugin |
| Run a command-line tool from the command palette, a menu or a button, and locate problems from its output | Declarative plugin command |
| Integrate a language server, formatter or fixer            | Declarative plugin       |
| Change settings and run a command from one dialog          | Declarative plugin dialog |
| Decide the interface yourself, including tables, lists, forms, images, animation and progress | Code plugin, page |
| Use your own viewer or editor when a type of file is opened, such as PDF, notebooks or databases | Code plugin, file page |
| Content that changes live with the current document, including previews, status bar text, colors and line markers | Code plugin, document subscriptions and preview pages |
| Add your own candidates to the completion list, or filter the candidates of a language server | Code plugin, completion |
| Logic that must keep state for a long time, such as staying connected to an external service and showing results on a page | Code plugin |

The cost of a code plugin is that the author must provide a launchable program for every target platform and maintain an implementation of the protocol. The permissions the user approves are usually larger,
for example reading and writing workspace files. Do not use a code plugin when a declarative plugin will do.

## Required Winc version

The `winc` field in the manifest must be written as a lower bound, namely the lowest version you developed and tested with that already includes `main` and `contributes.pages`.
For the syntax, see [Basic Fields](/docs/manifest/fields.md#winc). The official code plugins agent, ipynb, pdfium, image-annotator, typst and
sqlite-viewer all use `>=0.3.602`.

```json
{ "winc": ">=0.3.602" }
```

If the lower bound is missing or too low, an older Winc that does not recognize these fields ignores `main` and `pages` as unknown fields, so the plugin appears
to load but has no pages or actions. If a lower bound is set, an older Winc marks the plugin "Incompatible" and does not load its contributions, see
[Basic Fields](/docs/manifest/fields.md#winc). The manifest generated by `winc plugin new --code` sets `winc` to the version of the Winc that ran the command.

## Manifest fields involved

| Field                               | Purpose                                                              | See                                                   |
| ----------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| `main`                              | The launch command of the plugin process, applicable platforms, tracked document languages, completion declarations and precompiled programs | [Code Plugin Manifest](/docs/code-plugins/manifest.md) |
| `contributes.pages`                 | Declares pages and determines their title, location, opened file types and icon | [Declaring pages](/docs/code-plugins/manifest.md#declaring-pages), for behavior see [Pages](/docs/code-plugins/pages.md) |
| `page:<plugin id>.<page id>`        | One of the values for `command` in keybindings, menus and buttons, which opens a page | [Command targets](/docs/code-plugins/manifest.md#action-targets) |
| `main:<plugin id>.<action id>`      | One of the values for `command` in keybindings, menus and buttons, which hands an action to the plugin process | [Command targets](/docs/code-plugins/manifest.md#action-targets) |
| `permissions`                       | Adds `file` and `edit` beyond `process`, and the command of `main` must be covered | [Code Plugin Permissions](/docs/code-plugins/permissions.md) |
| `contributes.settings`              | The values of non-secret settings are sent to the process on initialization and on change | [Settings](/docs/contributions/settings.md) |
| `platforms`, `winc`, `requires`     | Same as in declarative plugins                                       | [Basic Fields](/docs/manifest/fields.md)              |

## Minimal example

The manifest below declares a plugin written in Python. The plugin process is `main.py` in the plugin folder, and the page `hello` is shown in a tab.

```json
{
  "id": "acme.hello",
  "name": "Acme Hello",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [{ "kind": "process", "command": "python3" }],
  "main": { "command": "python3 ${plugin:dir}/main.py" },
  "contributes": {
    "pages": [{ "id": "hello", "title": "Hello" }]
  }
}
```

- `python3` in `permissions` covers the program started by `main.command`. Without it, `main` is invalid, see
  [Code Plugin Manifest](/docs/code-plugins/manifest.md).
- `${plugin:dir}` is the plugin folder, and it is the only variable `main.command` can reference.
- The page has no `where`, so it is a tab page. After the user turns on and approves the plugin, choosing "Acme Hello: Open “Hello”" in the command palette
  opens the page, and only then does Winc start the plugin process.
- The process must reply to the page's `winc/pageOpened` with `winc/render` before the page shows any content. For how to write it, see
  [Tutorial](/docs/code-plugins/tutorial.md).

`winc plugin new --code <plugin id>` or "Settings → Plugins → Add Plugin → New Code Plugin" generates a complete code plugin
written with the Python 3 standard library, which has a page, a tab bar button, a setting and a keyboard action.

## Reading guide

On a first read, read this page, the [Tutorial](/docs/code-plugins/tutorial.md), the [Code Plugin Manifest](/docs/code-plugins/manifest.md) and
[Code Plugin Permissions](/docs/code-plugins/permissions.md) in that order, then look up the other pages when you need the parameters of a kind of message. For the list of all pages, see
[Code Plugins](/docs/code-plugins/_index.md), and for which page describes each message, see the [full message index](/docs/code-plugins/protocol.md#complete-message-index).
