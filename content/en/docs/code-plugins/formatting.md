---
title: "Formatting"
weight: 205
---

A plugin can format documents for Format Document, Format Selection and format on save. Winc sends the plugin process the
request `winc/format`, and the process answers with the edits to apply. The process keeps running between requests, so a
formatter that is slow to start pays that cost once and not on every format.

Formatting requires `main.formatting` in the manifest. The "limit name" in the tables on this page is the corresponding field
name in `capabilities.limits` of `winc/initialize`. For all the values, see [Limits at a glance](/docs/code-plugins/capabilities.md#limits),
and for error codes, see [Error code quick reference](/docs/code-plugins/capabilities.md#error-code-reference).

## Manifest

The `formatting` key in the top-level `main` of the manifest declares which languages the process formats.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `languages` | array of strings | Yes | The languages of the documents the process formats. Write language identifiers, or `*` for all languages. At least 1 and at most 64 entries, and duplicates are kept once |

`main` is invalid when `formatting` is not an object, or `languages` is missing, empty or has more than 64 entries. Unknown keys are ignored and reported as problems.

The process tracks the documents of these languages as if they were listed in `main.documents`, so they do not need to be repeated there.
A document that has a path on disk is tracked only when the plugin has the `file` permission, see [Text Documents](/docs/code-plugins/documents.md#tracking-documents). When the permission does not cover a file, formatting it fails at once with a message that the plugin isn't allowed to read the file, and no request is sent.

```json
{
  "main": {
    "command": "${plugin:dir}/.winc-bin/acme-format",
    "formatting": {
      "languages": ["toml"]
    }
  }
}
```

## Which formatter is used

For Format Document and Format Selection, Winc uses the first formatter that applies to the document's language, in this order.

1. The format command in the project configuration.
2. The format command in the user's `format.commands`.
3. A code plugin that lists the language in `main.formatting.languages`.
4. A plugin formatter declared in `contributes.formatters`, see [Formatters](/docs/contributions/formatters.md).
5. A language server of the document that supports formatting.
6. Winc's automatic choice.

Format on save uses the same order without the language server. When several code plugins format the same language, the one listed first in the
installed plugins is used.

- Whether a document is formatted on save follows `format.onSave`, `format.onSaveExclude` and the `formatOnSave` editor default of the language.
  `main.formatting` does not turn on format on save.
- Fixing problems (the fix commands) is not sent to the process.
- When Winc formats files on disk before a Git commit, files in these languages are skipped, because the process formats only open documents.

## The `winc/format` request

`capabilities.hostRequests` lists `winc/format`, so a plugin can use it to tell whether the current Winc sends this request. The `id` of the request
is an integer, and the response must use the same `id`. Before sending the request, Winc synchronizes the document's changes to the process
(`winc/documentChanged`), so the text the process holds matches `revision`.

| Parameter | Type | Description |
| ---- | ---- | ---- |
| `document` | integer | Document identifier, the same as in `winc/documentOpened` |
| `revision` | integer | The document version the request is based on |
| `language` | string | The language identifier of the document |
| `options` | object | `{tabSize, insertSpaces}`. `tabSize` is the width of one indentation level, and `insertSpaces` is `true` when the document indents with spaces |
| `range` | object | Present only for Format Selection. The selection `{start, end}`, where both ends are `{line, column}`. Line and column numbers both start at 1, and the column counts characters |

When the process is not running, Winc starts it first and sends the request once the process tracks the document at this version. When the
process cannot start, for example because it crashed too often recently, formatting fails with the reason. When the process stops before the
request is sent, formatting fails with "“\<plugin name>” stopped before it could format the document".

## Response

The `result` of the response is `null`, or an object with `edits`. `null`, a missing `edits` and `edits` set to `null` all mean the document is already formatted.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `edits` | array | No | The changes, at most 1000 items (limit name `edits`) |

Each item of `edits` is `{start, end, text}`. `start` and `end` are `{line, column}` positions in the text of version `revision`, and `text` replaces the text between them.

- All positions refer to the text of version `revision` and are independent of each other. Changes cannot overlap, but touching end to end is allowed. Multiple insertions at the same position keep their order in the response.
- `column` can equal the length of the line plus 1, which is the end of the line. The end must not be before the start.
- The total of all inserted text must not exceed 16 MiB.
- A change whose `text` equals the text it replaces is skipped.

Winc applies all changes as one undo unit. When the document changed after the request was sent, the response is not applied.

When the response breaks these rules, nothing is applied, formatting fails, and the output log records "winc/format failed: the reply is not null or an object whose "edits" holds at most 1000 non-overlapping edits inside the text with at most 16 MiB of inserted text". When the response is a JSON-RPC error, formatting fails with the error's `message`, which is also written to the output log.

## Time limits and cancellation

| Case | Time limit | Limit name |
| ---- | ---- | ---- |
| Format on save | 3000 milliseconds | `formatOnSaveMs` |
| Format Document and Format Selection | 30000 milliseconds | `formatMs` |

- The time is counted from when formatting starts, and includes starting the process and synchronizing the document.
- When the time limit passes, formatting fails with a message that the plugin did not finish in time, the output log records the same reason after "winc/format failed: ", and Winc sends `$/cancelRequest` with the request's `id`. A response that arrives later is discarded.
- When formatting is cancelled, for example because the tab is closed, Winc also sends `$/cancelRequest`.
- When formatting on save fails or times out, the document is saved without the changes, and Winc shows the reason.

## Example

The user runs Format Document in a TOML document, and the process replaces a tab at the start of line 2 with two spaces.

```text
Winc → plugin  {"jsonrpc":"2.0","id":7,"method":"winc/format","params":{"document":3,"revision":18,"language":"toml","options":{"tabSize":2,"insertSpaces":true}}}
plugin → Winc  {"jsonrpc":"2.0","id":7,"result":{"edits":[{"start":{"line":2,"column":1},"end":{"line":2,"column":2},"text":"  "}]}}
```
