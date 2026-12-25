---
title: "Overview"
weight: 10
aliases:
  - "/docs/overview/"
---

## What a plugin is

A Winc plugin is a folder that contains a manifest, `plugin.json`, and the resource files the manifest refers to.
The manifest declares what the plugin provides to Winc. These items are called *contributions* and are written in
the `contributes` field. After reading the manifest, Winc merges each contribution into the existing lookup of the
matching feature, so it takes effect through the same code as the values users enter in settings.

There are two kinds of plugins, and the second is a superset of the first.

- A **declarative plugin** has only a manifest and resource files. It contains no code that runs inside the Winc
  process, and Winc offers it no programming interface. The only things it can start are external programs, such
  as language servers, formatters and command-line tools, and it must declare permissions for them in advance and
  have them approved by the user.
- A **code plugin** adds `main` to the manifest, which names a program supplied by the plugin author. Winc starts
  it as a separate process on demand and exchanges JSON-RPC messages with it over standard input and output. The
  process can draw its own pages, read and write files and documents, and provide completions, colors and
  markers. Winc still draws the pages, and everything the process does goes through Winc and is checked against
  the approved permissions. A code plugin can use all the declarative contributions as well. See
  [Code Plugins](/docs/code-plugins/_index.md).

Do not use a code plugin for anything a declarative plugin can do. A declarative plugin does not need a program
published for each platform, asks for fewer permissions and has fewer ways to go wrong. For how to choose between
the two, see [Choosing between them](/docs/code-plugins/overview.md#choosing-between-them).

## Contributions at a glance

| Contribution | Manifest field | Purpose | Starts a program |
| ---- | -------- | ---- | ------------ |
| [Themes](/docs/contributions/themes.md) | `themes` | Adds light or dark themes | No |
| [File Types](/docs/contributions/file-types.md) | `languages` | Adds extensions and file names to existing languages | No |
| [Language Definitions](/docs/contributions/language-definitions.md) | `languages`, `grammarFragments` | Defines new languages, optionally with syntax highlighting rules | No |
| [File Icons](/docs/contributions/file-icons.md) | `fileIcons` | Replaces file icons by extension or file name | No |
| [Interface Languages](/docs/contributions/interface-languages.md) | `localizations` | Adds languages to the interface of Winc | No |
| [Language Servers](/docs/contributions/language-servers.md) | `languageServers` | Assigns a language server to a language | Yes |
| [Debug Adapters](/docs/contributions/debuggers.md) | `debuggers` | Provides a debug adapter for a language | Yes |
| [Formatters and Fixers](/docs/contributions/formatters.md) | `formatters`, `fixers` | Assigns formatting and automatic fix commands to a language | Yes |
| [Snippets](/docs/contributions/snippets.md) | `snippets` | Provides snippets for a language, shown in the completion list and the command palette | No |
| [Keybindings](/docs/contributions/keybindings.md) | `keybindings` | Binds keys to built-in commands, plugin commands or snippets | No |
| [Commands](/docs/contributions/commands.md) | `commands` | Adds commands that run programs to the command palette, and can refer to the current file | Yes |
| [Menus](/docs/contributions/menus.md) | `menus` | Adds commands to the context menus of the file tree, tabs, the editor area and the Git view | No |
| [Buttons](/docs/contributions/buttons.md) | `buttons` | Adds buttons that run commands to the plugin bar, the tab bar and the status bar | No |
| [Quick Open Sources](/docs/contributions/quick-open.md) | `pickerProviders` | Lists the output of a command in Quick Open and runs another command with the chosen item | Yes |
| [Settings](/docs/contributions/settings.md) | `settings` | Declares settings that users can change and commands can refer to | No |
| [Runtime Inputs](/docs/contributions/inputs.md) | `inputs` | Declares values to ask the user for before a command runs, optionally remembered per project | No |
| [Dialogs](/docs/contributions/dialogs.md) | `dialogs` | Changes settings and inputs together in one dialog, with buttons that run commands | No |
| [Pages](/docs/code-plugins/pages.md) | `pages` | Pages that a code plugin draws in tabs, the sidebar, collapsible sections below the file tree, panels, the terminal panel or previews | Yes, requires `main` |

## What plugins cannot do

- Run code inside the Winc process. When you need code, use a code plugin, whose process runs outside Winc.
- A declarative plugin has no custom panels or views. Winc decides the layout and style of menu items, buttons and
  dialogs. Your own interface is provided by the pages of a code plugin.
- A declarative plugin cannot generate its menus, buttons or commands at run time. Lists that are only known at run time, such as the tasks of
  a project, can be offered in [Quick Open](/docs/contributions/quick-open.md). Problem locations in command output can be declared with
  [Problem Patterns](/docs/contributions/problem-patterns.md), and candidate values for settings and inputs can be
  listed with [discovering candidate values](/docs/contributions/discover.md).
- Winc does not review community plugins and does not install updates automatically. A plugin installed from Git
  can check for updates once a day, and the user decides whether to update. See
  [Installing, Updating and Removing](/docs/usage/install.md).

## Runtime cost

The plugin feature is an optional module, "Plugins", that is off by default. Turn it on in "Settings → Module".

- While the module is off, Winc does not read, list or watch the plugin folder, so startup time and memory use are
  unaffected by plugins.
- After the module is turned on, manifests are read on a background thread and do not hold up startup.
- Each contribution is queried only where the matching built-in feature already performs a query, so no per-frame
  work is added.
- The process of a code plugin starts only when a page, an action or a matching document first uses it, and exits
  after five minutes of idleness. See [Process Lifecycle](/docs/code-plugins/lifecycle.md).
