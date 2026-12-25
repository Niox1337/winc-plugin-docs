---
title: "Quick Open Sources"
weight: 125
---

Each entry of `pickerProviders` adds a source of items to Quick Open. A command of the plugin prints the items, the user picks one, and a
second command runs with it. This suits lists that are only known at run time, such as branches, tasks or search results. The plugin needs
no process of its own. Older versions of Winc without this field ignore it.

| Field     | Type   | Required | Description |
| --------- | ------ | -------- | ----------- |
| `id`      | string | Yes      | Source identifier within the plugin, containing only lowercase letters, digits, `-` and `_` |
| `title`   | string | Yes      | Title shown in Quick Open, the command palette and the shortcut settings |
| `trigger` | string | No       | Prefix that opens the source while typing in Quick Open, see [Opening a source](#opening-a-source) |
| `mode`    | string | No       | `"load"` (the default) or `"query"`, see [Filtering](#filtering) |
| `command` | object | Yes      | The command that prints the items, see [Listing the items](#listing-the-items) |
| `accept`  | object | Yes      | The command that runs with the chosen item, see [Running the chosen item](#running-the-chosen-item) |

A plugin can declare at most 32 sources. Identifiers and triggers cannot repeat within a plugin.

## Example

This plugin lists the local branches of the project with their last commit and switches to the chosen one.

```jsonc
{
  "id": "acme.branches",
  "name": "Branches",
  "version": "1.0.0",
  "winc": ">=0.4.0",
  "permissions": [{ "kind": "process", "command": "git" }],
  "contributes": {
    "pickerProviders": [
      {
        "id": "switch",
        "title": "Switch Branch",
        "trigger": "branch ",
        "command": {
          "command": "git",
          "args": ["for-each-ref", "--format=%(refname:short)%09%(refname:short)%09%(subject)", "refs/heads"],
          "cwd": "${project:root}",
          "shell": false
        },
        "accept": {
          "command": "git",
          "args": ["switch", "${picker:value}"],
          "cwd": "${project:root}",
          "shell": false
        }
      }
    ],
    "buttons": [
      { "command": "picker:acme.branches.switch", "where": "statusBar", "title": "Switch Branch", "icon": "winc:git-branch" }
    ]
  }
}
```

Type `branch ` in Quick Open, or click the button. Text after the prefix filters the branches.

## Opening a source

A source can be opened in three ways.

- **With its prefix.** When the text in Quick Open starts with the `trigger`, Quick Open lists the source, and the text after the prefix is
  the query. The longest matching prefix wins.
- **From the command palette.** It is listed as "\<plugin name\>: \<title\>".
- **With a target.** `picker:<plugin id>.<source id>` can be the `command` of a button, menu item or keybinding of the same plugin, see
  [Command Targets](/docs/manifest/targets.md#quick-open-sources).

A source opened from the command palette or with a target needs no prefix, and the whole input is the query. Running the target again closes
Quick Open.

A `trigger` has 1 to 16 characters. It ends with a space or contains a symbol other than `-` and `_`, so that it is not mistaken for a file
name. It cannot start with `>`, `@`, `#`, `:` or `~`, and cannot contain a dot, a slash, a backslash or a space before its end. `"npm "`
and `"="` are valid, `"npm"` is not. When two plugins use the same prefix, the first keeps it, and the page of the other plugin reports
the problem. Its source can still be opened in the other two ways.

## Listing the items

`command` can have `command`, `args`, `cwd`, `env`, `shell` and `platforms`, written as in a
[plugin command](/docs/contributions/commands.md), and the values can vary by platform. Winc runs it in the background, on the host where
plugin commands run. Each line of standard output is one item.

```text
value<Tab>label<Tab>detail
```

- `label` is the text shown in the list, and `detail` is shown after it in muted text. Both can be left out, and `label` is then the value.
- Empty lines, and lines whose value contains control characters or exceeds 4096 characters, are skipped. At most 300 characters of `label`
  and of `detail` are kept.
- At most 5000 items and 256 KiB of output are used. The command is ended after 10 seconds.
- The command can only reference non-secret settings, `${project:root}`, `${plugin:dir}`, `${host:os}` and `${host:arch}`, and with
  `"mode": "query"` also `${picker:query}`.
- When the command fails or runs out of time, the items printed so far are listed. When there are none, or the command cannot run, Quick Open
  shows the reason in place of the items.

Closing Quick Open ends a command that is still running.

## Filtering

| `mode`    | Behavior |
| --------- | -------- |
| `"load"`  | The command runs once when the source opens. Winc filters the items by label and detail, with the best matches first |
| `"query"` | The command runs when the source opens, and again when typing has paused for 150 ms. Winc shows the items in the order of the output and does not filter them |

`"load"` responds faster and suits lists that are complete. `"query"` suits sources that are too large to list, such as the history of a
repository. With `"query"`, input that changes ends the previous command, and Enter does nothing until the new items are there.

The following source searches the commit messages and opens the chosen commit as a new document.

```jsonc
{
  "id": "commits",
  "title": "Search Commits",
  "trigger": "commit ",
  "mode": "query",
  "command": {
    "command": "git",
    "args": ["log", "-n", "100", "-i", "--format=%h%x09%s%x09%an", "--grep=${picker:query}"],
    "cwd": "${project:root}",
    "shell": false
  },
  "accept": {
    "command": "git",
    "args": ["show", "${picker:value}"],
    "cwd": "${project:root}",
    "shell": false,
    "output": { "to": "newDocument", "language": "diff" }
  }
}
```

## Running the chosen item

`accept` is written like a [plugin command](/docs/contributions/commands.md) without `id` and `title`. It can have `command`, `args`, `cwd`,
`env`, `shell`, `in`, `stdin`, `output`, `save`, `problemPattern`, `platforms`, `confirm` and `requires`. `in` defaults to `"background"`.

It can reference the following variables in addition to those of plugin commands, except the Git variables.

| Variable           | Value |
| ------------------ | ----- |
| `${picker:value}`  | The value of the chosen item |
| `${picker:label}`  | The label of the chosen item |
| `${picker:detail}` | The detail of the chosen item, empty when there is none |
| `${picker:query}`  | The query at the time of the choice |

- A value is passed as one argument. In a `command` that runs in a shell it is quoted, so special characters in it have no effect.
- File, selection and document variables refer to the tab that was active when Quick Open was opened.
- When a variable has no value or a condition is not met, the command does not run and a notice gives the reason.
- The command is not listed in the command palette.

## Permissions

Both commands must be covered by the process permissions of the plugin, with the same rules as for plugin commands, see
[Permissions](/docs/manifest/permissions.md#override-rules). A source with a command that is not covered is not available, and the plugin
page reports it.
