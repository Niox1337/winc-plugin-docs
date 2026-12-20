---
title: "Winc Plugin Docs"
description: "The Winc plugin manifest format, every kind of contribution, permissions and approval, installation and publishing, and the code plugin protocol."
url: "/"
aliases:
  - "/docs/"
---

This documentation is for plugin authors. It explains how to write, debug and publish plugins for Winc.

## Writing plugins with wp

[wp](https://github.com/Niox1337/wp) is a command-line tool for plugin authors, installed separately from Winc.
It asks one question at a time, creates a plugin folder that passes the checks, and then tests, releases and
registers the plugin in Winc Registry. It runs on macOS, Linux and Windows.

```bash
npm install -g winc-wp
wp init
```

| Task | Command |
| ---- | ---- |
| Create a plugin, declarative or with its own process | `wp init` |
| Add a command, page, setting, permission or another contribution | `wp add` |
| Find problems before loading or publishing | `wp check`, `wp lint`, `wp test` |
| Try the plugin in Winc | `wp dev`, `wp link` |
| Release the plugin and register it in Winc Registry | `wp release`, `wp publish` |
| Search these docs offline | `wp docs QUERY` |

`wp <command> --help` explains a command and its flags, and `wp language` switches between English and
Simplified Chinese. wp writes the same files that the pages below describe, so these pages also explain what wp
generates.

## Contents

| Group | Contents |
| ---- | ---- |
| [Getting Started](/docs/start/_index.md) | What a plugin is and can do, how to create your first plugin, and the structure of a plugin folder |
| [Manifest](/docs/manifest/_index.md) | The basic fields of `plugin.json`, permissions, localization, variables, conditions and validation rules |
| [Contributions](/docs/contributions/_index.md) | The fields, behavior and examples of every kind of contribution in `contributes` |
| [Using and Distributing](/docs/usage/_index.md) | Installing, enabling and approving, priority, development plugins, the command-line tool, publishing and diagnosing |
| [Code Plugins](/docs/code-plugins/_index.md) | Plugins with their own process and pages, including the protocol, page nodes, files and documents |
| [Reference](/docs/reference/_index.md) | A summary of manifest fields, built-in identifiers and related settings |

When you write a plugin for the first time, read the [Overview](/docs/start/overview.md) and
[Your First Plugin](/docs/start/first-plugin.md) first,
then consult the matching pages under [Contributions](/docs/contributions/_index.md) as needed.
