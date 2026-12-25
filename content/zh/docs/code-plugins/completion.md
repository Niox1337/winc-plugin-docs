---
title: "补全"
weight: 200
---

插件可以向 Winc 的补全列表加入候选，也可以筛选并重排语言服务器给出的候选。Winc 在需要补全时向插件发出请求
`winc/completion`，插件在时限内应答即可，不需要事先注册。

补全的前提是清单中的 `main.completion`，以及 `main.documents` 或 `main.documentPatterns`，文档的跟踪见[文本文档](/docs/code-plugins/documents.md#跟踪文档)。本页各表中的「限额名」是
`winc/initialize` 的 `capabilities.limits` 中对应的字段名，全部数值见[限额一览](/docs/code-plugins/capabilities.md#限额一览)，
错误码见[错误码速查](/docs/code-plugins/capabilities.md#错误码速查)。

## 清单

清单顶层 `main` 中的 `completion` 声明插件参与哪些语言的补全。

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `languages` | 字符串数组 | 是 | Winc 为这些语言的文档询问插件。写语言标识，或写 `*` 表示所有语言。至少 1 项，至多 64 项，重复的项只保留一次 |
| `triggerCharacters` | 字符串数组 | 否 | 输入后立即打开补全列表的字符，每项恰为一个字符，至多 16 项（限额名 `completionTriggerCharacters`），重复的项只保留一次。默认为空 |
| `transform` | 布尔 | 否 | 为 `true` 时 Winc 同时把语言服务器的候选发给插件，并按应答中的 `keep` 取舍。默认为 `false` |

`completion` 不是对象、`languages` 缺失或为空、`triggerCharacters` 中有不是单个字符的项时，`main` 无效。未知的键被忽略并作为问题报告。

Winc 只询问进程正在跟踪的文档，因此 `languages` 中的语言还须被 `main.documents`（该数组含有同一语言标识或 `*`）或 `main.documentPatterns` 覆盖，
否则不会发出请求。`main.documents` 的含义和需要的权限见[代码插件的清单](/docs/code-plugins/manifest.md)与[文本文档](/docs/code-plugins/documents.md)。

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

## 请求 `winc/completion`

`capabilities.hostRequests` 列出了 `winc/completion`，插件可以据此判断当前的 Winc 是否会发出这个请求。请求的 `id` 是整数，应答须使用同一个 `id`。Winc 在发出请求之前先把文档的修改同步给插件（`winc/documentChanged`），
因此插件看到的文本与 `revision` 一致。

| 参数 | 类型 | 说明 |
| ---- | ---- | ---- |
| `document` | 整数 | 文档标识，与 `winc/documentOpened` 中的相同 |
| `revision` | 整数 | 请求所依据的文档版本 |
| `position` | 对象 | 光标位置 `{line, column}`，行号和列号都从 1 起，列按字符计 |
| `trigger` | 字符串 | `invoked` 表示用户手动调出，或由普通输入打开列表。`character` 表示输入了 `triggerCharacters` 中的字符。`incomplete` 表示上一次应答的 `isIncomplete` 为 `true`，用户继续输入时再次询问 |
| `character` | 字符串 | 只在 `trigger` 为 `character` 时出现，是输入的那个字符 |
| `items` | 数组 | 只在清单写了 `"transform": true` 时出现，是语言服务器的候选，见下文的[转换语言服务器的候选](#转换语言服务器的候选) |

输入的字符不在 `triggerCharacters` 中时，`trigger` 为 `invoked`，不会带 `character`。

没有为文档运行语言服务器时，只有用户手动调出补全或输入了触发字符，Winc 才会询问插件。

## 应答

应答的 `result` 是对象，也可以是 `null`（视为没有候选）。`result` 不是对象，或其中的 `items`、`keep` 不是数组时，整个应答被丢弃，
输出记录中写「应答不是对象，或其中的 "items" 和 "keep" 不是数组」。应答是 JSON-RPC 错误时，错误的 `message` 写入输出记录，列表不受影响。

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `items` | 数组 | 否 | 插件自己的候选，见下表。至多采用前 500 个（限额名 `completionItems`），其余被略去并在输出记录中写明个数 |
| `keep` | 整数数组 | 否 | 只在 `transform` 为 `true` 时有效，见下文 |
| `isIncomplete` | 布尔 | 否 | 为 `true` 时，用户继续输入后 Winc 再次询问，`trigger` 为 `incomplete`。默认为 `false` |

应答正文超过 256 KiB（限额名 `completionReplyBytes`）时不被解析，同样按上述无效应答处理。

### 候选的字段

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `label` | 字符串 | 是 | 列表中显示的名称，不能为空 |
| `kind` | 整数 | 否 | LSP 的 `CompletionItemKind`，取 1 至 25，决定列表中的图标 |
| `detail` | 字符串 | 否 | 名称旁的简短说明 |
| `documentation` | 字符串 | 否 | 详细说明，Markdown 格式 |
| `filterText` | 字符串 | 否 | 按用户输入筛选时使用的文字，默认使用 `label` |
| `sortText` | 字符串 | 否 | 排序使用的文字，默认使用 `label` |
| `insertText` | 字符串 | 否 | 选中后插入的文字，默认使用 `label` |
| `snippet` | 布尔 | 否 | 为 `true` 时 `insertText` 按 LSP 代码片段语法解释，默认为 `false` |
| `range` | 对象 | 否 | 被替换的范围 `{start, end}`，两端都是 `{line, column}`。默认替换光标所在的词 |
| `additionalEdits` | 数组 | 否 | 选中时一并应用的其他修改，每项为 `{range, text}`，至多 16 项（限额名 `completionItemEdits`） |

可选字段写成 `null` 与不写相同。字段的约束。

- `range` 必须在文本之内，起点不在终点之后，两端在同一行，并且包含光标（起点不在光标之后，终点不在光标之前）。
- `additionalEdits` 的各项范围必须在文本之内，彼此不重叠，也不与 `range`（没有写 `range` 时为光标所在的词）重叠。端点相接和同一位置的多次插入不算重叠。
- 候选不会被再次解析，因此 `documentation`、`additionalEdits` 等须在应答中给全。

字段的类型不对或违反上述约束的候选被略去，输出记录中写「已略去 winc/completion 应答中 N 个无效的候选，其中第一个的 "字段" 有误」，其余候选照常使用。

## 转换语言服务器的候选

清单写了 `"transform": true` 时，Winc 先等语言服务器的候选到达，再把它们发给插件，列表在插件应答或超时之前不显示。请求中的
`items` 是服务器候选的当前顺序，至多 2000 个（限额名 `completionTransformItems`），每项包含以下内容。

| 字段 | 说明 |
| ---- | ---- |
| `label` | 候选名称 |
| `kind` | 有时才出现 |
| `detail` | 有时才出现 |
| `filterText` | 有时才出现 |
| `sortText` | 有时才出现 |
| `insertText` | 有时才出现。服务器没有给出 `insertText` 时，取其文本编辑中的新文字 |

数组中的下标就是候选的标识。应答中的 `keep` 列出要保留的候选下标，按其顺序显示。

- 不写 `keep` 时保留全部服务器候选。
- 越界的下标和重复的下标被忽略。
- 超过前 2000 个的服务器候选没有发给插件，它们保留在列表末尾，排在 `keep` 指出的候选之后。
- 插件自己的候选（`items`）按 `sortText`（没有时按 `label`）插入保留的候选之间，保留的候选顺序不变。

没有语言服务器给出候选时，转换模式的插件仍被询问，`items` 为空数组。多个插件都声明了 `transform` 时，按插件标识的先后依次处理，
共用同一个 300 毫秒的时限。

## 时限与取消

| 情形 | 时限 | 超时的后果 |
| ---- | ---- | ---- |
| 不转换服务器候选 | 请求发出后 1000 毫秒（限额名 `completionMs`） | 之后到达的应答被丢弃，输出记录中写「winc/completion 未在时限内应答」 |
| 转换服务器候选 | 服务器候选到达后 300 毫秒（限额名 `completionTransformMs`） | 显示服务器的候选，不做改动 |

- 不转换候选的插件与语言服务器同时被询问，先到的先显示，后到的并入已打开的列表。应答到达时列表已关闭或光标已离开该词，应答被丢弃。
- 转换模式下应答是错误，也按超时处理。
- 用户继续输入产生新请求时，Winc 向插件发出 `$/cancelRequest` 取消旧请求，插件可以不理会，其应答会被丢弃。
- 参与同一文档补全的多个插件按插件标识排序。

## 示例

用户在 TOML 文档的 `[package]` 之下输入 `ver`，插件给出一个候选并替换已输入的三个字符。

```text
Winc → 插件  {"jsonrpc":"2.0","id":41,"method":"winc/completion","params":{"document":3,"revision":18,"position":{"line":4,"column":4},"trigger":"invoked"}}
插件 → Winc  {"jsonrpc":"2.0","id":41,"result":{"items":[{"label":"version","kind":10,"detail":"包的版本","insertText":"version = \"${1:0.1.0}\"","snippet":true,"range":{"start":{"line":4,"column":1},"end":{"line":4,"column":4}}}],"isIncomplete":false}}
```
