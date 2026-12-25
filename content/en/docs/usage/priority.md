---
title: "Priority and Conflicts"
weight: 30
aliases:
  - "/docs/priority/"
---

The same feature may come from user settings, project configuration, plugins and Winc's built-in rules at once, and
two plugins may also provide the same thing. This page explains which one takes effect in each case.

## Priority

Settings that are filled in explicitly take precedence over plugins, and plugins take precedence over Winc's
automatic choice. The order for each kind of contribution is as follows, from highest to lowest.

| Contribution | Order |
| ---------- | --------------------------------------------------- |
| File types | User `editor.extensionLanguages`, plugins, built-in rules |
| Language servers | User `lsp.commands`, plugins, Winc's own language plugins |
| Debug adapters | Command in the debug configuration, user `debug.adapters`, plugins, Winc's own language plugins |
| Formatting | Project configuration, user `format.commands`, code plugins (see [Formatting](/docs/code-plugins/formatting.md)), other plugins, automatic choice |
| Fixing | Project configuration, user `format.fixCommands`, plugins, automatic choice |
| Keybindings | User `keyboard.shortcuts`, plugins, default keybindings |
| Themes | No override relationship. Plugin themes sit alongside other themes |

When formatting and fixing commands are filled in both in project configuration and in user configuration, the
project configuration takes precedence, which is consistent with Winc's existing rule.

In `keyboard.shortcuts`, users can write entries for plugin commands, named snippets and dialogs, replacing the key
the plugin assigned to that target. See [Keybindings](/docs/contributions/keybindings.md).

## Conflicts between plugins

When two enabled plugins provide the same thing, the plugin whose id comes first in lexicographic order takes
effect, and the conflict is noted under "Problems" in the "Overview" of the other plugin. The unit used to decide a
conflict is as follows.

| Contribution | Unit of conflict |
| ------------------------ | ---------------------------------------------------------- |
| Themes | Theme id |
| File types | Extension, or full file name |
| Language definitions | Language id |
| Shared grammar fragments | Fragment name |
| File icons | Extension, or full file name |
| Language servers, formatting, fixing | Language id |
| Debug adapters | Debugger type |
| Interface languages | Language tag |
| Keybindings | Key combination, including the prefix relationship of two-step combinations. When a language is specified, conflicts are decided per language |
| Commands | Full command id |
| Editor defaults | Language id and the field in `editor` |
| Snippet reference ids | The whole `snippet:<plugin id>.<snippet name>` |

Language servers, debug adapters, formatting, fixing, keybindings and commands conflict only when the platforms to which the two
entries apply overlap. When they overlap, only the entry selected first takes effect on the overlapping platforms,
and the later entry still takes effect on its other platforms, with the overlap reported as a conflict. Entries within
the same plugin are decided by the same rule, so one plugin can provide several entries for the same command id or the
same language per platform. When commands, file types, debug adapters, formatting and fixing overlap within the same
plugin, the report reads "This plugin provides … more than once in …". Several language servers of one plugin for the same
language are candidates and not conflicts, see
[Language Servers](/docs/contributions/language-servers.md#several-servers-for-one-language). Entries in the same plugin with the same
command id are also decided by `when`, and entries with mutually exclusive `when` do not conflict. See
[Commands](/docs/contributions/commands.md).

The `when` of a keybinding does not affect the conflict decision between plugins, or between plugins and the user's
keybindings. Entries in the same plugin that have the same key, all have `when` and have different conditions do not
conflict. They are evaluated in the order of the manifest, and the first entry whose condition is met takes effect.
An entry without `when` still conflicts with an entry that has `when` on the same key. When a keybinding limited to
certain languages conflicts on only some of those languages, it takes effect as usual in the remaining languages,
the key is listed in the shortcut settings, and the conflict report names the conflicting languages.

A conflict affects only the conflicting entries, and the plugin's other contributions take effect as usual.
