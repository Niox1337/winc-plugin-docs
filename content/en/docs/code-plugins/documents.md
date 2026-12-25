---
title: "Text Documents"
weight: 150
---

This page explains how a plugin process reads and modifies the text documents in the editor, sets their selections, tracks changes to documents, learns when the current tab changes, and opens files in the editor.
For how to write file locations and for file permissions, see [Reading and Writing Files](/docs/code-plugins/files.md). The
[error codes](/docs/code-plugins/files.md#error-codes) and [limits](/docs/code-plugins/files.md#limits) tables at the end of that page also cover the messages on this page.
For the transport, request identifiers and common error codes, see [Protocol](/docs/code-plugins/protocol.md). For writing through the editor buffer, baselines, review and diffs, see
[Edit Permission and Diffs](/docs/code-plugins/edit-permission.md).

The messages on this page are listed below. In the direction column, "plugin to Winc" messages are sent by the plugin and "Winc to plugin" messages are sent by Winc.

| Message                    | Direction       | Kind         | Purpose                                              |
| -------------------------- | --------------- | ------------ | ---------------------------------------------------- |
| `winc/getEditor`           | plugin to Winc  | request      | Read the current text document                       |
| `winc/getSymbols`          | plugin to Winc  | request      | Read the symbols of a tracked document               |
| `winc/applyEdit`           | plugin to Winc  | request      | Modify a text document as one undo unit              |
| `winc/setSelection`        | plugin to Winc  | request      | Set the selections of a text document                |
| `winc/documentOpened`      | Winc to plugin  | notification | Start tracking a document, with its full text        |
| `winc/documentChanged`     | Winc to plugin  | notification | Incremental changes or full text of a tracked document |
| `winc/documentClosed`      | Winc to plugin  | notification | Stop tracking a document                             |
| `winc/documentSaved`       | Winc to plugin  | notification | A document was saved                                 |
| `winc/activeEditorChanged` | Winc to plugin  | notification | The current tab changed                              |
| `winc/modeChanged`         | Winc to plugin  | notification | The Vim state of the current text document changed   |
| `winc/openFile`            | plugin to Winc  | notification | Open a file in the editor                            |

`winc/getEditor`, `winc/getSymbols`, `winc/applyEdit` and `winc/setSelection` work on the text documents in the editor, that is, the tabs the user edits as text. Plugin pages, terminals, diffs, logs,
images and hex views are not text documents. Line and column numbers in document positions both start at 1, and columns count characters (Unicode scalar values), not bytes or UTF-16 code units.

## winc/getEditor

Reads the current text document. This is the current tab when it is a text document, otherwise the text document most recently used in this window.

| Field  | Type    | Required | Description                                              |
| ------ | ------- | -------- | -------------------------------------------------------- |
| `text` | boolean | No       | Defaults to `true`. When `false`, the response does not contain the full text |

The response is `null` (the window has no text document) or an object with the following fields.

| Field        | Type           | Description                                                                                                |
| ------------ | -------------- | ---------------------------------------------------------------------------------------------------------- |
| `document`   | integer        | The identifier of the document in this window                                                              |
| `revision`   | integer        | The revision number of the document, which increases after every change. `winc/applyEdit` is based on it   |
| `name`       | string         | The name of the document, as shown on the tab                                                              |
| `path`       | string or null | The local path, see [file locations](/docs/code-plugins/files.md#file-locations)                                 |
| `remote`     | object or null | The location on an SSH host                                                                                |
| `language`   | string         | The language identifier, for example `rust`                                                                |
| `readOnly`   | boolean        | Whether the document is read-only                                                                          |
| `modified`   | boolean        | Whether there are unsaved changes                                                                          |
| `selections` | array          | All selections, with the primary selection first. Each item is `{ start, end, reversed }`, where `start` and `end` are `{ line, column }`, and `reversed` being true means the cursor is at the start side of the selection |
| `vim`        | object or null | The Vim state of the current tab, `{ mode, pending, recording }`, see [winc/modeChanged](#wincmodechanged). `null` when Vim mode is off or does not apply to the current tab. Supported since capability revision 40 |
| `text`       | string         | The full text. This field is absent when the `text` parameter is `false`                                   |

The error code is -32001 when the document exceeds 16 MiB (`documentBytes`, measured by the retained text and edit structures) or the snapshot exceeds the budget of the write queue. The error code is -32002 when Winc cannot duplicate the
file handle of a large document. The error code is -32010 when the document corresponds to a file on disk and the plugin has no access to it. All editor reads of a plugin, `winc/getSymbols` included, share a rate of 32 MiB per second.
Each read is charged the larger of the requested text and the retained storage, plus 1024 bytes, the bytes of a string request identifier and 128 bytes per selection. Reads over the rate are deferred.

```json
{"jsonrpc":"2.0","id":1,"method":"winc/getEditor","params":{"text":false}}
```

```json
{"jsonrpc":"2.0","id":1,"result":{"document":4,"revision":17,"name":"main.rs","path":"/work/src/main.rs","remote":null,"language":"rust","readOnly":false,"modified":true,"selections":[{"start":{"line":3,"column":5},"end":{"line":3,"column":9},"reversed":false}]}}
```

Excerpted from the official plugin agent, which uses `text: false` to get the current file and selection.

## winc/getSymbols

Returns the symbols that Winc lists in its outline for a [tracked document](#tracking-documents). Supported since capability revision 41.

| Field      | Type    | Required | Description                                                                 |
| ---------- | ------- | -------- | --------------------------------------------------------------------------- |
| `document` | integer | Yes      | The document identifier                                                     |
| `revision` | integer | Yes      | The revision the plugin holds. It must equal the current revision of the document |

The response is `{ source, symbols, truncated }`.

| Field       | Type    | Description                                                                                      |
| ----------- | ------- | ------------------------------------------------------------------------------------------------ |
| `source`    | string  | `languageServer` when Winc already holds the symbols of a language server for this revision, or `text` when Winc recognized them from the text, which needs no server |
| `symbols`   | array   | The symbols in file order, with the fields below                                                 |
| `truncated` | boolean | `true` when the list was cut at 4 MiB                                                            |

| Field of a symbol | Type           | Description                                                                             |
| ----------------- | -------------- | --------------------------------------------------------------------------------------- |
| `name`            | string         | The name                                                                                |
| `kind`            | string         | One of `function`, `method`, `type`, `module`, `variable`, `heading` and `section`      |
| `line`, `column`  | integer        | The position of the name, both starting at 1                                            |
| `depth`           | integer        | The number of enclosing symbols, 0 at the top level                                     |
| `container`       | string or null | The name of the nearest enclosing symbol                                                |

The source can change between two requests for the same revision when a language server answers in the meantime. Winc sends no
notification when the symbols change, so request them again after `winc/documentChanged`.

The error code is -32002 when the document is closed, is not tracked by the plugin or has another revision, and -32001 when it exceeds
16 MiB or is opened as a large file. The text read counts toward the rate shared with `winc/getEditor`.

```json
{"jsonrpc":"2.0","id":4,"method":"winc/getSymbols","params":{"document":4,"revision":17}}
```

```json
{"jsonrpc":"2.0","id":4,"result":{"source":"text","symbols":[{"name":"Shape","kind":"type","line":1,"column":7,"depth":0,"container":null},{"name":"area","kind":"method","line":2,"column":9,"depth":1,"container":"Shape"}],"truncated":false}}
```

## winc/applyEdit

Applies a batch of changes to a text document as one undo unit.

| Field      | Type    | Required | Description                                                                            |
| ---------- | ------- | -------- | -------------------------------------------------------------------------------------- |
| `document` | integer | Yes      | The document identifier, taken from `winc/getEditor` or a document event               |
| `revision` | integer | Yes      | The revision number when the plugin read the document. The request fails if the document revision has changed |
| `edits`    | array   | Yes      | The changes, at most 1000 items (`edits`), in any order                                |

Each item of `edits` is as follows.

| Field     | Type    | Required | Description                                                                          |
| --------- | ------- | -------- | ------------------------------------------------------------------------------------ |
| `start`   | object  | Yes      | `{ line, column }`, the start, with line and column being integers from 1 to 4294967295 |
| `end`     | object  | Yes      | `{ line, column }`, the end, which is not before the start                           |
| `text`    | string  | Yes      | The new text that replaces the text between `start` and `end`. It can be an empty string to delete |
| `snippet` | boolean | No       | When `true`, `text` is expanded using snippet syntax, written the same way as the `snippet` of a completion candidate. At most one item per request. Supported since capability revision 38 |

The response is `{ "applied": true }`.

- All positions refer to the text of version `revision` and are independent of each other. Changes cannot overlap, but touching end to end is allowed. Multiple insertions at the same position keep their order in the request.
- `column` can equal the length of the line plus 1, which is the end of the line. A position outside the text gives error code -32602.
- The total of all inserted text must not exceed 16 MiB, otherwise the error code is -32602. When `edits` is an empty array, the response is `applied: true`, and the document is not changed and the edit permit is not used up.
- After the edit, the primary cursor moves to the end of the text inserted by the last change in position order.

**Snippets.** A change with `snippet` set is expanded using snippet syntax, written the same way as the `snippet` of a completion candidate, and supports `$1`, `${1:default}`, `$0`, choices and variables.
After expansion, the first tab stop is selected, and the user moves between tab stops with Tab and Shift+Tab, the same as when accepting a snippet completion. At most one change per request sets
`snippet`, the other changes are applied as plain text, and all changes are still one undo unit. A plain insertion at the same position as an empty snippet change lands before the snippet.
The 16 MiB limit is computed on the source text of the snippet. A snippet change requires the document to be the current tab and not opened in large file mode. Other cursors are removed and no snippet is expanded for them.
You can detect this feature by checking whether `fields["winc/applyEdit"]` contains `edits.snippet`.

```json
{"jsonrpc":"2.0","id":3,"method":"winc/applyEdit","params":{"document":4,"revision":18,"edits":[{"start":{"line":2,"column":5},"end":{"line":2,"column":13},"text":"log!(${1:left}, ${2:right})$0","snippet":true}]}}
```

The failure cases are as follows.

| Error code | Case                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| -32602     | Invalid parameters, including a position outside the text, overlapping changes, more than 1000 items, more than one change setting `snippet`, and invalid snippet syntax |
| -32001     | The document exceeds 16 MiB                                                                                |
| -32002     | The document was closed, the revision number does not match the current revision, the document is no longer a text document, or it is in a temporary state. The message is "the document was closed or changed since the plugin read it" |
| -32002     | With a snippet change, the document is not the current tab or is opened in large file mode                 |
| -32003     | The document is read-only, and the message gives the reason                                                |
| -32004     | No user action is available                                                                                |
| -32010     | The document corresponds to a file on disk and the plugin has no access to it                              |

**The user action limit.** Modifying a document requires that the user has just used the plugin, for example by clicking a control on a plugin page, running a plugin action or opening a plugin page. After each use,
one edit is allowed within 30 seconds (`editSeconds`), and the permit is used up immediately after a successful edit. The permit is valid only for the document that was current when the plugin was used and for the files shown by the file pages the plugin opened
(Winc checks at most 1024 pages and 1024 documents). Without a permit, the error code is -32004 and the message is "edits are only allowed once within 30 seconds after a click on the plugin, an action or a page you opened". The permit is used up only after all other checks pass.

```json
{"jsonrpc":"2.0","id":2,"method":"winc/applyEdit","params":{"document":4,"revision":17,"edits":[{"start":{"line":3,"column":5},"end":{"line":3,"column":9},"text":"count"},{"start":{"line":10,"column":1},"end":{"line":10,"column":1},"text":"// done\n"}]}}
```

```json
{"jsonrpc":"2.0","id":2,"result":{"applied":true}}
```

## winc/setSelection

Sets the selections of a text document. The document does not have to be the current tab, and the plugin does not have to track it.
Supported since capability revision 45.

The request needs the `commands` permission, see [Code Plugin Permissions](/docs/code-plugins/permissions.md#keys-and-commands-permissions). When the
document corresponds to a file on disk, the plugin also needs access to that file, the same as for `winc/getEditor`. It needs no user action.

| Field        | Type    | Required | Description                                                                              |
| ------------ | ------- | -------- | ---------------------------------------------------------------------------------------- |
| `document`   | integer | Yes      | The document identifier, taken from `winc/getEditor` or a document event                 |
| `revision`   | integer | Yes      | The revision number when the plugin read the document. The request fails if the document revision has changed |
| `selections` | array   | Yes      | The selections, 1 to 10000 items (`setSelections`), with the primary selection first     |

The items of `selections` have the same form as in the response of [winc/getEditor](#wincgeteditor), so a plugin can send back selections it has read.

| Field      | Type    | Required | Description                                                                             |
| ---------- | ------- | -------- | --------------------------------------------------------------------------------------- |
| `start`    | object  | Yes      | `{ line, column }`, the start, with line and column being integers from 1 to 4294967295 |
| `end`      | object  | Yes      | `{ line, column }`, the end, which is not before the start. When it equals the start, the item is a cursor without selected text |
| `reversed` | boolean | No       | Defaults to `false`. When `true`, the cursor is at the start of the selection, otherwise at the end |

The response is `{ applied }`. `applied` is `true` when Winc set the selections. It is `false` when the plugin cannot move the cursor at the moment, and
then nothing changes. This is the case in the following situations.

- Keyboard focus is neither in the editor area nor on a plugin page, for example in the terminal panel.
- A dialog or a menu is open, or the user is typing the new name of a symbol in the editor.
- The current tab shows a file inside a `.git` folder.
- The input method is composing, the user is dragging in the text, or the user is confirming the matches of a substitution in Vim mode.

The following rules apply.

- The new selections replace all existing ones. Overlapping selections are merged.
- `column` can equal the length of the line plus 1, which is the end of the line.
- Keyboard focus and the current tab stay as they are. When the document is shown in a pane, Winc scrolls it to the cursor of the primary selection.
- The user can go back to the earlier selections with the command "Undo Cursor Change".
- Read-only documents are accepted, and so are documents opened in large file mode that `winc/getEditor` can read.
- When Vim mode applies to the document, keys of the user that do not form a complete command yet are discarded, so that they do not act on the new position.

The failure cases are as follows.

| Error code | Case                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------- |
| -32602     | Invalid parameters, including an empty array, more than 10000 items, an end before the start and a position outside the text |
| -32001     | The document exceeds 16 MiB, measured as for `winc/getEditor`                                              |
| -32002     | The document was closed, the revision number does not match the current revision, the document is no longer a text document, or it is in a temporary state |
| -32006     | The workspace or the SSH connection changed                                                                |
| -32010     | The plugin does not have the `commands` permission, the document corresponds to a file on disk and the plugin has no access to it, or the file is inside a `.git` folder |

```json
{"jsonrpc":"2.0","id":5,"method":"winc/setSelection","params":{"document":4,"revision":18,"selections":[{"start":{"line":3,"column":5},"end":{"line":3,"column":10},"reversed":false},{"start":{"line":10,"column":1},"end":{"line":10,"column":1}}]}}
```

```json
{"jsonrpc":"2.0","id":5,"result":{"applied":true}}
```

You can detect this feature by checking whether `requests` contains `winc/setSelection`.

## Tracking documents

The `main.documents` field of the manifest lists language identifiers (or `*` for all languages) and declares that the plugin tracks text documents of those languages. `main.documentPatterns` lists file name patterns such as `*.http`, alone or together with the languages. For details, see
[Code Plugin Manifest](/docs/code-plugins/manifest.md). Once declared, Winc starts the process when a matching document is ready and sends document events to the process under the following rules.
A plugin that declares none of `documents`, `documentPatterns` and `formatting` does not receive `winc/documentOpened`, `winc/documentChanged` and `winc/documentClosed`, except for documents tracked by preview pages, see [Document Views and Previews](/docs/code-plugins/document-views.md).

A document is tracked under the following conditions.

- It is a text document, its text is already displayed, and it does not exceed 16 MiB in memory. Larger documents are not tracked.
- Its language matches `main.documents` and its file name matches `main.documentPatterns`, where a field that is not written sets no condition. When the language of a document changes, the old subscription is closed, and if it still matches, a new subscription is established for the new language.
- When the document corresponds to a file on disk, the plugin has the `file` permission and the file is within the authorized scope. Unnamed documents need no permission. A document without sufficient permission is not sent to the plugin, and no denial is reported.
- The process is not restarted because of a new document within 60 seconds after a crash. When that period ends, Winc checks the matching documents again.

The order of events is `winc/documentOpened`, any number of `winc/documentChanged`, then `winc/documentClosed`. On save, `winc/documentSaved` follows `winc/documentChanged`.
After the process starts, Winc resends `winc/documentOpened` for the documents that are currently open.

Delivery is budgeted. Each round checks at most 32 subscriptions (`subscriptionsPerTurn`) and sends at most 16 MiB of text (`documentBytesPerTurn`), and the rest continues in the next round,
with a retry interval of 20 milliseconds (`retryMs`). Updates that do not fit in the write queue for the moment are retained by Winc and retried independently for each process. Pending changes of the same document are merged per document.
After the pending changes reach 1024 documents, more open documents are scanned by range. Each tracked document keeps at most one pending close notification. When pending messages make no progress for 60 seconds,
Winc stops the process.

### winc/documentOpened

Starts tracking a document.

| Field      | Type           | Description                                       |
| ---------- | -------------- | ------------------------------------------------- |
| `document` | integer        | The document identifier                           |
| `revision` | integer        | The revision number                               |
| `name`     | string         | The document name                                 |
| `path`     | string or null | The local path                                    |
| `remote`   | object or null | The location on an SSH host                       |
| `language` | string         | The language identifier                           |
| `readOnly` | boolean        | Whether it is read-only                           |
| `modified` | boolean        | Whether there are unsaved changes                 |
| `text`     | string         | The full text                                     |

### winc/documentChanged

A tracked document was modified.

| Field          | Type    | When it appears                                                                                  |
| -------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `document`     | integer | Always                                                                                           |
| `revision`     | integer | Always, the revision number after the change                                                     |
| `modified`     | boolean | Always, whether there are unsaved changes                                                        |
| `changes`      | array   | Incremental changes, mutually exclusive with `text`                                              |
| `baseRevision` | integer | Only with incremental changes, the revision number before the first change                       |
| `text`         | string  | A full text snapshot that replaces all earlier text, mutually exclusive with `changes`           |
| `refresh`      | boolean | Only in a full text snapshot and with the value `true`, meaning the revision is the same as the last one sent and Winc asks the plugin to provide the decorations of this document again |

Each item of `changes` is `{ start, end, text }`, where `start` and `end` are `{ line, column }` (starting at 1, with columns counted in characters), meaning that this range of text is replaced with
`text`. The array is applied in order of occurrence, and the positions of each item are relative to the text after the earlier items are applied, the same as incremental sync in the Language Server Protocol. The plugin holds the text of version `baseRevision`
and applies all changes in order to get version `revision`.

Winc switches to a full text snapshot in the following cases.

- More than 256 changes (`changes`) have not been sent yet, or the inserted text totals more than 64 KiB (`changeBytes`).
- The document revision changed without a text change.
- An increment contains a position that cannot be represented, for example one in the middle of a CRLF.
- The text of an increment exceeds 16 MiB.
- The decorations need to be refreshed, in which case the full text carries `refresh: true`.

When the plugin cannot keep up, Winc keeps the accumulated changes and continues to send increments as long as the starting revision is still valid and the changes are within the limits above, otherwise it sends a snapshot. When the full text of the same revision carries
`refresh: true`, the plugin should send the colors and line markers of this document again, see [Colors and Change Markers](/docs/code-plugins/decorations.md).

```json
{"jsonrpc":"2.0","method":"winc/documentChanged","params":{"document":4,"revision":18,"modified":true,"baseRevision":17,"changes":[{"start":{"line":3,"column":5},"end":{"line":3,"column":9},"text":"count"}]}}
```

### winc/documentClosed

Stops tracking this document. The reason can be that the tab was closed, that the document no longer matches after a language or path change, or that the document no longer meets the conditions for being tracked.

| Field      | Type    | Description         |
| ---------- | ------- | ------------------- |
| `document` | integer | The document identifier |

### winc/documentSaved

After a document is saved successfully, Winc sends this notification to every running plugin process, whether or not the plugin tracks this document, and without a declaration in the manifest. It is sent for local files and for files on SSH hosts.

| Field      | Type           | Description                              |
| ---------- | -------------- | ---------------------------------------- |
| `document` | integer        | The document identifier                  |
| `revision` | integer        | The revision number of the saved text    |
| `path`     | string or null | The local path                           |
| `remote`   | object or null | The location on an SSH host              |
| `language` | string         | The language identifier                  |

For a tracked document, Winc first queues a `winc/documentChanged` that synchronizes the text of the saved revision, then queues `winc/documentSaved`, so the plugin already holds the saved text when it receives the save notification.
When the document was closed before delivery, Winc still sends the text of the saved revision first, then `winc/documentSaved`, and finally `winc/documentClosed`. Save notifications are delivered in order,
with at most 1024 save notifications queued per process, and the retained text and queue entries together do not exceed 32 MiB. When delivery falls behind, Winc skips the extra save notifications and resynchronizes the affected subscriptions with the current text.

## winc/activeEditorChanged

When the current tab becomes a different text document, or the path or language of the current text document changes, Winc sends this notification to every running process. A process receives it once immediately after it starts.
No declaration in the manifest and no file permission is needed.

- When the current tab is a text document, the fields are the same as the metadata of `winc/getEditor`, including `document`, `revision`, `name`, `path`, `remote`, `language`, `readOnly` and `modified`.
- When the current tab is not a text document, the parameters are `{ "document": null }`.
- When the current tab is a plugin page, `document` is `null`, with `plugin`, `page` and `tab`, and a file page also carries `path` and `remote`. Switching pages and changing the file location both trigger it.
  A preview page also carries `preview`, see [Document Views and Previews](/docs/code-plugins/document-views.md).

The `editor` and `tab` targets of `winc/action` carry the same page fields, see [Protocol](/docs/code-plugins/protocol.md).

## winc/watchSelection

`winc/watchSelection {enabled}` turns the notification `winc/selectionChanged` on or off. Supported since capability revision 42. Winc sends the current state at
once and then whenever the caret, the selections or the visible lines of the current text document change, at most every 50 milliseconds
(`selectionMs`).

| Field          | Type            | Description                                                                 |
| -------------- | --------------- | --------------------------------------------------------------------------- |
| `document`     | integer or null | The document identifier. `null` when the current tab is not a text document, and then there are no other fields |
| `revision`     | integer         | The revision of the document                                                |
| `selections`   | array           | The selections as in [winc/getEditor](#wincgeteditor), the main one first, at most 1000 (`selections`) |
| `visibleLines` | object          | `{ start, end }`, the first and last visible line, starting at 1 and inclusive |

The document does not have to be tracked, and the notification carries no text. A process that receives it is not stopped for being idle.

```json
{"jsonrpc":"2.0","method":"winc/selectionChanged","params":{"document":4,"revision":17,"selections":[{"start":{"line":3,"column":1},"end":{"line":3,"column":8},"reversed":false}],"visibleLines":{"start":1,"end":42}}}
```

## winc/modeChanged

When the current text document or its Vim state changes, Winc sends this notification to every starting and running process. A process receives it once soon after it starts.
No declaration in the manifest and no permission is needed. Winc compares the parameters with the last ones sent to each process and sends only when they differ.

| Field      | Type            | Description                                                                                          |
| ---------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `document` | integer or null | The identifier of the current tab when it is a text document, otherwise `null`                      |
| `vim`      | object or null  | The Vim state, `null` when Vim mode is off or does not apply to the current tab                      |

The fields of `vim` are as follows. `winc/getEditor` carries the same object.

| Field       | Type           | Description                                                                                        |
| ----------- | -------------- | -------------------------------------------------------------------------------------------------- |
| `mode`      | string         | One of `normal`, `insert`, `replace`, `visual`, `visualLine`, `visualBlock` and `operatorPending`  |
| `pending`   | string         | The keys typed for a command that is not complete yet, in Vim key notation such as `d2` or `<C-w>`, or an empty string |
| `recording` | string or null | The register a macro is being recorded into, such as `q`, or `null` when no macro is being recorded |

```json
{"jsonrpc":"2.0","method":"winc/modeChanged","params":{"document":4,"vim":{"mode":"operatorPending","pending":"d","recording":null}}}
```

You can detect this feature by checking whether `events` contains `winc/modeChanged`, and whether `fields["winc/getEditor"]` contains `vim`.

## winc/openFile

Opens a file in the editor, optionally jumping to a line and column. This is a notification and has no response.

| Field    | Type           | Required  | Description                                                                                             |
| -------- | -------------- | --------- | ------------------------------------------------------------------------------------------------------- |
| `path`   | string         | One of two | The local path, which can be relative and is resolved against the local workspace folder               |
| `remote` | object         | One of two | A file on an SSH host                                                                                  |
| `line`   | integer        | No        | The line number starting at 1, from 1 to 4294967295, with `null` treated as not given                   |
| `column` | integer        | No        | The column number starting at 1, ignored when `line` is not given, and 1 when not given                 |
| `view`   | string         | No        | Can only be `"text"`. When given, the file is always opened in the text editor. When not given, it is opened the way a file is opened from the file tree |

The rules are as follows.

- The request must come within 5 seconds (`interactionSeconds`) after the user used the plugin, and can be used only once. Otherwise the message is ignored, the output log gets
  "winc/openFile is only valid within 5 seconds after a click on the plugin, an action or a page you opened, and can be used only once", and it counts as an invalid message.
- The `file` permission is required. Without it the request is ignored and the output log gets "The plugin does not have permission for this request.". Under a workspace-scoped permission, the file must be inside the workspace folder,
  the file read must not exceed 16 MiB, and at most two such opens are in progress at the same time. A permission with the `all` scope requires the path to be a file.
- Without `view`, the file is opened the way it is opened from the file tree. When a page declares `opens` that matches this file name, it is opened in that page and does not jump to `line`,
  otherwise it is opened in the text editor. This lets a file page lead to its own files without jumping by mistake. With `"view": "text"`, the file is always opened in the text editor,
  so a file page can offer a "go to a line" entry.
- The text editor jumps to `line` and `column` after the file is read.
- When the location cannot be resolved, for example a path that is not an absolute path on this machine, or a remote location that is not on the host of this window, the output log gets "Ignored winc/openFile: \<reason>".

```json
{"jsonrpc":"2.0","method":"winc/openFile","params":{"path":"src/main.rs","view":"text","line":42,"column":5}}
```
