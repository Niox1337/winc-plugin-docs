---
title: "Conditions"
weight: 70
---

The `when` object restricts the circumstances in which an entry takes effect. Menu items, buttons,
keybindings, commands, `runOnSave` and dialog rows use the same set of fields. The `when` of a language
server, debug adapter, formatter or fixer accepts only `settings` from among them.

## How it is evaluated

Every field listed in `when` must be satisfied, and within a single field it is enough for one of the values
to match. An entry without `when` always matches.

```jsonc
"when": {
  "extensions": ["md", "markdown"],
  "settings": { "exportEnabled": true }
}
```

The example above requires the file extension to be `md` or `markdown` and the setting `exportEnabled` to be
on.

## Fields

| Field | Type | Satisfied when |
| ---- | ---- | -------- |
| `languages` | array of strings | The language identifier of the target document is in the list. A file that is not open is matched to a language by its file name |
| `extensions` | array of strings | The target file name ends with one of the items in the list. An extension does not include the leading `.`, can have several segments such as `blade.php`, and is case-insensitive |
| `fileNames` | array of strings | The target file name is in the list. Matching is case-insensitive when the host the program runs on is Windows |
| `projectFiles` | array of strings | One of the paths in the list exists under the project folder. Not satisfied when no project is open |
| `gitHosts` | array of strings | The host of a remote address of the project's Git repository matches one of the items in the list |
| `settings` | object | The keys are setting identifiers of this plugin, and each value is a value or a set of values. The current value of the setting equals one of them |
| `remote` | boolean | When `true`, satisfied only in remote projects, including SSH and WSL. When `false`, satisfied only in local projects or when no project is open |
| `platforms` | array of strings | The platform of the host that runs the command is in the list, with values `macos`, `linux` and `windows` |
| `values` | object | Used only in dialog rows and evaluated against the values currently shown in the dialog, see [Dialogs](/docs/contributions/dialogs.md) |

- Unknown fields in `when` are ignored and reported as problems, and the entry loads as usual.
- An empty string, a name in `extensions` that contains `/`, starts or ends with `.` or has an empty segment,
  and a name in `fileNames` that contains `/` make the entry invalid.
- A folder has no extension and no language. A condition that uses `languages` or `extensions` on a folder is
  not satisfied.
- When a language identifier in `languages` does not exist in any enabled plugin or built-in language, the
  plugin page reports "Unknown language", and that value is never satisfied.
- Evaluation only compares conditions prepared in advance. It does not read files and does not start
  programs.

## projectFiles

- Paths are separated by `/`, for example `.github/workflows` or `src/main.rs`, with at most 8 segments.
- A path cannot start with `/` and cannot contain `\`, empty segments, or `.` or `..` segments.
- Each segment can use `*` to match any text within the segment, for example `*.csproj`.
- Entries excluded from the file tree are still visible, for example `target` and `node_modules`.
- Winc lists only the directories that contain the segments of the path, lists each directory at most once,
  and lists at most 256 directories in one check. When the entries in those directories change, the condition
  updates accordingly. The condition is not satisfied while the result of the check is not ready.

## gitHosts

`gitHosts` is evaluated against the Git repository that contains the project folder, the same repository the
Git panel uses.

- When there is an `origin`, only `origin` is considered. Otherwise all remotes are. It is not satisfied when
  no project is open, the project is not in a repository, or the repository has no remote.
- The host is taken from the remote address, in lowercase, without user name, port or path. The forms
  `https://`, `ssh://`, `git://` and `git@host:group/repo.git` are supported. A `file://` address or a local
  path has no host.
- Each item can be a host pattern that contains only lowercase ASCII letters, digits, `.`, `-` and `*`, where
  `*` matches any text in the host, for example `github.com`, `*.github.com`, `gitlab.*` and `*gitlab*`.
- Each item can also be written as `${setting:<identifier>}`, which references a string setting of this
  plugin. The current value of the setting is read as an address or as a bare host, and the extracted host
  must match exactly. An empty value is not satisfied. The condition updates when the setting changes.
- Any other form makes the entry invalid, and so does a reference to a nonexistent setting, a secret setting
  or a non-string setting.
- Winc reads the repository's `config` file only when an enabled plugin uses `gitHosts`. It does not run
  `git`, and it also follows the directory that the `.git` file of a worktree or submodule points to. The
  read happens in the background, and the condition is not satisfied until it finishes. The condition updates
  when that file changes.

## settings

The values in `settings` must be values the setting can take.

- A value has the same type as the setting. An option setting must use one of its `options`, and a number must
  be between `min` and `max` and satisfy constraints such as `integer` and `pattern`.
- An unknown setting identifier, a secret setting, a `flags` setting and a value that does not fit the
  declaration make the entry invalid.
- The condition updates when the setting changes.

Combined with plugin settings, this lets users choose among several preset keys.

```jsonc
"settings": [
  { "key": "runKey", "title": "Run shortcut", "type": "choice",
    "options": ["cmd+r", "f5", "none"], "default": "cmd+r" }
],
"keybindings": [
  { "key": "cmd+r", "command": "acme.run.run", "when": { "settings": { "runKey": "cmd+r" } } },
  { "key": "f5", "command": "acme.run.run", "when": { "settings": { "runKey": "f5" } } }
]
```

## platforms

`when.platforms` determines the host by the [host determination](/docs/manifest/platforms.md#how-the-host-is-determined) rules.
It is the local machine for local projects and when no project is open, Linux for WSL projects, and the
remote host for remote projects.

- While the platform of a remote host is not yet identified, the condition is satisfied only when both
  `macos` and `linux` are listed, and it updates once the platform is identified.
- The syntax rules are the same as for the `platforms` of an entry, and an error makes the entry invalid. It
  does not have to be contained in the top-level `platforms`.
- The `platforms` of a keybinding entry itself is evaluated against the local platform, while
  `when.platforms` is still evaluated against the host that runs the command.

## What is evaluated in each place

| Entry | What is evaluated |
| ---- | ---------- |
| Menu item | The file, folder or tab that was clicked, and the current project |
| Button, keybinding | The current document and the current project |
| Command | The file the command acts on and the current project |
| `runOnSave` | The file being saved |
| Dialog row | The current document and the current project, with `values` evaluated against the values in the dialog |

- Menu items, buttons and keybindings take effect only when the command they run is available, so the `when`
  written on a plugin command also applies to them. When a condition is the same as the command's, do not
  repeat it. The `when` of the entry only needs to state conditions narrower than the command's.
- When focus is not in the editor area (the terminal, the file tree, settings and so on) for a keybinding,
  `languages`, `extensions` and `fileNames` are not satisfied, and the other fields are evaluated as usual,
  see [Keybindings](/docs/contributions/keybindings.md#conditions-for-taking-effect).
- Entries in the same plugin that have the same command identifier but mutually exclusive `when` do not
  conflict and can coexist, see [Priority and Conflicts](/docs/usage/priority.md#conflicts-between-plugins).
