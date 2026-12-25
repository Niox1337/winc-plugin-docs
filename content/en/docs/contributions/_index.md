---
title: "Contributions"
weight: 30
---

Each field in the `contributes` object of the manifest corresponds to one kind of contribution. This group of
pages gives the field definitions, behavior and a minimal example for each kind. Every minimal example is a
complete `plugin.json`. Rules shared by all contributions are in [Manifest](/docs/manifest/_index.md).

## Appearance and languages

| Page | Field in `contributes` | Content |
| ---- | ---------------------- | ---- |
| [Themes](/docs/contributions/themes.md) | `themes` | Color themes |
| [File Types](/docs/contributions/file-types.md) | `languages` | Add extensions and file names to an existing language |
| [Language Definitions](/docs/contributions/language-definitions.md) | `languages`, `grammarFragments` | Define a new language, syntax highlighting, editor defaults |
| [File Icons](/docs/contributions/file-icons.md) | `fileIcons` | File icons in the file tree and tabs |
| [Interface Languages](/docs/contributions/interface-languages.md) | `localizations` | Add languages to the interface of Winc |

## Tools

| Page | Field in `contributes` | Content |
| ---- | ---------------------- | ---- |
| [Language Servers](/docs/contributions/language-servers.md) | `languageServers` | Assign a language server to a language |
| [Debug Adapters](/docs/contributions/debuggers.md) | `debuggers` | Provide a debug adapter for a language |
| [Formatters and Fixers](/docs/contributions/formatters.md) | `formatters`, `fixers` | Formatting commands and automatic fix commands |
| [Snippets](/docs/contributions/snippets.md) | `snippets` | Snippet files, user and project snippets |

## Commands and interface

| Page | Field in `contributes` | Content |
| ---- | ---------------------- | ---- |
| [Commands](/docs/contributions/commands.md) | `commands` | Commands that run a program in the terminal or in the background |
| [Problem Patterns](/docs/contributions/problem-patterns.md) | `problemPattern` of a command | Recognize problem locations in command output |
| [Keybindings](/docs/contributions/keybindings.md) | `keybindings` | Bind keys to commands, snippets or several steps in order |
| [Menus](/docs/contributions/menus.md) | `menus` | Items in context menus, project menus and Git menus |
| [Buttons](/docs/contributions/buttons.md) | `buttons` | Buttons in the plugin bar, tab bar and status bar |
| [Quick Open Sources](/docs/contributions/quick-open.md) | `pickerProviders` | Lists from a command that the user picks from in Quick Open |

## Settings and inputs

| Page | Field in `contributes` | Content |
| ---- | ---------------------- | ---- |
| [Settings](/docs/contributions/settings.md) | `settings` | Plugin settings, secret settings |
| [Discovering Values](/docs/contributions/discover.md) | `discover` of settings and inputs | List files, programs or command output when a menu opens |
| [Runtime Inputs](/docs/contributions/inputs.md) | `inputs` | Values the user fills in before a command runs |
| [Dialogs](/docs/contributions/dialogs.md) | `dialogs` | Dialogs that gather settings, inputs and command buttons |

`contributes.pages` declares the pages of a code plugin. See [Code Plugins](/docs/code-plugins/_index.md).
