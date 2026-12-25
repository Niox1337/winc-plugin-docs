---
title: "Protocol"
weight: 60
---

The plugin process and Winc communicate over JSON-RPC 2.0. Messages travel over standard input and standard output, each with a `Content-Length` header, in the same frame format as the Language Server Protocol (LSP). This page covers transport and framing, request identifiers, initialization and exit, error codes, cancellation, ordering and queuing, and a few messages that belong on no other page. At the end it gives an index of all messages in both directions and a complete example session. The parameters and responses of each message are described on the page listed in the index.

The numbers on this page correspond to Winc with `capabilities.revision` 45. For the full list of limits, see [Protocol Limits](/docs/code-plugins/limits.md). For when a process starts, when it exits and what happens after a crash, see [Process Lifecycle](/docs/code-plugins/lifecycle.md). Each window runs at most one plugin process per plugin. The process starts the first time it is needed and is asked to exit after five minutes of idleness.

## Transport

### Pipes

Winc runs the program given by `main.command` directly (see [Code Plugin Manifest](/docs/code-plugins/manifest.md)), without going through a shell. The three pipes are used as follows.

| Pipe            | Direction                  | Use                                                                                                  |
| --------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- |
| Standard input  | Winc to the plugin process | Receives frames                                                                                      |
| Standard output | Plugin process to Winc     | Frames only. Anything else is parsed as a header and can leave Winc unable to keep reading           |
| Standard error  | Plugin process to Winc     | Logs, each line written to the plugin's output log, see [Log output](#log-output) below                |

Flush the buffer immediately after writing a frame to standard output. Always write debugging text to standard error.

### Frame format

A message is one frame, made up of a header, a blank line and a body.

```text
Content-Length: 78\r\n
\r\n
{"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"hello","tab":7}}
```

The body is JSON text encoded in UTF-8, and `Content-Length` is the number of bytes in the body, not the number of characters. Frames sent by Winc have `Content-Length` as their only header field. When reading, the plugin process should ignore other header fields (for example `Content-Type`) and read the body by byte count, without relying on a single read returning a complete frame. Messages sent by Winc can be large (the total size of a response is capped at 32 MiB, see `replyBytes`), so a reader must not set its per-frame limit to 1 MiB.

The syntax Winc accepts when reading frames from the plugin process is as follows.

