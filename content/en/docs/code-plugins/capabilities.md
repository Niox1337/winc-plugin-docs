---
title: "Other Capabilities"
weight: 230
---

This page describes the capabilities a code plugin can use beyond pages, documents and files: showing text in the status bar and a dot on a sidebar icon,
using language servers that Winc is already running, running programs, opening terminals, opening folders, listing projects, sending messages between windows, watching files, reporting problems, reading secret settings, asking the user to pick or enter a value,
preloading images, reading the keys typed in the editor, running editor commands and reading the keymap. It also summarizes
the prerequisites of each capability, the time windows for user actions, the error codes and the limits. For contributing to the completion list, see [Completion](/docs/code-plugins/completion.md). For coloring
documents and marking files and lines, see [Colors and Change Markers](/docs/code-plugins/decorations.md). For triggering actions
with declarative contributions, see [Actions](/docs/code-plugins/actions.md). For the general rules on transport,
`winc/initialize`, notifications and error codes, see [Protocol](/docs/code-plugins/protocol.md). For pages, see
[Pages](/docs/code-plugins/pages.md), for nodes see [Page Nodes](/docs/code-plugins/nodes.md), and for documents and files see
[Reading and Writing Files](/docs/code-plugins/files.md) and [Text Documents](/docs/code-plugins/documents.md).

## Overview of capabilities

