---
title: "其他能力"
weight: 230
---

本页说明代码插件在页面、文档和文件之外可以使用的几种能力，包括在状态栏显示文字、在侧栏图标上显示圆点、使用 Winc 已运行的语言服务器、运行程序、打开终端、打开文件夹、列出项目、在窗口之间发送消息、监视文件、报告问题、读取机密设置、
请用户选择或输入、预先送入图片、读取在编辑区中键入的按键、执行编辑器命令和读取快捷键，并汇总各种能力的前提、用户操作的时限、错误码和限额。参与补全列表见
[补全](/docs/code-plugins/completion.md)，给文档上色、标记文件和行见[颜色与改动标记](/docs/code-plugins/decorations.md)，
用声明式用法触发动作见[动作](/docs/code-plugins/actions.md)。传输、`winc/initialize`、通知与错误码的总则见
[协议](/docs/code-plugins/protocol.md)，页面见[页面](/docs/code-plugins/pages.md)，节点见
[页面节点](/docs/code-plugins/nodes.md)，文档与文件见[读写文件](/docs/code-plugins/files.md)和
[文本文档](/docs/code-plugins/documents.md)。

## 能力一览

| 能力 | 消息 | 方向 | 前提 |
| ---- | ---- | ---- | ---- |
| [补全](/docs/code-plugins/completion.md) | `winc/completion` | Winc 发给插件，请求 | 清单中的 `main.completion`，以及 `main.documents` 或 `main.documentPatterns` |
| [颜色](/docs/code-plugins/decorations.md#颜色) | `winc/setColors` | 插件发给 Winc，通知 | 跟踪该文档，见[文本文档](/docs/code-plugins/documents.md#跟踪文档) |
| [文件标记](/docs/code-plugins/decorations.md#文件标记) | `winc/setFileMarks` | 插件发给 Winc，通知 | 无 |
| [行标记](/docs/code-plugins/decorations.md#行标记) | `winc/setLineMarks` | 插件发给 Winc，通知 | 跟踪该文档 |
| [行标注](/docs/code-plugins/decorations.md#行标注) | `winc/setDecorations`，`winc/decorationClicked` | 前者由插件发出，后者由 Winc 发出，均为通知 | 跟踪该文档 |
| [光标与选区](/docs/code-plugins/documents.md#wincwatchselection) | `winc/watchSelection`，`winc/selectionChanged` | 前者由插件发出，后者由 Winc 发出，均为通知 | 无 |
| [设置选区](/docs/code-plugins/documents.md#wincsetselection) | `winc/setSelection` | 插件发给 Winc，请求 | `commands` 权限，带磁盘路径的文档另需 `file` 权限 |
| [状态栏文字](#状态栏) | `winc/setStatus`，`winc/statusClicked` | 前者由插件发出，后者由 Winc 发出，均为通知 | 无 |
| [侧栏圆点](#wincsetbadge) | `winc/setBadge` | 插件发给 Winc，通知 | 清单中有侧栏页面 |
| [问题](#问题) | `winc/setDiagnostics` | 插件发给 Winc，通知 | 无 |
| [机密设置](#机密设置) | `winc/getSecret` | 插件发给 Winc，请求 | 清单中有 `secret` 设置 |
| [语言服务器](#语言服务器) | `winc/lspServers`，`winc/lspRequest` | 插件发给 Winc，请求 | 跟踪该文档 |
| [运行程序](#运行程序) | `winc/run` | 插件发给 Winc，请求 | `process` 权限覆盖所运行的程序 |
| [终端](#终端) | `winc/openTerminal`，`winc/terminalOutput`，`winc/waitTerminal`，`winc/killTerminal`，`winc/releaseTerminal`，`winc/showTerminal`，`winc/closeTerminal`，`winc/terminalExited` | 前七个由插件发出，为请求，最后一个由 Winc 发出，为通知 | `process` 权限覆盖所运行的程序 |
| [打开文件夹](#wincopenfolder) | `winc/openFolder` | 插件发给 Winc，请求 | `all` 范围的 `file` 权限，或对列表中的项目有 `projects` 权限，且最近 5 秒内有一次用户操作 |
| [项目列表](#wincgetprojects) | `winc/getProjects`，`winc/projectsChanged` | 前者由插件发出，为请求，后者由 Winc 发出，为通知 | `projects` 权限 |
| [窗口之间的消息](#窗口之间的消息) | `winc/postMessage`，`winc/message` | 前者由插件发出，后者由 Winc 发出，均为通知 | 无。清单中的 `main.messages` 使 Winc 为它启动进程 |
| [新建工作树](#wincworktreecreated) | `winc/worktreeCreated` | Winc 发给插件，通知 | 无。清单中的 `main.worktrees` 使 Winc 为它启动进程 |
| [文件变化](#wincwatchfiles) | `winc/watchFiles`，`winc/filesChanged` | 前者由插件发出，为请求，后者由 Winc 发出，为通知 | `file` 权限 |
| [选择与输入](#选择与输入) | `winc/showPick`，`winc/showInput`，`winc/chooseFile` | 插件发给 Winc，请求 | 最近 5 秒内有一次用户操作 |
| [图片](#图片) | `winc/putImage` | 插件发给 Winc，通知 | 无 |
| [格式化](/docs/code-plugins/formatting.md) | `winc/format` | Winc 发给插件，请求 | 清单中的 `main.formatting` |
| [编辑区按键](#winceditorkey) | `winc/editorKey` | Winc 发给插件，通知 | `keys` 权限 |
| [编辑器命令](#wincruncommand) | `winc/runCommand`，`winc/sendKeys` | 插件发给 Winc，请求 | `commands` 权限 |
| [快捷键](#wincgetkeymap) | `winc/getKeymap`，`winc/keymapChanged` | 前者由插件发出，为请求，后者由 Winc 发出，为通知 | 无 |
| [动作](/docs/code-plugins/actions.md) | `winc/action` | Winc 发给插件，通知 | 清单中的 `main:` 目标 |

各表中的「限额名」是 `winc/initialize` 的 `capabilities.limits` 中对应的字段名，协商方式见[协议](/docs/code-plugins/protocol.md)。插件应以收到的值为准，
不要把文档中的数字写死。通知的参数有误时，Winc 忽略这条消息并在插件的输出记录中写一行原因，累计过多的无效消息会使
Winc 停止进程，同样见协议页。请求的参数有误时返回 `-32602`。

## 状态栏

`winc/setStatus` 在状态栏上显示一个只有文字的项，样式与状态栏上的插件按钮相同。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `id` | 字符串 | 是 | 插件内的项标识，至多 64 个字符（限额名 `statusId`），不能为空。用同一个标识再次发送即更新这一项 |
| `text` | 字符串或 `null` | 是 | 显示的文字。`null` 移除这一项。不为 `null` 时去掉首尾空白，控制字符换成空格，不能为空。超过 48 个字符的部分截去，以省略号结尾（限额名 `statusText`） |
| `tooltip` | 字符串 | 否 | 鼠标悬停时显示的提示，至多 500 个字符（限额名 `statusTooltip`），保留换行 |
| `align` | 字符串 | 否 | `right`（默认）排在插件的状态栏按钮旁边，`left` 排在状态栏右侧一组的开头 |

- 一个插件至多同时显示 4 项（限额名 `statusItems`）。再新增一项时被拒绝，输出记录中写「已忽略 winc/setStatus：一个插件最多显示 4 个状态栏项」，更新和移除已有的项不受影响。
- 状态栏的空间不够时，放不下的项不显示。用户关闭状态栏时，所有的项都不显示。
- 用户点击一项时，Winc 向插件发出通知 `winc/statusClicked`，参数为 `{id}`。点击算作用户使用了插件，后续 5 秒内可以使用一次需要用户操作的能力，见下文的[用户操作](#用户操作)。
- 进程停止后，它的所有项随之移除。显示着状态项的进程不会因空闲而被停止。
- 项只显示文字，没有图标。

摘自官方插件 ipynb，用状态项显示当前笔记本的内核状态。

```json
{"jsonrpc":"2.0","method":"winc/setStatus","params":{"id":"kernel","text":"Python 3 · 空闲","tooltip":"内核空闲"}}
```

没有笔记本在前台时，同一个插件发送 `{"id":"kernel","text":null}` 移除这一项。

## 侧栏圆点

### `winc/setBadge`

在视图切换中插件侧栏页面的图标上显示一个圆点，与提交视图上的相同。能力修订 42 起支持。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `page` | 字符串 | 是 | 清单中以 `"where": "sidebar"` 声明的页面的标识 |
| `badge` | 布尔、整数或 `null` | 是 | `true` 或正整数时显示圆点，`null`、`false` 和 `0` 时移除 |
| `tooltip` | 字符串 | 否 | 加在图标悬停提示中的一行，至多 200 个字符（限额名 `badgeTooltip`） |

- 图标上只有圆点，数字显示在悬停提示中页面标题的后面。
- 进程停止后圆点消失。有圆点的进程不会因空闲而被停止。

```json
{"jsonrpc":"2.0","method":"winc/setBadge","params":{"page":"reviews","badge":3,"tooltip":"有 3 个评审在等待"}}
```

## 语言服务器

Winc 已经为文档运行了语言服务器时，插件可以借用它，不必自己再启动一个。这两个请求都要求插件正在跟踪该文档。

### `winc/lspServers`

列出 Winc 为文档运行的、已就绪的语言服务器，主服务器在前。

| 参数 | 类型 | 说明 |
| ---- | ---- | ---- |
| `document` | 整数 | 文档标识 |

应答为 `{servers: [{name, encoding}]}`。

| 字段 | 说明 |
| ---- | ---- |
| `name` | 服务器程序的文件名去掉扩展名。同一程序出现多次时，第二个起依次加 `#2`、`#3` |
| `encoding` | 服务器使用的位置编码，为 `utf-8`、`utf-16` 或 `utf-32` |

文档没有就绪的语言服务器时，`servers` 为空数组。

### `winc/lspRequest`

向其中一个服务器发出一个请求，并取回它的应答。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `document` | 整数 | 是 | 文档标识 |
| `revision` | 整数 | 是 | 插件所读文档的版本，须等于文档的当前版本，否则返回 `-32002` |
| `method` | 字符串 | 是 | LSP 方法名，不能为空，至多 128 字节 |
| `params` | 对象 | 否 | 方法的参数，必须是对象。其中的 `textDocument` 必须也是对象 |
| `server` | 字符串 | 否 | 服务器名称，取自 `winc/lspServers`。默认为主服务器 |

应答为 `{result, server, encoding}`，`result` 是服务器的 `result` 原文，`server` 是实际接收请求的服务器名称，`encoding` 是它的位置编码。

- Winc 把 `params.textDocument.uri` 改写为服务器识别该文档所用的地址。方法以 `textDocument/` 开头，或 `params` 已有 `textDocument` 时才写入，缺少该字段时补上，
  其余字段原样转发。`params` 中的位置按服务器的 `encoding` 解释。
- **不接受的方法。** `initialize`、`initialized`、`shutdown`、`exit`，以 `$/` 开头的方法，最后一段以 `did` 或 `willSave` 开头的方法（即文档的打开、修改、保存、关闭等同步通知）。
  这些由 Winc 负责。文档的修改会在请求之前自动同步给服务器。
- **`workspace/executeCommand` 与 `winc/applyEdit` 使用同一个用户操作的许可。** 最近 30 秒内用户使用过插件，且该文档当时是活动文档或属于插件的文件页面。许可不被消耗。
  没有许可时返回 `-32004`。
- 服务器返回错误时，应答带着服务器自己的错误码和消息。

| 错误码 | 情形 |
| ------ | ---- |
| `-32602` | 参数有误，方法由 Winc 负责或超过长度，或文档没有叫这个名字的服务器（没有指定名称时是没有任何服务器）。说明为「文档没有这个名称的已关联语言服务器」 |
| `-32002` | 插件没有跟踪该文档，文档已关闭，或 `revision` 不是当前版本 |
| `-32004` | `workspace/executeCommand` 没有用户操作的许可 |
| `-32005` | 已有 8 个请求在进行（限额名 `lspRequests`） |
| `-32001` | 服务器的结果超过 4 MiB（限额名 `lspResultBytes`），说明为「语言服务器返回的结果超过 4 MiB」 |
| `-32007` | 请求超过 30 秒（限额名 `lspRequestMs`，毫秒），说明为「语言服务器未在时限内应答」。服务器已停止或无法接收时说明为「语言服务器已停止或无法接收该请求」 |
| `-32800` | 插件用 `$/cancelRequest` 取消了这个请求 |

插件停止时，它尚未应答的请求全部被取消。

```text
插件 → Winc  {"jsonrpc":"2.0","id":7,"method":"winc/lspRequest","params":{"document":3,"revision":18,"method":"textDocument/documentSymbol","params":{"textDocument":{}}}}
Winc → 插件  {"jsonrpc":"2.0","id":7,"result":{"result":[],"server":"rust-analyzer","encoding":"utf-16"}}
```

## 运行程序

`winc/run` 请 Winc 运行一个程序，等它结束后返回输出。程序不经 shell 启动，在工作区所在的主机上运行，因此工作区在 SSH 主机上时，
它运行在那台主机上。它是插件在远程主机上运行程序的途径，也受用户批准的 `process` 权限约束。插件进程自己在本机启动程序不经过这个请求，
例如官方插件 ipynb 的内核总在运行 Winc 的电脑上运行。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `argv` | 字符串数组 | 是 | 程序和它的参数，1 至 1024 项（限额名 `argv`），第一项不能为空。各项都是原文，不展开变量，不经 shell |
| `cwd` | 对象 | 否 | 工作目录，`{path}` 或 `{remote: {host, path}}`，写法同文件位置。默认为工作区目录，没有打开目录时为本机的用户主目录 |
| `stdin` | 字符串 | 否 | 写入标准输入的文字，至多 512 KiB（限额名 `stdin`） |
| `timeout` | 数 | 否 | 时限，单位为秒，大于 0 且不超过 600（限额名 `runSeconds`）。默认为 60（限额名 `defaultRunSeconds`） |

没有 `env` 参数，程序使用 Winc 在该主机上的环境。

应答如下。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `code` | 整数或 `null` | 退出码。程序被信号或超时结束时为 `null` |
| `stdout` | 字符串 | 标准输出的前 4 MiB（限额名 `output`），不是 UTF-8 的字节换成替换字符 |
| `stderr` | 字符串 | 标准错误的前 4 MiB，规则同上 |
| `stdoutTruncated` | 布尔 | 标准输出还有内容被丢弃时为 `true` |
| `stderrTruncated` | 布尔 | 标准错误还有内容被丢弃时为 `true` |
| `timedOut` | 布尔 | 因超时被结束时为 `true` |

### 权限与位置

- **请求按用户已批准的权限核对。** `"process"` 覆盖任何程序，`{ "kind": "process", "command": "<程序名>" }` 覆盖同名程序，带 `args` 的写法要求 `argv` 的参数以所列各项开头。
  规则与声明式插件的权限相同，见[代码插件的权限](/docs/code-plugins/permissions.md)和[权限](/docs/manifest/permissions.md)。
  不被覆盖时返回 `-32010`，说明为「插件没有执行此请求的权限。」
- 含有 `${plugin:dir}` 的启动方式权限不能授权 `winc/run`。这类权限只用于启动插件自己的进程，`argv` 是原文，不会代入变量。
- 本机的程序按有效的 `PATH` 查找。Windows 上没有扩展名或后缀只含数字的程序名按 `<程序名>.exe` 查找，与权限比较的规则一致。
- `cwd` 与工作区在不同的机器上时，程序在 `cwd` 所在的机器上运行。远程位置必须在本窗口工作区所在且已连接的 SSH 主机上，否则返回 `-32006`。
  工作区或连接在请求之后发生变化，也返回 `-32006`，说明为「工作区或 SSH 连接已更改，请求已取消。」
- 时限从 Winc 收到请求时开始计算，包含排队、查找程序和处理输出的时间。

### 并发与取消

- 一个插件同时进行的 `winc/run` 至多 8 个（限额名 `runJobs`），文件请求另计。超出时返回 `-32005`，说明为「插件已有 8 个同类请求在进行」。
  每个请求还预留约 8 MiB 的应答空间，所有请求共用 32 MiB（限额名 `replyBytes`），因此同时进行的 `winc/run` 实际上可能少于 8 个，
  这时返回 `-32005`，说明为「等待发送的应答过多，请稍后重试。」，稍后重试即可。
- 插件发出 `$/cancelRequest {id}` 取消自己的 `winc/run`，Winc 结束程序并以 `-32800` 应答，说明为「请求已取消」。取消是建议性的，迟到或未知的取消无效。
- 插件进程停止时，它运行的所有程序被结束，应答被丢弃。

### 错误

| 错误码 | 情形 |
| ------ | ---- |
| `-32602` | `argv`、`cwd`、`stdin` 或 `timeout` 有误 |
| `-32010` | 权限不覆盖 `argv` |
| `-32006` | `cwd` 不在本机，也不在工作区所在的已连接主机上，或工作区、连接已变化 |
| `-32007` | 程序无法启动，说明为「无法运行 <程序>：<原因>」 |
| `-32005` | 已达并发上限 |
| `-32800` | 已被取消 |

SSH 主机上的程序超时或连接中断时，Winc 无法确认程序是否已经运行，应答是错误而不是 `timedOut: true`，错误码为 `-32007`（超时）或 `-32006`（连接中断），说明为
「无法确认 SSH 命令是否已执行。请先检查执行结果再重试。」

```text
插件 → Winc  {"jsonrpc":"2.0","id":12,"method":"winc/run","params":{"argv":["git","rev-parse","--short","HEAD"],"timeout":10}}
Winc → 插件  {"jsonrpc":"2.0","id":12,"result":{"code":0,"stdout":"3f2a9c1\n","stderr":"","stdoutTruncated":false,"stderrTruncated":false,"timedOut":false}}
```

这个例子需要清单声明 `{ "kind": "process", "command": "git" }` 或 `"process"`。

## 终端

插件可以在终端面板的一个标签中运行程序，用户能看到它的输出，也能向它输入。能力修订 39 起支持，终端模块须已打开。

### `winc/openTerminal`

在新的终端标签中运行一个程序，应答 `{id}`。程序不经 shell 启动。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `argv` | 字符串数组 | 是 | 程序和参数，规则与 [`winc/run`](#运行程序) 相同 |
| `cwd` | 对象 | 否 | 工作目录 `{path}`，本机上的绝对路径，不接受 SSH 主机上的文件夹。省略时用窗口中打开的文件夹，它须在本机上。能力修订 45 之前必须给出 |
| `env` | 对象 | 否 | 环境变量，值为字符串，至多 128 项（限额名 `terminalEnv`）。不能设置 `PATH` 和 `HOME`。会改变程序查找或程序所加载代码的变量，例如 `NODE_OPTIONS` 和以 `LD_` 开头的名称，需要不限程序的进程权限 |
| `title` | 字符串 | 否 | 标签的名称，默认为命令行 |
| `show` | 布尔 | 否 | `true`（默认）时显示终端面板，切换到新标签并交给它焦点。`false` 时标签开在当前标签后面，面板和焦点保持原样 |
| `save` | 字符串 | 否 | 程序启动前保存什么。`none`（默认）不保存，`file` 保存当前文档，`all` 保存所有有未保存修改的文档。能力修订 45 起支持 |

- `show` 为 `true`，以及 `save` 为 `file` 或 `all` 时，需要最近 5 秒内有一次用户操作，两者合用一次操作。
- `save` 只保存对应文件在插件权限范围内的文档，其他文档保持未保存，不影响程序启动。有文档无法保存时不打开终端，请求应答错误。
- 标识在每个进程中从 1 起计数，不会重复使用。插件只能使用自己的进程打开的终端。
- 一个插件至多持有 32 个终端，含已结束的（限额名 `terminals`）。不再需要的终端应当释放。
- 插件进程停止时，Winc 结束仍在运行的程序，标签保持打开。有终端在运行的进程不会因空闲而被请求退出。

### 读取、等待与结束

| 请求 | 应答 | 说明 |
| ---- | ---- | ---- |
| `winc/terminalOutput {id, limit}` | `{output, truncated, exitStatus}` | 整个终端的文字，含回滚部分，转义序列已生效。从末尾起至多保留 `limit` 字节，默认值和最大值都是 1 MiB（限额名 `terminalOutput`）。丢弃了较早的文字时 `truncated` 为 `true`。`exitStatus` 是 `{code, signal}`，程序结束后才有 |
| `winc/waitTerminal {id}` | `{code, signal}` | 程序结束时应答，已经结束时立即应答 |
| `winc/killTerminal {id}` | `{}` | 结束程序，不等待它退出。标签保持打开 |
| `winc/showTerminal {id}` | `{}` | 显示这个终端，切换到它的标签并交给它焦点。需要最近 5 秒内有一次用户操作。能力修订 42 起支持 |
| `winc/closeTerminal {id}` | `{}` | 结束仍在运行的程序，关闭标签，不再保留这个标识。能力修订 42 起支持 |
| `winc/releaseTerminal {id}` | `{}` | 结束仍在运行的程序，不再保留这个标识。标签为用户保持打开 |

等待中的 `winc/waitTerminal` 和 `winc/terminalOutput` 可以用 `$/cancelRequest` 取消。

### `winc/terminalExited`

终端中的程序结束时，Winc 发送一次 `{id, code, signal}`。`code` 是退出码，程序被信号结束时为 128 加信号编号。`signal` 是信号的名称，例如 `SIGTERM`，否则为 `null`，在 Windows 上总是 `null`。用户关闭标签时没有 `code`，`signal` 为 `null`。

### 终端的错误

| 错误码 | 情形 |
| ------ | ---- |
| `-32005` | 插件已持有 32 个终端，或同时进行的 `winc/terminalOutput` 过多 |
| `-32006` | `cwd` 不是本机上的绝对路径 |
| `-32602` | 参数有误，或 `cwd` 是 `remote` 位置 |
| `-32007` | `cwd` 不是文件夹，省略了 `cwd` 而窗口没有打开本机上的文件夹，有文档无法保存，终端无法启动，或终端已被用户关闭，或请求等待期间终端被释放 |
| `-32009` | `winc/showTerminal`，或者要显示终端或保存文档的 `winc/openTerminal`，之前的 5 秒内没有用户操作，或这次机会已用过 |
| `-32010` | 权限没有覆盖 `argv`，或标识未知、已释放、属于其他插件 |

```text
插件 → Winc  {"jsonrpc":"2.0","id":21,"method":"winc/openTerminal","params":{"argv":["cargo","test"],"title":"测试","save":"all"}}
Winc → 插件  {"jsonrpc":"2.0","id":21,"result":{"id":1}}
Winc → 插件  {"jsonrpc":"2.0","method":"winc/terminalExited","params":{"id":1,"code":0,"signal":null}}
```

## 文件夹与工作树

能力修订 41 起支持。

### `winc/openFolder`

在本窗口或新窗口中打开一个文件夹。应答为 `null`，在文件夹打开之前发出。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `path` | 字符串 | 二选一 | 本机上的绝对路径 |
| `remote` | 对象 | 二选一 | 当前文件夹所在 SSH 主机上的文件夹 `{host, path}`，或任意主机上列表中的项目 |
| `newWindow` | 布尔 | 否 | 为 `true` 时在新窗口中打开，默认 `false` |

- 已有窗口打开着这个文件夹时，改为把那个窗口切到前面。
- 能力修订 43 起，有 `projects` 权限的插件不需要 `file` 权限就能打开 [winc/getProjects](#wincgetprojects) 列出的项目，`path` 或 `remote` 照列表中的填写。这样的项目可以是项目文件，需要时 Winc 会连接它所在的主机。
- 在本窗口打开时，Winc 照常询问未保存的修改和运行中的终端，用户可以取消。
- 在本窗口打开会关闭当前文件夹的标签和终端，并在 Winc 读取新文件夹的插件设置期间停止插件进程。进程仍有打开的页面时，Winc 随即重新启动它，否则等下次需要时再启动。进程需要保留的内容应在发出请求之前保存。

| 错误码 | 情形 |
| ------ | ---- |
| `-32010` | 插件没有 `all` 范围的 `file` 权限，该位置也不是凭 `projects` 权限可以打开的项目 |
| `-32006` | 主机不可用 |
| `-32007` | 该位置不是文件夹 |
| `-32009` | 用户最近 5 秒内没有使用插件，或这次机会已用过 |

```json
{"jsonrpc":"2.0","id":30,"method":"winc/openFolder","params":{"path":"/work-feature","newWindow":true}}
```

### `winc/getProjects`

返回用户最近的项目，之后是有窗口打开着而不在最近列表中的项目。需要 `projects` 权限。能力修订 43 起支持。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `watch` | 布尔 | 否 | `true` 开启 `winc/projectsChanged`，`false` 关闭，省略时不改变 |

应答为 `{projects}`，是由以下对象组成的数组。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `path` | 字符串或 null | 本机上的文件夹或项目文件，远程项目为 `null` |
| `remote` | 对象或 null | 远程项目 `{host, path}`，本机项目为 `null` |
| `name` | 字符串 | Winc 显示的项目名称 |
| `pinned` | 布尔 | 用户是否在最近列表中固定了它 |
| `openedAt` | 数字或 null | 最近一次打开的时间，以毫秒为单位的 Unix 时间，没有记录时为 `null` |
| `window` | 整数或 null | 打开着它的窗口的编号，没有窗口打开时为 `null` |

开启 `watch` 后，列表变化时 Winc 发出 `winc/projectsChanged`，带形式相同的完整列表，至多每 250 毫秒比较一次。开启了通知的进程不会因为空闲而停止。

要切换到某个项目，在用户操作插件之后把它的 `path` 或 `remote` 交给 [winc/openFolder](#wincopenfolder)。

```text
插件 → Winc  {"jsonrpc":"2.0","id":32,"method":"winc/getProjects","params":{"watch":true}}
Winc → 插件  {"jsonrpc":"2.0","id":32,"result":{"projects":[{"path":"/work/shop","remote":null,"name":"shop","pinned":true,"openedAt":1797900000000,"window":0},{"path":null,"remote":{"host":"build","path":"/srv/api"},"name":"api","pinned":false,"openedAt":null,"window":null}]}}
```

| 错误码 | 情形 |
| ------ | ---- |
| `-32010` | 插件没有 `projects` 权限 |

### `winc/worktreeCreated`

Winc 新建 Git 工作树，并把设置 `git.worktreeCopy` 匹配的文件复制进去之后，通知新建它的窗口中的插件进程。插件可以借此安装依赖或准备新文件夹。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `worktree` | 对象 | 新文件夹 `{path, remote}` |
| `repository` | 对象 | 新建时所在仓库的根目录 `{path, remote}` |
| `branch` | 字符串或 null | 分支，分离状态的工作树为 `null` |

- 窗口切换到新工作树时，等那个文件夹的插件设置读好以后才发送。用户取消切换时仍然发送。
- 在 Winc 之外新建的工作树不发送。
- 没有运行的进程只有在清单把 `main.worktrees` 设为 `true` 时才会收到，此时 Winc 启动进程。

```json
{"jsonrpc":"2.0","method":"winc/worktreeCreated","params":{"worktree":{"path":"/work-feature","remote":null},"repository":{"path":"/work","remote":null},"branch":"feature"}}
```

### `winc/watchFiles`

请 Winc 在打开的文件夹或[窗口中附加的文件夹](/docs/code-plugins/protocol.md#wincfolderschanged)里有文件变化时发出通知，本机和 SSH 主机上的文件夹都可以。应答为 `{}`。能力修订 42 起支持。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `patterns` | 字符串数组或 `null` | 是 | 1 到 64 个 glob，每个至多 256 字节（限额名 `filePatterns` 和 `filePatternBytes`）。新的列表替换此前的，`null` 停止通知 |

模式与文件在文件夹中的相对路径比较。不含斜杠的模式匹配任意深度，例如 `*.rs`，含斜杠的模式从文件夹开始匹配，例如 `docs/*.md`。`{a,b}` 列出几种可能。匹配到文件夹的模式也匹配其中的全部内容。

此后 Winc 发送 `winc/filesChanged`。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `files` | 数组 | 变化的位置，每项为 `{path, remote}`，也包括被删除的文件和文件夹 |
| `rescan` | 布尔 | 为 `true` 时 `files` 为空，因为匹配的位置超过 1000 个（限额名 `changedFiles`）或 Winc 遗漏了变化，插件应重新读取文件 |

- 请求需要 `file` 权限，没有时返回 `-32010`。工作区范围的权限只包括打开的文件夹，不包括附加的文件夹。
- 通知不说明文件发生了什么，需要读取文件才能知道。
- 正在监视文件的进程不会因空闲而被停止。

```text
插件 → Winc  {"jsonrpc":"2.0","id":31,"method":"winc/watchFiles","params":{"patterns":["*.{yml,yaml}","ci/**"]}}
Winc → 插件  {"jsonrpc":"2.0","id":31,"result":{}}
Winc → 插件  {"jsonrpc":"2.0","method":"winc/filesChanged","params":{"files":[{"path":"/work/ci/build.sh","remote":null}],"rescan":false}}
```

## 窗口之间的消息

每个窗口各自运行插件的一个进程。这些进程可以用 `winc/postMessage` 互相告知情况，例如在一处显示所有打开的项目的运行状态。能力修订 43 起支持。

### `winc/postMessage`

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `window` | 整数或 null | 否 | 接收消息的窗口的编号，省略时其他所有窗口都会收到 |
| `message` | 任意 JSON 值 | 是 | 消息内容，Winc 原样转交 |

### `winc/message`

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `window` | 整数或 null | 发出消息的窗口的编号，可以用它回复 |
| `message` | 任意 JSON 值 | 消息内容 |

- 进程从 [winc/initialize](/docs/code-plugins/protocol.md#wincinitialize) 的 `window` 得知自己所在窗口的编号。编号在 Winc 运行期间不会重复使用，Winc 退出后不再有意义。
- 只有同一个插件会收到消息，发出消息的窗口自己收不到。
- 没有运行的进程只有在清单把 `main.messages` 设为 `true` 时才会收到，此时 Winc 启动进程。这样一来，向所有窗口发一条消息就会让每个窗口都运行一个进程，因此只在没有使用插件的窗口也必须回应时才设置它。
- 消息不保证送达。等待接收方处理的消息过多时，Winc 丢弃新的消息，并写入输出记录。应发送当前的状态而不是每一步变化，接收方需要时可以再次询问。

```text
插件 → Winc  {"jsonrpc":"2.0","method":"winc/postMessage","params":{"message":{"state":"running"}}}
Winc → 插件  {"jsonrpc":"2.0","method":"winc/message","params":{"window":0,"message":{"state":"running"}}}
```

## 问题

`winc/setDiagnostics` 报告文件中的问题。Winc 在编辑器、文件树和问题列表中显示它们，与从插件命令的输出中找到的问题相同。能力修订 42 起支持。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `files` | 数组 | 是 | 至多 100 个文件（限额名 `diagnosticFiles`） |
| `replace` | 布尔 | 否 | 为 `true` 时先清除插件此前报告的全部问题，默认 `false` |

| 文件的字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `path` | 字符串 | 二选一 | 本机上的绝对路径 |
| `remote` | 对象 | 二选一 | 工作区所在的已连接的 SSH 主机上的文件 `{host, path}` |
| `revision` | 整数 | 否 | 问题所依据的文档版本。文件已打开而版本不同时，略过这个文件 |
| `items` | 数组 | 是 | 问题列表，替换插件此前为这个文件报告的问题。空数组清除它们 |

| 问题的字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `start` | 对象 | 是 | `{line, column}`，都从 1 起，列按字符计 |
| `end` | 对象 | 否 | 结束位置，写法与 `start` 相同，不早于 `start`，默认与 `start` 相同 |
| `severity` | 字符串 | 否 | `error`（默认）、`warning`、`info` 或 `hint` |
| `message` | 字符串 | 是 | 说明，不能为空，至多 2000 个字符 |
| `code` | 字符串 | 否 | 与说明一起显示的代号 |
| `unnecessary` | 布尔 | 否 | 为 `true` 时把这个范围作为未使用的代码淡显 |
| `deprecated` | 布尔 | 否 | 为 `true` 时给这个范围加删除线 |

- 一个插件至多保留 10000 个问题（限额名 `diagnostics`）。会超出的文件被略过，并写入输出记录。
- 无法到达的文件被略过，并写入输出记录。不支持未命名的文档。
- 进程停止或窗口打开另一个文件夹后，问题随之清除。报告了问题的进程不会因空闲而被停止。

```json
{"jsonrpc":"2.0","method":"winc/setDiagnostics","params":{"files":[{"path":"/work/app.py","revision":18,"items":[{"start":{"line":7,"column":9},"end":{"line":7,"column":15},"severity":"warning","message":"没有使用返回值","code":"W042"}]}]}}
```

## 机密设置

`winc/getSecret {key}` 读取同一插件声明的类型为 `secret` 的设置，见[设置](/docs/contributions/settings.md#机密设置)。应答为 `{value}`，值是字符串，用户没有设置时为 `null`。能力修订 42 起支持。

- 值从操作系统的凭据存储中读取，不写入输出记录。插件也不要自己把它写进去。
- 机密设置变化时 Winc 不发送通知，需要时再读取。

| 错误码 | 情形 |
| ------ | ---- |
| `-32005` | 已有 8 个请求在等待（限额名 `secretReads`） |
| `-32007` | 凭据存储不可用 |
| `-32010` | 清单没有声明这个标识的 `secret` 设置 |

## 选择与输入

三个请求都请用户当场回答，等用户回答后才应答。

### 需要的用户操作

`winc/showPick`、`winc/showInput` 与 `winc/chooseFile` 各消耗一次用户操作，即请求到达前 5 秒内（限额名 `interactionSeconds`）用户点击过插件的页面、运行过它的动作、打开过它的页面、点击过它的状态栏项，
或在 Winc 的列表或输入框中确认过。一次操作只能用一次。没有这样的操作，或 Winc 正在显示别的输入框、列表、提示框或文件名输入时，请求返回 `-32008`，不会抢走焦点。
没有用户操作时的说明为「winc/showPick 只在点击插件、运行动作或打开其页面之后的 5 秒内有效，且只能用一次」（方法名按实际请求），
Winc 正在显示别的内容时的说明为「Winc 正在显示别的列表或对话框」。

一个插件同时至多有一个这样的请求在等待用户（限额名 `prompts`）。已有一个在等待时，新请求同样返回 `-32008`，说明为「插件已有一个选择或输入在等待用户」。

用户确认选择或提交输入算作使用了插件，之后 5 秒内又可以用一次。

### `winc/showPick`

在 Winc 的快速打开面板中列出一组选项，用户可以输入文字筛选。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `title` | 字符串 | 是 | 标题，至多 100 个字符（限额名 `promptTitle`）。面板右端显示「标题 · 插件名称」，标题为空时只显示插件名称 |
| `items` | 数组 | 是 | 选项，1 至 1000 项（限额名 `pickItems`） |
| `placeholder` | 字符串 | 否 | 筛选框的提示，至多 200 个字符。默认为「输入文字筛选」 |
| `selected` | 整数 | 否 | 起初选中的项的下标，须小于项数。默认为 0 |

每个选项的字段如下。

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `label` | 字符串 | 是 | 选项名称，不能只有空白，至多 200 个字符（限额名 `promptLabel`），控制字符换成空格 |
| `detail` | 字符串 | 否 | 选项的说明，至多 200 个字符 |

筛选同时匹配 `label` 和 `detail`。没有相符的选项时列表显示「没有相符的项」。

应答为 `{index}`，`index` 是所选选项在 `items` 中的下标，不受筛选后的顺序影响。用户关闭列表时为 `{index: null}`。

### `winc/showInput`

显示一个只有一个文本框的对话框。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `title` | 字符串 | 是 | 对话框标题，至多 100 个字符 |
| `value` | 字符串 | 否 | 文本框的初始文字，至多 10000 个字符（限额名 `fieldText`） |
| `placeholder` | 字符串 | 否 | 文本框的提示，至多 200 个字符 |
| `password` | 布尔 | 否 | 为 `true` 时遮盖输入的文字，文本框的标签显示「密码」，否则显示「值」。默认为 `false` |

应答为 `{value}`，`value` 是提交的文字。用户取消时为 `{value: null}`。

### `winc/chooseFile`

打开系统的选择文件对话框，让用户选择已有的文件。输入框有焦点时不妨碍这个请求。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `title` | 字符串 | 否 | 对话框标题，至多 100 个字符 |
| `extensions` | 字符串数组 | 否 | 限制可选的文件，至多 16 项（限额名 `chooseExtensions`），每项是不带点的扩展名，1 至 16 个字母、数字、`_`、`+` 或 `-`，比较时按小写处理 |
| `multiple` | 布尔 | 否 | 为 `true` 时可以选多个文件。默认为 `false` |

应答为 `{paths}`，`paths` 是按选择顺序排列的绝对路径。用户取消，或 Winc 无法显示对话框时为 `{paths: []}`，无法显示时另有提示。不能选择目录。参数有误时返回 `-32602`。

选中的文件至多 32 个（限额名 `dropFiles`），只保留本机的普通文件。它们由用户授权，插件可以用 `winc/readFile` 读取恰好这些路径，不需要 `file` 权限，授权的范围和期限见[读写文件](/docs/code-plugins/files.md#用户交给插件的文件)。
完成选择算作使用了插件。进程停止时，对话框的结果被丢弃。

```text
插件 → Winc  {"jsonrpc":"2.0","id":12,"method":"winc/chooseFile","params":{"title":"选择图片","extensions":["png","jpg"],"multiple":true}}
Winc → 插件  {"jsonrpc":"2.0","id":12,"result":{"paths":["/Users/me/Pictures/a.png"]}}
```

### 取消与停止

插件用 `$/cancelRequest {id}` 取消这些请求时，列表或对话框随之关闭，请求得到 `-32800`。进程停止时，列表或对话框关闭，不再应答。

摘自官方插件 ipynb，让用户选择笔记本的内核。

```text
插件 → Winc  {"jsonrpc":"2.0","id":9,"method":"winc/showPick","params":{"title":"选择内核","items":[{"label":"Python 3","detail":"python3"},{"label":"Julia 1.10","detail":"julia-1.10"}],"selected":0}}
Winc → 插件  {"jsonrpc":"2.0","id":9,"result":{"index":1}}
```

## 图片

`winc/putImage` 把一张图片预先放进进程的图片库，之后页面中的节点按键引用它。同一张图片被多处引用或需要反复更新时，
这比在每次 `winc/render` 中内嵌图片更省消息体积，换图时也不必重发页面。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `key` | 字符串 | 是 | 图片的键，由插件自己命名。不能为空，至多 128 个字符（限额名 `imageKey`），不含控制字符 |
| `mime` | 字符串 | 放入时必需 | `image/png`、`image/jpeg`、`image/gif`、`image/webp` 或 `image/svg+xml` |
| `data` | 字符串或 `null` | 是 | 图片内容，标准 base64（带 `=` 补齐）。`null` 删除这个键的图片 |

- 同名的键被替换，引用它的页面随之更新。
- 解码后的字节数不能为 0，位图不超过 3000000 字节（限额名 `image`），SVG 不超过 2 MiB（限额名 `svg`）。超出时输出记录中写
  「图片大小为 N 字节，超过 M 字节的上限」。整条消息不超过 4 MiB（`winc/putImage` 与 `winc/render`、`winc/update` 同属允许较大消息的方法）。
- 每个进程的图片库最多 4096 项（限额名 `imageEntries`），总量与已打开页面中内嵌的图片共用 64 MiB（限额名 `images`）。放不下时，Winc 按放入的先后清除没有被页面引用的图片，
  清除之后仍放不下才拒绝，图片库不变，输出记录中写「清除未引用的图片后仍无法在 64 MiB 的限额内存放图片「键」」。因此插件应在不再需要某张图片时发送 `data: null` 释放它。
- 图片库属于进程，进程停止后清空，窗口关闭或停用插件时一并释放。脱离进程的页面保留它仍在引用的图片。

引用图片的方式如下。

| 位置 | 写法 |
| ---- | ---- |
| `image` 节点 | `key` 字段，不写 `mime` 和 `data` |
| `svg` 节点 | `key` 字段，所指的图片必须是 `image/svg+xml`，否则不显示。也可以用 `source` 直接给出 SVG 文本 |
| 容器的 `backdrop` | 同 `svg` 节点 |
| Markdown | 图片地址写成 `winc-image:<键>` |

位图的像素数、显示尺寸和点击区域等限制按节点计算，见[页面节点](/docs/code-plugins/nodes.md)。键指向的图片不存在时节点不显示图片。

摘自官方插件 ipynb，放入图片并在之后释放。

```json
{"jsonrpc":"2.0","method":"winc/putImage","params":{"key":"3f9a0c","mime":"image/png","data":"iVBORw0KGgo..."}}
{"jsonrpc":"2.0","method":"winc/putImage","params":{"key":"3f9a0c","data":null}}
```

## 编辑区按键与命令

插件可以读取用户在文本编辑区中键入的按键，执行编辑器命令，经 Vim 模式向文本编辑区输入按键，并读取快捷键。读取按键需要
`keys` 权限，执行命令和输入按键需要 `commands` 权限，见[代码插件的权限](/docs/code-plugins/permissions.md)。有这项权限的插件还可以设置文档的选区，见 [`winc/setSelection`](/docs/code-plugins/documents.md#wincsetselection)。读取快捷键不需要权限。
当前文档的 Vim 状态见 [`winc/modeChanged`](/docs/code-plugins/documents.md#wincmodechanged)。

### `winc/editorKey`

Winc 在文本编辑区中每按下一个键时，向授予了 `keys` 的插件的运行中进程发送这条通知。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `document` | 整数 | 持有键盘焦点的文本文档的标识 |
| `key` | 字符串 | 键入的键。产生文字的键为该文字，例如 `a`、`A` 或 `!`。其他键为键名，例如 `Enter`、`Tab`、`Escape`、`Backspace`、`ArrowLeft` 或 `F5`。死键为 `Dead`，Winc 无法识别的键为 `Unidentified` |
| `code` | 字符串 | 物理按键，与键盘布局无关，例如 `KeyA`、`Digit1`、`Enter` 或 `ArrowLeft`，或 `Unidentified` |
| `modifiers` | 字符串数组 | 按住的修饰键，按 `ctrl`、`alt`、`shift`、`meta` 的顺序。`meta` 在 macOS 上是 Cmd，在其他系统上是 Windows 键或 Super 键 |

- 只在键盘焦点位于编辑区中的文本文档时发送。预览持有焦点时、输入法正在组字时不发送，单独按下修饰键也不发送。
- 先被对话框、菜单、设置页或打开着的补全或建议列表处理的键不发送。
- 通知只报告按键。Winc 之后照常经 Vim 模式、快捷键或输入处理这个键，插件不能阻止。
- 仍在启动中的进程收不到它，按键也不会启动进程。

```json
{"jsonrpc":"2.0","method":"winc/editorKey","params":{"document":4,"key":"j","code":"KeyJ","modifiers":[]}}
```

### `winc/runCommand`

执行一个内置的编辑器命令，与在命令面板中选择它相同。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `command` | 字符串 | 是 | 内置命令标识，例如 `toggleComment` 或 `toggleWordWrap`，见[标识一览](/docs/reference/identifiers.md#常用内置命令标识)。不能为空 |

应答为 `{ran}`。Winc 执行了命令时 `ran` 为 `true`，命令此时不可用时为 `false`。

只能执行命令面板中列出的命令，以下命令被拒绝。

| 类别 | 命令标识 |
| ---- | ---- |
| 退出与窗口 | `quit`、`restart`、`closeWindow` |
| 插件与设置文件 | `newPlugin`、`newCodePlugin`、`importSettings` |
| 终端 | `enableTerminal`、`installShellCommand`、`uninstallShellCommand`、`openInTerminal`、`toggleTerminal`、`toggleTerminalPanel`、`toggleOtherTerminalPanel`、`newTerminal`、`newEditorTerminal`、`splitTerminal`、`sendToTerminal` |
| 运行 | `runConfiguration`、`runCurrentFile`、`sendHttpRequest` |
| Git | `gitFetch`、`gitPull`、`gitPullRebase`、`gitPush`、`gitSync`、`gitInit` |

未知的标识、命令面板中没有列出的命令和被拒绝的命令返回 `-32602`，说明为「winc/runCommand 不能执行 <command>。只能执行命令面板中列出、且不退出、不关闭窗口、不改动插件或设置文件、不启动程序的编辑器命令」。

```text
插件 → Winc  {"jsonrpc":"2.0","id":5,"method":"winc/runCommand","params":{"command":"toggleWordWrap"}}
Winc → 插件  {"jsonrpc":"2.0","id":5,"result":{"ran":true}}
```

### `winc/sendKeys`

经 Vim 模式向当前的文本编辑区输入按键。

| 参数 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `keys` | 字符串 | 是 | Vim 按键写法的按键，1 到 256 字节（限额名 `sendKeysBytes`）。可见字符代表它自己。其他键和带修饰键的键写成尖括号中的名称，例如 `<Esc>`、`<CR>`、`<C-d>` 或 `<S-Left>`。`<lt>` 是 `<`，`<Space>` 是空格 |

应答为 `null`。

- 当前标签须是文本文档，且 Vim 模式已开启并适用于它，否则返回 `-32014`，说明为「winc/sendKeys 要求当前标签是开启了 Vim 模式的文本编辑区」。
- 键盘焦点移到文本编辑区，Winc 按顺序处理这些按键，如同用户在 Vim 模式下键入。
- 最后一个键之后仍未完成的按键，即未完成的命令或等待更多按键的映射，被丢弃。一次请求不能留下半个命令给用户的下一个键。
- 作用于当前文档之外的 Vim 命令被跳过，即写入指定路径（`:w <文件>`）、打开指定路径（`:e <文件>`、`:tabnew <文件>`）、
  打开光标处的路径（`gf`）、关闭窗口（`:qa`、`:wqa`），以及执行 `winc/runCommand` 会拒绝的命令的映射。其余按键照常生效，应答仍为 `null`。

```text
插件 → Winc  {"jsonrpc":"2.0","id":6,"method":"winc/sendKeys","params":{"keys":"dd"}}
Winc → 插件  {"jsonrpc":"2.0","id":6,"result":null}
```

### `winc/getKeymap`

读取内置命令的快捷键和用户的 Vim 映射，没有参数。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `platform` | 字符串 | 按键所对应的系统，取 `macos`、`windows`、`linux` 之一 |
| `bindings` | 数组 | 当前快捷键方案下内置命令的快捷键，含用户的改动，见下表 |
| `vim` | 对象或 `null` | Vim 模式关闭时为 `null`，否则为 `{leader, mappings}` |

`bindings` 的每一项如下。

| 字段 | 类型 | 说明 |
| ---- | ---- | ---- |
| `command` | 字符串 | 命令标识，与 `winc/runCommand` 中的相同 |
| `title` | 字符串 | 命令面板中显示的命令名称，使用界面语言 |
| `keys` | 字符串 | 按键，写法与快捷键相同，例如 `shift+cmd+p`，修饰键按 `ctrl`、`shift`、`alt`、`cmd` 的顺序。两段组合键的两段以空格分隔，例如 `ctrl+k ctrl+s`。Cmd 键在 macOS 上写作 `cmd`，在其他系统上写作 `meta` |
| `when` | 字符串或 `null` | 绑定生效的位置。`null` 表示所有位置，否则取 `editor`、`markdown`、`editorOrFind`、`replaceInput`、`panel`、`tree`、`changes`、`keysPage`、`notEditor`、`terminal` 之一 |

`vim` 中的 `leader` 是 Vim 按键写法的 leader 键（默认为 `\`），`mappings` 的每一项为 `{mode, keys, to}`，其中 `mode` 取 `normal`、`visual`、`insert`、`operator` 之一，`keys` 和 `to` 的写法与用户的 Vim 映射相同。

```text
插件 → Winc  {"jsonrpc":"2.0","id":7,"method":"winc/getKeymap","params":{}}
Winc → 插件  {"jsonrpc":"2.0","id":7,"result":{"platform":"macos","bindings":[{"command":"toggleComment","title":"切换行注释","keys":"cmd+/","when":"editor"}],"vim":null}}
```

### `winc/keymapChanged`

快捷键改变后，以及 Vim 模式开启或关闭、leader 键或映射改变后，Winc 向启动中和运行中的进程发送这条通知，`params` 为 `{}`。
通知不带快捷键，须再用 `winc/getKeymap` 读取。

## 用户操作

下列能力只在用户刚刚使用过插件之后有效，Winc 用这一限制防止进程在后台自行打开页面、弹出提示或修改文件。「使用」指点击插件页面中的控件和链接，
运行插件的动作，打开插件的页面，点击插件的状态栏项或行标注，以及在插件请求的列表或输入框中确认。

| 能力 | 时限 | 说明 |
| ---- | ---- | ---- |
| `winc/showPick`、`winc/showInput` | 5 秒 | 消耗一次，没有时返回 `-32008` |
| `winc/openUrl`、`winc/openFile` | 5 秒 | 消耗一次，没有时被忽略并写入输出记录，见[协议](/docs/code-plugins/protocol.md)和[文本文档](/docs/code-plugins/documents.md) |
| `winc/openFolder` | 5 秒 | 消耗一次，没有时返回 `-32009` |
| `winc/showTerminal` | 5 秒 | 消耗一次，没有时返回 `-32009` |
| 带有 `show` 或 `save` 的 `winc/openTerminal` | 5 秒 | 消耗一次，没有时返回 `-32009` |
| `winc/applyEdit` | 30 秒 | 消耗一次，没有时返回 `-32004`，见[文本文档](/docs/code-plugins/documents.md) |
| `workspace/executeCommand`（`winc/lspRequest`） | 30 秒 | 不消耗，没有时返回 `-32004` |

只有收到消息之前发生的用户操作才能授权这条消息。进程退出时，尚未使用的许可作废。

## 错误码速查

[能力一览](#能力一览)中各种能力用到的错误码如下，完整的错误码表见[协议](/docs/code-plugins/protocol.md)。

| 错误码 | 在这些能力中的含义 |
| ------ | ------------ |
| `-32001` | 语言服务器的结果超过 4 MiB，或 `winc/setSelection` 的文档超过 16 MiB |
| `-32002` | 文档已关闭、没有被跟踪，或 `revision` 不是当前版本 |
| `-32004` | `workspace/executeCommand` 没有用户操作的许可 |
| `-32005` | 同类请求已达上限，或等待发送的应答过多 |
| `-32006` | `winc/run`、`winc/openTerminal` 或 `winc/openFolder` 的位置不可达，工作区或连接已变化 |
| `-32007` | 凭据存储不可用，程序或终端无法启动，终端已关闭或释放，`winc/openFolder` 指定的位置不是文件夹，或语言服务器超时、不可用 |
| `-32008` | `winc/showPick`、`winc/showInput` 没有用户操作的许可，或 Winc 正在显示别的列表或对话框，或插件已有一个在等待 |
| `-32009` | `winc/openFolder` 或 `winc/showTerminal` 没有用户操作的许可 |
| `-32010` | `winc/run`、`winc/openTerminal` 或 `winc/openFolder` 的权限不足，终端标识不属于这个进程，`winc/watchFiles` 没有文件权限，没有 `projects` 权限时发出 `winc/getProjects`，`winc/getSecret` 指定的设置没有在清单中声明为机密，`winc/setSelection` 没有访问文档的权限，或没有 `commands` 权限时发出 `winc/runCommand`、`winc/sendKeys`、`winc/setSelection` |
| `-32014` | `winc/sendKeys` 找不到开启了 Vim 模式的当前文本编辑区 |
| `-32602` | 参数有误，`winc/runCommand` 指定了不能执行的命令，或 `winc/setSelection` 的选区在文本之外 |
| `-32800` | 请求已被取消 |

## 限额一览

下表汇总[能力一览](#能力一览)中各种能力的限额名及其当前数值，与 `capabilities.limits` 中的字段一致。

| 限额名 | 数值 | 含义 |
| ------ | ---- | ---- |
| `completionItems` | 500 | 一次应答采用的候选数 |
| `completionTransformItems` | 2000 | 转换模式下发给插件的服务器候选数 |
| `completionReplyBytes` | 262144 | 应答正文的字节数 |
| `completionItemEdits` | 16 | 一个候选的 `additionalEdits` 项数 |
| `completionMs` | 1000 | 应答补全请求的时限，毫秒 |
| `completionTransformMs` | 300 | 转换模式的时限，毫秒 |
| `completionTriggerCharacters` | 16 | `triggerCharacters` 的项数 |
| `formatMs` | 30000 | 「格式化文档」和「格式化所选内容」时 `winc/format` 的时限，毫秒 |
| `formatOnSaveMs` | 3000 | 保存时 `winc/format` 的时限，毫秒 |
| `sendKeysBytes` | 256 | `winc/sendKeys` 中 `keys` 的字节数 |
| `terminals` | 32 | 一个插件持有的终端数 |
| `terminalReads` | 8 | 同时进行的 `winc/terminalOutput` 请求数 |
| `terminalEnv` | 128 | `winc/openTerminal` 中 `env` 的项数 |
| `terminalOutput` | 1048576 | `winc/terminalOutput` 返回的文字的字节数 |
| `colors` | 100000 | 一条 `winc/setColors` 的段数 |
| `colorKinds` | 64 | 一条 `winc/setColors` 的种类数 |
| `storedColors` | 500000 | 一个插件为一个文档保存的段数 |
| `revisions` | 64 | 可以引用的最近版本数 |
| `decorationBytes` | 67108864 | 窗口内颜色、行标记和行标注共用的字节数 |
| `marks` | 10000 | 一条标记消息的标记数 |
| `fileMarks` | 100000 | 一个插件保留的文件标记数 |
| `markPathBytes` | 4096 | 文件标记路径的字节数 |
| `markDepth` | 128 | 文件标记路径的段数 |
| `markPrefixes` | 200000 | 文件标记路径树的节点数 |
| `markStorageBytes` | 16777216 | 文件标记路径树的名称总字节数 |
| `decorations` | 10000 | 一条 `winc/setDecorations` 的项数 |
| `decorationText` | 200 | 行标注文字的字符数 |
| `decorationTooltip` | 1000 | 行标注悬停提示的字符数 |
| `decorationMenu` | 32 | 一个行标注的菜单的项数 |
| `decorationIcons` | 64 | 一条 `winc/setDecorations` 使用的不同 SVG 文件数 |
| `statusItems` | 4 | 一个插件的状态栏项数 |
| `statusId` | 64 | 状态栏项标识的字符数 |
| `statusText` | 48 | 状态栏项文字的字符数 |
| `statusTooltip` | 500 | 状态栏项提示的字符数 |
| `badgeTooltip` | 200 | `winc/setBadge` 的 `tooltip` 的字符数 |
| `selections` | 1000 | 一条 `winc/selectionChanged` 的选区数 |
| `setSelections` | 10000 | 一条 `winc/setSelection` 的选区数 |
| `selectionMs` | 50 | 两条 `winc/selectionChanged` 之间的最短间隔，毫秒 |
| `filePatterns` | 64 | `winc/watchFiles` 的模式数 |
| `filePatternBytes` | 256 | 一个模式的字节数 |
| `changedFiles` | 1000 | 一条 `winc/filesChanged` 的位置数 |
| `diagnosticFiles` | 100 | 一条 `winc/setDiagnostics` 的文件数 |
| `diagnostics` | 10000 | 一个插件保留的问题数 |
| `secretReads` | 8 | 同时等待的 `winc/getSecret` 请求数 |
| `lspRequests` | 8 | 同时进行的 `winc/lspRequest` 数 |
| `lspRequestMs` | 30000 | `winc/lspRequest` 的时限，毫秒 |
| `lspResultBytes` | 4194304 | `winc/lspRequest` 结果的字节数 |
| `argv` | 1024 | `winc/run` 的参数个数 |
| `stdin` | 524288 | `winc/run` 的标准输入字节数 |
| `output` | 4194304 | `winc/run` 每路输出保留的字节数 |
| `runSeconds` | 600 | `winc/run` 的时限上限，秒 |
| `defaultRunSeconds` | 60 | `winc/run` 的默认时限，秒 |
| `runJobs` | 8 | 同时进行的 `winc/run` 数 |
| `pickItems` | 1000 | `winc/showPick` 的选项数 |
| `promptTitle` | 100 | 标题的字符数 |
| `promptLabel` | 200 | 选项名称、说明和提示的字符数 |
| `prompts` | 1 | 同时等待用户的选择或输入数 |
| `interactionSeconds` | 5 | 用户操作的许可时限，秒 |
| `editSeconds` | 30 | 修改文档的许可时限，秒 |
| `image` | 3000000 | 一张位图解码后的字节数 |
| `svg` | 2097152 | 一张 SVG 的字节数 |
| `images` | 67108864 | 一个进程图片库与内嵌图片共用的字节数 |
| `imageEntries` | 4096 | 图片库的项数 |
| `imageKey` | 128 | 图片键的字符数 |
