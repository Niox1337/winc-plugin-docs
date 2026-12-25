---
title: "文本文档"
weight: 150
---

本页说明插件进程如何读取和修改编辑器中的文本文档、设置选区、跟踪文档的变化、得知当前标签的变化，以及在编辑器中打开文件。
文件位置的写法和文件权限见[读写文件](/docs/code-plugins/files.md)，那一页末尾的
[错误码](/docs/code-plugins/files.md#错误码)和[限制](/docs/code-plugins/files.md#限制)两张表也覆盖本页的消息。
传输、请求标识和通用错误码见[协议](/docs/code-plugins/protocol.md)，经编辑器缓冲区写入、基线、审阅和差异见
[编辑权限与差异](/docs/code-plugins/edit-permission.md)。

本页的消息如下。方向一栏中，「插件到 Winc」的消息由插件发出，「Winc 到插件」的消息由 Winc 发出。

| 消息                       | 方向        | 种类 | 作用                                 |
| -------------------------- | ----------- | ---- | ------------------------------------ |
| `winc/getEditor`           | 插件到 Winc | 请求 | 读取当前文本文档                     |
| `winc/getSymbols`          | 插件到 Winc | 请求 | 读取被跟踪文档的符号                 |
| `winc/applyEdit`           | 插件到 Winc | 请求 | 修改文本文档，作为一个撤销单元       |
| `winc/setSelection`        | 插件到 Winc | 请求 | 设置文本文档的选区                   |
| `winc/documentOpened`      | Winc 到插件 | 通知 | 开始跟踪一个文档，带全文             |
| `winc/documentChanged`     | Winc 到插件 | 通知 | 被跟踪文档的增量修改或全文           |
| `winc/documentClosed`      | Winc 到插件 | 通知 | 不再跟踪一个文档                     |
| `winc/documentSaved`       | Winc 到插件 | 通知 | 文档已保存                           |
| `winc/activeEditorChanged` | Winc 到插件 | 通知 | 当前标签发生变化                     |
| `winc/modeChanged`         | Winc 到插件 | 通知 | 当前文本文档的 Vim 状态发生变化      |
| `winc/openFile`            | 插件到 Winc | 通知 | 在编辑器中打开文件                   |

`winc/getEditor`、`winc/getSymbols`、`winc/applyEdit` 和 `winc/setSelection` 面向编辑器中的文本文档，也就是用户当作文本编辑的标签。插件页面、终端、差异、日志、
图片和十六进制视图不是文本文档。文档位置的行号和列号都从 1 起，列按字符（Unicode 标量）计，而不是按字节或 UTF-16 代码单元。

## winc/getEditor

读取当前文本文档。当前标签是文本文档时就是它，否则是本窗口最近使用过的文本文档。

| 字段   | 类型 | 必需 | 说明                                                  |
| ------ | ---- | ---- | ----------------------------------------------------- |
| `text` | 布尔 | 否   | 默认 `true`。为 `false` 时应答不含全文                |

应答是 `null`（窗口里没有文本文档），或者以下字段的对象。

| 字段         | 类型          | 说明                                                                                                       |
| ------------ | ------------- | ---------------------------------------------------------------------------------------------------------- |
| `document`   | 整数          | 文档在本窗口中的标识                                                                                       |
| `revision`   | 整数          | 文档的版本号，每次修改后增大。`winc/applyEdit` 以它为依据                                                   |
| `name`       | 字符串        | 文档的名称，即标签上的名称                                                                                 |
| `path`       | 字符串或 null | 本机路径，见[文件位置](/docs/code-plugins/files.md#文件位置)                                                                                   |
| `remote`     | 对象或 null   | SSH 主机上的位置                                                                                           |
| `language`   | 字符串        | 语言标识，例如 `rust`                                                                                      |
| `readOnly`   | 布尔          | 文档是否只读                                                                                               |
| `modified`   | 布尔          | 是否有未保存的修改                                                                                         |
| `selections` | 数组          | 全部选区，主选区在前。每项 `{ start, end, reversed }`，`start` 与 `end` 是 `{ line, column }`，`reversed` 为真表示光标在选区起点一侧 |
| `vim`        | 对象或 null   | 当前标签的 Vim 状态 `{ mode, pending, recording }`，见 [winc/modeChanged](#wincmodechanged)。Vim 模式关闭或不适用于当前标签时为 `null`。能力修订 40 起支持 |
| `text`       | 字符串        | 全文，`text` 参数为 `false` 时没有这个字段                                                                  |

文档超过 16 MiB（`documentBytes`，按保留的文字和编辑结构计），或者快照超出写入队列的预算时错误码 -32001。Winc 无法复制大文档的
文件句柄时错误码 -32002。文档对应磁盘上的文件而插件没有访问它的权限时错误码 -32010。每个插件的编辑器读取（含 `winc/getSymbols`）共用 32 MiB 每秒的速率，
每次读取按请求的文字和保留的存储两者中较大的一个，加上 1024 字节、字符串请求标识的字节数和每个选区 128 字节计费。超出的读取被推迟。

```json
{"jsonrpc":"2.0","id":1,"method":"winc/getEditor","params":{"text":false}}
```

```json
{"jsonrpc":"2.0","id":1,"result":{"document":4,"revision":17,"name":"main.rs","path":"/work/src/main.rs","remote":null,"language":"rust","readOnly":false,"modified":true,"selections":[{"start":{"line":3,"column":5},"end":{"line":3,"column":9},"reversed":false}]}}
```

摘自官方插件 agent，它用 `text: false` 取得当前文件和选区。

## winc/getSymbols

返回 Winc 在大纲中为一个[被跟踪的文档](#跟踪文档)列出的符号。能力修订 41 起支持。

| 字段       | 类型 | 必需 | 说明                                               |
| ---------- | ---- | ---- | -------------------------------------------------- |
| `document` | 整数 | 是   | 文档标识                                           |
| `revision` | 整数 | 是   | 插件持有的版本号，须等于文档的当前版本             |

应答为 `{ source, symbols, truncated }`。

| 字段        | 类型   | 说明                                                                                           |
| ----------- | ------ | ---------------------------------------------------------------------------------------------- |
| `source`    | 字符串 | Winc 已持有语言服务器为这个版本给出的符号时为 `languageServer`，由 Winc 从文字中识别时为 `text`，后者不需要服务器 |
| `symbols`   | 数组   | 按文件中的顺序排列的符号，字段如下                                                             |
| `truncated` | 布尔   | 列表在 4 MiB 处被截断时为 `true`                                                               |

| 符号的字段       | 类型          | 说明                                                                                   |
| ---------------- | ------------- | -------------------------------------------------------------------------------------- |
| `name`           | 字符串        | 名称                                                                                   |
| `kind`           | 字符串        | 取 `function`、`method`、`type`、`module`、`variable`、`heading`、`section` 之一       |
| `line`、`column` | 整数          | 名称的位置，都从 1 起                                                                  |
| `depth`          | 整数          | 外层符号的个数，最外层为 0                                                             |
| `container`      | 字符串或 null | 最近一层外层符号的名称                                                                 |

语言服务器在两次请求之间给出应答时，同一版本的 `source` 可以不同。符号变化时 Winc 不发通知，收到 `winc/documentChanged` 后重新请求。

文档已关闭、没有被插件跟踪或版本不同时错误码 -32002，文档超过 16 MiB 或以大文件方式打开时错误码 -32001。读取的文字计入与
`winc/getEditor` 共用的速率。

```json
{"jsonrpc":"2.0","id":4,"method":"winc/getSymbols","params":{"document":4,"revision":17}}
```

```json
{"jsonrpc":"2.0","id":4,"result":{"source":"text","symbols":[{"name":"Shape","kind":"type","line":1,"column":7,"depth":0,"container":null},{"name":"area","kind":"method","line":2,"column":9,"depth":1,"container":"Shape"}],"truncated":false}}
```

## winc/applyEdit

对一个文本文档做一批修改，作为一个撤销单元。

| 字段       | 类型 | 必需 | 说明                                                                                   |
| ---------- | ---- | ---- | -------------------------------------------------------------------------------------- |
| `document` | 整数 | 是   | 文档标识，取自 `winc/getEditor` 或文档事件                                             |
| `revision` | 整数 | 是   | 插件读取文档时的版本号。文档版本已变化时请求失败                                       |
| `edits`    | 数组 | 是   | 修改，最多 1000 项（`edits`），顺序任意                                                |

`edits` 的每一项如下。

| 字段    | 类型   | 必需 | 说明                                                                          |
| ------- | ------ | ---- | ----------------------------------------------------------------------------- |
| `start` | 对象   | 是   | `{ line, column }`，起点，行号和列号是 1 到 4294967295 的整数                 |
| `end`   | 对象   | 是   | `{ line, column }`，终点，不在起点之前                                        |
| `text`  | 字符串 | 是   | 替换 `start` 到 `end` 之间文字的新文字，可以为空串表示删除                     |
| `snippet` | 布尔值 | 否 | 为 `true` 时 `text` 按代码片段语法展开，写法与补全候选的 `snippet` 相同。一个请求至多一项。能力修订 38 起支持 |

应答是 `{ "applied": true }`。

- 所有位置都指 `revision` 版本的文本，互不相关。各项修改不能重叠，首尾相接允许。同一位置的多处插入保持请求中的先后。
- `column` 可以等于该行的长度加 1，即行末。位置在文本之外时错误码 -32602。
- 所有插入的文字合计不超过 16 MiB，否则错误码 -32602。`edits` 为空数组时应答 `applied: true`，不改动文档也不用掉编辑许可。
- 执行后主光标移到按位置最后一处修改所插入文字的末尾。

**代码片段。** 设置了 `snippet` 的修改按代码片段语法展开，写法与补全候选的 `snippet` 相同，支持 `$1`、`${1:默认值}`、`$0`、选项和变量。
展开后第一个制表位被选中，用户按 Tab 和 Shift+Tab 在各个制表位之间移动，与接受一个代码片段补全相同。一个请求至多一处修改设置
`snippet`，其余修改按普通文字应用，全部修改仍是一个撤销单元。与空的代码片段修改位于同一位置的普通插入落在代码片段之前。
16 MiB 的上限按代码片段的源文字计算。代码片段修改要求文档是当前标签，且不是以大文件模式打开。其他光标被移除，不展开代码片段。
可以用 `fields["winc/applyEdit"]` 是否含有 `edits.snippet` 检测这一功能。

```json
{"jsonrpc":"2.0","id":3,"method":"winc/applyEdit","params":{"document":4,"revision":18,"edits":[{"start":{"line":2,"column":5},"end":{"line":2,"column":13},"text":"log!(${1:left}, ${2:right})$0","snippet":true}]}}
```

失败的情形如下。

| 错误码 | 情形                                                                                                       |
| ------ | ---------------------------------------------------------------------------------------------------------- |
| -32602 | 参数有误，包括位置在文本之外、修改重叠、超过 1000 项、多于一处修改设置 `snippet`、代码片段语法无效              |
| -32001 | 文档超过 16 MiB                                                                                            |
| -32002 | 文档已关闭，版本号与当前版本不符，文档不再是文本文档，或处于临时状态。说明为「插件读取之后文档已关闭或已更改」 |
| -32002 | 有代码片段修改时，文档不是当前标签或以大文件模式打开                                                           |
| -32003 | 文档只读，说明是只读的原因                                                                                 |
| -32004 | 没有可用的用户操作                                                                                         |
| -32010 | 文档对应磁盘上的文件，而插件没有访问它的权限                                                               |

**用户操作的限制。** 修改文档须有用户刚刚使用过插件，例如点击插件页面上的控件、运行插件的动作、打开插件的页面。每次使用之后
30 秒内（`editSeconds`）允许修改一次，修改成功后许可立即用掉。许可只对使用插件时的当前文档，以及插件打开的文件页面所示的文件
（Winc 最多检查 1024 个页面和 1024 个文档）有效。没有许可时错误码 -32004，说明为「修改只在点击插件、运行动作或打开其页面之后的
30 秒内有效，且只能用一次」。其他检查都通过之后才会用掉许可。

```json
{"jsonrpc":"2.0","id":2,"method":"winc/applyEdit","params":{"document":4,"revision":17,"edits":[{"start":{"line":3,"column":5},"end":{"line":3,"column":9},"text":"count"},{"start":{"line":10,"column":1},"end":{"line":10,"column":1},"text":"// done\n"}]}}
```

```json
{"jsonrpc":"2.0","id":2,"result":{"applied":true}}
```

## winc/setSelection

设置一个文本文档的选区。文档不必是当前标签，也不必被插件跟踪。能力修订 45 起支持。

请求需要 `commands` 权限，见[代码插件的权限](/docs/code-plugins/permissions.md#按键与命令权限)。文档对应磁盘上的文件时，插件还须有访问该文件的权限，
与 `winc/getEditor` 相同。不需要用户操作。

| 字段         | 类型 | 必需 | 说明                                                                     |
| ------------ | ---- | ---- | ------------------------------------------------------------------------ |
| `document`   | 整数 | 是   | 文档标识，取自 `winc/getEditor` 或文档事件                               |
| `revision`   | 整数 | 是   | 插件读取文档时的版本号。文档版本已变化时请求失败                         |
| `selections` | 数组 | 是   | 选区，1 到 10000 项（`setSelections`），主选区在前                       |

`selections` 各项的形式与 [winc/getEditor](#wincgeteditor) 的应答相同，插件可以把读到的选区原样发回。

| 字段       | 类型 | 必需 | 说明                                                                          |
| ---------- | ---- | ---- | ----------------------------------------------------------------------------- |
| `start`    | 对象 | 是   | `{ line, column }`，起点，行号和列号是 1 到 4294967295 的整数                 |
| `end`      | 对象 | 是   | `{ line, column }`，终点，不在起点之前。与起点相同时，这一项是没有选中文字的光标 |
| `reversed` | 布尔 | 否   | 默认 `false`。为 `true` 时光标在选区的起点，否则在终点                        |

应答是 `{ applied }`。Winc 设置了选区时 `applied` 为 `true`。插件此刻不能移动光标时为 `false`，此时不做任何改动，情形如下。

- 键盘焦点既不在编辑区也不在插件页面，例如在终端面板中。
- 有对话框或菜单打开着，或者用户正在编辑区中输入符号的新名称。
- 当前标签显示的是 `.git` 目录内的文件。
- 输入法正在组字，用户正在文本中拖动，或者用户正在 Vim 模式中逐处确认替换。

规则如下。

- 新的选区取代原有的全部选区。重叠的选区会合并。
- `column` 可以等于该行的长度加 1，即行末。
- 键盘焦点和当前标签保持不变。文档显示在某个窗格中时，Winc 把它滚动到主选区的光标处。
- 用户可以用命令「撤销光标操作」回到之前的选区。
- 接受只读的文档，也接受以大文件模式打开、`winc/getEditor` 能够读取的文档。
- Vim 模式适用于该文档时，用户已键入但还不构成完整命令的按键被丢弃，不会作用于新的位置。

失败的情形如下。

| 错误码 | 情形                                                                                                       |
| ------ | ---------------------------------------------------------------------------------------------------------- |
| -32602 | 参数有误，包括空数组、超过 10000 项、终点在起点之前、位置在文本之外                                        |
| -32001 | 文档超过 16 MiB，计算方式与 `winc/getEditor` 相同                                                          |
| -32002 | 文档已关闭，版本号与当前版本不符，文档不再是文本文档，或处于临时状态                                       |
| -32006 | 工作区或 SSH 连接已变化                                                                                    |
| -32010 | 插件没有 `commands` 权限，文档对应磁盘上的文件而插件没有访问它的权限，或文件在 `.git` 目录内               |

```json
{"jsonrpc":"2.0","id":5,"method":"winc/setSelection","params":{"document":4,"revision":18,"selections":[{"start":{"line":3,"column":5},"end":{"line":3,"column":10},"reversed":false},{"start":{"line":10,"column":1},"end":{"line":10,"column":1}}]}}
```

```json
{"jsonrpc":"2.0","id":5,"result":{"applied":true}}
```

可以用 `requests` 是否含有 `winc/setSelection` 检测这一功能。

## 跟踪文档

清单的 `main.documents` 列出语言标识（或 `*` 表示所有语言），声明插件跟踪这些语言的文本文档。`main.documentPatterns` 列出 `*.http` 这样的文件名模式，可以单独使用，也可以与语言一起使用。详见
[代码插件的清单](/docs/code-plugins/manifest.md)。声明了以后 Winc 在有匹配的文档就绪时启动进程，并按以下规则向进程发送文档事件。
`documents`、`documentPatterns` 和 `formatting` 都没有声明的插件不收到 `winc/documentOpened`、`winc/documentChanged` 和 `winc/documentClosed`，预览页面所跟踪的文档除外，见[文档视图与预览](/docs/code-plugins/document-views.md)。

文档被跟踪的条件如下。

- 是文本文档，已经显示文字，并且在内存中不超过 16 MiB。更大的文档不被跟踪。
- 语言匹配 `main.documents`，文件名匹配 `main.documentPatterns`，没有写的字段不作限制。文档的语言变化后旧的订阅关闭，仍匹配时按新语言重新建立。
- 文档对应磁盘上的文件时，插件有 `file` 权限，且文件在授权的范围之内。未命名的文档不需要权限。权限不够的文档不会发给插件，也不会通知拒绝。
- 进程在崩溃之后的 60 秒内不因新文档而重新启动，期满后 Winc 重新检查匹配的文档。

事件的顺序是 `winc/documentOpened`，若干次 `winc/documentChanged`，`winc/documentClosed`。保存时在 `winc/documentChanged` 之后是
`winc/documentSaved`。进程启动后 Winc 从当前已打开的文档开始补发 `winc/documentOpened`。

投递是有预算的，每一轮最多检查 32 个订阅（`subscriptionsPerTurn`），最多发出 16 MiB 的文字（`documentBytesPerTurn`），其余下一轮
继续，重试间隔 20 毫秒（`retryMs`）。写入队列暂时放不下的更新由 Winc 保留，并对每个进程独立重试。同一个文档的待发修改按文档合并。
待发修改达到 1024 个文档之后，更多的已打开文档按范围扫描。每个被跟踪的文档至多保留一条待发的关闭通知。待写入的消息 60 秒内没有任何进展时，
Winc 停止该进程。

### winc/documentOpened

开始跟踪一个文档。

| 字段       | 类型          | 说明                                              |
| ---------- | ------------- | ------------------------------------------------- |
| `document` | 整数          | 文档标识                                          |
| `revision` | 整数          | 版本号                                            |
| `name`     | 字符串        | 文档名称                                          |
| `path`     | 字符串或 null | 本机路径                                          |
| `remote`   | 对象或 null   | SSH 主机上的位置                                  |
| `language` | 字符串        | 语言标识                                          |
| `readOnly` | 布尔          | 是否只读                                          |
| `modified` | 布尔          | 是否有未保存的修改                                |
| `text`     | 字符串        | 全文                                              |

### winc/documentChanged

被跟踪的文档发生了修改。

| 字段           | 类型   | 出现的情况                                                                                       |
| -------------- | ------ | ------------------------------------------------------------------------------------------------ |
| `document`     | 整数   | 总是                                                                                             |
| `revision`     | 整数   | 总是，修改之后的版本号                                                                           |
| `modified`     | 布尔   | 总是，是否有未保存的修改                                                                         |
| `changes`      | 数组   | 增量修改，与 `text` 二选一                                                                       |
| `baseRevision` | 整数   | 只在增量修改中，第一处修改之前的版本号                                                           |
| `text`         | 字符串 | 全文快照，替换此前的全部文字，与 `changes` 二选一                                                |
| `refresh`      | 布尔   | 只在全文快照中且值为 `true`，表示版本与上一次发送的相同，Winc 要求插件重新给出该文档的装饰       |

`changes` 的每一项是 `{ start, end, text }`，`start` 与 `end` 是 `{ line, column }`（从 1 起，列按字符计），表示把这一段文字换成
`text`。数组按发生的先后依次应用，每一项的位置相对于应用此前各项之后的文本，与语言服务器协议中的增量同步相同。插件持有版本 `baseRevision` 的
文本，依次应用全部修改后得到版本 `revision`。

Winc 在以下情形改用全文快照。

- 尚未发出的修改超过 256 处（`changes`），或者插入的文字合计超过 64 KiB（`changeBytes`）。
- 文档版本变化而没有文字修改。
- 增量中有无法表示的位置，例如落在 CRLF 中间。
- 增量的文字超过 16 MiB。
- 需要刷新装饰，这时全文带 `refresh: true`。

插件无法跟上时，Winc 保留累积的修改，只要起点版本仍然有效且修改在上述限制之内就继续发增量，否则改发快照。同一版本的全文携带
`refresh: true` 时，插件应当重新发送这个文档的颜色和行标记，见[颜色与改动标记](/docs/code-plugins/decorations.md)。

```json
{"jsonrpc":"2.0","method":"winc/documentChanged","params":{"document":4,"revision":18,"modified":true,"baseRevision":17,"changes":[{"start":{"line":3,"column":5},"end":{"line":3,"column":9},"text":"count"}]}}
```

### winc/documentClosed

不再跟踪这个文档。原因可以是标签被关闭，也可以是语言或路径变化后不再匹配，或者文档不再符合被跟踪的条件。

| 字段       | 类型 | 说明     |
| ---------- | ---- | -------- |
| `document` | 整数 | 文档标识 |

### winc/documentSaved

文档保存成功后，Winc 向每一个运行中的插件进程发送这条通知，不论插件是否跟踪这个文档，也不必在清单中声明。本机文件和 SSH 主机上的文件都会发送。

| 字段       | 类型          | 说明                                   |
| ---------- | ------------- | -------------------------------------- |
| `document` | 整数          | 文档标识                               |
| `revision` | 整数          | 被保存的文字对应的版本号               |
| `path`     | 字符串或 null | 本机路径                               |
| `remote`   | 对象或 null   | SSH 主机上的位置                       |
| `language` | 字符串        | 语言标识                               |

对被跟踪的文档，Winc 先排入同步被保存版本文字的 `winc/documentChanged`，再排入 `winc/documentSaved`，所以插件收到保存通知时已经持有被保存的文字。
文档在送达之前已经关闭时，Winc 仍然先发出被保存版本的文字，再发 `winc/documentSaved`，最后发 `winc/documentClosed`。保存通知按顺序送达，
每个进程最多排队 1024 条保存通知，保留的文字和队列条目合计不超过 32 MiB。送达落后时，Winc 跳过多出的保存通知，并按当前文字重新同步受影响的订阅。

## winc/activeEditorChanged

当前标签变成另一个文本文档，或者当前文本文档的路径、语言变化时，Winc 向每个运行中的进程发送这条通知。进程启动之后会立即收到一次。
清单中不需要声明，也不需要文件权限。

- 当前标签是文本文档时，字段与 `winc/getEditor` 的元数据相同，包括 `document`、`revision`、`name`、`path`、`remote`、`language`、`readOnly`、`modified`。
- 当前标签不是文本文档时，参数是 `{ "document": null }`。
- 当前标签是插件页面时，`document` 为 `null`，并带 `plugin`、`page`、`tab`，文件页面还带 `path` 和 `remote`。切换页面和改变文件位置都会触发。
  预览页面另带 `preview`，见[文档视图与预览](/docs/code-plugins/document-views.md)。

`winc/action` 的 `editor` 和 `tab` 目标携带同样的页面字段，见[协议](/docs/code-plugins/protocol.md)。

## winc/watchSelection

`winc/watchSelection {enabled}` 开启或关闭通知 `winc/selectionChanged`。能力修订 42 起支持。Winc 立即发送一次当前的状态，此后在当前文本文档的光标、选区或可见的行变化时发送，
最多每 50 毫秒一次（`selectionMs`）。

| 字段           | 类型       | 说明                                                                       |
| -------------- | ---------- | -------------------------------------------------------------------------- |
| `document`     | 整数或空   | 文档标识。当前标签不是文本文档时为 `null`，此时没有其他字段                |
| `revision`     | 整数       | 文档的版本号                                                               |
| `selections`   | 数组       | 选区，形式与 [winc/getEditor](#wincgeteditor) 相同，主选区在前，至多 1000 个（`selections`） |
| `visibleLines` | 对象       | `{ start, end }`，可见的第一行和最后一行，从 1 起，含末行                  |

文档不必被跟踪，通知中不含文本。接收它的进程不会因空闲而被停止。

```json
{"jsonrpc":"2.0","method":"winc/selectionChanged","params":{"document":4,"revision":17,"selections":[{"start":{"line":3,"column":1},"end":{"line":3,"column":8},"reversed":false}],"visibleLines":{"start":1,"end":42}}}
```

## winc/modeChanged

当前文本文档或它的 Vim 状态变化时，Winc 向每个启动中和运行中的进程发送这条通知。进程启动后不久会收到一次。
清单中不需要声明，也不需要权限。Winc 把参数与上次发给各进程的相比，不同时才发送。

| 字段       | 类型          | 说明                                                                 |
| ---------- | ------------- | -------------------------------------------------------------------- |
| `document` | 整数或 null   | 当前标签是文本文档时为它的标识，否则为 `null`                        |
| `vim`      | 对象或 null   | Vim 状态，Vim 模式关闭或不适用于当前标签时为 `null`                  |

`vim` 的字段如下，`winc/getEditor` 带有同样的对象。

| 字段        | 类型          | 说明                                                                 |
| ----------- | ------------- | -------------------------------------------------------------------- |
| `mode`      | 字符串        | 取 `normal`、`insert`、`replace`、`visual`、`visualLine`、`visualBlock`、`operatorPending` 之一 |
| `pending`   | 字符串        | 尚未完成的命令已键入的按键，使用 Vim 按键写法，例如 `d2` 或 `<C-w>`，没有时为空字符串 |
| `recording` | 字符串或 null | 正在录制宏的寄存器，例如 `q`，没有录制时为 `null`                    |

```json
{"jsonrpc":"2.0","method":"winc/modeChanged","params":{"document":4,"vim":{"mode":"operatorPending","pending":"d","recording":null}}}
```

可以检查 `events` 是否含 `winc/modeChanged`，以及 `fields["winc/getEditor"]` 是否含 `vim`，来判断是否支持这项功能。

## winc/openFile

在编辑器中打开一个文件，可以同时跳到某一行和某一列。这是通知，没有应答。

| 字段     | 类型          | 必需   | 说明                                                                                                    |
| -------- | ------------- | ------ | ------------------------------------------------------------------------------------------------------- |
| `path`   | 字符串        | 二选一 | 本机路径，可以是相对路径，相对于本机的工作区目录解析                                                    |
| `remote` | 对象          | 二选一 | SSH 主机上的文件                                                                                        |
| `line`   | 整数          | 否     | 从 1 起的行号，1 到 4294967295，`null` 视为没有给出                                                     |
| `column` | 整数          | 否     | 从 1 起的列号，没有给 `line` 时忽略，没有给出时为 1                                                     |
| `view`   | 字符串        | 否     | 只能是 `"text"`。给出时总是在文本编辑器中打开，不给时按文件树中打开文件的方式打开                       |

规则如下。

- 请求须在用户使用插件之后的 5 秒内（`interactionSeconds`），并且只能用一次。否则消息被忽略，输出记录中写下
  「winc/openFile 只在点击插件、运行动作或打开其页面之后的 5 秒内有效，且只能用一次」，并计入无效消息。
- 需要 `file` 权限。没有时请求被忽略，输出记录中写下「插件没有执行此请求的权限。」。工作区范围的权限下文件必须在工作区目录内，
  读取的文件不超过 16 MiB，同一时刻最多有两个这样的打开在进行。`all` 范围的权限要求路径是一个文件。
- 不给 `view` 时，文件按文件树中打开的方式打开，有页面声明 `opens` 匹配这个文件名时，在那个页面中打开，此时不跳转到 `line`，
  否则在文本编辑器中打开。这样文件页面可以引导到自己的文件，而不会误跳转。给 `"view": "text"` 时总在文本编辑器中打开，
  可以让文件页面提供「转到某一行」的入口。
- 文本编辑器在文件读入之后跳到 `line` 和 `column`。
- 位置无法换算时，例如不是本机的绝对路径，或不在本窗口主机上的远端位置，输出记录中写下「已忽略 winc/openFile：<原因>」。

```json
{"jsonrpc":"2.0","method":"winc/openFile","params":{"path":"src/main.rs","view":"text","line":42,"column":5}}
```
