---
title: "Reading and Writing Files"
weight: 140
---

This page explains how a plugin process reads and writes files, including how file locations are written, file permissions, the
parameters of `winc/readFile` and `winc/writeFile`, chunked transfer, concurrency and cancellation. Plugin processes run outside
Winc, so all files and documents are accessed through the protocol. For reading and changing the text documents in the editor and
tracking document changes, see [Text Documents](/docs/code-plugins/documents.md). For file pages that can edit files, see
[File Pages](/docs/code-plugins/file-pages.md). For the transport, request identifiers and general error codes, see
[Protocol](/docs/code-plugins/protocol.md). For how permissions are approved, see
[Code Plugin Permissions](/docs/code-plugins/permissions.md). For writing through the editor buffer, baselines, review and diffs, see
[Edit Permission and Diffs](/docs/code-plugins/edit-permission.md).

The messages on this page are as follows. All of them are requests that the plugin sends to Winc.

| Message          | Purpose                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------- |
| `winc/readFile`  | Reads a file, optionally in chunks, and can read the unsaved text of an open document    |
| `winc/writeFile` | Writes a file, optionally in chunks, and carries `saveToken` when saving a file page     |

The file locations and file permissions on this page also apply to the messages on the Text Documents and File Pages pages, and the
two tables at the end, [error codes](#error-codes) and [limits](#limits), cover those two pages as well.

## File locations

Wherever the protocol identifies a file, it uses a pair of fields side by side instead of a single string.

| Field    | Type           | Description                                                                                                             |
| -------- | -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `path`   | string or null | Absolute path on this machine, non-empty, without NUL. `null` when the file is not on this machine                      |
| `remote` | object or null | File on an SSH host `{ "host": ..., "path": ... }`, `null` when the file is on this machine                             |

The two fields of `remote` are as follows.

| Field  | Type   | Required | Description                                                                                                |
| ------ | ------ | -------- | ---------------------------------------------------------------------------------------------------------- |
| `host` | string | Yes      | Connection target, written the same way as Winc displays it, which is an entry in `~/.ssh/config` or `user@host`, optionally with `:port` |
| `path` | string | Yes      | Path on the host, starting with `/`, without NUL and without `..` parts. The drive letter of a Windows host is the first segment, as in `/C:/Users/me` |

The rules are as follows.

- In a request that a plugin sends to Winc, exactly one of `path` and `remote` is given, and a value of `null` counts as not given.
  When both are given, the error code is -32602, pointing at `remote`. When neither is given, the error code is -32602, pointing
  at `path`.
- In messages that Winc sends to a plugin, the two fields always appear together. A file on this machine has a `path` string plus
  `remote: null`, and a file on an SSH host has `path: null` plus a `remote` object. For an unnamed document, and for a document
  whose path cannot be represented losslessly as UTF-8, both fields are `null`. A plugin that reads only `path` therefore never
  mistakes a remote file for a local file of the same name.
- A local path must be absolute, otherwise the request fails with error code -32006 and the message "\<path> isn’t an absolute path on
  this machine". The only exception is `winc/openFile`, whose relative paths are resolved against the local workspace folder.
- `remote` can only point to the host where this window's workspace is located, and the connection must be usable. When the host does
  not match, there is no workspace, or the connection is broken or stalled, the request fails with error code -32006 and the message
  "\<host> isn’t the connected host of this window’s folder". A stalled connection rejects new requests.
- Paths on Windows hosts use forward slashes, and paths that contain backslashes are rejected.
- On Windows, Winc reaches files in WSL distributions through `\\wsl.localhost\<distribution>\...`. The protocol treats them as
  local paths and represents them with `path`. The file page `opens` comparison is case-sensitive for these paths, and
  case-insensitive for local Windows files and files on Windows hosts.
- The workspace and the SSH connection are noted when a request is sent. After the workspace folder switches, or after the connection
  is broken or replaced, requests that have not completed fail with error code -32006. Even if the same folder is opened again, old
  requests are not resumed. When the connection breaks during an SSH write, the result may be unknown, and the message is "Winc could
  not confirm whether the SSH write completed. Check the file before retrying." The plugin should check the file before deciding
  whether to retry.

The `workspace` field of `winc/initialize`, `winc/workspaceChanged` and `winc/connectionChanged` use the same two fields to represent
the workspace folder, see [Protocol](/docs/code-plugins/protocol.md).

## File permissions

The files accessed by `winc/readFile` and `winc/writeFile` are governed by the `file` permission in the manifest. The permission has
two scopes.

| Manifest form                           | Files allowed                                                                                        |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `"file"` or `{ "kind": "file", "scope": "workspace" }` | Files inside the current workspace folder, which must be inside the folder both before and after symbolic links are resolved |
| `{ "kind": "file", "scope": "all" }`    | Other accessible files on this machine, and accessible files on the connected workspace SSH host     |

At approval time the user sees two lines, "Read and write files in the workspace folder" and "Read and write all accessible files
locally and on the workspace SSH host". The permission only constrains requests that Winc handles. It does not limit the programs the
plugin process starts itself, and it does not limit the files the plugin process reads and writes itself.

The details of the workspace scope are as follows.

- When no folder is open, the workspace scope grants no access.
- Requests whose path contains a `..` part are rejected. The workspace folder itself is not a readable or writable file.
- Symbolic links are resolved first and then checked. Requests whose resolved target is outside the workspace are rejected with error
  code -32010.
- The target must be a regular file. Directories, devices and other types of files fail with error code -32007.
- On Windows, the workspace scope rejects reparse points in the path.
- File requests are checked on the host where the file is located, and files on an SSH host are checked on the host side.

Requests without the matching permission, and paths outside the granted scope, always return error code -32010 with the message "The
plugin does not have permission for this request." The `edit` permission does not include reading, and it does not include the `file`
permission, see [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md).

The following table lists the permission each request needs.

| Request or event                                    | Permission needed                                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `winc/readFile` reading a file on disk              | `file`. Not needed when a file page reads its own file, see [File Pages](/docs/code-plugins/file-pages.md). Also not needed when reading a file the user dropped or chose, see [files the user hands to the plugin](#files-the-user-hands-to-the-plugin) below |
| `winc/readFile` with `unsaved` true                 | Same as reading the same file. When the file is open in a text tab, the check uses the path of that document |
| `winc/writeFile` with `saveToken`                   | None, relies on the credential from the save request                                             |
| `winc/writeFile` other writes                       | `file`. With the `edit` permission and only `text`, the write goes through the editor instead    |
| `winc/getEditor`, `winc/applyEdit`, document tracking | `file` when the document corresponds to a file on disk, not needed for unnamed documents       |
| `winc/setSelection`                                 | `commands`, and `file` when the document corresponds to a file on disk                           |
| `winc/openFile`                                     | `file`. Without it the request is ignored, and the output log records "The plugin does not have permission for this request." |
| `winc/documentSaved`, `winc/activeEditorChanged`    | None, and they need not be declared in the manifest                                              |

Documents are checked as follows. On the host where the file is located, Winc obtains the real path and file identifier of the
document's source file, compares them with the source of the loaded buffer, and checks the document's current path on every request.
When the document changes its path, language or source file, the existing subscription is closed and re-established if it still
qualifies. `winc/getEditor` must pass this check even when it only asks for metadata (`text` is `false`). For documents on an SSH
host, `winc/getEditor`, `winc/applyEdit` and `winc/setSelection` must use the original connection, even if the plugin has the `all` scope permission.

### Files the user hands to the plugin

Files that the user hands to the plugin directly, which are files dropped onto a page input or container (`winc/drop`, see
[Page Events and Focus](/docs/code-plugins/events.md)) and files chosen in `winc/chooseFile` (see
[Other Capabilities](/docs/code-plugins/capabilities.md)), are authorized for reading by the user.

- The authorization covers reading exactly these paths. The path must match the authorized full path. It does not cover directories,
  other files in the same directory, or writing.
- The authorization does not need the `file` permission in the manifest, and it is not limited by the `workspace` or `all` scope.
- The authorization expires when the process ends. Each process keeps at most the 256 most recently authorized paths (limit name
  `grantedFiles`), and the oldest is dropped when this is exceeded.
- One drop or one choice authorizes at most 32 files (limit name `dropFiles`).
- Nothing is authorized when no process is running. Reading still follows the 16 MiB limit and the chunked read rules.

## winc/readFile

Reads a file.

| Field      | Type    | Required     | Description                                                                                                                  |
| ---------- | ------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `path`     | string  | One of two   | Local path, see [File locations](#file-locations)                                                                                  |
| `remote`   | object  | One of two   | File on an SSH host                                                                                                          |
| `tab`      | integer | No           | Tab number of a file page, taken from `winc/pageOpened`. When given, it must be a non-detached file page of this plugin that shows this file, otherwise error code -32010 |
| `offset`   | integer | When chunked | Start, in bytes, 0 to 16 MiB. Given together with `length`                                                                   |
| `length`   | integer | When chunked | Number of bytes to read this time, 1 to 524288                                                                               |
| `unsaved`  | boolean | No           | Default `false`. When true, reads the text of an open document. Cannot appear together with `tab`, `offset`, `length` or `staged`, even with the value `null` |
| `staged`   | boolean | No           | Staged read, needs `tab`, cannot appear together with `offset` or `length`, see [Document Views and Previews](/docs/code-plugins/document-views.md) |

The response is as follows.

| Response field | Type    | When it appears                                                                      |
| -------------- | ------- | ------------------------------------------------------------------------------------ |
| `text`         | string  | The whole file is read and its content is valid UTF-8. Also used for `unsaved` buffer reads |
| `base64`       | string  | The content is not valid UTF-8, or it is one chunk of a chunked read. Standard base64 with `=` padding |
| `length`       | integer | Appears only in chunked reads, and is the total number of bytes in the file          |

The key points are as follows.

- `{text}` is the file's raw bytes interpreted as UTF-8. A UTF-8 BOM is kept at the start of the text as the character U+FEFF. When
  the file content is not valid UTF-8 (for example a UTF-16 file), the response is `{base64}`. Winc does no transcoding, and the
  plugin decodes it as needed.
- The file must be a regular file no larger than 16 MiB (`inlineFileBytes`). Otherwise the error code is -32001 with the message "the
  file is larger than 16 MiB".
- When `unsaved` is true and the file is open as a text tab in this window, the response `{ "text": ... }` is the buffer text,
  including unsaved changes. This text is already decoded the way the editor does it and has no BOM. When the buffer is larger than
  16 MiB, the error code is -32001 with the message "the document is larger than 16 MiB". When the file is not open as a text tab,
  the read is exactly the same as one without `unsaved`, and the response may also be `{base64}`. The tab of a file page is not a
  text tab, and reading its file returns the content on disk.
- Buffer reads share the read rate of 32 MiB per second (`readBytesPerSecond`) with `winc/getEditor`. Requests that exceed the rate
  are deferred and do not fail.
- Reads run on a background thread, and the response may arrive after messages the plugin sent later. One request takes at most 60
  seconds (`fileSeconds`).
- Reading a file page's own file is allowed whatever the `file` scope in the manifest is, see [File Pages](/docs/code-plugins/file-pages.md).
- Reading a file the user dropped or chose is likewise not limited by the `file` scope, see [files the user hands to the plugin](#files-the-user-hands-to-the-plugin) below.

### Chunked reads

Use chunked reads when the file is large or does not fit in a single message.

1. The first request carries `offset: 0` and `length` (at most 524288). Winc reads the whole file as a snapshot and responds with the
   first chunk `{base64, length}`, where `length` is the total size of the file.
2. Wait for the previous response before sending the next chunk, and `offset` must equal the number of bytes read so far. When the
   decoded `base64` of a response is shorter than `length` bytes, the end of the file has been reached. After the end is reached, the
   snapshot is released.
3. An `offset` of 0 always starts a new sequence and discards the old snapshot. When the offset is not contiguous, the file changed,
   or there is no snapshot, the error code is -32602 with the message "The file chunk does not match the current transfer."
4. Each plugin process keeps only one read snapshot and one write sequence at a time. Unfinished sequences are discarded when the
   process stops.

The following read is taken from the official ipynb plugin, which reads its own file with `tab` and chunked reads.

```json
{"jsonrpc":"2.0","id":3,"method":"winc/readFile","params":{"path":"/work/a.ipynb","remote":null,"tab":12,"offset":0,"length":524288}}
```

```json
{"jsonrpc":"2.0","id":3,"result":{"base64":"eyJjZWxscyI6W...","length":18342}}
```

## winc/writeFile

Writes a file. The same method has two behaviors, decided by whether the plugin has the `edit` permission and by the parameters.

| Condition                                                         | Behavior                                                                                          |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Has the `edit` permission and only `text` is given (no `base64`, `offset`, `length` or `saveToken`) | Writes a file inside the workspace through the editor buffer and responds with `{}`, see [Edit Permission and Diffs](/docs/code-plugins/edit-permission.md) |
| Otherwise                                                         | Replaces the file on disk directly and responds with `{written}`, needs the `file` permission or a save credential, described below |

| Field       | Type    | Required     | Description                                                                                                                |
| ----------- | ------- | ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `path`      | string  | One of two   | Local path of the target file                                                                                              |
| `remote`    | object  | One of two   | Location of the target file on an SSH host                                                                                 |
| `text`      | string  | One of two   | Text to write, written as UTF-8. Cannot appear together with `base64`                                                      |
| `base64`    | string  | One of two   | Bytes to write, standard base64, which must be padded with `=` to a multiple of 4                                          |
| `offset`    | integer | When chunked | Start of this chunk in the file, in bytes, 0 to 16 MiB                                                                     |
| `length`   | integer | When chunked | Total number of bytes of the whole file, the same for every chunk, at most 16 MiB                                          |
| `saveToken` | string  | No           | Credential when saving a file page, 1 to 64 bytes. Taken from `winc/save`                                                  |

The response is `{ "written": true }`. In a chunked write, the response to each chunk before all the content has arrived is
`{ "written": false }`, and the last chunk responds with `{ "written": true }`.

- The content (the bytes of `text` or the bytes of `base64` after decoding) is at most 16 MiB, otherwise the error code is -32602.
  When an existing target file is larger than 16 MiB, the error code is -32001.
- The write goes to a temporary file first, keeps the original permissions, and then atomically replaces the target. Creating a new
  file requires that the parent folder already exists. Symbolic links are resolved first, and dangling symbolic links are not
  accepted.
- This kind of write acts directly on disk. It does not modify the open buffer in the editor and does not enter the undo history.
  When the write needs to go through the buffer, use the `edit` permission approach.
- The body of a single message is at most 1 MiB (`messageOther`), and larger content uses chunked writes.
- Within one window, ordinary writes to the same path are published in the order Winc receives them, and a later write does not
  require the disk version left by the previous write. The first chunk decides the position of a chunked write in the queue. Chunks
  that never complete lose their position after 60 seconds.
- Writing to a file that a file page is occupying fails, see the write protection in [Saving](/docs/code-plugins/file-pages.md#saving) for file pages.

### Chunked writes

1. Every chunk carries the same `length` (total size) and its own `offset`, and the content of `text` or `base64` is at most 524288
   bytes. The `offset` of the first chunk is 0.
2. Each chunk must wait for the response to the previous chunk before it is sent. `offset` equals the number of bytes already
   written, and `offset` plus the size of this chunk does not exceed `length`. An empty chunk is allowed only when the total length is
   0.
3. After `length` bytes have been received, Winc atomically replaces the target in one step and responds with `written: true`. If the
   sequence restarts from an `offset` of 0 midway, or the process stops, the content already received is discarded.
4. All chunks must use the same path and the same `saveToken`, otherwise the error code is -32602.
5. The chunk boundaries of `text` must fall on character boundaries. To split a character, use `base64` instead.

The following save write is taken from the official ipynb plugin, and every chunk carries `saveToken`, `length` and `offset`.

```json
{"jsonrpc":"2.0","id":8,"method":"winc/writeFile","params":{"path":"/work/a.ipynb","remote":null,"saveToken":"3:7","length":18342,"offset":0,"base64":"eyJjZWxscyI6W..."}}
```

```json
{"jsonrpc":"2.0","id":8,"result":{"written":false}}
```

## Concurrency and cancellation of file requests

- A plugin can have at most 8 file requests in progress at the same time (`fileJobs`, including the chunks of `winc/readFile` and
  `winc/writeFile`), and at most 8 more `winc/run` requests at the same time (`runJobs`). When this is exceeded, the error code is
  -32005 with the message "The plugin already has 8 requests of this kind in progress".
- When the total of responses not yet written out exceeds 32 MiB (`replyBytes`), the error code is -32005 with the message "The
  plugin has too many pending replies. Try again later." For reads, Winc reserves space according to the maximum response size of
  the request, and base64 is about one third larger than the original file.
- Reads and writes both have a time limit of 60 seconds (`fileSeconds`), and a timeout is treated as a failure.
- Sending `$/cancelRequest` to Winc, with `params.id` set to the identifier of the original request, cancels a `winc/readFile` that
  has not yet been answered. A cancelled request is answered with error code -32800. `winc/writeFile` cannot be cancelled.
  Cancellation is only advisory, and late and unknown cancellations have no effect.
- When a process stops or restarts, a window closes, or the workspace folder changes, file requests in progress are cancelled and
  their responses are dropped. A file operation that has already started can finish, but Winc no longer sends a response.
- After a process restarts, responses to requests sent before the restart are not sent to the new process.

## Error codes

The error codes used by the requests on this page, on [Text Documents](/docs/code-plugins/documents.md) and on [File Pages](/docs/code-plugins/file-pages.md), and by `winc/focus` and `winc/reveal`, are as follows. For general error codes, see [Protocol](/docs/code-plugins/protocol.md).

| Code   | Meaning                                                                                      | Appears in                                           |
| ------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| -32001 | The file or document is larger than 16 MiB, or the response exceeds the budget               | Reads, writes, `winc/getEditor`, `winc/applyEdit`, `winc/setSelection`    |
| -32002 | The document is closed, the version does not match, it is no longer a text document, or the file handle cannot be duplicated | `winc/getEditor`, `winc/applyEdit`, `winc/setSelection` |
| -32003 | The document is read-only                                                                    | `winc/applyEdit`                                     |
| -32004 | No user action is available                                                                  | `winc/applyEdit`                                     |
| -32005 | Too many requests of the same kind, or too many pending responses                            | Reads, writes                                        |
| -32006 | The location is not on this machine or this window's host, or the workspace or connection changed | Reads, writes, `winc/getEditor`, `winc/applyEdit` and `winc/setSelection` on remote documents |
| -32007 | The file cannot be read or written, the path is not a regular file, the request timed out, or the SSH write result is unknown | Reads, writes |
| -32010 | No permission, the path is outside the granted scope, the save credential is invalid, or the page cannot be located | Reads, writes, document requests, `winc/focus`, `winc/reveal` |
| -32011 | The file conflicts with changes in the page or the target file, or an input method is composing text | Writes, `winc/focus`, `winc/reveal`              |
| -32602 | Invalid parameters, including a non-contiguous chunk sequence                                | All                                                  |
| -32800 | The request was cancelled                                                                    | `winc/readFile`                                      |

## Limits

The following table collects the limits used by this page, [Text Documents](/docs/code-plugins/documents.md) and [File Pages](/docs/code-plugins/file-pages.md).

| Name                    | Value                 | Purpose                                                   |
| ----------------------- | --------------------- | --------------------------------------------------------- |
| `inlineFileBytes`       | 16777216 (16 MiB)     | Size of a file that a single file request can read or write |
| `documentBytes`         | 16777216 (16 MiB)     | Size of a document that can be read, changed and tracked  |
| `chunkBytes`            | 524288 (512 KiB)      | Maximum decoded bytes of each chunk in a chunked transfer |
| `transfersPerDirection` | 1                     | Each process runs one read sequence and one write sequence at the same time |
| `fileJobs`              | 8                     | File requests in progress at the same time                |
| `fileSeconds`           | 60                    | Time limit of a file request                              |
| `replyBytes`            | 33554432 (32 MiB)     | Total of responses awaiting sending                       |
| `readBytesPerSecond`    | 33554432 (32 MiB)     | Rate of editor reads                                      |
| `edits`                 | 1000                  | Number of changes in one `winc/applyEdit`                 |
| `setSelections`         | 10000                 | Number of selections in one `winc/setSelection`           |
| `editSeconds`           | 30                    | Time after using the plugin during which changing documents is allowed |
| `interactionSeconds`    | 5                     | Time after using the plugin during which `winc/openFile` is allowed |
| `changes`               | 256                   | Above this number of changes, a full-text snapshot is sent instead |
| `changeBytes`           | 65536 (64 KiB)        | Above this number of inserted bytes, a full-text snapshot is sent instead |
| `subscriptionsPerTurn`  | 32                    | Document subscriptions checked per turn                   |
| `documentBytesPerTurn`  | 16777216 (16 MiB)     | Document text sent per turn                               |
| `revisions`             | 64                    | Number of sent versions Winc remembers for each tracked document |
| `retryMs`               | 20                    | Retry interval for document delivery, in milliseconds     |
| `pageTabs`              | 1024                  | Plugin page tabs per window                               |
| `pageRequests`          | 8                     | Save or revert requests in progress at the same time per window |
| `pageSeconds`           | 60                    | Time limit of a save request                              |
| `checkpointBytes`       | 65536 (64 KiB)        | Maximum bytes of `checkpoint`                             |
| `pageOpens`             | 32                    | Maximum number of entries in the `opens` of a single page |
| `documentLanguages`     | 64                    | Maximum number of languages listed in `main.documents`    |
| `controls`              | 4096                  | Maximum number of identifiers listed in `edits`, which is also the limit on the number of page controls |

These values come from `capabilities.limits` in `winc/initialize`. Plugins should read the actual values instead of hard-coding them.
