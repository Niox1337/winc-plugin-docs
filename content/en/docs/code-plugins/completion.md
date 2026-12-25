---
title: "Completion"
weight: 200
---

A plugin can add candidates to Winc's completion list, and can also filter and reorder the candidates a language server provides. When completion is needed, Winc sends the plugin the request
`winc/completion`, and the plugin only has to respond within the time limit. No prior registration is needed.

Completion requires `main.completion` and either `main.documents` or `main.documentPatterns` in the manifest. For document tracking, see [Text Documents](/docs/code-plugins/documents.md#tracking-documents). The "limit name" in the tables on this page is the
corresponding field name in `capabilities.limits` of `winc/initialize`. For all the values, see [Limits at a glance](/docs/code-plugins/capabilities.md#limits),
and for error codes, see [Error code quick reference](/docs/code-plugins/capabilities.md#error-code-reference).

## Manifest

The `completion` key in the top-level `main` of the manifest declares which languages the plugin takes part in completion for.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `languages` | array of strings | Yes | Winc asks the plugin for documents in these languages. Write language identifiers, or `*` for all languages. At least 1 and at most 64 entries, and duplicates are kept once |
| `triggerCharacters` | array of strings | No | Characters that open the completion list immediately when typed. Each entry is exactly one character, at most 16 entries (limit name `completionTriggerCharacters`), and duplicates are kept once. Empty by default |
| `transform` | boolean | No | When `true`, Winc also sends the language server's candidates to the plugin and keeps the ones the response's `keep` lists. Defaults to `false` |

`main` is invalid when `completion` is not an object, `languages` is missing or empty, or `triggerCharacters` has an entry that is not a single character. Unknown keys are ignored and reported as problems.

Winc asks only about documents the process is tracking, so the languages in `languages` must also be covered by `main.documents` (the array contains the same language identifier or `*`) or `main.documentPatterns`.
Otherwise no request is sent. For the meaning of `main.documents` and the permissions it needs, see [Code Plugin Manifest](/docs/code-plugins/manifest.md) and [Text Documents](/docs/code-plugins/documents.md).

```json
{
  "main": {
    "command": "${plugin:dir}/.winc-bin/acme-complete",
    "documents": ["toml"],
    "completion": {
      "languages": ["toml"],
      "triggerCharacters": ["."],
      "transform": false
    }
  }
}
```

## The `winc/completion` request

`capabilities.hostRequests` lists `winc/completion`, so a plugin can use it to tell whether the current Winc sends this request. The `id` of the request is an integer, and the response must use the same `id`. Before sending the request, Winc synchronizes the document's changes to the plugin (`winc/documentChanged`),
so the text the plugin sees matches `revision`.

| Parameter | Type | Description |
| ---- | ---- | ---- |
| `document` | integer | Document identifier, the same as in `winc/documentOpened` |
| `revision` | integer | The document version the request is based on |
| `position` | object | Cursor position `{line, column}`. Line and column numbers both start at 1, and the column counts characters |
| `trigger` | string | `invoked` means the user brought up completion manually, or ordinary typing opened the list. `character` means a character from `triggerCharacters` was typed. `incomplete` means the previous response had `isIncomplete` set to `true`, and Winc asks again as the user keeps typing |
| `character` | string | Present only when `trigger` is `character`. It is the character that was typed |
| `items` | array | Present only when the manifest has `"transform": true`. These are the language server's candidates, see [Transforming language server candidates](#transforming-language-server-candidates) below |

When the typed character is not in `triggerCharacters`, `trigger` is `invoked` and `character` is not included.

When no language server runs for the document, Winc asks the plugin only when the user brings up completion manually or types a trigger character.

## Response

The `result` of the response is an object, or `null` (treated as no candidates). When `result` is not an object, or `items` or `keep` in it is not an array, the whole response is discarded
and the output log records "The reply is not an object, or its "items" and "keep" are not arrays". When the response is a JSON-RPC error, the error's `message` is written to the output log and the list is unaffected.

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `items` | array | No | The plugin's own candidates, see the table below. At most the first 500 are used (limit name `completionItems`), and the rest are dropped with their count written to the output log |
| `keep` | array of integers | No | Effective only when `transform` is `true`, see below |
| `isIncomplete` | boolean | No | When `true`, Winc asks again after the user keeps typing, with `trigger` set to `incomplete`. Defaults to `false` |

A response body larger than 256 KiB (limit name `completionReplyBytes`) is not parsed and is handled as an invalid response, as described above.

### Candidate fields

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `label` | string | Yes | The name shown in the list. It cannot be empty |
| `kind` | integer | No | The LSP `CompletionItemKind`, from 1 to 25, which decides the icon in the list |
| `detail` | string | No | A short description next to the name |
| `documentation` | string | No | A detailed description in Markdown |
| `filterText` | string | No | The text used when filtering by the user's input. Defaults to `label` |
| `sortText` | string | No | The text used for sorting. Defaults to `label` |
| `insertText` | string | No | The text inserted when the candidate is selected. Defaults to `label` |
| `snippet` | boolean | No | When `true`, `insertText` is interpreted with LSP snippet syntax. Defaults to `false` |
| `range` | object | No | The range to replace, `{start, end}`, where both ends are `{line, column}`. Defaults to replacing the word at the cursor |
| `additionalEdits` | array | No | Other edits applied together when the candidate is selected, each `{range, text}`, at most 16 entries (limit name `completionItemEdits`) |

An optional field written as `null` is the same as leaving it out. Constraints on the fields:

- `range` must be inside the text, its start must not be after its end, both ends must be on the same line, and it must contain the cursor (the start is not after the cursor and the end is not before the cursor).
- The ranges in `additionalEdits` must be inside the text, must not overlap each other, and must not overlap `range` (or the word at the cursor when `range` is not written). Touching endpoints and multiple insertions at the same position do not count as overlap.
- Candidates are not resolved again, so `documentation`, `additionalEdits` and the like must be provided in full in the response.

A candidate with a wrong field type or one that violates the constraints above is dropped, and the output log records "Dropped N invalid candidates in the winc/completion response, the first one has an error in its "field"". The other candidates are used as usual.

## Transforming language server candidates

When the manifest has `"transform": true`, Winc waits for the language server's candidates to arrive and then sends them to the plugin. The list is not shown until the plugin responds or the time limit passes. The `items` in the
request is the current order of the server's candidates, at most 2000 (limit name `completionTransformItems`), and each entry contains the following.

| Field | Description |
| ---- | ---- |
| `label` | The candidate name |
| `kind` | Present only sometimes |
| `detail` | Present only sometimes |
| `filterText` | Present only sometimes |
| `sortText` | Present only sometimes |
| `insertText` | Present only sometimes. When the server gives no `insertText`, the new text from its text edit is used |

The index in the array is the identifier of the candidate. The `keep` in the response lists the indexes of the candidates to keep, and they are shown in that order.

- When `keep` is not written, all server candidates are kept.
- Out-of-range indexes and duplicate indexes are ignored.
- Server candidates beyond the first 2000 are not sent to the plugin. They stay at the end of the list, after the candidates `keep` names.
- The plugin's own candidates (`items`) are inserted among the kept candidates by `sortText` (or by `label` when there is none), and the order of the kept candidates does not change.

When no language server gives candidates, a plugin in transform mode is still asked, with `items` as an empty array. When several plugins declare `transform`, they are processed one after another in order of plugin identifier,
sharing the same 300 millisecond limit.

## Time limits and cancellation

| Case | Time limit | Consequence of a timeout |
| ---- | ---- | ---- |
| Server candidates not transformed | 1000 milliseconds after the request is sent (limit name `completionMs`) | A response that arrives later is discarded, and the output log records "winc/completion was not answered in time" |
| Server candidates transformed | 300 milliseconds after the server candidates arrive (limit name `completionTransformMs`) | The server's candidates are shown unchanged |

- A plugin that does not transform candidates is asked at the same time as the language server. Whichever arrives first is shown first, and the later one is merged into the open list. When a response arrives after the list has closed or the cursor has left the word, it is discarded.
- In transform mode, a response that is an error is also treated as a timeout.
- When the user keeps typing and a new request is produced, Winc sends `$/cancelRequest` to the plugin to cancel the old request. The plugin may ignore it, and its response is discarded.
- Multiple plugins taking part in completion for the same document are ordered by plugin identifier.

## Example

The user types `ver` under `[package]` in a TOML document, and the plugin gives one candidate that replaces the three characters already typed.

```text
Winc → plugin  {"jsonrpc":"2.0","id":41,"method":"winc/completion","params":{"document":3,"revision":18,"position":{"line":4,"column":4},"trigger":"invoked"}}
plugin → Winc  {"jsonrpc":"2.0","id":41,"result":{"items":[{"label":"version","kind":10,"detail":"Package version","insertText":"version = \"${1:0.1.0}\"","snippet":true,"range":{"start":{"line":4,"column":1},"end":{"line":4,"column":4}}}],"isIncomplete":false}}
```