| Rule | Content |
| ---- | ------- |
| Header lines | Each line ends with `\r\n`, contains only ASCII characters and has the form `name: value`. The header ends with a lone blank line `\r\n` |
| `Content-Length` | The field name is case-insensitive. After trimming whitespace at both ends, the value can consist only of decimal digits. It must appear exactly once. Other header fields are ignored |
| Header length | The whole header is at most 8 KiB |
| Content before the header | Before the first header field, lines that are not headers and end with a newline are discarded, for example a notice written to standard output by a subprogram the plugin started. Once a header field has been read, an invalid line makes the read fail |
| Body length | At most 4 MiB. A larger frame is read in full and discarded, and reading can continue, see [Message size](#message-size) below |
| Body encoding | Must be valid UTF-8, otherwise the whole frame is skipped |

In the following cases Winc cannot find the next frame in the stream again, so it stops the plugin process and reports a transport failure in the output log and on the page. The cases are a `Content-Length` that is missing, duplicated or not a number, a header that exceeds 8 KiB without a blank line, a line that does not match the header form after a header field, and a frame that ends in the middle of its body. This kind of stop counts as an unexpected exit, see [Process Lifecycle](/docs/code-plugins/lifecycle.md). When standard output is closed while the process is still running, Winc stops it a little later in the same way.

The `wire` module of the official Rust library `winc-plugin` provides the plugin-side read and write implementation. It reads frames of at most 100 MiB, treats the input as ended when it meets an invalid header, and on writing emits the header and body in one write and flushes.

### Message forms

| Kind             | Fields                                | Description                                              |
| ---------------- | ------------------------------------- | -------------------------------------------------------- |
| Request          | `jsonrpc`, `id`, `method`, `params`   | Requires a response from the other side                  |
| Notification     | `jsonrpc`, `method`, `params`         | No response                                              |
| Success response | `jsonrpc`, `id`, `result`             | `id` is the same as in the request                       |
| Error response   | `jsonrpc`, `id`, `error`              | `error` is `{code, message}` and can carry `data`        |

- A message must be a JSON object. Arrays (batch messages) are not supported and are treated as invalid messages.
- **Winc tells requests from notifications by `id`.** A message with an `id` (a number or a string) is a request, and a message with no `id` or with `id` set to `null` is a notification. The same method name is interpreted by this rule. Sending a method that can only be a notification (for example `winc/notify`) with an `id` gives -32601. Sending a method that can only be a request (for example `winc/getEditor`) without an `id` is treated as an unknown notification.
- A notification must carry `params`, written as `{}` when there are no fields. A request with no `params` is treated as `null`, so a method with required fields returns -32602. For `winc/workspaceChanged` sent by Winc, `params` is `null` when no folder is open, so a reader must allow for this.
- Every message sent by the plugin process should carry `"jsonrpc":"2.0"`. Winc does not check this field on most messages, but a response to a document view request is discarded if it lacks it.

### Request identifiers

The identifiers in the two directions are independent of each other: the plugin's `1` and Winc's `1` are two different requests.

| Sender         | Allowed `id`                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Winc           | A positive integer no greater than 9007199254740991, unique within one process run. It is written back unchanged in the response     |
| Plugin process | An integer with absolute value no greater than 9007199254740991, or a string of at most 1024 UTF-8 bytes after decoding. Winc writes it back unchanged |

When the type, range or string length of an identifier is invalid, Winc ignores the message, sends no response and counts it as an invalid message. This means an over-long string identifier gets no error response. A plugin should keep the identifiers of its outstanding requests distinct, otherwise responses and `$/cancelRequest` cannot tell them apart.

A plugin's response to a Winc request must use the numeric identifier Winc gave. Winc recognizes only responses with positive integer identifiers.

### Message size

| Message                                                    | Body limit | Description                                                      |
| ---------------------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| `winc/render`, `winc/update`, `winc/putImage`              | 4 MiB      | The methods listed in `capabilities.largeMessages`               |
| Other notifications and requests, and plugin responses to Winc requests | 1 MiB | `limits.messageOther`, including JSON encoding                  |

Over-limit messages are handled as follows.

- **A body between 1 MiB and 4 MiB whose method is not in `largeMessages`.** Winc stops parsing it. A request with a valid `id` gets -32001 with the message `Message too large`. A notification gets no response. Both cases are written to the output log and counted as invalid messages.
- **A frame over 4 MiB.** Winc reads the whole frame, discards it and counts it as an invalid message. Winc scans only the top-level `id`, `method`, `result` and `error` and does not keep the parameters. A request with a valid `id` gets -32001. If the frame is a response, the Winc request waiting for it ends in failure.
- **A plugin response to a Winc request over 1 MiB.** The corresponding request fails, and Winc writes the reason to the output log.

### Invalid messages

The table below lists how each kind of invalid message is handled. Cases with "Yes" in the "Counted" column are added to the invalid message count.

| Case                                                       | How Winc handles it                                              | Counted |
| ---------------------------------------------------------- | ---------------------------------------------------------------- | ------- |
| The body is not JSON, is not an object, or has no string `method` (and is not a response) | Ignored and written to the output log | Yes     |
| The type, range or length of `id` is invalid               | Ignored, no response                                             | Yes     |
| A notification has no `params`                             | Ignored                                                          | Yes     |
| The method of a notification is not part of the protocol   | Ignored                                                          | Yes     |
| The parameters of a notification are wrong (a missing field or a wrong type) | Ignored, and the output log names the method and field | Yes     |
| The method of a request is not part of the protocol        | Responds with -32601, and the output log says "Rejected a request" | No    |
| The parameters of a request are wrong                      | Responds with -32602                                             | Yes     |
| The body is not UTF-8 or exceeds 4 MiB                     | The whole frame is skipped, see above                            | Yes     |
| The method is not in `largeMessages` and the body exceeds 1 MiB | See above                                                   | Yes     |
| The address in `winc/openUrl` breaks the rules, or no user action is available | Ignored                                              | Yes     |
| A response has a positive integer identifier that matches no outstanding Winc request | Discarded                                | No      |

The invalid message count is cumulative for each process run and does not decay. When it exceeds 1000, Winc stops the process, the output log reads "Stopped by Winc after too many invalid messages", and a notification says that "\<plugin name>" sent too many invalid messages and was stopped. This stop counts as an unexpected exit.

An individual invalid node in a page is not an invalid message. It is discarded and recorded in the output log, see [Page Nodes](/docs/code-plugins/nodes.md).

## Initialization

### winc/initialize

`winc/initialize` is a notification from Winc to the plugin process, and the plugin process does not need to reply to it. It is the first message the process receives and is sent only once per launch.

| Field          | Type             | Description                                                                                                         |
| -------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| `protocol`     | number           | Protocol version, currently `1`                                                                                     |
| `version`      | string           | Winc version number                                                                                                 |
| `plugin`       | string           | Plugin identifier                                                                                                   |
| `locale`       | string           | The tag of the interface language, one of `zh-CN`, `zh-Hant` or `en-US`. The language is told only at startup, and no notification follows while the process runs |
| `settings`     | object           | Current values of the plugin settings, keyed by the setting's `key`. Settings of type `secret` are not included, see [Settings](/docs/contributions/settings.md#secret-settings) |
| `workspace`    | object or null   | The folder the window has open, `{path, remote}`, or `null` when no folder is open                                  |
| `folders`      | array            | The folders added to the window besides `workspace`, each `{path, remote}`, in the order they were added. Sent since revision 42 |
| `window`       | integer or null  | The number of the window this process belongs to, see [Messages between windows](/docs/code-plugins/capabilities.md#messages-between-windows). Sent since revision 43 |
| `capabilities` | object           | What this version of Winc supports and its limits, see below                                                        |

File locations are written as two fields throughout the protocol. `path` is an absolute local path or `null`, and `remote` is `null` or `{host, path}`. `host` is the connection target shown in Winc, and `path` is the path on that host starting with `/` (on a Windows host the drive letter is the first segment, for example `/C:/Users/me`). For a local file `remote` is `null`, and for a file on an SSH host `path` is `null`. A path that cannot be represented as valid UTF-8 has both fields `null`. A plugin that reads only `path` never touches remote files.

After initialization the messages are sent in this order. First `winc/initialize`. Next, if the connection to the host of the workspace is unhealthy, a `winc/connectionChanged`. Then `winc/pageOpened` for the pages not yet handed to this process (at most 64 per batch). Last, the other messages queued while the process was starting. Soon after startup the process also receives a `winc/activeEditorChanged`.

Winc expects no reply to `winc/initialize` and sets no time limit for it. If writing `winc/initialize` itself fails, Winc judges the process a transport failure and stops it.

### The capabilities object

Each key of `capabilities` is as follows.

| Key               | Type             | Description                                                                                                    |
| ----------------- | ---------------- | -------------------------------------------------------------------------------------------------------------- |
| `revision`        | number           | Capability revision, currently 45. It increases each time a feature is added to the protocol, history in [Capability revisions](#capability-revisions) below |
| `nodes`           | array of strings | The page node types, including `documentView`, `canvas`, `heading`, `text`, `separator`, `button`, `code`, `link`, `list`, `progress`, `input`, `checkbox`, `select`, `slider`, `play`, `markdown`, `math`, `table`, `image`, `svg`, `animation`, `box`, `tabs`, `tree` |
| `nodeProperties`  | object           | Keys are node types, values are arrays of the field names that type accepts. A dotted name denotes a field of a tree item, for example `items.text`. For what the fields mean, see [Page Nodes](/docs/code-plugins/nodes.md) |
| `inputKeys`       | array of strings | The key names an input's `keys` can declare, including `up`, `down`, `tab`, `shift+tab`, `enter`, `escape`     |
| `changeProperties`| object           | Keys are control types, values are the values the `property` of `winc/change` can take. `checkbox`, `select` and `slider` use `value`, `play` uses `value`, `playing` and `repeat`, `tabs` uses `selected`, and `tree` uses `selected` and `expanded` |
| `notifications`   | array of strings | The notifications the plugin process can send to Winc, 19 in all                                               |
| `requests`        | array of strings | The requests the plugin process can send to Winc and get responses to, 33 in all                               |
| `events`          | array of strings | The notifications Winc sends to the plugin process, 41 in all, including `$/cancelRequest`                     |
| `hostRequests`    | array of strings | The requests Winc sends to the plugin process, including `winc/save`, `winc/revert`, `winc/viewLayout`, `winc/viewTile`, `winc/viewLayer`, `winc/viewEdit`, `winc/viewMap`, `winc/canvasFrame`, `winc/completion`, `winc/format` |
| `largeMessages`   | array of strings | The methods whose body limit is `limits.message`, including `winc/render`, `winc/update`, `winc/putImage`      |
| `fields`          | object           | Keys are method names, values are arrays of the optional field names the method supports. A dotted name denotes a nested field, for example `context.path`, `items.label` |
| `limits`          | object           | The limits. For keys, values and meanings, see [Protocol Limits](/docs/code-plugins/limits.md)                 |
| `builtinIcons`    | array of strings | The names of the built-in icons, without the `winc:` prefix                                                    |
| `documentView`    | object           | Document view capabilities, including `version`, `placements`, `formats`, `features`, `limits`, see [Document Views and Previews](/docs/code-plugins/document-views.md) |
| `canvas`          | object           | Canvas capabilities, including `version`, `placements`, `formats`, `limits`, see [Canvas](/docs/code-plugins/canvas.md) |
| `fileMarkRemoval` | boolean          | When `true`, an entry of `winc/setFileMarks` with `kind` set to `null` removes only the mark of that file      |

### Capability revisions

`capabilities.revision` increases with features added to the protocol, and older versions of Winc lack the newer features. A plugin should detect the fields and methods it needs by name and should not rely on comparing revision numbers alone. Recent revisions are listed below. For the earlier revisions related to document views, see [Document Views and Previews](/docs/code-plugins/document-views.md).

| Revision | What was added                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------- |
| 28       | The `edit` permission, the `unsaved` option of `winc/readFile`, and the behavior of `winc/writeFile`, `winc/getBaseline`, `winc/listChanges`, `winc/keepChanges` and `winc/rejectChanges` under the `edit` permission |
| 29       | `grow` and `align` of `box`                                                                                         |
| 30       | `submit` of `input`                                                                                                 |
| 31       | `compact` and `icon` of `select`                                                                                    |
| 32       | `opens` of `select`                                                                                                 |
| 33       | `backdrop` of `box`                                                                                                 |
| 34       | The scrollbar of a scrolling container is drawn over the right edge instead of reserving its width, and the children of a vertical container share the same left and right edges |
| 35       | `click` of `box` and `selected` of non-card containers                                                              |
| 36       | `keys` of `input`, the `winc/key` event, and `winc/update` to a focused input is also applied during IME composition |
| 37       | `images` of `input`, `drop` of `box`, the `winc/paste` and `winc/drop` events, the `winc/chooseFile` request, and read authorization for dropped and chosen files |
| 38       | `snippet` edits in `winc/applyEdit`                                                                                 |
| 39       | The `winc/openTerminal`, `winc/terminalOutput`, `winc/waitTerminal`, `winc/killTerminal` and `winc/releaseTerminal` requests and the `winc/terminalExited` event |
| 40       | `winc/format` and `main.formatting`, dock pages, `width` and `height` of `winc/pageOpened` and `winc/pageMoved` and the `winc/pageResized` event, `vim` of `winc/getEditor` and the `winc/modeChanged` event, the `keys` and `commands` permissions, the `winc/editorKey` and `winc/keymapChanged` events, and the `winc/runCommand`, `winc/sendKeys` and `winc/getKeymap` requests |
| 41       | Section pages, the `winc/openFolder` and `winc/getSymbols` requests, the `winc/worktreeCreated` event and `main.worktrees` |
| 42       | `folders` of `winc/initialize`, the `winc/foldersChanged`, `winc/filesChanged`, `winc/selectionChanged` and `winc/decorationClicked` events, the `winc/watchFiles`, `winc/getSecret`, `winc/showTerminal` and `winc/closeTerminal` requests, and the `winc/watchSelection`, `winc/setBadge`, `winc/setDecorations` and `winc/setDiagnostics` notifications |
| 43       | The `projects` permission, the `winc/getProjects` request, the `winc/projectsChanged` and `winc/message` events, the `winc/postMessage` notification, `main.messages`, `window` of `winc/initialize`, and `winc/openFolder` for listed projects |
| 44       | The `tree` node, and `item` of the `winc/click` and `winc/change` events                                            |
| 45       | The [canvas](/docs/code-plugins/canvas.md) with the `canvas` node, `winc/canvasFrame` and `winc/redrawCanvas`, the `winc/setSelection` request, `layoutRevision` of `documentView`, `main.documentPatterns`, SVG files, `color`, `tooltipIcon`, `tooltipIconColor` and `menu` in `winc/setDecorations`, `item` of the `winc/decorationClicked` event, and `save` and an optional `cwd` in `winc/openTerminal` |

Use `fields` to detect optional fields. For example, `fields["winc/click"]` is currently `["tab", "id", "item", "url", "version", "view", "snapshot", "position"]`, and older versions of Winc lack some of those names, so a plugin should not depend on them.

### Negotiating by name

New features are all negotiated by name. Do not judge a feature by the size of `revision`. Before using an optional feature, check the following.

- Whether the method is in `notifications`, `requests`, `events` or `hostRequests`.
- Whether the node field is in `nodeProperties[node type]`, and whether the control's `property` is in `changeProperties[control type]`.
- Whether the method's optional field is in `fields[method name]`.
- For any limit you need, use the value in `limits` and do not hard-code a number.

The following Python example is taken from the new plugin scaffold generated by Winc. It reads the settings and redraws when the settings change.

```python
if method in ("winc/initialize", "winc/settingsChanged"):
    state["settings"] = params.get("settings", {})
    for page in state["open"]:
        render(page)
```

## Exit

The protocol has no `shutdown` request and no LSP `initialized`. Winc ends a plugin process in only two ways.

| Case                                                                                                   | What Winc does                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The process has been idle for five minutes, that is, it has no pages, tracked documents, status bar text items or outstanding requests | Sends the notification `winc/exit` with `params` set to `{}`, then closes the process's standard input. The process has 2 seconds to exit on its own, after which Winc terminates it and the output log reads "Terminated by Winc because it did not exit in time". This does not count as a crash |
| All other cases, including closing the window, disabling the plugin, a change of permissions or configuration, a restart, quitting Winc, a transport failure and too many invalid messages | Does not send `winc/exit` and terminates the process and its child processes immediately. On Unix it sends `SIGKILL` to the whole process group, and on Windows it terminates the job object |

A plugin process therefore cannot rely on `winc/exit` to save important state. Anything that must persist should be written as it is produced. For how unsaved file pages are handled, see [File Pages](/docs/code-plugins/file-pages.md).

When the plugin process reads `winc/exit`, or standard input reaches its end, it should exit immediately. No response is needed and it receives no further messages. The output log records the process's exit code, and the record of an idle exit reads "\<status> after Winc asked it to exit". When a process exits on its own without Winc asking, it is handled as an unexpected exit: the page shows it as stopped, and the exit code and the last line of standard error appear in a notification. After three unexpected exits within 60 seconds, Winc stops starting it automatically, and the user can recover it with "Restart". For details, see [Process Lifecycle](/docs/code-plugins/lifecycle.md).

## Responses and error codes

### Response format

The `result` of a success response depends on the method. The `error` of an error response contains an integer `code` and a string `message`, and errors returned by Winc carry no `data`. `message` is written in Winc's current interface language and is for display and logging only, so a plugin should judge only by `code`.

### Error codes returned by Winc

| Code    | Meaning                                    | Requests that can return it, and notes                                                                                                                              |
| ------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| -32601  | Method not found                           | Any request whose method name is not in `capabilities.requests`, with the message `Method not found`. This includes sending a notification's method name as a request |
| -32602  | Invalid parameters                         | All requests. A required field is missing or a type or range is wrong, `winc/runCommand` names a command it cannot run, a change in `winc/applyEdit` is invalid or overlaps, there is more than one snippet change or the snippet syntax is invalid, a selection of `winc/setSelection` is outside the text, the sequence of a chunked read or write is wrong, or the node identifier given to `winc/focus` or `winc/reveal` does not exist on the page. Also counted as an invalid message |
| -32001  | Size limit exceeded                        | Any request over 1 MiB. The text or file of `winc/getEditor`, `winc/setSelection`, `winc/getSymbols`, `winc/readFile` or `winc/writeFile` over 16 MiB. The result of `winc/lspRequest` over 4 MiB          |
| -32002  | The document was closed, changed or is temporarily unavailable | `winc/getEditor` (the file handle cannot be duplicated), `winc/applyEdit` (the document is closed, the version does not match the one read, or a snippet change is requested while the document is not the current tab), `winc/setSelection` (the document is closed or the version does not match the one read), `winc/getSymbols`, `winc/lspServers` and `winc/lspRequest` (the document is not tracked or its version changed), and `winc/writeFile` under the edit permission (the file is open in another window) |
| -32003  | The document is read-only                  | `winc/applyEdit`, and `winc/writeFile` under the edit permission                                                                                                    |
| -32004  | No user action available                   | `winc/applyEdit` more than 30 seconds after the user acted on the plugin, or after the action has been used. The same applies to `winc/lspRequest` when it sends `workspace/executeCommand`, which does not consume the action |
| -32005  | Too many requests of the same kind or not enough space | Each of `winc/run`, `winc/readFile` and `winc/writeFile` already has 8 requests in progress. `winc/showDiff` already has 8. `winc/lspRequest` already has 8. The plugin already holds 32 terminals. `winc/getSecret` already has 8 waiting. The responses waiting to be written fill the reserved space. Under the edit permission, the baselines not yet kept or rejected have reached 1024 files or 128 MiB |
| -32006  | The location is unreachable, or the workspace or connection changed | The file location is neither on this machine nor on the connected host of the window folder. After the window folder changes or the SSH connection drops or is replaced, requests still waiting end with this, with the message "The workspace or SSH connection changed. The request was cancelled." |
| -32007  | Execution, transfer or comparison failed   | A program cannot start, a file cannot be read or written, the connection broke, the credential store is not available for `winc/getSecret`, `winc/lspRequest` timed out or the language server has stopped, a `winc/showDiff` was closed or replaced, or a save failed under the edit permission. After -32006 or -32007 the result of an SSH write can still be unknown |
| -32008  | The prompt is busy                         | `winc/showPick`, `winc/showInput`, `winc/chooseFile`. The plugin already has a pick or input waiting for the user, Winc is showing another list or dialog, or no user action is available |
| -32009  | No user action available                   | `winc/openFolder`, `winc/showTerminal`, `winc/openTerminal` that shows the terminal or saves documents, or `winc/showDiff` that needs to open a new tab or change a file association, but more than 5 seconds have passed since the user acted on the plugin or the action has been used |
| -32010  | No permission                              | The approved process, file, edit, commands or projects permission is missing, the path is outside the permission's scope, `winc/getSecret` names a setting the manifest does not declare as secret, the `saveToken` has expired or does not match, the page of `winc/focus` or `winc/reveal` is covered, has no keyboard focus or is no longer the interaction target (`winc/reveal` also accepts a shown sidebar section page), or `winc/showDiff` cannot confirm the source of the file |
| -32011  | Conflict                                   | `winc/writeFile` conflicts with the state of a file page, and the page stays unsaved. `winc/focus` and `winc/reveal` during IME composition                          |
| -32012  | Not an editable text file                  | `winc/writeFile` under the edit permission                                                                                                                          |
| -32013  | No recorded baseline                       | `winc/getBaseline`, when the plugin has not written this file                                                                                                       |
| -32014  | No text editor with Vim mode on            | `winc/sendKeys`, when the current tab is not a text document or Vim mode is off or does not apply to it                                                             |
| -32800  | The request was cancelled                  | A request cancelled by `$/cancelRequest`, see [Cancellation](#cancellation) below                                                                                           |

For errors that a language server returns for `winc/lspRequest`, Winc forwards the server's own error code and message unchanged. For which error codes each method returns, see the page the method belongs to in the index.

### Responses to Winc requests

The requests in `hostRequests` are sent by Winc to the plugin process, and the plugin process must reply to each with one response whose `id` is the same as the request's. A response carries either `result` or `error`. Reply -32601 to an unknown request, -32602 for wrong parameters, -32001 for exceeding the size limit, -32002 when the view, snapshot or version the request refers to is out of date, -32003 when the view is not editable, -32005 when too many requests are in progress, -32006 when a staged file or lease is unavailable, -32007 for other failures and -32800 when cancelled. The `Fault` type of the official library `winc-plugin` uses exactly these error codes.

How Winc handles a plugin response that carries `error` or times out is as follows. For fields and time limits, see each page.

| Request                                                            | Successful response                 | What Winc does on failure or timeout                                                                                                                             |
| ------------------------------------------------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `winc/save`                                                        | `result` is `true`                  | Any other response, an error, or no response within 60 seconds counts as failure, and the changes stay unsaved. A staged save with output also receives `winc/saveFinished` |
| `winc/revert`                                                      | `result` is `true`                  | A failure does not block discarding. A batch of discard requests continues after two seconds whether or not they have responded                                  |
| `winc/viewLayout`                                                  | The layout result                   | Shows `error.message` on the page and keeps the last successful snapshot. -32005 is retried at growing intervals, and -32001 is retried after releasing the hidden views that can be released. Time limit 60 seconds |
| `winc/viewTile`, `winc/viewLayer`, `winc/viewEdit`, `winc/viewMap` | Each one's result                   | Treated as rejected, with `error.message` truncated to its first 256 characters. -32005 is retried later. The time limits are 5 seconds (tiles, layers, maps) and 30 seconds (edits) |
| `winc/completion`                                                  | `{items, keep, isIncomplete}`       | Writes `error.message` to the output log, shows the language server's candidates and makes no changes. Time limit 1 second, or 300 milliseconds with `transform`  |
| `winc/format`                                                      | `null` or `{edits}`                 | Formatting fails, the document is not changed and `error.message` is written to the output log. Time limit 3 seconds on save and 30 seconds otherwise, see [Formatting](/docs/code-plugins/formatting.md) |

A late response is discarded and recorded in the output log. A cancelled request still counts toward this plugin's number of requests in progress until its response arrives or the grace period (120 seconds) ends. Each plugin can have at most 8 document view requests in progress at the same time.

## Cancellation

A request that the plugin process sent to Winc can be cancelled with the notification `$/cancelRequest`, where `params.id` is the `id` of the request to cancel.

```json
{ "jsonrpc": "2.0", "method": "$/cancelRequest", "params": { "id": 12 } }
```

The requests that can be cancelled are `winc/run`, `winc/readFile`, `winc/showDiff`, `winc/showPick`, `winc/showInput`, `winc/chooseFile` and `winc/lspRequest`. When `winc/showPick`, `winc/showInput` or `winc/chooseFile` is cancelled, Winc closes the list or dialog. A cancelled request receives an error response with code -32800 and the message "Request cancelled" (which varies with the interface language).

Cancellation is only advisory. If the request has already finished or the identifier is unknown, cancellation has no effect and the response arrives as usual. Cancellation does not undo side effects that have already happened, such as a write that has started. When the type, range or length of `id` is invalid, the notification counts as an invalid message. Stopping the plugin process cancels all of its requests.

In the other direction, when a completion or document view request is superseded by a newer one, a `winc/canvasFrame` request times out or its canvas is hidden, or a `winc/format` request times out or is cancelled, Winc sends the same `$/cancelRequest` to the plugin process, with `params.id` being Winc's request identifier. The plugin process can abandon the request or respond as usual. The reply can be a result or the error code -32800, and Winc ignores a late response. When the official library `winc-plugin` receives `$/cancelRequest`, it sets the cancellation flag of the matching request, and the request's handler checks the flag and responds with -32800.

## Ordering and queuing

### Messages Winc sends to the plugin process

- All notifications and responses Winc writes to the plugin process are put in one queue in the order they were produced and written out in turn, without reordering.
- For the same page, an input's pending changes are sent before `winc/focused`. Before a tab is closed, its unsent input goes out first, then the last `winc/change` of each property of each control, and `winc/pageClosed` goes last. `winc/pageClosed` is sent only for tabs that this process has already been notified of.
- Events declared to modify the document (`winc/input`, `winc/change`, `winc/click`, `winc/submit`, `winc/activate`, `winc/action`) carry an increasing `version` and arrive in the order the events happened. The plugin process confirms by sending the same `version` back through `winc/setDirty`. Older versions are ignored. See [File Pages](/docs/code-plugins/file-pages.md).
- **Order of document updates.** The increments of `winc/documentChanged` carry `baseRevision` and `revision`, and updates to the same document arrive in order. When the pending changes exceed 256 edits or 64 KiB of inserted text, the whole text is sent instead. On save, the text sync is sent before `winc/documentSaved`. When a document is closed before delivery, the text of the saved version is still sent first, then `winc/documentClosed`. Save notifications are delivered in order, with at most 1024 queued per process. When a write cannot fit for the moment, Winc keeps the pending updates and retries independently for each process.
- Before a completion request, Winc sends `winc/documentChanged` first, and the request goes only to processes that track the document at this version.
- Messages queued while the process is starting, including actions aimed at its own pages, at most 256 messages and 16 MiB, are sent in turn after `winc/initialize`, and actions wait until the page has rendered for the first time. Winc stops the process if these counts are exceeded.

### Messages the plugin process sends to Winc

- Winc handles messages from the plugin process in the order they arrive. Each round handles at most 64 messages (`batch`) and leaves the rest for the next round, so the interface is not monopolized by one plugin.
- `winc/render`, `winc/update`, `winc/setTitle` and `winc/setInput` are validated first and then written to tabs in batches, at most 64 tabs per batch. Later messages from this process stay in the queue until the last batch is written. During IME composition, only delivery to the affected tabs is postponed, and other tabs and save responses continue to be handled.
- Reads by `winc/getEditor` and `winc/getSymbols` are rate limited (`readBytesPerSecond`, 32 MiB per second). While it waits for read quota, messages received after it queue behind it. The responses to `winc/getEditor` and `winc/applyEdit` are written in the order of the requests.
- Ordinary writes of `winc/writeFile` are published in the order received for the same path within one window. Writes under the edit permission run one after another in the order received.
- `winc/run`, `winc/readFile` and `winc/writeFile` (disk writes that do not go through the edit permission) run on background threads, and their responses can arrive later than the responses of other messages sent after them. When order matters, wait for the response before sending the next one.
- In chunked reads and writes, wait for the response to each chunk before sending the next. A process can have only one chunked read and one chunked write in progress at a time (`transfersPerDirection`).
- **A few messages are accepted only right after the user has acted on the plugin.** `winc/openUrl`, `winc/openFile`, `winc/showPick`, `winc/showInput`, `winc/chooseFile`, `winc/openFolder`, `winc/showTerminal`, `winc/openTerminal` when it shows the terminal or saves documents, and `winc/showDiff` when it needs a new tab require the action to have happened within 5 seconds, and `winc/applyEdit` within 30 seconds. Each action can be used only once. Winc recognizes only actions recorded before it receives the message, and the same holds for messages already queued.

### Queues and backpressure

| Queue                          | Capacity                                | When exceeded                                                                                          |
| ------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Write (Winc to plugin)         | 1024 messages, 32 MiB (counted before encoding, including the one being written) | Messages whose sending is deferred have another queue of 1024 messages and 32 MiB. When that cannot hold them either, Winc stops the process and records a transport failure |
| Queue during process startup   | 256 messages, 16 MiB                    | Winc stops the process                                                                                 |
| Receive (plugin to Winc)       | 1024 messages, 16 MiB (including bodies, decoded page structures, indexes and embedded image bytes) | Log lines are dropped first. If protocol messages still do not fit, Winc stops the process and records a transport failure |
| Reserved space for pending responses | 32 MiB (before encoding, estimated from raw program output and file data with base64 expansion) | The request gets -32005 with the message "The plugin has too many pending replies. Try again later." |

In addition, when a write makes no progress for 60 consecutive seconds (for example because the plugin process does not read standard input), Winc stops the process. This time limit covers initialization, editor reads, document delivery, notifications and responses.

The resulting conventions are as follows.

- The plugin process should keep reading standard input continuously, preferably on a separate thread, and should not block reading while writing to standard output.
- Do not send thousands of messages in a very short time. The process is stopped when the receive queue is full. Merge frequent updates, for example by combining several `winc/update` messages into one `winc/render`.
- Winc handles only some of the messages at a time, so responses are not immediate. Do not assume a response arrives right after a request is sent.
- The plugin process can assume that messages from Winc arrive in the order they were produced, without reordering. Do not assume a fixed order between the response to a request and later notifications, especially for requests that run on background threads.

## Log output

Every line the plugin process writes to standard error, minus the trailing carriage return, is written to the plugin's output log. The command palette entry "\<plugin name>: Show Output" opens it.

- Blank lines are not recorded. The part of a single line beyond 16 KiB (`logLineBytes`) is replaced by an ellipsis.
- Consecutive lines are merged into one write.
- In the output log each run begins with "Started \<command>", and Winc's own notes (invalid messages, rejected requests, exit status) are written to the same record as the process's output. When the record exceeds 256 KiB, the earlier content is deleted.
- When the receive queue is full, log lines are dropped first. The notification of a process crash attaches the last non-empty line of standard error, at most 200 characters.
- Standard output is not a log, so do not write debugging text to it.

## Workspace and settings

### winc/settingsChanged

When the plugin's settings change, Winc sends this notification to the running process. The content and format of `settings` are the same as in `winc/initialize`: it holds the current values of all settings, not only the ones that changed.

| Field      | Type   | Required | Description                                                                |
| ---------- | ------ | -------- | -------------------------------------------------------------------------- |
| `settings` | object | Yes      | Keys are the settings' `key`, excluding settings of type `secret`          |

```json
{ "jsonrpc": "2.0", "method": "winc/settingsChanged", "params": { "settings": { "greeting": "Hello" } } }
```

### winc/workspaceChanged

When the folder opened in the window changes, Winc sends this notification to starting and running processes. `params` is the new workspace itself, in the same form as the `workspace` of `winc/initialize`, and is `null` when no folder is open.

| Field    | Type           | Description                                                      |
| -------- | -------------- | ---------------------------------------------------------------- |
| `path`   | string or null | Absolute path of a local folder, `null` for a remote folder      |
| `remote` | object or null | The remote folder `{host, path}`, `null` for a local folder      |

When the folder changes, Winc also cancels this process's in-progress `winc/run` and file requests and discards incomplete chunked transfers, and the other requests still waiting end with -32006. Even if the same folder is reopened afterwards, the old requests are not restored.


### winc/foldersChanged

When the user adds a folder to the window or removes one, Winc sends this notification to starting and running processes. `folders` is the whole list, in the same form as the `folders` of `winc/initialize`. Supported since capability revision 42.

```json
{ "jsonrpc": "2.0", "method": "winc/foldersChanged", "params": { "folders": [{ "path": "/work-docs", "remote": null }] } }
```

### winc/connectionChanged

Winc sends this notification when the connection state of the SSH host of the window folder changes. If the connection is not in a healthy state when the process starts, it is sent right after `winc/initialize`. Replacement of the host's connection also triggers it, and `state` is then `connected`.

| Field   | Type   | Description                                                                                                          |
| ------- | ------ | -------------------------------------------------------------------------------------------------------------------- |
| `host`  | string | The connection target, that is, the host as written for `ssh`, which can include a user and port, the same as `remote.host` |
| `state` | string | `connected` for a healthy connection, `stalled` when requests are waiting and the peer has been silent for a long time, `lost` when the connection broke or has not been reestablished yet |

After a connection breaks or is replaced, requests still waiting end with -32006, and Winc discards results on the old connection, including comparison results. A stalled connection rejects new requests.

```json
{ "jsonrpc": "2.0", "method": "winc/connectionChanged", "params": { "host": "dev@example.com", "state": "lost" } }
```

## Actions

### winc/action

When the user runs a target that points to `main:<plugin id>.<action>` through a button, menu item, keybinding or the command palette, Winc sends `winc/action` to the process. If the process is not running, it is started first. For how buttons, menu items, keybindings and commands point to a `main:` target, see [Code Plugin Manifest](/docs/code-plugins/manifest.md).

| Field     | Type   | Required | Description                                                                                                                      |
| --------- | ------ | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | string | Yes      | The action name, that is, the `<action>` in `main:<plugin id>.<action>`                                                          |
| `context` | object | Yes      | The source of the trigger and its object, see the table below                                                                    |
| `version` | number | No       | Present only when the target is a page tab of this plugin and the action is listed in the `edits` of `winc/setDirty` as modifying the document, see [File Pages](/docs/code-plugins/file-pages.md) |

Running an action counts as the user acting on the plugin, after which `winc/openUrl` and `winc/openFile` can be used within 5 seconds and `winc/applyEdit` within 30 seconds.

The fields of `context` are as follows.

| Field        | Type                          | When present                                        | Description                                                                                                              |
| ------------ | ----------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `source`     | string                        | Always                                              | The source, one of `button` (a toolbar or title bar button), `menu` (a context menu item), `key` (a keybinding), `palette` (the command palette) |
| `target`     | string                        | Always                                              | The kind of object, see the table below                                                                                  |
| `path`       | string or null                | When the object is a single file or folder         | Absolute local path, `null` for a remote file                                                                            |
| `remote`     | object or null                | Together with `path`                                | The remote location `{host, path}`, `null` for a local file. When `target` is `files` it is an array, see the next row   |
| `paths`      | array                         | `target` is `files`                                 | The `path` of each selected file. `remote` is then an array of the same length, whose i-th item is the `remote` of the i-th file or `null` |
| `plugin`, `page`, `tab` | string, string, number | When the object is a page tab of this plugin     | The plugin identifier, page identifier and tab number                                                                    |
| `repository` | object                        | From the Git menu                                   | The repository root `{path, remote}`                                                                                     |
| `commit`     | string                        | `target` is `commit`, or is `change` and the file belongs to a commit | The full commit hash                                                                                   |
| `subject`    | string                        | `target` is `commit` or `stash`                     | The description of the commit or stash                                                                                   |
| `staged`     | boolean                       | `target` is `change` and the file comes from the change list in the commit view | Whether the file has staged changes. Files from other places do not carry this field                    |
| `branch`     | string                        | `target` is `branch`                                | The branch name, with the remote name for a remote branch                                                                |
| `remoteBranch` | boolean                     | `target` is `branch`                                | Whether it is a remote branch                                                                                            |
| `tag`        | string                        | `target` is `tag`                                   | The tag name                                                                                                             |
| `stash`      | string                        | `target` is `stash`                                 | The name of the stash, for example `stash@{0}`                                                                           |

The values of `target` are as follows.

| Value                                                      | Object                                                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `editor`                                                   | The current editor area. A saved file carries `path` and `remote`, and an unsaved new file does not       |
| `file`, `folder`                                           | A file or folder in the file tree, with `path` and `remote`                                               |
| `tab`                                                      | A tab in the tab bar, with `path` and `remote` when the tab has a corresponding file                      |
| `files`                                                    | Multiple files selected in the file tree, with `paths` and `remote` as two lists of equal length          |
| `commit`, `change`, `branch`, `tag`, `stash`, `repository` | The object a Git view menu refers to. `change` carries the `path` and `remote` of the file, and the other objects do not |

When the object is neither an absolute local path nor on a remote host, `path` and `remote` are omitted. When the object is a page tab of this plugin itself (`target` is `editor` or `tab`), `context` carries `plugin`, `page` and `tab`, file pages also carry `path` and `remote`, and preview pages also carry `preview`. The exact fields are the same as in `winc/pageOpened`, see [Pages](/docs/code-plugins/pages.md).

```json
{
  "jsonrpc": "2.0",
  "method": "winc/action",
  "params": {
    "action": "wave",
    "context": { "source": "key", "target": "editor", "path": "/work/src/main.rs", "remote": null }
  }
}
```

The following is the context of a `change` from the Git menu.

```json
{
  "action": "inspect",
  "context": {
    "source": "menu",
    "target": "change",
    "path": "/work/src/main.rs",
    "remote": null,
    "repository": { "path": "/work", "remote": null },
    "commit": "3f1c9a0e5b7d2a4c8e6f1b0a9d3c5e7f2a4b6c8d",
    "staged": false
  }
}
```

When the target is a page tab of this plugin itself and the page has not rendered for the first time, the action is queued first and sent after rendering. Queued actions share the limits of 256 messages and 16 MiB with the startup queue. For an action to be treated as modifying the document, declare it with `winc/setDirty` before that render. Before sending, Winc checks the tab, file and process again, and if the tab was closed or switched to another file, an action not yet delivered is cancelled.

## Notifications and opening addresses

### winc/notify

A notification from the plugin process to Winc that shows a notice in Winc.

| Field     | Type   | Required | Description                                                                                                   |
| --------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------- |
| `message` | string | Yes      | The notice text. After trimming whitespace at both ends it cannot be empty, and anything beyond 500 characters is cut off |
| `level`   | string | No       | When `error`, it is shown as an error notice. Any other value, or omitting it, gives a normal notice          |

The form of the notice is "`<plugin name>: <message>`". A plugin can show at most 5 notices in 10 seconds (`notices`, `noticeSeconds`), and notices beyond that are discarded with no record and no response. Using `winc/notify` does not require the user to have acted on the plugin first. It suits one-off result notices, and for content that must stay visible use a page or a status bar text item.

```json
{ "jsonrpc": "2.0", "method": "winc/notify", "params": { "message": "Saved 3 files" } }
```

### winc/openUrl

A notification from the plugin process to Winc that opens an address with the system's default application.

| Field | Type   | Required | Description                                                                                                       |
| ----- | ------ | -------- | ----------------------------------------------------------------------------------------------------------------- |
| `url` | string | Yes      | The address. The scheme can only be `http`, `https` or `mailto` (case-insensitive), at most 2048 characters, with no control characters |

When the address breaks the rules, the notification counts as an invalid message and the output log reads "winc/openUrl accepts only http, https and mailto addresses of at most 2048 characters".

`winc/openUrl` is valid only within 5 seconds after the user acts on the plugin and can be used only once. Clicking the plugin's page, running its action or opening its page all count as user actions. `winc/openFile` uses the same opportunity. In other cases the notification is ignored, the output log reads "winc/openUrl is valid only within 5 seconds after a click on the plugin, running an action or opening its page, and can be used only once", and it counts as an invalid message. When the system cannot open the address, the error is written to the output log and the plugin is not told.

```json
{ "jsonrpc": "2.0", "method": "winc/openUrl", "params": { "url": "https://example.com/docs" } }
```

## Limits

`capabilities.limits` lists the actual value of each limit. For the meaning, unit and value of each one, see [Protocol Limits](/docs/code-plugins/limits.md). The main points are as follows.

- **Messages.** A single frame body is 4 MiB (`winc/render`, `winc/update`, `winc/putImage`), and 1 MiB for others.
- **Invalid messages.** 1000.
- **Notices.** 5 in 10 seconds.
- **Queues.** Write 1024 messages and 32 MiB, receive 1024 messages and 16 MiB, startup queue 256 messages and 16 MiB.
- **Requests in progress.** 8 each for `winc/run`, file requests, `winc/showDiff` and `winc/lspRequest`, and 1 for pick and input prompts.
- **Time.** After 300 seconds idle the process is asked to exit, with a 2 second grace period for exit, and after 3 crashes within 60 seconds it is no longer started automatically.

## Complete message index

The four tables below list every message in the protocol. `$/cancelRequest` appears in both directions and is listed once in each of two tables. The "Page" column is the page responsible for describing the parameters and responses.

### Notifications from Winc to the plugin process

| Method                     | Meaning                                                                          | Page                                                       |
| -------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `winc/initialize`          | The first message after startup, with protocol version, capabilities, settings and workspace | [This page](#wincinitialize) |
| `winc/settingsChanged`     | The plugin settings changed, with the current values of all settings             | [This page](#wincsettingschanged) |
| `winc/workspaceChanged`    | The folder opened in the window changed                                          | [This page](#wincworkspacechanged) |
| `winc/foldersChanged`      | The folders added to the window changed                                          | [This page](#wincfolderschanged) |
| `winc/filesChanged`        | Files that match the patterns of the plugin changed                              | [Other Capabilities](/docs/code-plugins/capabilities.md#wincwatchfiles) |
| `winc/worktreeCreated`     | Winc created a Git worktree                                                      | [Other Capabilities](/docs/code-plugins/capabilities.md#wincworktreecreated) |
| `winc/projectsChanged`     | The recent projects or the projects open in a window changed                     | [Other Capabilities](/docs/code-plugins/capabilities.md#wincgetprojects) |
| `winc/message`             | The same plugin in another window sent a message                                 | [Other Capabilities](/docs/code-plugins/capabilities.md#wincmessage) |
| `winc/connectionChanged`   | The connection state of the SSH host of the workspace changed                    | [This page](#wincconnectionchanged) |
| `winc/action`              | The user ran an action that points to `main:`                                    | [This page](#wincaction) |
| `winc/exit`                | Asks the plugin process to exit, then closes standard input                      | [This page](#exit) |
| `$/cancelRequest`          | Cancels a completion, formatting, document view or canvas request sent by Winc   | This page                                                  |
| `winc/pageOpened`          | A page tab opened                                                                | [Pages](/docs/code-plugins/pages.md#wincpageopened) |
| `winc/pageClosed`          | A page tab closed                                                                | [Pages](/docs/code-plugins/pages.md#wincpageclosed) |
| `winc/pageMoved`           | The file of a file page was renamed or moved                                     | [Pages](/docs/code-plugins/pages.md#wincpagemoved) |
| `winc/pageResized`         | The size of a shown page changed                                                 | [Pages](/docs/code-plugins/pages.md#wincpageresized) |
| `winc/click`               | A button, link, hot zone or document view was clicked                            | [Page Events and Focus](/docs/code-plugins/events.md#wincclick) |
| `winc/activate`            | An activatable container node was activated by double-click or Enter             | [Page Events and Focus](/docs/code-plugins/events.md#wincactivate) |
| `winc/focused`             | The control with focus on the page changed                                       | [Page Events and Focus](/docs/code-plugins/events.md#wincfocused) |
| `winc/scrolled`            | The page scrolled near the end or away from the end                              | [Page Events and Focus](/docs/code-plugins/events.md#wincscrolled) |
| `winc/input`               | The text of an input changed                                                     | [Page Events and Focus](/docs/code-plugins/events.md#wincinput) |
| `winc/change`              | The value of a checkbox, select, slider, play control or tabs changed, or an item of a tree was selected, expanded or collapsed | [Page Events and Focus](/docs/code-plugins/events.md#wincchange) |
| `winc/submit`              | Submitted in an input                                                            | [Page Events and Focus](/docs/code-plugins/events.md#wincsubmit) |
| `winc/paste`               | An image was pasted into an input whose `images` is `true`                       | [Page Events and Focus](/docs/code-plugins/events.md#wincpaste) |
| `winc/drop`                | Files were dropped on an input or container                                      | [Page Events and Focus](/docs/code-plugins/events.md#wincdrop) |
| `winc/key`                 | A key declared by an input was pressed                                           | [Page Events and Focus](/docs/code-plugins/events.md#winckey) |
| `winc/documentOpened`      | A text document the plugin tracks opened                                         | [Text Documents](/docs/code-plugins/documents.md#wincdocumentopened) |
| `winc/documentChanged`     | An increment or the full text of a tracked document                              | [Text Documents](/docs/code-plugins/documents.md#wincdocumentchanged) |
| `winc/documentClosed`      | A tracked document closed                                                        | [Text Documents](/docs/code-plugins/documents.md#wincdocumentclosed) |
| `winc/documentSaved`       | A document was saved                                                             | [Text Documents](/docs/code-plugins/documents.md#wincdocumentsaved) |
| `winc/activeEditorChanged` | The current text document or current plugin page changed                         | [Text Documents](/docs/code-plugins/documents.md#wincactiveeditorchanged) |
| `winc/selectionChanged`    | The caret, the selections or the visible lines changed                           | [Text Documents](/docs/code-plugins/documents.md#wincwatchselection) |
| `winc/modeChanged`         | The Vim state of the current text document changed                               | [Text Documents](/docs/code-plugins/documents.md#wincmodechanged) |
| `winc/diffClosed`          | A diff tab opened by the plugin was closed                                       | [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md#wincdiffclosed) |
| `winc/saveFinished`        | The result of a staged save with output                                          | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincsavefinished) |
| `winc/releaseView`         | Releases a document view or one of its snapshots                                 | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincreleaseview) |
| `winc/statusClicked`       | A text item on the status bar was clicked                                        | [Other Capabilities](/docs/code-plugins/capabilities.md#status-bar) |
| `winc/decorationClicked`   | A line decoration of the plugin was clicked                                      | [Colors and Change Markers](/docs/code-plugins/decorations.md#wincdecorationclicked) |
| `winc/terminalExited`      | The program of a terminal opened by the plugin ended                             | [Other Capabilities](/docs/code-plugins/capabilities.md#wincterminalexited) |
| `winc/editorKey`           | A key was pressed in a text editor                                               | [Other Capabilities](/docs/code-plugins/capabilities.md#winceditorkey) |
| `winc/keymapChanged`       | The keybindings or Vim mappings changed                                          | [Other Capabilities](/docs/code-plugins/capabilities.md#winckeymapchanged) |

### Requests from Winc to the plugin process

The plugin process must respond to these requests, and all of them are in `capabilities.hostRequests`.

| Method              | Meaning                                           | Page                                                       |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| `winc/save`         | Save, save as or save all file pages              | [File Pages](/docs/code-plugins/file-pages.md#saving), for staged saves see [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincsave) |
| `winc/revert`       | Discard the changes of a file page                | [File Pages](/docs/code-plugins/file-pages.md#closing-and-discarding), for staged saves see [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincrevert) |
| `winc/viewLayout`   | Compute the layout for a document view            | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincviewlayout) |
| `winc/viewTile`     | Draw one tile of image for a document view        | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincviewtile) |
| `winc/viewLayer`    | Read the layers of one page of a document view    | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincviewlayer) |
| `winc/viewEdit`     | Perform one edit on the annotations of a document view | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincviewedit) |
| `winc/viewMap`      | Map positions between a document view and the source text | [Document View Messages](/docs/code-plugins/document-views-protocol.md#wincviewmap) |
| `winc/canvasFrame`  | Draw the picture of a canvas and receive its input | [Canvas](/docs/code-plugins/canvas.md#winccanvasframe) |
| `winc/completion`   | Request code completion from a process that declared completion | [Completion](/docs/code-plugins/completion.md#the-winccompletion-request) |
| `winc/format`       | Request the edits that format a document from a process that declared formatting | [Formatting](/docs/code-plugins/formatting.md#the-wincformat-request) |

### Notifications from the plugin process to Winc

All of these notifications are in `capabilities.notifications` and have no response.

| Method              | Meaning                                           | Page                                                       |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| `$/cancelRequest`   | Cancels an outstanding request it sent            | This page                                                  |
| `winc/notify`       | Shows a notice                                    | [This page](#wincnotify) |
| `winc/openUrl`      | Opens an address with the system's default application | [This page](#wincopenurl) |
| `winc/render`       | Sets the whole content of a page                  | [Rendering and Partial Updates](/docs/code-plugins/rendering.md#wincrender) |
| `winc/update`       | Replaces one node on a page                       | [Rendering and Partial Updates](/docs/code-plugins/rendering.md#wincupdate) |
| `winc/setTitle`     | Sets the title of a page tab                      | [Rendering and Partial Updates](/docs/code-plugins/rendering.md#wincsettitle) |
| `winc/setInput`     | Replaces the text of an input                     | [Rendering and Partial Updates](/docs/code-plugins/rendering.md#wincsetinput) |
| `winc/setDirty`     | Reports the modified state of a file page and confirms a version | [File Pages](/docs/code-plugins/file-pages.md#modified-state-and-version) |
| `winc/openFile`     | Opens a file in the editor, optionally at a line and column | [Text Documents](/docs/code-plugins/documents.md#wincopenfile) |
| `winc/putImage`     | Stores or deletes an image for pages to reference | [Other Capabilities](/docs/code-plugins/capabilities.md#images) |
| `winc/setColors`    | Colors text ranges in a tracked document          | [Colors and Change Markers](/docs/code-plugins/decorations.md#colors) |
| `winc/setStatus`    | Sets or removes a text item on the status bar     | [Other Capabilities](/docs/code-plugins/capabilities.md#status-bar) |
| `winc/setBadge`     | Shows or removes the dot on the icon of a sidebar page | [Other Capabilities](/docs/code-plugins/capabilities.md#wincsetbadge) |
| `winc/redrawCanvas` | Asks for a new picture of a canvas                | [Canvas](/docs/code-plugins/canvas.md#wincredrawcanvas) |
| `winc/watchSelection` | Turns `winc/selectionChanged` on or off         | [Text Documents](/docs/code-plugins/documents.md#wincwatchselection) |
| `winc/setDiagnostics` | Reports problems in files                       | [Other Capabilities](/docs/code-plugins/capabilities.md#problems) |
| `winc/postMessage`  | Sends a message to the same plugin in other windows | [Other Capabilities](/docs/code-plugins/capabilities.md#wincpostmessage) |
| `winc/setFileMarks` | Marks files with Git-status-like marks            | [Colors and Change Markers](/docs/code-plugins/decorations.md#file-marks) |
| `winc/setLineMarks` | Adds change markers to the lines of a tracked document | [Colors and Change Markers](/docs/code-plugins/decorations.md#line-marks) |
| `winc/setDecorations` | Shows text and icons beside the lines of a tracked document | [Colors and Change Markers](/docs/code-plugins/decorations.md#line-decorations) |

### Requests from the plugin process to Winc

All of these requests are in `capabilities.requests`, and Winc responds to each one.

| Method                | Meaning                                                 | Page                                                         |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------------------ |
| `winc/focus`          | Gives a control on the page focus and scrolls it into view | [Page Events and Focus](/docs/code-plugins/events.md#wincfocus-and-wincreveal) |
| `winc/reveal`         | Scrolls the page to a node without moving focus         | [Page Events and Focus](/docs/code-plugins/events.md#wincfocus-and-wincreveal) |
| `winc/getEditor`      | Reads the current text document and its selection       | [Text Documents](/docs/code-plugins/documents.md#wincgeteditor) |
| `winc/getSymbols`     | Reads the symbols of a tracked document                 | [Text Documents](/docs/code-plugins/documents.md#wincgetsymbols) |
| `winc/applyEdit`      | Applies a set of changes to a text document             | [Text Documents](/docs/code-plugins/documents.md#wincapplyedit) |
| `winc/setSelection`   | Sets the selections of a text document                  | [Text Documents](/docs/code-plugins/documents.md#wincsetselection) |
| `winc/readFile`       | Reads a file                                            | [Reading and Writing Files](/docs/code-plugins/files.md#wincreadfile) |
| `winc/writeFile`      | Writes a file, going through the editor when the edit permission is held | [Reading and Writing Files](/docs/code-plugins/files.md#wincwritefile) |
| `winc/getBaseline`    | Reads the content of a file before it was first written | [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md#wincgetbaseline) |
| `winc/listChanges`    | Lists writes not yet kept or rejected                   | [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md#winclistchanges) |
| `winc/keepChanges`    | Keeps writes and forgets the baseline                   | [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md#winckeepchanges) |
| `winc/rejectChanges`  | Rejects writes and restores the baseline                | [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md#wincrejectchanges) |
| `winc/showDiff`       | Compares two sides in a diff tab                        | [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md#wincshowdiff) |
| `winc/run`            | Runs a program without a shell                          | [Other Capabilities](/docs/code-plugins/capabilities.md#running-programs) |
| `winc/openTerminal`   | Runs a program in a new terminal tab                    | [Other Capabilities](/docs/code-plugins/capabilities.md#wincopenterminal) |
| `winc/terminalOutput` | Reads the text of a terminal                            | [Other Capabilities](/docs/code-plugins/capabilities.md#reading-waiting-and-ending) |
| `winc/waitTerminal`   | Waits for the program of a terminal to end              | [Other Capabilities](/docs/code-plugins/capabilities.md#reading-waiting-and-ending) |
| `winc/killTerminal`   | Ends the program of a terminal                          | [Other Capabilities](/docs/code-plugins/capabilities.md#reading-waiting-and-ending) |
| `winc/releaseTerminal` | Lets a terminal go                                     | [Other Capabilities](/docs/code-plugins/capabilities.md#reading-waiting-and-ending) |
| `winc/showTerminal`   | Shows a terminal and focuses it                         | [Other Capabilities](/docs/code-plugins/capabilities.md#reading-waiting-and-ending) |
| `winc/closeTerminal`  | Closes the tab of a terminal                            | [Other Capabilities](/docs/code-plugins/capabilities.md#reading-waiting-and-ending) |
| `winc/openFolder`     | Opens a folder in this window or a new one              | [Other Capabilities](/docs/code-plugins/capabilities.md#wincopenfolder) |
| `winc/getProjects`    | Lists the recent projects and the projects open in a window | [Other Capabilities](/docs/code-plugins/capabilities.md#wincgetprojects) |
| `winc/watchFiles`     | Asks for `winc/filesChanged` when files change          | [Other Capabilities](/docs/code-plugins/capabilities.md#wincwatchfiles) |
| `winc/getSecret`      | Reads a secret setting of the plugin                    | [Other Capabilities](/docs/code-plugins/capabilities.md#secret-settings) |
| `winc/showPick`       | Shows a filterable pick list                            | [Other Capabilities](/docs/code-plugins/capabilities.md#wincshowpick) |
| `winc/showInput`      | Shows a single-line input dialog                        | [Other Capabilities](/docs/code-plugins/capabilities.md#wincshowinput) |
| `winc/chooseFile`     | Opens the system's file chooser dialog and authorizes reading the chosen files | [Other Capabilities](/docs/code-plugins/capabilities.md#wincchoosefile) |
| `winc/lspServers`     | Lists the language servers running for tracked documents | [Other Capabilities](/docs/code-plugins/capabilities.md#winclspservers) |
| `winc/lspRequest`     | Sends a request to one of those language servers        | [Other Capabilities](/docs/code-plugins/capabilities.md#winclsprequest) |
| `winc/runCommand`     | Runs a built-in editor command                          | [Other Capabilities](/docs/code-plugins/capabilities.md#wincruncommand) |
| `winc/sendKeys`       | Types keys into the current text editor through Vim mode | [Other Capabilities](/docs/code-plugins/capabilities.md#wincsendkeys) |
| `winc/getKeymap`      | Reads the keybindings and Vim mappings                  | [Other Capabilities](/docs/code-plugins/capabilities.md#wincgetkeymap) |

In addition, the plugin process's responses to `hostRequests` are also messages from the plugin to Winc. They have no method name, only an `id` and a `result` or `error`.

## Example session

The following is a session of a plugin named `hello`. The line before each frame states the direction of sending. The `capabilities` of `winc/initialize` is abbreviated to `{...}` here, and the real one is several thousand bytes, so this frame does not state a `Content-Length`. The other frames are complete, with lengths checked by byte count. The keys of messages sent by Winc are in alphabetical order, and the plugin's messages can use any order.

After the process starts, Winc sends first.

```text
Winc to plugin process
Content-Length: (omitted because capabilities is abbreviated)

{"jsonrpc":"2.0","method":"winc/initialize","params":{"capabilities":{...},"locale":"zh-CN","plugin":"hello","protocol":1,"settings":{"greeting":"Hello"},"version":"0.3.601","workspace":{"path":"/work","remote":null}}}
```

The user opens the page `hello`, and Winc notifies the plugin process.

```text
Winc to plugin process
Content-Length: 78

{"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"hello","tab":7}}
```

The plugin process draws the page.

```text
Plugin process to Winc
Content-Length: 231

{"jsonrpc":"2.0","method":"winc/render","params":{"page":"hello","tab":7,"nodes":[{"type":"heading","text":"Hello"},{"type":"text","id":"count","text":"Clicked 0 times"},{"type":"button","id":"inc","text":"Count","primary":true}]}}
```

The user clicks the button.

```text
Winc to plugin process
Content-Length: 84

{"jsonrpc":"2.0","method":"winc/click","params":{"id":"inc","page":"hello","tab":7}}
```

The plugin process replaces the counter node and shows a notice. The click counts as a user action, so `winc/openUrl` would also be accepted at this point.

```text
Plugin process to Winc
Content-Length: 148

{"jsonrpc":"2.0","method":"winc/update","params":{"page":"hello","tab":7,"id":"count","node":{"type":"text","id":"count","text":"Clicked 1 times"}}}
```

```text
Plugin process to Winc
Content-Length: 76

{"jsonrpc":"2.0","method":"winc/notify","params":{"message":"Counted once"}}
```

The plugin process sends a request Winc does not recognize and gets -32601.

```text
Plugin process to Winc
Content-Length: 60

{"jsonrpc":"2.0","id":1,"method":"winc/unknown","params":{}}
```

```text
Winc to plugin process
Content-Length: 77

{"error":{"code":-32601,"message":"Method not found"},"id":1,"jsonrpc":"2.0"}
```

The user closes the page, the process then idles for five minutes, and Winc asks it to exit.

```text
Winc to plugin process
Content-Length: 78

{"jsonrpc":"2.0","method":"winc/pageClosed","params":{"page":"hello","tab":7}}
```

```text
Winc to plugin process
Content-Length: 50

{"jsonrpc":"2.0","method":"winc/exit","params":{}}
```

Winc then closes standard input, and the plugin process exits after reading `winc/exit` or the end of input.