| Capability | Messages | Direction | Prerequisite |
| ---- | ---- | ---- | ---- |
| [Completion](/docs/code-plugins/completion.md) | `winc/completion` | Winc to plugin, request | `main.completion`, and `main.documents` or `main.documentPatterns` in the manifest |
| [Colors](/docs/code-plugins/decorations.md#colors) | `winc/setColors` | Plugin to Winc, notification | The document is tracked, see [Text Documents](/docs/code-plugins/documents.md#tracking-documents) |
| [File marks](/docs/code-plugins/decorations.md#file-marks) | `winc/setFileMarks` | Plugin to Winc, notification | None |
| [Line marks](/docs/code-plugins/decorations.md#line-marks) | `winc/setLineMarks` | Plugin to Winc, notification | The document is tracked |
| [Line decorations](/docs/code-plugins/decorations.md#line-decorations) | `winc/setDecorations`, `winc/decorationClicked` | The plugin sends the former and Winc sends the latter, both notifications | The document is tracked |
| [Caret and selections](/docs/code-plugins/documents.md#wincwatchselection) | `winc/watchSelection`, `winc/selectionChanged` | The plugin sends the former and Winc sends the latter, both notifications | None |
| [Setting selections](/docs/code-plugins/documents.md#wincsetselection) | `winc/setSelection` | Plugin to Winc, request | The `commands` permission, and `file` for a document with a disk path |
| [Status bar text](#status-bar) | `winc/setStatus`, `winc/statusClicked` | The plugin sends the former and Winc sends the latter, both notifications | None |
| [Sidebar badge](#wincsetbadge) | `winc/setBadge` | Plugin to Winc, notification | A sidebar page in the manifest |
| [Problems](#problems) | `winc/setDiagnostics` | Plugin to Winc, notification | None |
| [Secret settings](#secret-settings) | `winc/getSecret` | Plugin to Winc, request | A `secret` setting in the manifest |
| [Language servers](#language-servers) | `winc/lspServers`, `winc/lspRequest` | Plugin to Winc, request | The document is tracked |
| [Running programs](#running-programs) | `winc/run` | Plugin to Winc, request | A `process` permission that covers the program |
| [Terminals](#terminals) | `winc/openTerminal`, `winc/terminalOutput`, `winc/waitTerminal`, `winc/killTerminal`, `winc/releaseTerminal`, `winc/showTerminal`, `winc/closeTerminal`, `winc/terminalExited` | The plugin sends the first seven as requests and Winc sends the last as a notification | A `process` permission that covers the program |
| [Opening folders](#wincopenfolder) | `winc/openFolder` | Plugin to Winc, request | A `file` permission with the `all` scope, or the `projects` permission for a listed project, and a user action within the last 5 seconds |
| [Projects](#wincgetprojects) | `winc/getProjects`, `winc/projectsChanged` | The plugin sends the former as a request and Winc sends the latter as a notification | The `projects` permission |
| [Messages between windows](#messages-between-windows) | `winc/postMessage`, `winc/message` | The plugin sends the former and Winc sends the latter, both notifications | None. `main.messages` in the manifest starts the process for them |
| [New worktrees](#wincworktreecreated) | `winc/worktreeCreated` | Winc to plugin, notification | None. `main.worktrees` in the manifest starts the process for it |
| [File changes](#wincwatchfiles) | `winc/watchFiles`, `winc/filesChanged` | The plugin sends the former as a request and Winc sends the latter as a notification | A `file` permission |
| [Pick and input](#pick-and-input) | `winc/showPick`, `winc/showInput`, `winc/chooseFile` | Plugin to Winc, request | A user action within the last 5 seconds |
| [Images](#images) | `winc/putImage` | Plugin to Winc, notification | None |
| [Formatting](/docs/code-plugins/formatting.md) | `winc/format` | Winc to plugin, request | `main.formatting` in the manifest |
| [Editor keys](#winceditorkey) | `winc/editorKey` | Winc to plugin, notification | The `keys` permission |
| [Editor commands](#wincruncommand) | `winc/runCommand`, `winc/sendKeys` | Plugin to Winc, request | The `commands` permission |
| [Keymap](#wincgetkeymap) | `winc/getKeymap`, `winc/keymapChanged` | The plugin sends the former as a request and Winc sends the latter as a notification | None |
| [Actions](/docs/code-plugins/actions.md) | `winc/action` | Winc to plugin, notification | A `main:` target in the manifest |

The limit names in the tables are the corresponding field names in `capabilities.limits` of `winc/initialize`. For how they are
negotiated, see [Protocol](/docs/code-plugins/protocol.md). A plugin should use the values it receives and not hard-code the numbers in
this documentation. When the parameters of a notification are invalid, Winc ignores the message and writes the reason on one line of the
plugin's output log. Too many accumulated invalid messages make Winc stop the process, as described on the protocol page. When the
parameters of a request are invalid, Winc returns `-32602`.

## Status bar

`winc/setStatus` shows a text-only item in the status bar, styled like the plugin buttons in the status bar.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `id` | string | Yes | The item identifier within the plugin, at most 64 characters (limit name `statusId`), and not empty. Sending the same identifier again updates the item |
| `text` | string or `null` | Yes | The text to show. `null` removes the item. Otherwise leading and trailing whitespace is removed, control characters become spaces, and the text cannot be empty. Text beyond 48 characters is cut off and ends with an ellipsis (limit name `statusText`) |
| `tooltip` | string | No | The tooltip shown on hover, at most 500 characters (limit name `statusTooltip`), with line breaks preserved |
| `align` | string | No | `right` (the default) places the item next to the plugin's status bar buttons, and `left` places it at the start of the group on the right side of the status bar |

- A plugin can show at most 4 items at the same time (limit name `statusItems`). A request to add another item is rejected, and the output log gets "Ignored winc/setStatus: a plugin can show at most 4 status bar items". Updating and removing existing items is not affected.
- When the status bar does not have enough room, items that do not fit are not shown. When the user turns off the status bar, no items are shown.
- When the user clicks an item, Winc sends the notification `winc/statusClicked` to the plugin with the parameters `{id}`. The click counts as the user using the plugin, so for the next 5 seconds one capability that needs a user action can be used, see [User actions](#user-actions) below.
- When the process stops, all of its items are removed. A process that is showing status items is not stopped for being idle.
- Items show text only, with no icon.

The following is taken from the official plugin ipynb, which uses a status item to show the kernel state of the current notebook.

```json
{"jsonrpc":"2.0","method":"winc/setStatus","params":{"id":"kernel","text":"Python 3 · Idle","tooltip":"Kernel idle"}}
```

When no notebook is in the foreground, the same plugin sends `{"id":"kernel","text":null}` to remove the item.

## Sidebar badge

### `winc/setBadge`

Puts a dot on the icon of one of the plugin's sidebar pages in the view switcher, like the one on the Commit view. Supported since capability revision 42.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `page` | string | Yes | The identifier of a page the manifest declares with `"where": "sidebar"` |
| `badge` | boolean, integer or `null` | Yes | `true` or a positive integer shows the dot. `null`, `false` and `0` remove it |
| `tooltip` | string | No | A line added to the tooltip of the icon, at most 200 characters (limit name `badgeTooltip`) |

- The icon shows only the dot. The number appears after the page title in the tooltip.
- The dots go away when the process stops. A process with a dot is not stopped for being idle.

```json
{"jsonrpc":"2.0","method":"winc/setBadge","params":{"page":"reviews","badge":3,"tooltip":"3 reviews are waiting"}}
```

## Language servers

When Winc is already running a language server for a document, a plugin can borrow it and does not need to start its own. Both requests require the plugin to be tracking the document.

### `winc/lspServers`

Lists the language servers that Winc runs for the document and that are ready, with the main server first.

| Parameter | Type | Description |
| ---- | ---- | ---- |
| `document` | integer | The document identifier |

The response is `{servers: [{name, encoding}]}`.

| Field | Description |
| ---- | ---- |
| `name` | The file name of the server program without the extension. When the same program appears more than once, the second and later ones get `#2`, `#3` and so on |
| `encoding` | The position encoding the server uses, one of `utf-8`, `utf-16` and `utf-32` |

When the document has no ready language server, `servers` is an empty array.

### `winc/lspRequest`

Sends a request to one of the servers and returns its response.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `document` | integer | Yes | The document identifier |
| `revision` | integer | Yes | The revision of the document the plugin read. It must equal the current revision of the document, otherwise `-32002` is returned |
| `method` | string | Yes | The LSP method name, not empty, at most 128 bytes |
| `params` | object | No | The parameters of the method, which must be an object. Its `textDocument`, if present, must also be an object |
| `server` | string | No | The server name, taken from `winc/lspServers`. Defaults to the main server |

The response is `{result, server, encoding}`. `result` is the server's `result` verbatim, `server` is the name of the server that actually received the request, and `encoding` is its position encoding.

- Winc rewrites `params.textDocument.uri` to the address the server uses to identify the document. It writes this only when the method starts with `textDocument/` or `params` already has `textDocument`, and it adds the field when it is missing.
  Other fields are forwarded as they are. Positions in `params` are interpreted according to the server's `encoding`.
- **Methods that are not accepted.** `initialize`, `initialized`, `shutdown`, `exit`, methods that start with `$/`, and methods whose last segment starts with `did` or `willSave` (that is, the synchronization notifications for opening, changing, saving and closing a document).
  Winc handles these. Changes to the document are synchronized to the server automatically before the request.
- **`workspace/executeCommand` uses the same user action permission as `winc/applyEdit`.** The user used the plugin within the last 30 seconds, and the document was then the active document or belongs to a file page of the plugin. The permission is not consumed.
  Without the permission, `-32004` is returned.
- When the server returns an error, the response carries the server's own error code and message.

| Error code | Case |
| ------ | ---- |
| `-32602` | The parameters are invalid, the method is handled by Winc or exceeds the length limit, or the document has no server with that name (or no server at all when no name is given). The message is "the document has no attached language server with that name" |
| `-32002` | The plugin is not tracking the document, the document is closed, or `revision` is not the current revision |
| `-32004` | `workspace/executeCommand` has no user action permission |
| `-32005` | 8 requests are already in progress (limit name `lspRequests`) |
| `-32001` | The server's result exceeds 4 MiB (limit name `lspResultBytes`). The message is "the language server's result is larger than 4 MiB" |
| `-32007` | The request exceeds 30 seconds (limit name `lspRequestMs`, in milliseconds). The message is "the language server did not answer in time". When the server has stopped or cannot take the request, the message is "the language server stopped or could not take the request" |
| `-32800` | The plugin canceled the request with `$/cancelRequest` |

When the plugin stops, all of its requests that have not been answered are canceled.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":7,"method":"winc/lspRequest","params":{"document":3,"revision":18,"method":"textDocument/documentSymbol","params":{"textDocument":{}}}}
Winc → Plugin  {"jsonrpc":"2.0","id":7,"result":{"result":[],"server":"rust-analyzer","encoding":"utf-16"}}
```

## Running programs

`winc/run` asks Winc to run a program and returns the output after it exits. The program is not started through a shell and runs on the host where the workspace is, so when the workspace is on an SSH host,
it runs on that host. This is how a plugin runs programs on a remote host, and it is bound by the `process` permission the user approved. When the plugin process starts a program on the local machine by itself, it does not go through this request.
For example, the kernel of the official plugin ipynb always runs on the computer that runs Winc.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `argv` | string array | Yes | The program and its arguments, 1 to 1024 items (limit name `argv`), and the first item cannot be empty. Each item is taken literally, with no variable expansion and no shell |
| `cwd` | object | No | The working directory, `{path}` or `{remote: {host, path}}`, written like a file location. Defaults to the workspace folder, or to the local user's home directory when no folder is open |
| `stdin` | string | No | Text written to standard input, at most 512 KiB (limit name `stdin`) |
| `timeout` | number | No | The time limit in seconds, greater than 0 and at most 600 (limit name `runSeconds`). Defaults to 60 (limit name `defaultRunSeconds`) |

There is no `env` parameter. The program uses Winc's environment on that host.

The response is as follows.

| Field | Type | Description |
| ---- | ---- | ---- |
| `code` | integer or `null` | The exit code. `null` when the program was ended by a signal or by the timeout |
| `stdout` | string | The first 4 MiB of standard output (limit name `output`), with bytes that are not UTF-8 replaced by the replacement character |
| `stderr` | string | The first 4 MiB of standard error, with the same rule |
| `stdoutTruncated` | boolean | `true` when more standard output was discarded |
| `stderrTruncated` | boolean | `true` when more standard error was discarded |
| `timedOut` | boolean | `true` when the program was ended because of the timeout |

### Permissions and locations

- **The request is checked against the permissions the user approved.** `"process"` covers any program, `{ "kind": "process", "command": "<program name>" }` covers the program with that name, and the form with `args` requires the arguments in `argv` to start with the listed items.
  The rules are the same as for permissions of declarative plugins, see [Code Plugin Permissions](/docs/code-plugins/permissions.md) and [Permissions](/docs/manifest/permissions.md).
  When the request is not covered, `-32010` is returned with the message "The plugin does not have permission for this request."
- A launch permission that contains `${plugin:dir}` cannot authorize `winc/run`. Such permissions are only for starting the plugin's own process, and `argv` is taken literally with no variable substitution.
- Programs on the local machine are looked up on the effective `PATH`. On Windows, a program name with no extension or with a suffix that is only digits is looked up as `<program name>.exe`, consistent with the rule for comparing permissions.
- When `cwd` is on a different machine than the workspace, the program runs on the machine where `cwd` is. A remote location must be on the connected SSH host where this window's workspace is, otherwise `-32006` is returned.
  `-32006` is also returned when the workspace or connection changes after the request, with the message "The workspace or SSH connection changed. The request was cancelled."
- The time limit starts when Winc receives the request and includes the time for queueing, looking up the program and handling the output.

### Concurrency and cancellation

- A plugin can have at most 8 `winc/run` requests in progress at the same time (limit name `runJobs`), and file requests are counted separately. Beyond that, `-32005` is returned with the message "the plugin already has 8 requests of this kind in progress".
  Each request also reserves about 8 MiB of response space, and all requests share 32 MiB (limit name `replyBytes`), so the number of `winc/run` requests in progress can actually be fewer than 8.
  In that case `-32005` is returned with the message "The plugin has too many pending replies. Try again later.", and you can retry later.
- The plugin sends `$/cancelRequest {id}` to cancel its own `winc/run`. Winc ends the program and responds with `-32800` and the message "Request cancelled". Cancellation is advisory, and a late or unknown cancellation has no effect.
- When the plugin process stops, all programs it started are ended and the responses are discarded.

### Errors

| Error code | Case |
| ------ | ---- |
| `-32602` | `argv`, `cwd`, `stdin` or `timeout` is invalid |
| `-32010` | The permissions do not cover `argv` |
| `-32006` | `cwd` is neither on the local machine nor on the connected host where the workspace is, or the workspace or connection changed |
| `-32007` | The program cannot be started. The message is "couldn’t run \<program>: \<reason>" |
| `-32005` | The concurrency limit has been reached |
| `-32800` | It was canceled |

When a program on an SSH host times out or the connection is interrupted, Winc cannot confirm whether the program ran. The response is an error and not `timedOut: true`. The error code is `-32007` (timeout) or `-32006` (connection interrupted), with the message
"Winc could not confirm whether the SSH command ran. Check its effects before retrying."

```text
Plugin → Winc  {"jsonrpc":"2.0","id":12,"method":"winc/run","params":{"argv":["git","rev-parse","--short","HEAD"],"timeout":10}}
Winc → Plugin  {"jsonrpc":"2.0","id":12,"result":{"code":0,"stdout":"3f2a9c1\n","stderr":"","stdoutTruncated":false,"stderrTruncated":false,"timedOut":false}}
```

This example requires the manifest to declare `{ "kind": "process", "command": "git" }` or `"process"`.

## Terminals

A plugin can run a program in a tab of the terminal panel, where the user sees its output and can type into it. Supported since capability revision 39. The terminal module must be turned on.

### `winc/openTerminal`

Runs a program in a new terminal tab and responds with `{id}`. The program is started without a shell.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `argv` | string array | Yes | The program and its arguments, following the same rules as in [`winc/run`](#running-programs) |
| `cwd` | object | No | The working directory, `{path}`, an absolute folder on this machine. A folder on an SSH host is not accepted. When omitted, the folder open in the window is used, which must be on this machine. Required before capability revision 45 |
| `env` | object | No | Environment variables with string values, at most 128 (limit name `terminalEnv`). `PATH` and `HOME` cannot be set. Variables that change program lookup or the code a program loads, such as `NODE_OPTIONS` or names starting with `LD_`, need an unrestricted process permission |
| `title` | string | No | The name of the tab. Defaults to the command line |
| `show` | boolean | No | `true` (the default) shows the terminal panel, switches to the new tab and focuses it. With `false` the tab opens behind the current one, and the panel and the focus stay as they are |
| `save` | string | No | What to save before the program starts. `none` (the default) saves nothing, `file` saves the current document, and `all` saves every document with unsaved changes. Supported since capability revision 45 |

- `show` set to `true`, and `save` set to `file` or `all`, need a user action within the last 5 seconds. One action is enough for both.
- `save` covers only documents that belong to a file the plugin has permission to access. Others stay unsaved and do not stop the program from
  starting. When a document cannot be saved, the terminal does not open and the request returns an error.
- Identifiers count from 1 in each process and are never reused. A plugin can use only the terminals its own process opened.
- A plugin holds at most 32 terminals, finished ones included (limit name `terminals`). Release the ones you no longer need.
- When the plugin process stops, Winc ends the programs that are still running and leaves their tabs open. A process with a running terminal is not asked to exit for being idle.

### Reading, waiting and ending

| Request | Response | Description |
| ---- | ---- | ---- |
| `winc/terminalOutput {id, limit}` | `{output, truncated, exitStatus}` | The text of the whole terminal, scrollback included, with escape sequences applied. At most `limit` bytes from the end are kept, 1 MiB by default and at most (limit name `terminalOutput`). `truncated` is `true` when earlier text was dropped. `exitStatus` is `{code, signal}` and present once the program has ended |
| `winc/waitTerminal {id}` | `{code, signal}` | Responds when the program ends, or at once when it already has |
| `winc/killTerminal {id}` | `{}` | Ends the program and does not wait for it. The tab stays open |
| `winc/showTerminal {id}` | `{}` | Shows the terminal, switches to its tab and focuses it. Needs a user action within the last 5 seconds. Supported since capability revision 42 |
| `winc/closeTerminal {id}` | `{}` | Ends a running program, closes the tab and forgets the identifier. Supported since capability revision 42 |
| `winc/releaseTerminal {id}` | `{}` | Ends a running program and forgets the identifier. The tab stays open for the user |

`$/cancelRequest` cancels a pending `winc/waitTerminal` or `winc/terminalOutput`.

### `winc/terminalExited`

Winc sends `{id, code, signal}` once when the program of a terminal ends. `code` is the exit code, or is 128 plus the signal number when a signal ended the program. `signal` is the name of that signal, such as `SIGTERM`, and otherwise `null`. It is always `null` on Windows. When the user closes the tab, `code` is absent and `signal` is `null`.

### Terminal errors

| Error code | Case |
| ------ | ---- |
| `-32005` | The plugin already holds 32 terminals, or has too many `winc/terminalOutput` requests in progress |
| `-32006` | `cwd` is not an absolute path on this machine |
| `-32602` | A parameter is invalid, or `cwd` is a `remote` location |
| `-32007` | `cwd` is not a folder, `cwd` is omitted and the window has no folder on this machine open, a document could not be saved, the terminal cannot start, or the terminal was closed by the user or released while a request was waiting |
| `-32009` | `winc/showTerminal`, or `winc/openTerminal` that shows the terminal or saves documents, has no user action within the last 5 seconds, or that action has been used |
| `-32010` | The permissions do not cover `argv`, or the identifier is unknown, released or belongs to another plugin |

```text
Plugin → Winc  {"jsonrpc":"2.0","id":21,"method":"winc/openTerminal","params":{"argv":["cargo","test"],"title":"Tests","save":"all"}}
Winc → Plugin  {"jsonrpc":"2.0","id":21,"result":{"id":1}}
Winc → Plugin  {"jsonrpc":"2.0","method":"winc/terminalExited","params":{"id":1,"code":0,"signal":null}}
```

## Folders and worktrees

Supported since capability revision 41.

### `winc/openFolder`

Opens a folder in this window or in a new one. The response is `null` and is sent before the folder opens.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `path` | string | One of two | An absolute folder on this machine |
| `remote` | object | One of two | A folder `{host, path}` on the SSH host of the current folder, or a listed project on any host |
| `newWindow` | boolean | No | `true` opens the folder in a new window. Default `false` |

- A window that already has the folder open comes to the front instead.
- Since capability revision 43, a plugin with the `projects` permission can open every project that [winc/getProjects](#wincgetprojects) lists without a `file` permission. Give `path` or `remote` as in the list. Such a project can be a project file, and Winc connects to its host when needed.
- In this window Winc asks about unsaved changes and running terminals as usual, so the user can cancel.
- Opening a folder in this window closes the tabs and terminals of the current folder and stops the plugin process while Winc loads the plugin settings of the new folder. Winc starts the process again at once when it still has an open page, and otherwise when it is next needed. Save anything the process must keep before sending the request.

| Error code | Case |
| ------ | ---- |
| `-32010` | The plugin has no `file` permission with the `all` scope, and the location is not a project it may open with the `projects` permission |
| `-32006` | The host is not available |
| `-32007` | The location is not a folder |
| `-32009` | The user did not use the plugin within the last 5 seconds, or that action has been used |

```json
{"jsonrpc":"2.0","id":30,"method":"winc/openFolder","params":{"path":"/work-feature","newWindow":true}}
```

### `winc/getProjects`

Returns the recent projects of the user, followed by the projects that are open in a window and not in the recent list. It needs the `projects` permission. Supported since capability revision 43.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `watch` | boolean | No | `true` turns on `winc/projectsChanged` and `false` turns it off. Without it nothing changes |

The response is `{projects}`, an array of the following.

| Field | Type | Description |
| ---- | ---- | ---- |
| `path` | string or null | The folder or project file on this machine, `null` for a remote project |
| `remote` | object or null | The remote project `{host, path}`, `null` for a local project |
| `name` | string | The name Winc shows for the project |
| `pinned` | boolean | Whether the user pinned it in the recent list |
| `openedAt` | number or null | When it was last opened, as Unix time in milliseconds, `null` when not recorded |
| `window` | integer or null | The number of the window that has it open, `null` when no window does |

While `watch` is on, Winc sends `winc/projectsChanged` with the whole list, in the same form, whenever it changes. It compares the list at most every 250 milliseconds. A process that watches projects is not stopped for being idle.

To switch to a project, pass its `path` or `remote` to [winc/openFolder](#wincopenfolder) after the user has used the plugin.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":32,"method":"winc/getProjects","params":{"watch":true}}
Winc → Plugin  {"jsonrpc":"2.0","id":32,"result":{"projects":[{"path":"/work/shop","remote":null,"name":"shop","pinned":true,"openedAt":1797900000000,"window":0},{"path":null,"remote":{"host":"build","path":"/srv/api"},"name":"api","pinned":false,"openedAt":null,"window":null}]}}
```

| Error code | Case |
| ------ | ---- |
| `-32010` | The plugin has no `projects` permission |

### `winc/worktreeCreated`

After Winc creates a Git worktree and copies the files matched by the `git.worktreeCopy` setting into it, it notifies the plugin processes of the window that created it. A plugin can use this to install dependencies or prepare the new folder.

| Field | Type | Description |
| ---- | ---- | ---- |
| `worktree` | object | The new folder, `{path, remote}` |
| `repository` | object | The repository root it was created from, `{path, remote}` |
| `branch` | string or null | The branch, `null` for a detached worktree |

- When the window switches to the new worktree, the notification follows once the plugin settings of that folder are loaded. It is still sent when the user cancels the switch.
- Worktrees created outside Winc send nothing.
- A process that is not running receives it only when the manifest sets `main.worktrees` to `true`, in which case Winc starts the process.

```json
{"jsonrpc":"2.0","method":"winc/worktreeCreated","params":{"worktree":{"path":"/work-feature","remote":null},"repository":{"path":"/work","remote":null},"branch":"feature"}}
```

### `winc/watchFiles`

Asks for a notification when files change in the open folder or in the [folders added to the window](/docs/code-plugins/protocol.md#wincfolderschanged), on this machine or on an SSH host. The response is `{}`. Supported since capability revision 42.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `patterns` | string array or `null` | Yes | 1 to 64 globs of at most 256 bytes each (limit names `filePatterns` and `filePatternBytes`). A new list replaces the earlier one, and `null` stops the notifications |

A pattern is compared with the path inside the folder. A pattern without a slash, such as `*.rs`, matches at any depth, and one with a slash, such as `docs/*.md`, starts at the folder. `{a,b}` lists alternatives. A pattern that names a folder also matches everything in it.

Winc then sends `winc/filesChanged`.

| Field | Type | Description |
| ---- | ---- | ---- |
| `files` | array | The locations that changed, each `{path, remote}`. Deleted files and folders are listed as well |
| `rescan` | boolean | When `true`, `files` is empty because more than 1000 locations matched (limit name `changedFiles`) or Winc missed changes. Read the files again |

- The request needs a `file` permission, otherwise it returns `-32010`. A permission for the workspace covers only the open folder and not the added ones.
- The notification does not say what happened to a file. Read it to find out.
- A process that watches files is not stopped for being idle.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":31,"method":"winc/watchFiles","params":{"patterns":["*.{yml,yaml}","ci/**"]}}
Winc → Plugin  {"jsonrpc":"2.0","id":31,"result":{}}
Winc → Plugin  {"jsonrpc":"2.0","method":"winc/filesChanged","params":{"files":[{"path":"/work/ci/build.sh","remote":null}],"rescan":false}}
```

## Messages between windows

Each window runs its own process of a plugin. With `winc/postMessage` these processes can tell each other what they are doing, for example to show the state of every open project in one place. Supported since capability revision 43.

### `winc/postMessage`

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `window` | integer or null | No | The number of the window that receives the message. Without it, all other windows receive it |
| `message` | any JSON value | Yes | The content. Winc passes it on unchanged |

### `winc/message`

| Field | Type | Description |
| ---- | ---- | ---- |
| `window` | integer or null | The number of the window that sent the message. Use it to answer |
| `message` | any JSON value | The content |

- A process learns the number of its own window from `window` in [winc/initialize](/docs/code-plugins/protocol.md#wincinitialize). A number is not reused while Winc runs and means nothing after Winc quits.
- Only the same plugin receives the message, and never the window that sent it.
- A process that is not running receives it only when the manifest sets `main.messages` to `true`, in which case Winc starts the process. One message to all windows then leaves a process running in each of them, so set it only when windows that do not use the plugin must answer as well.
- Delivery is not guaranteed. When too many messages are waiting for the receiver, Winc drops new ones and writes a line to its output log. Send the current state rather than every step, and let the receiver ask again when it needs to.

```text
Plugin → Winc  {"jsonrpc":"2.0","method":"winc/postMessage","params":{"message":{"state":"running"}}}
Winc → Plugin  {"jsonrpc":"2.0","method":"winc/message","params":{"window":0,"message":{"state":"running"}}}
```

## Problems

`winc/setDiagnostics` reports problems in files. Winc shows them in the editor, the file tree and the problem list, like the problems found in the output of a plugin command. Supported since capability revision 42.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `files` | array | Yes | At most 100 files (limit name `diagnosticFiles`) |
| `replace` | boolean | No | `true` first clears every problem the plugin reported. Default `false` |

| Field of a file | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `path` | string | One of two | An absolute path on this machine |
| `remote` | object | One of two | A file `{host, path}` on the connected SSH host of the workspace |
| `revision` | integer | No | The revision the problems are based on. When the file is open with another revision, the file is skipped |
| `items` | array | Yes | The problems, which replace the ones the plugin reported for this file. An empty array clears them |

| Field of a problem | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `start` | object | Yes | `{line, column}`, both starting at 1 and counted in characters |
| `end` | object | No | The end, written like `start` and not before it. Defaults to `start` |
| `severity` | string | No | `error` (the default), `warning`, `info` or `hint` |
| `message` | string | Yes | The text, not empty, at most 2000 characters |
| `code` | string | No | A code shown with the message |
| `unnecessary` | boolean | No | `true` fades the range as unused code |
| `deprecated` | boolean | No | `true` strikes the range through |

- A plugin keeps at most 10000 problems (limit name `diagnostics`). A file that would exceed this is skipped and the output log says so.
- Files that cannot be reached are skipped and written to the output log. Unnamed documents are not supported.
- The problems go away when the process stops or the window opens another folder. A process with reported problems is not stopped for being idle.

```json
{"jsonrpc":"2.0","method":"winc/setDiagnostics","params":{"files":[{"path":"/work/app.py","revision":18,"items":[{"start":{"line":7,"column":9},"end":{"line":7,"column":15},"severity":"warning","message":"The result is never used","code":"W042"}]}]}}
```

## Secret settings

`winc/getSecret {key}` reads a setting of type `secret` that the same plugin declares, see [Settings](/docs/contributions/settings.md#secret-settings). The response is `{value}`, a string, or `null` when the user has not set it. Supported since capability revision 42.

- The value is read from the credential store of the operating system and is not written to the output log. Do not write it there yourself.
- Winc sends no notification when a secret setting changes. Read it when you need it.

| Error code | Case |
| ------ | ---- |
| `-32005` | 8 requests are already waiting (limit name `secretReads`) |
| `-32007` | The credential store is not available |
| `-32010` | The manifest declares no `secret` setting with this key |

## Pick and input

All three requests ask the user for an answer on the spot and respond only after the user answers.

### Required user action

`winc/showPick`, `winc/showInput` and `winc/chooseFile` each consume one user action. That means that within the 5 seconds before the request arrives (limit name `interactionSeconds`) the user clicked the plugin's page, ran its action, opened its page, clicked its status bar item,
or confirmed something in a Winc list or input box. One action can be used only once. When there is no such action, or when Winc is showing another input box, list, prompt or file name input, the request returns `-32008` and does not take the focus.
When there is no user action, the message is "winc/showPick is only allowed once within 5 seconds after a click on the plugin, an action or a page you opened" (with the method name of the actual request),
and when Winc is showing something else, the message is "Winc is showing another list or dialog".

A plugin can have at most one such request waiting for the user at a time (limit name `prompts`). When one is already waiting, a new request also returns `-32008`, with the message "the plugin already has a pick or input open".

When the user confirms a selection or submits input, it counts as using the plugin, and one more use is available for the next 5 seconds.

### `winc/showPick`

Lists a set of options in Winc's quick open panel, and the user can type text to filter them.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `title` | string | Yes | The title, at most 100 characters (limit name `promptTitle`). The right end of the panel shows "title · plugin name", or only the plugin name when the title is empty |
| `items` | array | Yes | The options, 1 to 1000 items (limit name `pickItems`) |
| `placeholder` | string | No | The hint of the filter box, at most 200 characters. Defaults to "Type to filter" |
| `selected` | integer | No | The index of the item selected at first, which must be less than the number of items. Defaults to 0 |

The fields of each option are as follows.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `label` | string | Yes | The option name, not whitespace only, at most 200 characters (limit name `promptLabel`), with control characters replaced by spaces |
| `detail` | string | No | The description of the option, at most 200 characters |

The filter matches both `label` and `detail`. When no option matches, the list shows "No matching items".

The response is `{index}`, where `index` is the index of the chosen option in `items`, independent of the order after filtering. When the user closes the list, the response is `{index: null}`.

### `winc/showInput`

Shows a dialog with a single text box.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `title` | string | Yes | The dialog title, at most 100 characters |
| `value` | string | No | The initial text of the text box, at most 10000 characters (limit name `fieldText`) |
| `placeholder` | string | No | The hint of the text box, at most 200 characters |
| `password` | boolean | No | When `true`, the typed text is masked and the label of the text box shows "Password", otherwise it shows "Value". Defaults to `false` |

The response is `{value}`, where `value` is the submitted text. When the user cancels, the response is `{value: null}`.

### `winc/chooseFile`

Opens the system file selection dialog and lets the user choose existing files. This request is not blocked when an input box has focus.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `title` | string | No | The dialog title, at most 100 characters |
| `extensions` | string array | No | Restricts the files that can be chosen, at most 16 items (limit name `chooseExtensions`). Each item is an extension without the dot, 1 to 16 letters, digits, `_`, `+` or `-`, and it is compared in lowercase |
| `multiple` | boolean | No | When `true`, multiple files can be chosen. Defaults to `false` |

The response is `{paths}`, where `paths` are absolute paths in the order of selection. When the user cancels, or when Winc cannot show the dialog, the response is `{paths: []}`, and a message is also shown when the dialog cannot be shown. Directories cannot be chosen. When the parameters are invalid, `-32602` is returned.

At most 32 chosen files are kept (limit name `dropFiles`), and only regular files on the local machine are kept. They are authorized by the user, and the plugin can read exactly these paths with `winc/readFile` without the `file` permission. For the scope and duration of the authorization, see [Reading and Writing Files](/docs/code-plugins/files.md#files-the-user-hands-to-the-plugin).
Completing a selection counts as using the plugin. When the process stops, the result of the dialog is discarded.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":12,"method":"winc/chooseFile","params":{"title":"Choose Images","extensions":["png","jpg"],"multiple":true}}
Winc → Plugin  {"jsonrpc":"2.0","id":12,"result":{"paths":["/Users/me/Pictures/a.png"]}}
```

### Cancellation and stopping

When the plugin cancels these requests with `$/cancelRequest {id}`, the list or dialog closes and the request gets `-32800`. When the process stops, the list or dialog closes and no response is sent.

The following is taken from the official plugin ipynb, which lets the user choose the kernel of a notebook.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":9,"method":"winc/showPick","params":{"title":"Choose Kernel","items":[{"label":"Python 3","detail":"python3"},{"label":"Julia 1.10","detail":"julia-1.10"}],"selected":0}}
Winc → Plugin  {"jsonrpc":"2.0","id":9,"result":{"index":1}}
```

## Images

`winc/putImage` preloads an image into the process's image library, and nodes in pages then refer to it by key. When the same image is referenced from many places or needs frequent updates,
this uses less message volume than embedding the image in every `winc/render`, and you do not need to resend the page when the image changes.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `key` | string | Yes | The image key, named by the plugin itself. It cannot be empty, is at most 128 characters (limit name `imageKey`), and contains no control characters |
| `mime` | string | Required when adding | `image/png`, `image/jpeg`, `image/gif`, `image/webp` or `image/svg+xml` |
| `data` | string or `null` | Yes | The image content as standard base64 (with `=` padding). `null` deletes the image for this key |

- A key with the same name is replaced, and the pages that reference it update accordingly.
- The decoded byte count cannot be 0, bitmaps cannot exceed 3000000 bytes (limit name `image`), and SVGs cannot exceed 2 MiB (limit name `svg`). When exceeded, the output log gets
  "the image is N bytes, which exceeds the limit of M bytes". The whole message cannot exceed 4 MiB (`winc/putImage`, `winc/render` and `winc/update` are the methods that allow larger messages).
- The image library of each process holds at most 4096 entries (limit name `imageEntries`), and the total shares 64 MiB with the images embedded in open pages (limit name `images`). When an image does not fit, Winc removes images not referenced by any page, in the order they were added,
  and rejects the image only if it still does not fit after that. The image library is left unchanged, and the output log gets "the image for key \<key> still does not fit in the 64 MiB limit after removing unreferenced images". A plugin should therefore send `data: null` to release an image when it no longer needs it.
- The image library belongs to the process. It is cleared when the process stops, and released when the window closes or the plugin is turned off. Pages detached from the process keep the images they still reference.

Images are referenced as follows.

| Location | How to write it |
| ---- | ---- |
| `image` node | The `key` field, without `mime` and `data` |
| `svg` node | The `key` field. The image it points to must be `image/svg+xml`, otherwise it is not shown. You can also give the SVG text directly with `source` |
| `backdrop` of a container | Same as the `svg` node |
| Markdown | Write the image address as `winc-image:<key>` |

Limits such as the pixel count, display size and click area of bitmaps are computed per node, see [Page Nodes](/docs/code-plugins/nodes.md). When the image that a key points to does not exist, the node shows no image.

The following is taken from the official plugin ipynb, which adds an image and releases it later.

```json
{"jsonrpc":"2.0","method":"winc/putImage","params":{"key":"3f9a0c","mime":"image/png","data":"iVBORw0KGgo..."}}
{"jsonrpc":"2.0","method":"winc/putImage","params":{"key":"3f9a0c","data":null}}
```

## Editor keys and commands

A plugin can read the keys the user types in the text editor, run editor commands, type keys into the text editor through Vim mode,
and read the keymap. Reading keys needs the `keys` permission, and running commands and typing keys need the `commands` permission,
see [Code Plugin Permissions](/docs/code-plugins/permissions.md). The same permission lets a plugin set the selections of a document, see [`winc/setSelection`](/docs/code-plugins/documents.md#wincsetselection). Reading the keymap needs no permission. For the Vim state of the
current document, see [`winc/modeChanged`](/docs/code-plugins/documents.md#wincmodechanged).

### `winc/editorKey`

A notification that Winc sends for each key press in a text editor, to the running processes of the plugins that have been granted `keys`.

| Field | Type | Description |
| ---- | ---- | ---- |
| `document` | integer | The identifier of the text document that has keyboard focus |
| `key` | string | The key as typed. For a key that produces text it is that text, such as `a`, `A` or `!`. For other keys it is the key name, such as `Enter`, `Tab`, `Escape`, `Backspace`, `ArrowLeft` or `F5`. A dead key is `Dead`, and a key Winc cannot identify is `Unidentified` |
| `code` | string | The physical key, independent of the keyboard layout, such as `KeyA`, `Digit1`, `Enter` or `ArrowLeft`, or `Unidentified` |
| `modifiers` | array of strings | The modifiers held, in the order `ctrl`, `alt`, `shift`, `meta`. `meta` is Cmd on macOS and the Windows or Super key on other systems |

- It is sent only while keyboard focus is in a text document in the editor area. It is not sent while a preview has focus or while the input method is composing, and pressing a modifier alone is not sent.
- Keys taken first by a dialog, a menu, the settings page or an open completion or suggestion list are not sent.
- The notification only reports the key. Winc then handles the key as usual, through Vim mode, keybindings or typing, and the plugin cannot stop it.
- A process that is still starting does not receive it, and a key press does not start a process.

```json
{"jsonrpc":"2.0","method":"winc/editorKey","params":{"document":4,"key":"j","code":"KeyJ","modifiers":[]}}
```

### `winc/runCommand`

Runs a built-in editor command, the same as choosing it in the command palette.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `command` | string | Yes | The built-in command identifier, such as `toggleComment` or `toggleWordWrap`, see [Identifier Reference](/docs/reference/identifiers.md#common-built-in-command-identifiers). It cannot be empty |

The response is `{ran}`. `ran` is `true` when Winc ran the command, and `false` when the command is not available at the moment.

Only commands listed in the command palette can be run, and the following commands are refused.

| Kind | Command identifiers |
| ---- | ---- |
| Quitting and windows | `quit`, `restart`, `closeWindow` |
| Plugins and settings files | `newPlugin`, `newCodePlugin`, `importSettings` |
| Terminals | `enableTerminal`, `installShellCommand`, `uninstallShellCommand`, `openInTerminal`, `toggleTerminal`, `toggleTerminalPanel`, `toggleOtherTerminalPanel`, `newTerminal`, `newEditorTerminal`, `splitTerminal`, `sendToTerminal` |
| Running | `runConfiguration`, `runCurrentFile`, `sendHttpRequest` |
| Git | `gitFetch`, `gitPull`, `gitPullRebase`, `gitPush`, `gitSync`, `gitInit` |

An unknown identifier, a command the command palette does not list, and a refused command return `-32602` with the message "winc/runCommand can’t run \<command>. It must be an editor command listed in the command palette that doesn’t quit, close windows, change plugins or settings files, or start programs".

```text
Plugin → Winc  {"jsonrpc":"2.0","id":5,"method":"winc/runCommand","params":{"command":"toggleWordWrap"}}
Winc → Plugin  {"jsonrpc":"2.0","id":5,"result":{"ran":true}}
```

### `winc/sendKeys`

Types keys into the current text editor through Vim mode.

| Parameter | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `keys` | string | Yes | The keys in Vim key notation, 1 to 256 bytes (limit name `sendKeysBytes`). A visible character stands for itself. Other keys and keys with modifiers are written as a name in angle brackets, such as `<Esc>`, `<CR>`, `<C-d>` or `<S-Left>`. `<lt>` is `<` and `<Space>` is a space |

The response is `null`.

- The current tab must be a text document, and Vim mode must be on and apply to it. Otherwise `-32014` is returned with the message "winc/sendKeys needs an active text editor with Vim mode on".
- Keyboard focus moves to the text editor, and Winc handles the keys in order as if the user typed them in Vim mode.
- After the last key, keys that are still pending, an unfinished command or a mapping waiting for more keys, are discarded. A request cannot leave part of a command for the user's next key.
- Vim commands that act outside the current document are skipped: writing to a given path (`:w <file>`), opening a given path (`:e <file>`, `:tabnew <file>`), opening the path under the cursor (`gf`), closing the window (`:qa`, `:wqa`), and a mapping that runs a command `winc/runCommand` refuses. The other keys still take effect, and the response is still `null`.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":6,"method":"winc/sendKeys","params":{"keys":"dd"}}
Winc → Plugin  {"jsonrpc":"2.0","id":6,"result":null}
```

### `winc/getKeymap`

Reads the keybindings of the built-in commands and the user's Vim mappings. It has no parameters.

| Field | Type | Description |
| ---- | ---- | ---- |
| `platform` | string | The system the keys are written for, one of `macos`, `windows` and `linux` |
| `bindings` | array | The keybindings of the built-in commands under the current keymap scheme, with the user's changes, see the table below |
| `vim` | object or `null` | `null` when Vim mode is off, otherwise `{leader, mappings}` |

Each item of `bindings` is as follows.

| Field | Type | Description |
| ---- | ---- | ---- |
| `command` | string | The command identifier, the same as in `winc/runCommand` |
| `title` | string | The command name shown in the command palette, in the interface language |
| `keys` | string | The keys, written as in keybindings, such as `shift+cmd+p`, with the modifiers in the order `ctrl`, `shift`, `alt`, `cmd`. The two steps of a two-step combination are separated by a space, such as `ctrl+k ctrl+s`. The Cmd key is `cmd` on macOS and `meta` on other systems |
| `when` | string or `null` | Where the binding applies. `null` means everywhere, otherwise one of `editor`, `markdown`, `editorOrFind`, `replaceInput`, `panel`, `tree`, `changes`, `keysPage`, `notEditor` and `terminal` |

In `vim`, `leader` is the leader key in Vim key notation (`\` by default), and each item of `mappings` is `{mode, keys, to}`, where `mode` is one of `normal`, `visual`, `insert` and `operator`, and `keys` and `to` are written as in the user's Vim mappings.

```text
Plugin → Winc  {"jsonrpc":"2.0","id":7,"method":"winc/getKeymap","params":{}}
Winc → Plugin  {"jsonrpc":"2.0","id":7,"result":{"platform":"macos","bindings":[{"command":"toggleComment","title":"Toggle Line Comment","keys":"cmd+/","when":"editor"}],"vim":null}}
```

### `winc/keymapChanged`

Winc sends this notification with `params` set to `{}` to starting and running processes after the keybindings change, and after Vim mode is turned on or off or its leader key or mappings change. It carries no keymap, so read it again with `winc/getKeymap`.

## User actions

The following capabilities are valid only right after the user has used the plugin. Winc uses this restriction to prevent a process from opening pages, showing prompts or changing files on its own in the background. "Using" the plugin means clicking controls and links in the plugin's pages,
running the plugin's actions, opening the plugin's pages, clicking the plugin's status bar item or line decoration, and confirming in a list or input box that the plugin requested.

| Capability | Time window | Description |
| ---- | ---- | ---- |
| `winc/showPick`, `winc/showInput` | 5 seconds | Consumes one, returns `-32008` when there is none |
| `winc/openUrl`, `winc/openFile` | 5 seconds | Consumes one, ignored and written to the output log when there is none, see [Protocol](/docs/code-plugins/protocol.md) and [Text Documents](/docs/code-plugins/documents.md) |
| `winc/openFolder` | 5 seconds | Consumes one, returns `-32009` when there is none |
| `winc/showTerminal` | 5 seconds | Consumes one, returns `-32009` when there is none |
| `winc/openTerminal` with `show` or `save` | 5 seconds | Consumes one, returns `-32009` when there is none |
| `winc/applyEdit` | 30 seconds | Consumes one, returns `-32004` when there is none, see [Text Documents](/docs/code-plugins/documents.md) |
| `workspace/executeCommand` (`winc/lspRequest`) | 30 seconds | Does not consume, returns `-32004` when there is none |

Only a user action that happened before a message is received can authorize that message. When the process exits, permissions that have not been used are void.

## Error code reference

The error codes used by the capabilities in the [overview](#overview-of-capabilities) are as follows. For the complete error code table, see [Protocol](/docs/code-plugins/protocol.md).

| Error code | Meaning in these capabilities |
| ------ | ------------ |
| `-32001` | The language server's result exceeds 4 MiB, or the document of `winc/setSelection` exceeds 16 MiB |
| `-32002` | The document is closed, not tracked, or `revision` is not the current revision |
| `-32004` | `workspace/executeCommand` has no user action permission |
| `-32005` | The limit for requests of the same kind has been reached, or too many responses are waiting to be sent |
| `-32006` | The location of `winc/run`, `winc/openTerminal` or `winc/openFolder` is unreachable, or the workspace or connection changed |
| `-32007` | The credential store is not available, the program or terminal cannot be started, the terminal was closed or released, `winc/openFolder` names a location that is not a folder, or the language server timed out or is unavailable |
| `-32008` | `winc/showPick` or `winc/showInput` has no user action permission, or Winc is showing another list or dialog, or the plugin already has one waiting |
| `-32009` | `winc/openFolder` or `winc/showTerminal` has no user action permission |
| `-32010` | `winc/run`, `winc/openTerminal` or `winc/openFolder` lacks permission, a terminal identifier does not belong to the process, `winc/watchFiles` has no file permission, `winc/getProjects` is sent without the `projects` permission, `winc/getSecret` names a setting the manifest does not declare as secret, `winc/setSelection` has no access to the document, or `winc/runCommand`, `winc/sendKeys` or `winc/setSelection` is sent without the `commands` permission |
| `-32014` | `winc/sendKeys` finds no current text editor with Vim mode on |
| `-32602` | The parameters are invalid, `winc/runCommand` names a command it cannot run, or a selection of `winc/setSelection` is outside the text |
| `-32800` | The request was canceled |

## Limits

The following table summarizes the limit names of the capabilities in the [overview](#overview-of-capabilities) and their current values, consistent with the fields in `capabilities.limits`.

| Limit name | Value | Meaning |
| ------ | ---- | ---- |
| `completionItems` | 500 | The number of candidates taken from one response |
| `completionTransformItems` | 2000 | The number of server candidates sent to the plugin in transform mode |
| `completionReplyBytes` | 262144 | The byte count of the response body |
| `completionItemEdits` | 16 | The number of `additionalEdits` items of one candidate |
| `completionMs` | 1000 | The time limit for answering a completion request, in milliseconds |
| `completionTransformMs` | 300 | The time limit in transform mode, in milliseconds |
| `completionTriggerCharacters` | 16 | The number of items in `triggerCharacters` |
| `formatMs` | 30000 | The time limit of `winc/format` for Format Document and Format Selection, in milliseconds |
| `formatOnSaveMs` | 3000 | The time limit of `winc/format` on save, in milliseconds |
| `sendKeysBytes` | 256 | The byte count of `keys` in `winc/sendKeys` |
| `terminals` | 32 | The number of terminals a plugin holds |
| `terminalReads` | 8 | The number of `winc/terminalOutput` requests in progress |
| `terminalEnv` | 128 | The number of `env` entries in `winc/openTerminal` |
| `terminalOutput` | 1048576 | The byte count of the text returned by `winc/terminalOutput` |
| `colors` | 100000 | The number of spans in one `winc/setColors` |
| `colorKinds` | 64 | The number of kinds in one `winc/setColors` |
| `storedColors` | 500000 | The number of spans a plugin stores for one document |
| `revisions` | 64 | The number of recent revisions that can be referenced |
| `decorationBytes` | 67108864 | The bytes shared by colors, line marks and line decorations in a window |
| `marks` | 10000 | The number of marks in one mark message |
| `fileMarks` | 100000 | The number of file marks a plugin keeps |
| `markPathBytes` | 4096 | The byte count of a file mark path |
| `markDepth` | 128 | The number of segments of a file mark path |
| `markPrefixes` | 200000 | The number of nodes in the file mark path tree |
| `markStorageBytes` | 16777216 | The total bytes of names in the file mark path tree |
| `decorations` | 10000 | The number of items in one `winc/setDecorations` |
| `decorationText` | 200 | The number of characters of the text of a line decoration |
| `decorationTooltip` | 1000 | The number of characters of the tooltip of a line decoration |
| `decorationMenu` | 32 | The number of items in the menu of a line decoration |
| `decorationIcons` | 64 | The number of different SVG files in one `winc/setDecorations` |
| `statusItems` | 4 | The number of status bar items of a plugin |
| `statusId` | 64 | The number of characters of a status bar item identifier |
| `statusText` | 48 | The number of characters of status bar item text |
| `statusTooltip` | 500 | The number of characters of a status bar item tooltip |
| `badgeTooltip` | 200 | The number of characters of the `tooltip` of `winc/setBadge` |
| `selections` | 1000 | The number of selections in one `winc/selectionChanged` |
| `setSelections` | 10000 | The number of selections in one `winc/setSelection` |
| `selectionMs` | 50 | The shortest time between two `winc/selectionChanged`, in milliseconds |
| `filePatterns` | 64 | The number of patterns of `winc/watchFiles` |
| `filePatternBytes` | 256 | The byte count of one pattern |
| `changedFiles` | 1000 | The number of locations in one `winc/filesChanged` |
| `diagnosticFiles` | 100 | The number of files in one `winc/setDiagnostics` |
| `diagnostics` | 10000 | The number of problems a plugin keeps |
| `secretReads` | 8 | The number of `winc/getSecret` requests waiting at the same time |
| `lspRequests` | 8 | The number of `winc/lspRequest` requests in progress at the same time |
| `lspRequestMs` | 30000 | The time limit of `winc/lspRequest`, in milliseconds |
| `lspResultBytes` | 4194304 | The byte count of a `winc/lspRequest` result |
| `argv` | 1024 | The number of arguments of `winc/run` |
| `stdin` | 524288 | The byte count of standard input of `winc/run` |
| `output` | 4194304 | The bytes kept for each output stream of `winc/run` |
| `runSeconds` | 600 | The upper bound of the time limit of `winc/run`, in seconds |
| `defaultRunSeconds` | 60 | The default time limit of `winc/run`, in seconds |
| `runJobs` | 8 | The number of `winc/run` requests in progress at the same time |
| `pickItems` | 1000 | The number of options of `winc/showPick` |
| `promptTitle` | 100 | The number of characters of a title |
| `promptLabel` | 200 | The number of characters of an option name, description and hint |
| `prompts` | 1 | The number of picks or inputs waiting for the user at the same time |
| `interactionSeconds` | 5 | The time window of the user action permission, in seconds |
| `editSeconds` | 30 | The time window of the permission to change documents, in seconds |
| `image` | 3000000 | The decoded byte count of one bitmap |
| `svg` | 2097152 | The byte count of one SVG |
| `images` | 67108864 | The bytes shared by a process's image library and embedded images |
| `imageEntries` | 4096 | The number of entries in the image library |
| `imageKey` | 128 | The number of characters of an image key |
