---
title: "Code Plugins"
weight: 50
---

A code plugin adds a process supplied by the plugin author on top of a declarative plugin. The process exchanges
JSON-RPC messages with Winc over standard input and output, and Winc draws pages from the node trees the process
sends. A code plugin can also use everything in [Contributions](/docs/contributions/_index.md).

On a first read, go through the overview, tutorial, manifest and permissions pages in that order, then consult
the later pages when you need the parameters of a particular kind of message.

## Getting started

| Page | Contents |
| ---- | ---- |
| [Code Plugin Overview](/docs/code-plugins/overview.md) | What a code plugin is, how it differs from a declarative plugin, how to choose, and the required version |
| [Tutorial](/docs/code-plugins/tutorial.md) | Write a small plugin that reads and writes files from scratch, in both Rust and Python |
| [Code Plugin Manifest](/docs/code-plugins/manifest.md) | `main`, page declarations, action targets and start timing |
| [Code Plugin Permissions](/docs/code-plugins/permissions.md) | The `file`, `edit`, `keys`, `commands`, `projects` and `process` permissions, approval, and the time window for user actions |
| [Process Lifecycle](/docs/code-plugins/lifecycle.md) | Start, idle exit, crash limits, restart and stop |

## Protocol

| Page | Contents |
| ---- | ---- |
| [Protocol](/docs/code-plugins/protocol.md) | Transport, initialization, error codes, ordering, cancellation and an index of all messages |
| [Protocol Limits](/docs/code-plugins/limits.md) | All limits in `capabilities.limits` |

## Pages

| Page | Contents |
| ---- | ---- |
| [Pages](/docs/code-plugins/pages.md) | Page declaration, placement, tab ids, lifecycle notifications and retention |
| [Rendering and Partial Updates](/docs/code-plugins/rendering.md) | `winc/render` and `winc/update`, node identifiers, local state and page limits |
| [Page Events and Focus](/docs/code-plugins/events.md) | Event notifications such as click, input and key, keyboard navigation, `winc/focus` and `winc/reveal` |
| [Page Nodes](/docs/code-plugins/nodes.md) | General rules, icons and layout nodes |
| [Content Nodes](/docs/code-plugins/nodes-content.md) | Text, code, lists, Markdown, formulas, tables, images, vector graphics and animation |
| [Control Nodes](/docs/code-plugins/nodes-controls.md) | Buttons, input fields, checkboxes, select boxes, sliders and playback controls, plus combined examples |

## Documents and files

| Page | Contents |
| ---- | ---- |
| [Reading and Writing Files](/docs/code-plugins/files.md) | File locations, file permissions, `winc/readFile` and `winc/writeFile`, and the error codes and limits of file messages |
| [Text Documents](/docs/code-plugins/documents.md) | Read and modify documents in the editor, track document changes, open files |
| [File Pages](/docs/code-plugins/file-pages.md) | Pages that can edit files: modified state, save, discard and restore |
| [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md) | The `edit` permission, baselines, keep and undo, the diff view |
| [Document Views and Previews](/docs/code-plugins/document-views.md) | Document views, annotations, staged saves and preview pages |
| [Document View Messages](/docs/code-plugins/document-views-protocol.md) | The fields of each document view message |
| [Canvas](/docs/code-plugins/canvas.md) | A picture drawn by the plugin that receives mouse and key input |

## Other capabilities

| Page | Contents |
| ---- | ---- |
| [Completion](/docs/code-plugins/completion.md) | Add candidates to the completion list, filter and reorder language server candidates |
| [Formatting](/docs/code-plugins/formatting.md) | Format documents from the plugin process with `winc/format` |
| [Colors and Change Markers](/docs/code-plugins/decorations.md) | Color documents, mark files and lines |
| [Actions](/docs/code-plugins/actions.md) | Trigger the plugin process from buttons, menus and keybindings, and the Git menu |
| [Other Capabilities](/docs/code-plugins/capabilities.md) | Status bar, language servers, running programs, projects, messages between windows, pick and input, images, editor keys and commands, and the error codes and limits of each capability |

## Development and publishing

| Page | Contents |
| ---- | ---- |
| [Localization, Icons and Packaging](/docs/code-plugins/packaging.md) | Locale files, icons, prebuilt programs, the layout of official plugins and shared libraries |
| [Development and Troubleshooting](/docs/code-plugins/troubleshooting.md) | The development loop, testing outside Winc, common problems |
| [Official Example Plugins](/docs/code-plugins/examples.md) | The type of each of the six official code plugins and what to learn from them |
