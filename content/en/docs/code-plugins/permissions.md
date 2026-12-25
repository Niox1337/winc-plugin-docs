---
title: "Code Plugin Permissions"
weight: 40
---

Code plugins use the same approval flow as declarative plugins (see [Enabling and Approving](/docs/usage/enable-approve.md#approval))
and the same `permissions` field, and add two file-related permissions, two editor-related permissions and one for projects on top of the
process permissions. For how to write process permissions and how they cover commands, see
[Permissions](/docs/manifest/permissions.md). This page does not repeat that. It covers how code plugins use them, and the
new `file`, `edit`, `keys`, `commands` and `projects` permissions.

## Permissions are not a sandbox

Permissions limit the requests a plugin makes to Winc through the protocol, such as reading and writing files, running
programs and modifying documents. The plugin process itself is an ordinary process under the user's account. Once
approved, it can read and write any file the user can access, use the network and start other programs directly, and
Winc does not isolate it. This leads to the following requirements.

- The program that `main` starts must be covered by a process permission. This is the core of what the user approves.
- What the user approves is "let this program run as me". The plugin description should state what the program does, see
  [Security Model](/docs/usage/security.md#requirements-for-plugin-authors).
- Declare only the permissions you actually use. For a plugin without `file`, requests cannot read or write files, but
  the process itself can still access files.

## Kinds of permissions

The `permissions` array can contain the following forms. Duplicates are merged and entries are ordered as in the table
below, regardless of the order in the manifest. A form that cannot be recognized makes the manifest invalid.

| Form                                                             | Meaning                                                   | Shown at approval                                |
| ---------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------ |
| `"file"` or `{ "kind": "file", "scope": "workspace" }`           | Read and write files in the current workspace folder. The two forms are equivalent | Read and write files in the workspace folder |
| `{ "kind": "file", "scope": "all" }`                             | Read and write all accessible files on this machine and on the host of the workspace | Read and write all accessible files locally and on the workspace SSH host |
| `"edit"`                                                         | Modify text files in the workspace through the editor buffer | Change files in this workspace                |
| `"keys"`                                                         | Receive the keys typed in a text editor (`winc/editorKey`) | Read the keys you type in the editor            |
| `"commands"`                                                     | Run editor commands (`winc/runCommand`), type keys into the editor (`winc/sendKeys`) and set its selections (`winc/setSelection`) | Run editor commands and type keys into the editor |
| `"projects"`                                                     | List the recent projects and the projects open in other windows (`winc/getProjects`), and open them (`winc/openFolder`) | See your recent projects and the projects open in other windows, and open them |
| `"process"`                                                      | Start any program                                         | Start programs                                   |
| `{ "kind": "process", "command": "<program name>" }`             | Start only this program, looked up through `PATH`         | Start \<program name>                             |
| `{ "kind": "process", "command": "<program>", "args": [...] }`   | Start only this program, without a shell, and the arguments must begin with the listed items. The program can also be a file in the plugin in the form `${plugin:dir}/…`, in which case `args` can be omitted | Start \<program> \<arguments…>, with `${plugin:dir}` shown as "\<plugin folder>" |

- The object form of `file` must contain both `kind` and `scope`, and `scope` can only be `"workspace"` or `"all"`.
  `edit`, `keys`, `commands` and `projects` have only the string form.
- When both `workspace` and `all` are declared, `all` includes `workspace`.
- A permission that contains control characters, or a `process` with a `command` that carries arguments while `args` is
  not an array of strings, makes the manifest invalid. In `args` you can reference only `${plugin:dir}`, see
  [Permissions](/docs/manifest/permissions.md#scripts-that-ship-with-the-plugin) for how to write it.

Common combinations in official plugins are as follows.

| Plugin                                     | `permissions`                                                         |
| ------------------------------------------ | --------------------------------------------------------------------- |
| agent                                      | `"process"`, `"file"`, `"edit"`                                       |
| pdfium, ipynb, typst, sqlite-viewer        | Two process permissions that start `${plugin:dir}/.winc-bin/<program>` and `….exe`, plus `"file"` |
| image-annotator                            | Only two process permissions that start its own program, no `file`    |

## What the user sees at approval

Approval happens when the user turns the plugin on, the same as for declarative plugins. What is shown depends on where
the plugin comes from.

**Development plugins.** A confirmation dialog appears with the title "Turn on '\<plugin name>'?" and the body "The
following permissions apply to requests on this machine and on the workspace SSH host. The program runs as the current
user and can read and write any file the current user can access.", followed by one line per permission, for example as
below.

```text
Read and write files in the workspace folder
Start <plugin folder>/.winc-bin/acme-viewer
```

The button is "Turn On". A development plugin that declares no permissions is turned on directly without a dialog.

**Other plugins (community plugins).** A community plugin confirmation dialog appears with the title "Turn on community
plugin "\<plugin name>"?" and shows the following in order.

1. **Description.** "Community plugins are published by third parties and are not reviewed by Winc. The following
   permissions apply to requests on this machine and on the workspace SSH host. The program runs as the current user and
   can read and write any file the current user can access. Turn it on only after you confirm you trust the author."
2. "Source: \<URL>", shown when installed from Git.
3. "Programs it can start:", followed by one line per process permission, written as "• \<program>". `"process"` is
   written as "Any program", and a program in the plugin folder is written as "• \<plugin folder>/.winc-bin/acme-viewer".
4. What the plugin provides, one line per kind, where "Pages: \<title>" lists the declared pages, "File access:
   \<permission>" lists the display text of `file` and `edit`, and "Keyboard: \<permission>" lists the display text of `keys`
   and `commands`, and "Projects: \<permission>" lists the display text of `projects`.
5. The checkbox "I understand the risks and trust this plugin's author". "Turn On" becomes available only after you
   check it.

A code plugin declares at least one process permission (it must cover `main`), so the checkbox is always present.

After the plugin is turned on, the "Programs It Can Start" row, the "File access" row, the "Keyboard" row and the "Projects" row in the
"Provides" group of the plugin's settings page list the same content. `keys`, `commands` and `projects` are not listed among the
programs it can start, see [Enabling and Approving](/docs/usage/enable-approve.md#plugin-states).

## Approval is bound to version and permissions

An approval record stores the plugin identifier, the version and the declared permissions (already sorted and
deduplicated as in the table above), and which of them the user granted.

- If the version changes, or the list of declared permissions gains or loses any entry, the approval becomes invalid and
  the plugin goes back to "Off". The settings page shows "The plugin or the permissions it asks for aren't approved yet",
  and you must turn it on again and confirm again. On re-approval, permissions that the user previously revoked and that
  are still declared stay revoked, and the rest are granted.
- When the source changes (a different Git repository, or a switch between repository, folder and archive), the
  approval record is deleted and you must confirm again.
- **Development plugins are an exception.** After the version or the permission declaration changes, the plugin stays on,
  permissions that were granted and are still declared stay granted, and newly declared permissions are not granted.
  Winc shows a notice "\<name> declares new permissions: \<permission>. They stay off until you allow them.",
  and clicking "Allow" grants them, see [Development Plugins](/docs/usage/dev-plugins.md#behavior).
- The project configuration `.winc/config.json` cannot approve permissions, see
  [Enabling and Approving](/docs/usage/enable-approve.md#project-configuration).

## Revoking and restoring a single permission

On the plugin settings page, the "⋯" menu of a plugin has one menu item for each declared permission. A granted
permission shows "Revoke Permission: \<permission>" and a revoked one shows "Restore Permission: \<permission>". Revoking
takes effect immediately, and restoring requires another confirmation (titled "Restore Permission: \<permission>", with
the button "Restore Permission"). See [Enabling and Approving](/docs/usage/enable-approve.md#revoking-a-single-permission).

The effects on a code plugin are as follows.

- As soon as the set of granted permissions changes, Winc stops the plugin process. If a window still has pages of that
  plugin, the process is restarted with the new set of permissions. The process does not receive a "permissions
  changed" notification and does not receive a permission list at initialization. It can notice only through requests
  being rejected (error code `-32010`).
- If the process permission that covers `main` is revoked, the process can no longer start, and the pages, `main:`
  actions and corresponding buttons are unavailable. The plugin's "Problems" reports "main: permissions do not cover …",
  and the buttons show "The plugin's permissions don't cover the program this command runs".
- After `file` or `edit` is revoked, requests that need them are rejected, see below.

## Checks at run time

The following are the checks Winc performs on each request. A request is bound to the workspace and the SSH connection
at the moment it is received. If the workspace folder or the connection changes while it is being handled, the request
ends with error code `-32006` and does not continue against the old location.

### File permission

Requests that read and write files (`winc/readFile`, `winc/writeFile`), that read and modify documents that have a disk
path (`winc/getEditor`, `winc/applyEdit`, `winc/setSelection` and document subscriptions) and `winc/openFile` all need the file permission.
The checks are as follows.

- **Scope.** `file` (`workspace`) limits the scope to the workspace folder currently open in the window. When no folder
  is open it grants no access. `{ "kind": "file", "scope": "all" }` has no folder limit, including other locations on
  this machine and other locations on the host of the workspace.
- **Path.** The path must be absolute and cannot contain a `..` component. When limited to the workspace, the path must
  lie inside the workspace both before and after symbolic links are resolved, and a path that escapes the workspace
  through a symbolic link is rejected. On Windows, workspace access rejects reparse points in the path. Winc holds a
  directory handle during reads and writes, and when replacing a file it writes a temporary file first and then replaces
  the whole file, preserving the permissions of the original file.
- **Documents.** For an open document that has a disk path, Winc checks the path and the file identity (the device number
  and inode number on Unix) against the source of the buffer that was read in, and rejects the request if the two do not
  match, for example after the file was replaced or moved on disk. The check runs in the background, and requests wait
  in a queue while it runs. An unnamed document without a disk path does not need the file permission.
- **Size.** Inline reads and writes and diff comparisons accept only regular files of at most 16 MiB. Larger files return
  error code `-32001`.
- **A page's own file.** A file page reading the file it displays, and writes that carry a valid `saveToken` issued by
  Winc at save time, are authorized by the page and do not need the file permission, so a plugin such as image-annotator
  can omit `file`. Other paths and writes without a `saveToken` still need the file permission. For the save flow see
  [File Pages](/docs/code-plugins/file-pages.md).
- **Files the user hands to the plugin.** For files the user drops on a page's input box or container and files chosen in
  `winc/chooseFile`, the plugin can read exactly those paths with `winc/readFile`, without the file permission and
  without the scope limit. The authorization does not cover writes, directories or other files in the same directory, and
  it lapses when the process ends. Each process keeps at most 256 paths. See
  [Reading and Writing Files](/docs/code-plugins/files.md).
- **The .git folder.** When modifying files through the editor, files inside the `.git` folder cannot be modified, see
  [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md).

### Edit permission

`edit` is used only to modify text files in the workspace through the editor buffer, so that the changes can be undone
and reviewed. It does not include reading, and reading a file still needs `file`. With `edit`, the form of
`winc/writeFile` that carries `text` writes through the editor, and the path must be a local absolute path inside the
workspace (still inside the workspace after symbolic links are resolved), otherwise `-32010` is returned. Without
`edit`, the same request falls back to replacing the file on disk, which needs `file`. `winc/getBaseline`,
`winc/listChanges`, `winc/keepChanges` and `winc/rejectChanges` must have `edit`. For details see
[Edit Permission and Diffs](/docs/code-plugins/edit-permission.md).

### Keys and commands permissions

- **`keys`.** Only the running processes of plugins granted `keys` receive `winc/editorKey`. A plugin without it receives no
  key presses from the text editor and gets no error.
- **`commands`.** `winc/runCommand`, `winc/sendKeys` and `winc/setSelection` without a granted `commands` permission respond with `-32010`. Even
  with it, `winc/runCommand` refuses commands that quit, close the window, create plugins, import settings, start terminals or
  programs, or sync with remote repositories, and `winc/sendKeys` skips Vim commands that write or open other files, open the
  path under the cursor or close the window. For a document with a disk path, `winc/setSelection` also needs the file permission.
  None of them needs a user action. See
  [Editor keys and commands](/docs/code-plugins/capabilities.md#editor-keys-and-commands) and
  [winc/setSelection](/docs/code-plugins/documents.md#wincsetselection).

### Projects permission

- **`projects`.** `winc/getProjects` without a granted `projects` permission responds with `-32010`. The list contains names and
  locations of folders outside the workspace, but no access to their files.
- `winc/openFolder` may open a listed project with this permission alone and still needs a user action. See
  [Folders and worktrees](/docs/code-plugins/capabilities.md#folders-and-worktrees).

### Process permission

- **The `main` command.** It is checked both when the manifest is loaded and when the process is started. The program and
  arguments of the command must be covered by one process permission, for every applicable platform. For the checking
  rules see [Code Plugin Manifest](/docs/code-plugins/manifest.md).
- **`winc/run`.** The `argv[0]` and the beginning of the arguments of the request must be covered by a single permission,
  and cannot be assembled from several. Arguments are compared literally, and variables are not expanded. A launch
  permission that contains `${plugin:dir}` cannot authorize `winc/run`, because the path in the request is taken
  literally and is not treated as the plugin folder. Local programs are looked up through the `PATH` of the user's login
  shell, and on Windows a program name without an extension is looked up as `<name>.exe`. When the workspace is on an SSH
  host, the program runs on that host and is compared by the rules of that host's platform. At most 8 requests can run at
  the same time, see [Other Capabilities](/docs/code-plugins/capabilities.md).
- **Programs the plugin starts itself.** Child processes started directly by the process do not go through Winc and are
  not subject to permission checks.

## User action window

Some requests are valid only right after the user has acted on the plugin. This keeps a process that only runs in the
background from opening URLs, popping up pickers or rewriting documents out of nowhere. The window is timed from the
user's action, the request must be received later than the action, and each action can be used only once.

**What counts as a user action.** Clicking a button or link on a page, activating an activatable node, pressing Enter in
an input box to submit, clicking a document view, clicking a text item in the status bar or a line decoration, completing or submitting a
choice in a pick list or input dialog, running a `main:` action (button, menu item, keybinding), and opening a page
(a `page:` target, the command palette, opening a file page, showing a sidebar, panel or dock page, expanding a section, choosing a preview).
Ordinary typing in an input box and changes of a control's value do not count.

| Window | Method                                                                                        | When invalid                                                 |
| ------ | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| 5 s    | `winc/openUrl`, `winc/openFile` (notifications)                                               | Not executed. The output log gets "Ignored a message: … is only valid within 5 seconds after a click on the plugin, an action or a page you opened, and only once", and it counts as an invalid message |
| 5 s    | `winc/showPick`, `winc/showInput`, `winc/chooseFile`                                          | Responds with error code `-32008` and does not take focus    |
| 5 s    | `winc/showDiff`, only when opening a new tab or changing the compared files                   | Responds with error code `-32009`. Updating an already open diff tab by `id` does not need it, as long as the compared files have not changed |
| 5 s    | `winc/openFolder`, `winc/showTerminal`, `winc/openTerminal` with `show` or `save`                                                                             | Responds with error code `-32009`                            |
| 30 s   | `winc/applyEdit`, and `workspace/executeCommand` forwarded through `winc/lspRequest`          | Responds with error code `-32004` with the message "edits are only allowed once within 30 seconds after a click on the plugin, an action or a page you opened" |

The 30-second edit permission covers only the active document at the time of the user action, and the file shown by a
file page that the plugin has open, and it is used up after one successful edit. When the process exits, permissions
change or the window closes, all unused actions are invalidated immediately. Opening a file does not grant new navigation
or edit permission, even if a page is opened or becomes the active page as a result.

## Protocol operations and required permissions

| Operation                                                             | Requires                                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Starting the plugin process                                           | A process permission covering `main.command`                                         |
| `winc/run`                                                            | One process permission covering `argv`                                               |
| `winc/openTerminal`                                                   | One process permission covering `argv`, plus a 5 s user action when it shows the terminal or saves documents |
| `winc/terminalOutput`, `winc/waitTerminal`, `winc/killTerminal`, `winc/releaseTerminal`, `winc/showTerminal`, `winc/closeTerminal` | The terminal must have been opened by the same process, and `winc/showTerminal` also needs a 5 s user action |
| `winc/openFolder`                                                     | `file` with the `all` scope, or `projects` for a listed project, plus a 5 s user action |
| `winc/getProjects`, `winc/projectsChanged`                            | `projects`                                                                           |
| `winc/readFile`                                                       | `file`, or reading the page's own file                                               |
| `winc/watchFiles`, `winc/filesChanged`                                | `file`. A permission for the workspace covers only the open folder                   |
| `winc/writeFile` (whole file, chunked)                                | `file`, or a valid `saveToken`                                                       |
| `winc/writeFile` with `text`                                          | Written through the editor when `edit` is present, otherwise as above                |
| `winc/getBaseline`, `winc/listChanges`, `winc/keepChanges`, `winc/rejectChanges` | `edit`                                                                    |
| `winc/getEditor`, `winc/documentOpened` and other document subscriptions | `file` for documents with a disk path, not needed for unnamed documents           |
| `winc/getSymbols`                                                     | The document must already be tracked by the process                                   |
| `winc/setLineMarks`, `winc/setDecorations`                            | The document must already be tracked by the process                                   |
| `winc/getSecret`                                                      | The manifest declares the setting as `secret`                                        |
| `winc/applyEdit`                                                      | `file` for documents with a disk path, plus a 30 s user action                       |
| `winc/openFile`                                                       | `file`, plus a 5 s user action                                                       |
| `winc/openUrl`                                                        | A 5 s user action, and the URL must be `http`, `https` or `mailto`                   |
| `winc/showDiff`                                                       | `file` whenever either side is a file, not needed when both sides are text, plus a 5 s user action |
| `winc/showPick`, `winc/showInput`, `winc/chooseFile`                  | A 5 s user action, and the chosen files are authorized for reading by the user, so `file` is not needed |
| `winc/lspServers`, `winc/lspRequest`                                  | The document must already be tracked by the process, and `workspace/executeCommand` also needs a 30 s user action |
| `winc/editorKey`                                                      | `keys`                                                                               |
| `winc/runCommand`, `winc/sendKeys`                                    | `commands`                                                                           |
| `winc/setSelection`                                                   | `commands`, plus `file` for documents with a disk path                               |
| `winc/format`                                                         | The document must be tracked by the process, so `file` for documents with a disk path |
| `winc/getKeymap`, `winc/keymapChanged`, `winc/modeChanged`            | No permission needed                                                                 |
| `winc/worktreeCreated`, `winc/foldersChanged`, `winc/selectionChanged`, `winc/postMessage`, `winc/message`                                                | No permission needed                                                                 |
| `winc/render`, `winc/update`, `winc/notify`, `winc/setStatus`, `winc/setBadge`, `winc/setDiagnostics`, `winc/setColors` and others | No permission needed                                                |

For the parameters and responses of each method, see [Protocol](/docs/code-plugins/protocol.md) and the corresponding pages.

## When rejected

| Case                                                 | Result                                                                          |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| A required file, edit, commands, projects or process permission is missing, or the path is outside the permission's scope | The request responds with error code `-32010` and the message "The plugin does not have permission for this request.", and it is also written to the output log |
| The page request does not belong to this plugin, or the page is covered or has lost keyboard focus | The request responds with error code `-32010`            |
| A required user action is missing                    | See the table above: `-32004`, `-32008`, `-32009`. Notification methods have no response |
| The workspace or connection changed, or the location is not on the window's host | The request responds with error code `-32006` and the message "The workspace or SSH connection changed. The request was cancelled." or "\<host> isn’t the connected host of this window’s folder" |

A rejected request does not stop the process. Notification methods (`winc/openFile`, `winc/openUrl`) have no response, and
when a permission is missing it is only written to the output log. A missing user action also counts as an invalid
message. After more than 1000 invalid messages accumulate, Winc stops the process, see
[Process Lifecycle](/docs/code-plugins/lifecycle.md).

## Remote folders and SSH

- **The process always runs locally.** Even when the window's workspace folder is on an SSH host, the plugin process is
  still started on this machine, and `${plugin:dir}` is the plugin folder on this machine.
- **Requests run on the host of the workspace.** When the workspace is on an SSH host, `winc/run` runs programs on that
  host, `winc/readFile` and `winc/writeFile` read and write files on that host, and program permissions are compared by
  the rules of that host's platform. `file` (`workspace`) is limited to the remote workspace folder, and
  `{ "kind": "file", "scope": "all" }` includes all files the connection's user can access on that host.
- **Locations use `remote`.** File locations in the protocol use two parallel fields. A local file has `path` (with
  `remote` set to `null`), and a file on an SSH host has `remote: { host, path }` (with `path` set to `null`). `host` is
  the connection target shown by Winc, and `path` begins with `/` and contains no `..`. For a Windows host the drive
  letter is the first segment, such as `/C:/Users/me`. The host in `remote` must be the connected host of the window's
  workspace, otherwise `-32006` is returned. A plugin that understands only `path` never encounters remote files.
- **Connection state.** When the connection is not healthy, Winc sends `winc/connectionChanged` right after
  `winc/initialize`, and sends it again when the connection is lost, stalled or restored. A stalled connection rejects
  new requests. After reconnecting, results from the previous connection are discarded. Remote `winc/getEditor`,
  `winc/applyEdit` and `winc/setSelection` must run on the original connection even with the `all` permission.
- **A write may have an unknown result.** When an SSH connection breaks, whether a write completed cannot be determined,
  and the output log reads "Winc could not confirm whether the SSH write completed. Check the file before retrying.",
  while command requests read "Winc could not confirm whether the SSH command ran. Check its effects before retrying.",
  and the response error code is `-32006` or `-32007`.
- The code plugin protocol distinguishes only local paths and locations on SSH hosts. It has no separate WSL location
  type.
