---
title: "格式化"
weight: 205
---

插件可以为「格式化文档」「格式化所选内容」和保存时格式化提供格式化结果。Winc 向插件进程发出请求 `winc/format`，进程以要应用的修改应答。
进程在两次请求之间保持运行，因此启动较慢的格式化工具只在启动时付出一次代价，而不是每次格式化都付出。

格式化的前提是清单中的 `main.formatting`。本页各表中的「限额名」是 `winc/initialize` 的 `capabilities.limits` 中对应的字段名，
全部数值见[限额一览](/docs/code-plugins/capabilities.md#限额一览)，错误码见[错误码速查](/docs/code-plugins/capabilities.md#错误码速查)。

## 清单

清单顶层 `main` 中的 `formatting` 声明进程格式化哪些语言的文档。

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `languages` | 字符串数组 | 是 | 进程格式化的文档的语言。写语言标识，或写 `*` 表示所有语言。至少 1 项，至多 64 项，重复的项只保留一次 |

`formatting` 不是对象，或 `languages` 缺失、为空、超过 64 项时，`main` 无效。未知的键被忽略并作为问题报告。

进程跟踪这些语言的文档，与写在 `main.documents` 中相同，因此不必在那里重复列出。
有磁盘路径的文档只在插件有 `file` 权限时才被跟踪，见[文本文档](/docs/code-plugins/documents.md#跟踪文档)。权限不涵盖某个文件时，格式化这个文件会立即失败并提示插件无权读取它，不会发出请求。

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

## 使用哪个格式化工具

「格式化文档」和「格式化所选内容」按以下顺序，使用第一个适用于文档语言的格式化工具。

1. 项目配置中的格式化命令。
2. 用户 `format.commands` 中的格式化命令。
3. 在 `main.formatting.languages` 中列出该语言的代码插件。
4. `contributes.formatters` 中声明的插件格式化工具，见[格式化与修复](/docs/contributions/formatters.md)。
5. 文档的支持格式化的语言服务器。
6. Winc 的自动选择。

保存时格式化使用同样的顺序，但不使用语言服务器。多个代码插件格式化同一种语言时，使用已安装插件中排在最前的那个。

- 保存时是否格式化由 `format.onSave`、`format.onSaveExclude` 和该语言的编辑器默认值 `formatOnSave` 决定，
  `main.formatting` 不会开启保存时格式化。
- 修复问题（修复命令）不交给进程。
- Winc 在 Git 提交前格式化磁盘上的文件时跳过这些语言的文件，因为进程只格式化打开的文档。

## 请求 `winc/format`

`capabilities.hostRequests` 列出了 `winc/format`，插件可以据此判断当前的 Winc 是否会发出这个请求。请求的 `id` 是整数，应答须使用同一个 `id`。
Winc 在发出请求之前先把文档的修改同步给进程（`winc/documentChanged`），因此进程持有的文本与 `revision` 一致。

| 参数 | 类型 | 说明 |
| ---- | ---- | ---- |
| `document` | 整数 | 文档标识，与 `winc/documentOpened` 中的相同 |
| `revision` | 整数 | 请求所依据的文档版本 |
| `language` | 字符串 | 文档的语言标识 |
| `options` | 对象 | `{tabSize, insertSpaces}`。`tabSize` 是一级缩进的宽度，文档用空格缩进时 `insertSpaces` 为 `true` |
| `range` | 对象 | 只在「格式化所选内容」时出现，是选区 `{start, end}`，两端都是 `{line, column}`。行号和列号都从 1 起，列按字符计 |

进程没有运行时，Winc 先启动它，等进程跟踪到文档的这一版本后再发出请求。进程无法启动时，例如近期意外退出过多，格式化以其原因失败。
进程在请求发出之前停止时，格式化以「「\<插件名>」在格式化文档之前已停止」失败。

## 应答

应答的 `result` 是 `null`，或带 `edits` 的对象。`null`、没有 `edits` 和 `edits` 为 `null` 都表示文档已经是格式化好的。

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `edits` | 数组 | 否 | 修改，至多 1000 项（限额名 `edits`） |

`edits` 的每一项为 `{start, end, text}`。`start` 和 `end` 是版本 `revision` 的文本中的位置 `{line, column}`，`text` 替换两者之间的文字。

- 所有位置都指版本 `revision` 的文本，彼此独立。修改之间不能重叠，首尾相接可以。同一位置的多次插入保持应答中的先后。
- `column` 可以等于行长加 1，即行尾。终点不能在起点之前。
- 所有插入的文字合计不能超过 16 MiB。
- `text` 与它替换的文字相同的修改被跳过。

Winc 把全部修改作为一个撤销单元应用。请求发出后文档有了改动时，应答不被应用。

应答违反上述规则时，不应用任何修改，格式化失败，输出记录中写「winc/format 失败：应答不是 null 或对象，或其中的 "edits" 不是文本之内互不重叠的修改，或超过 1000 处，或插入的文字超过 16 MiB」。
应答是 JSON-RPC 错误时，格式化以错误的 `message` 失败，该 `message` 也写入输出记录。

## 时限与取消

| 情形 | 时限 | 限额名 |
| ---- | ---- | ---- |
| 保存时格式化 | 3000 毫秒 | `formatOnSaveMs` |
| 「格式化文档」和「格式化所选内容」 | 30000 毫秒 | `formatMs` |

- 时间从格式化开始时算起，包括启动进程和同步文档的时间。
- 超过时限时，格式化失败并提示插件未在时限内完成，输出记录中在「winc/format 失败：」之后写同一原因，Winc 向进程发出带该请求 `id` 的 `$/cancelRequest`。之后到达的应答被丢弃。
- 格式化被取消时，例如标签被关闭，Winc 同样发出 `$/cancelRequest`。
- 保存时格式化失败或超时，文档按未修改的内容保存，Winc 显示原因。

## 示例

用户在 TOML 文档中执行「格式化文档」，进程把第 2 行开头的制表符换成两个空格。

```text
Winc → 插件  {"jsonrpc":"2.0","id":7,"method":"winc/format","params":{"document":3,"revision":18,"language":"toml","options":{"tabSize":2,"insertSpaces":true}}}
插件 → Winc  {"jsonrpc":"2.0","id":7,"result":{"edits":[{"start":{"line":2,"column":1},"end":{"line":2,"column":2},"text":"  "}]}}
```
