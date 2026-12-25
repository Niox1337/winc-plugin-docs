---
title: "Protocol Limits"
weight: 70
aliases:
  - "/docs/code-plugins/protocol-reference/"
---

`capabilities.limits` in `winc/initialize` tells the plugin process the limits that this version of Winc uses, see [Protocol](/docs/code-plugins/protocol.md). This page lists the value, unit and meaning of each key. The values come from the actual constants in Winc's readers and runtime. Restrictions that are not written into `limits` are not covered here.

- Plugins should read `limits` at runtime instead of hard-coding these numbers. A newer version of Winc can change any of the values.
- The unit is given by the key name or by the "Value" column below. Keys that end in `Seconds` are in seconds, keys that end in `Ms` are in milliseconds, and keys that end in `Bytes` are in bytes. Text lengths count characters, not bytes, unless noted otherwise.
- **What happens when a limit is reached depends on the item.** For most page and node limits, the excess is dropped and written to the output log. For request limits, an error code is returned, see [error codes returned by Winc](/docs/code-plugins/protocol.md#error-codes-returned-by-winc).
- Values given in MiB are multiples of 1048576 bytes, and KiB values are multiples of 1024 bytes.

## Messages and identifiers

| Key               | Value                        | Meaning                                                                                      |
| ----------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `message`         | 4194304 bytes (4 MiB)        | Body limit for `winc/render`, `winc/update` and `winc/putImage`, and the limit for reading any frame |
| `messageOther`    | 1048576 bytes (1 MiB)        | Body limit for other notifications, requests and responses                                   |
| `requestIdBytes`  | 1024 bytes                   | Limit for a request identifier in string form, counted in UTF-8 bytes after JSON decoding     |
| `oversizedIdBytes`| 1024 bytes                   | For frames larger than `message`, the identifier length limit that Winc accepts when it scans the top-level identifier |
| `integer`         | 9007199254740991             | Maximum value of integers such as request identifiers, document numbers and version numbers, which is the largest integer JSON can represent exactly |
| `position`        | 4294967295                   | Maximum line and column number in text, counting from 1                                      |
| `methodLog`       | 100 characters               | Number of characters of a method name kept in the output log                                 |
| `retryMs`         | 20 ms                        | Interval at which Winc retries delivery when the write queue is temporarily full             |

## Pages and tabs

| Key                | Value                      | Meaning                                                                                               |
| ------------------ | -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `pages`            | 32                         | Maximum number of pages a plugin declares in its manifest                                             |
| `pageOpens`        | 32                         | Maximum number of file name patterns listed in the `opens` of one page in the manifest                |
| `documentLanguages`| 64                         | Maximum number of languages listed in `main.documents` in the manifest                                |
| `pageTabs`         | 1024                       | Number of plugin page tabs a window holds at the same time, including sidebar, section, panel and dock pages  |
| `pageRequests`     | 8                          | Number of `winc/save` and `winc/revert` requests awaiting a response in the same window at the same time |
| `pageSeconds`      | 60 seconds                 | Time limit for `winc/save` to wait for a response                                                     |
| `checkpointBytes`  | 65536 bytes (64 KiB)       | Limit on the UTF-8 bytes of the `checkpoint` of `winc/setDirty`                                       |
| `pageMetadata`     | 8388608 bytes (8 MiB)      | Limit on the combined size of a page's node storage, text, child containers, indexes, rich text spans, link targets, tree items, layout data and image metadata |
| `pageBlocks`       | 4096                       | Combined layout blocks of Markdown, math and tables in one page, including nested and generated blocks |
| `pageText`         | 1000000 characters         | Combined text of all nodes in one page, counting inputs and editable code boxes by their current value |
| `windowFieldText`  | 16000000 characters        | Combined text of the inputs and editable code boxes in all tabs of one window, including pages whose process has detached |
| `nodes`            | 4096                       | Number of nodes a page keeps                                                                          |
| `scannedNodes`     | 16384                      | Maximum number of nodes examined in one message, counting invalid and nested nodes                    |
| `depth`            | 8 levels                   | Nesting depth of nodes                                                                                |
| `controls`         | 4096                       | Number of controls in a page, including buttons, inputs, editable code boxes, checkboxes, selects, sliders, play controls, links with an `id`, tab groups, trees, animations and clickable containers |
| `inputs`           | 64                         | Number of plain inputs in a page                                                                      |
| `codeInputs`       | 1024                       | Number of editable code boxes in a page                                                               |
| `declaredKeys`     | 16                         | Maximum number of keys declared in the `keys` of an input                                             |
| `playTimers`       | 4096                       | Number of play controls playing in a window at the same time, including those in hidden tabs          |

For the detailed rules of each node field, see [Page Nodes](/docs/code-plugins/nodes.md).

## Nodes and text

| Key             | Value                    | Meaning                                                                        |
| --------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `id`            | 128 characters           | Length of a node identifier, longer identifiers are ignored                    |
| `title`         | 80 characters            | Length of a page tab title                                                     |
| `text`          | 2000 characters          | Length of titles, button text and list items                                   |
| `richText`      | 100000 characters        | Length of one text paragraph (`text` node)                                     |
| `spans`         | 10000                    | Number of text spans in one paragraph                                          |
| `spanLinks`     | 64                       | Combined links in the rich text and Markdown of one page                       |
| `tooltip`       | 500 characters           | Length of a hover tooltip                                                      |
| `fieldText`     | 10000 characters         | Text length of a plain input, a `winc/setInput` value above it is rejected     |
| `codeText`      | 100000 characters        | Text length of an editable code box                                            |
| `codeHighlight` | 50000 characters         | Number of characters of a code box that get syntax coloring, longer code is drawn as plain text |
| `codeLines`     | 30 lines                 | Number of lines a code box displays, longer content scrolls inside the box     |
| `language`      | 32 characters            | Length of the language identifier of a code block                              |
| `listItems`     | 100                      | Number of items in one list                                                    |
| `tabs`          | 64                       | Number of child nodes a tab group keeps                                        |
| `treeItems`     | 10000                    | Combined items of all trees in one page                                        |
| `treeDepth`     | 32 levels                | Nesting depth of the items of a tree                                           |
| `treeItemId`    | 1024 characters          | Length of the `id` of a tree item, an item with a longer one is dropped        |
| `treeItemText`  | 2000 characters          | Length of the `text`, `detail` and `file` of a tree item, each on its own      |
| `gap`           | 64                       | Maximum spacing between container children, in logical pixels                  |
| `options`       | 100                      | Number of options in a select control that is not a dropdown                   |
| `dropdown`      | 1000                     | Number of options in a dropdown menu                                           |
| `playMs`        | 30 ms                    | Minimum `interval` of a play control                                           |
| `markdown`      | 262144 bytes (256 KiB)   | Length of the `source` of a `markdown` node                                    |
| `math`          | 10000 characters         | Length of the `latex` of a `math` node                                         |
| `tableCells`    | 10000                    | Number of cells in one table, counted as the widest row times the number of rows |
| `tableColumns`  | 256                      | Number of columns in one table                                                 |
| `pageTableCells`| 50000                    | Combined cells of all tables in one page, including nested Markdown and HTML tables |
| `cellText`      | 2000 characters          | Text length of one table cell                                                  |

## Images

| Key               | Value                       | Meaning                                                                                          |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------------ |
| `image`           | 3000000 bytes               | Bytes of a bitmap after base64 decoding                                                          |
| `svg`             | 2097152 bytes (2 MiB)       | Bytes of the SVG source text                                                                     |
| `images`          | 67108864 bytes (64 MiB)     | Combined bytes of a process's image store and the inline images of its pages. When exceeded, images that no page references are cleared first, and if it still does not fit the image is rejected |
| `imageEntries`    | 4096                        | Number of entries in a process's image store                                                     |
| `imageKey`        | 128 characters              | Length of an image `key`                                                                         |
| `imagePixels`     | 16000000                    | Number of pixels in a bitmap, a bitmap above it is rejected before decoding                      |
| `imageSide`       | 2560 pixels                 | Number of pixels kept on the longer side of a bitmap                                             |
| `imageBox`        | 4096                        | Maximum width and height of an image when displayed, in logical pixels                           |
| `imageSizes`      | 4                           | Number of different display sizes kept for each image                                            |
| `imageJobs`       | 4                           | Number of image decoding and drawing tasks in progress at the same time                          |
| `displayBytes`    | 134217728 bytes (128 MiB)   | Limit on the combined pixels of all sizes registered in one frame                                |
| `hotspots`        | 1000                        | Number of hotspots read for one image                                                            |
| `hotspotCoordinate`| 100000                     | Maximum absolute value of a hotspot coordinate, in logical pixels, a larger value is clamped to this value |
| `frames`          | 500 frames                  | Number of frames in one animation                                                                |
| `frameMs`         | 16 ms                       | Minimum display time of each animation frame                                                     |
| `maxFrameMs`      | 4294967295 ms               | Maximum display time of each animation frame                                                     |
| `frameLabel`      | 200 characters              | Length of the label of each animation frame                                                      |

## Documents

| Key                    | Value                       | Meaning                                                                                           |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `documentBytes`        | 16777216 bytes (16 MiB)     | Limit on the text read by `winc/getEditor`, the text inserted by `winc/applyEdit`, the document of `winc/setSelection` and the tracked text buffers |
| `edits`                | 1000                        | Number of changes in one `winc/applyEdit` or one `winc/format` response                           |
| `editTabs`             | 1024                        | Separate limits on the number of pages and the number of documents examined when checking edit permission |
| `editSeconds`          | 30 seconds                  | Time within which `winc/applyEdit` can be used after the user operates the plugin                 |
| `interactionSeconds`   | 5 seconds                   | Time within which `winc/openUrl`, `winc/openFile` and similar requests can be used after the user operates the plugin |
| `revisions`            | 64                          | The `revision` of `winc/setColors` and `winc/setLineMarks` must be one of this many of the most recent versions Winc sent to the process |
| `changes`              | 256                         | Number of changes that incremental sync to a plugin may accumulate, beyond which the whole text is sent instead |
| `changeBytes`          | 65536 bytes (64 KiB)        | Bytes of inserted text that incremental sync to a plugin may accumulate, beyond which the whole text is sent instead |
| `subscriptionsPerTurn` | 32                          | Number of document subscriptions Winc checks in each turn                                         |
| `documentBytesPerTurn` | 16777216 bytes (16 MiB)     | Bytes of document text Winc submits to a process in each turn                                     |
| `readBytesPerSecond`   | 33554432 bytes (32 MiB)     | Bytes per second each plugin can read with `winc/getEditor` and `winc/getSymbols` together. Each read counts the larger of the requested text and the retained storage, plus overhead |
| `selections`           | 1000                        | Number of selections in one `winc/selectionChanged` |
| `setSelections`        | 10000                       | Number of selections in one `winc/setSelection`     |
| `selectionMs`          | 50 ms                       | Shortest time between two `winc/selectionChanged`   |

## Colors and markers

| Key               | Value                       | Meaning                                                                                    |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `colors`          | 100000                      | Number of color spans in one `winc/setColors`                                              |
| `colorKinds`      | 64                          | Number of `kinds` in one `winc/setColors`                                                  |
| `storedColors`    | 500000                      | Number of color spans a plugin keeps for one document                                      |
| `decorationBytes` | 67108864 bytes (64 MiB)     | Byte limit shared by colors, line markers and line decorations in one window, invisible documents are reclaimed first |
| `marks`           | 10000                       | Number of markers in one `winc/setFileMarks` or `winc/setLineMarks`                        |
| `fileMarks`       | 100000                      | Number of file markers a plugin keeps                                                      |
| `markPathBytes`   | 4096 bytes                  | Bytes of the path of a file marker after resolution                                        |
| `markDepth`       | 128                         | Number of components in the path of a file marker                                          |
| `markPrefixes`    | 200000                      | Number of path prefixes shared by a plugin's file markers                                  |
| `markStorageBytes`| 16777216 bytes (16 MiB)     | Bytes a plugin's file markers use to store the segment names of their paths                |
| `decorations`     | 10000                       | Number of items in one `winc/setDecorations`                                               |
| `decorationText`  | 200 characters              | Length of the text of a line decoration                                                    |
| `decorationTooltip` | 1000 characters           | Length of the tooltip of a line decoration                                                 |
| `decorationMenu`  | 32                          | Number of items in the menu of a line decoration                                           |
| `decorationIcons` | 64                          | Number of different SVG files in one `winc/setDecorations`                                 |
| `diagnosticFiles` | 100                         | Number of files in one `winc/setDiagnostics`                                               |
| `diagnostics`     | 10000                       | Number of problems a plugin keeps                                                          |

## Files

| Key                    | Value                     | Meaning                                                                                            |
| ---------------------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| `inlineFileBytes`      | 16777216 bytes (16 MiB)   | Bytes of a regular file read or written inline, and also the limit for each side when comparing files |
| `chunkBytes`           | 524288 bytes (512 KiB)    | Decoded bytes of each chunk in a chunked read or write                                             |
| `transfersPerDirection`| 1                         | A process runs one chunked read and one chunked write at the same time                             |
| `fileSeconds`          | 60 seconds                | Time limit for one file read or write                                                              |
| `fileJobs`             | 8                         | Number of file requests a plugin has in progress at the same time                                  |
| `diffId`               | 256 characters            | Length of the `id` of `winc/showDiff`                                                              |
| `diffJobs`             | 8                         | Number of `winc/showDiff` requests a plugin has in progress at the same time                       |
| `filePatterns`         | 64                        | Number of patterns of `winc/watchFiles`                                                            |
| `filePatternBytes`     | 256 bytes                 | Length of one pattern                                                                              |
| `changedFiles`         | 1000                      | Number of locations in one `winc/filesChanged`, more are reported with `rescan`                    |

## Running programs

| Key                | Value                       | Meaning                                                                |
| ------------------ | --------------------------- | ---------------------------------------------------------------------- |
| `runJobs`          | 8                           | Number of `winc/run` requests a plugin has in progress at the same time |
| `argv`             | 1024                        | Number of arguments of `winc/run`, including the program name          |
| `stdin`            | 524288 bytes (512 KiB)      | Bytes of the standard input text of `winc/run`                         |
| `output`           | 4194304 bytes (4 MiB)       | Bytes kept for each output stream of `winc/run`, the excess is dropped |
| `runSeconds`       | 600 seconds                 | Maximum `timeout` of `winc/run`                                        |
| `defaultRunSeconds`| 60 seconds                  | Time limit of `winc/run` when `timeout` is omitted                     |
| `terminals`        | 32                          | Terminals a plugin holds with `winc/openTerminal`, finished ones included |
| `terminalReads`    | 8                           | Number of `winc/terminalOutput` requests a plugin has in progress at the same time |
| `terminalEnv`      | 128                         | Entries in the `env` of `winc/openTerminal`                            |
| `terminalOutput`   | 1048576 bytes (1 MiB)       | Maximum and default `limit` of `winc/terminalOutput`                   |

## Language servers and completion

| Key                          | Value                    | Meaning                                                                                      |
| ---------------------------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| `lspRequests`                | 8                        | Number of `winc/lspRequest` requests a plugin has in progress at the same time               |
| `lspRequestMs`               | 30000 ms                 | Time limit of `winc/lspRequest`                                                              |
| `lspResultBytes`             | 4194304 bytes (4 MiB)    | Byte limit on a result returned by a language server, a larger result is not given to the plugin and the response is -32001 |
| `completionItems`            | 500                      | Number of candidates kept in a `winc/completion` response, the excess is omitted             |
| `completionTransformItems`   | 2000                     | Number of server candidates Winc sends to the plugin when `transform` is `true`              |
| `completionReplyBytes`       | 262144 bytes (256 KiB)   | Body limit of a `winc/completion` response                                                   |
| `completionItemEdits`        | 16                       | Number of entries in the `additionalEdits` of one candidate                                  |
| `completionMs`               | 1000 ms                  | Time limit of `winc/completion`                                                              |
| `completionTransformMs`      | 300 ms                   | Time limit when `transform` is `true`                                                        |
| `completionTriggerCharacters`| 16                       | Maximum number of characters listed in `main.completion.triggerCharacters` in the manifest   |

## Formatting and editor commands

| Key              | Value          | Meaning                                                                                  |
| ---------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `formatMs`       | 30000 ms       | Time limit of `winc/format` for Format Document and Format Selection, including starting the process |
| `formatOnSaveMs` | 3000 ms        | Time limit of `winc/format` on save, including starting the process                      |
| `sendKeysBytes`  | 256 bytes      | Bytes of the `keys` of `winc/sendKeys`                                                   |

## Prompts and the status bar

| Key             | Value         | Meaning                                                               |
| --------------- | ------------- | --------------------------------------------------------------------- |
| `pickItems`     | 1000          | Number of items in `winc/showPick`                                    |
| `promptTitle`   | 100 characters | Title length of `winc/showPick` and `winc/showInput`                 |
| `promptLabel`   | 200 characters | Length of the text and description of each item and of the placeholder of an input |
| `prompts`       | 1             | Number of pick, input or file-choosing prompts a plugin has open at the same time |
| `chooseExtensions` | 16         | Number of `extensions` entries in `winc/chooseFile`                   |
| `dropFiles`     | 32            | Number of files handed to the plugin by one drop or one `winc/chooseFile` |
| `grantedFiles`  | 256           | Number of files for which a process keeps read grants at the same time, the oldest is dropped when exceeded |
| `pastedImages`  | 8             | Number of image files sent to the plugin by one paste                 |
| `statusItems`   | 4             | Number of status bar text items a plugin shows at the same time       |
| `statusId`      | 64 characters | Length of the `id` of a status bar text item                          |
| `statusText`    | 48 characters | Number of characters a status bar text item displays, longer text is truncated and ends with an ellipsis |
| `statusTooltip` | 500 characters | Length of the hover tooltip of a status bar text item                |
| `badgeTooltip`  | 200 characters | Length of the `tooltip` of `winc/setBadge`                           |
| `secretReads`   | 8             | Number of `winc/getSecret` requests a plugin has waiting at the same time |

## Notifications and URLs

| Key             | Value          | Meaning                                                   |
| --------------- | -------------- | --------------------------------------------------------- |
| `notice`        | 500 characters | Length of the `message` of `winc/notify` that is kept     |
| `notices`       | 5              | Maximum number of notices a plugin shows within `noticeSeconds` |
| `noticeSeconds` | 10 seconds     | Time range over which notices are counted                 |
| `url`           | 2048 characters | Length of the URL of `winc/openUrl`                      |

## Processes, queues and time

| Key                | Value                       | Meaning                                                                                    |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------------ |
| `idleSeconds`      | 300 seconds                 | A process with no pages, tracked documents, status bar text items or unfinished requests is asked to exit after this time |
| `exitSeconds`      | 2 seconds                   | Time to wait for a process to exit on its own after `winc/exit` is sent, after which Winc terminates the process |
| `crashes`          | 3                           | After this many unexpected exits, Winc no longer starts the process automatically          |
| `crashSeconds`     | 60 seconds                  | Time range over which `crashes` is counted                                                 |
| `crashHistory`     | 256                         | Number of recent exit records a window keeps                                               |
| `invalidMessages`  | 1000                        | A process is stopped when the invalid messages it has sent exceed this total               |
| `startupMessages`  | 256                         | Maximum number of messages queued before a process starts, actions that target its own pages share this limit |
| `startupBytes`     | 16777216 bytes (16 MiB)     | Byte limit of the startup queue                                                            |
| `batch`            | 64                          | Number of plugin messages Winc handles in each turn, and also the number of pages in a batch when pages are restored and page content is broadcast after startup |
| `replyBytes`       | 33554432 bytes (32 MiB)     | Space reserved for responses awaiting handoff to the writer thread, counted before encoding |
| `incomingMessages` | 1024                        | Number of entries in the receive queue                                                     |
| `incomingBytes`    | 16777216 bytes (16 MiB)     | Bytes in the receive queue, including bodies, decoded page structures, payloads, indexes and embedded image bytes |
| `outgoingMessages` | 1024                        | Number of messages in the write queue                                                      |
| `outgoingBytes`    | 33554432 bytes (32 MiB)     | Bytes in the write queue before encoding, including the one being written                  |
| `logLineBytes`     | 16384 bytes (16 KiB)        | Bytes kept from one line of standard error, the excess is replaced by an ellipsis          |
| `drainMs`          | 200 ms                      | Maximum time to wait for remaining output to be read after a process exits                 |
