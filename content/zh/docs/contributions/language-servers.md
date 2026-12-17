---
title: "语言服务器"
weight: 50
---

`languageServers` 的每个条目为一种语言指定语言服务器。条目须被进程权限覆盖。

| 字段        | 类型       | 必需 | 说明                  |
| ----------- | ---------- | ---- | --------------------- |
| `language`  | 字符串     | 是   | 语言标识              |
| `command`   | 字符串     | 是   | 启动服务器的命令行。写了 `args` 时为程序 |
| `args`      | 字符串数组 | 否   | 传给服务器的参数，每项原样成为一个参数，见[参数与环境变量](#参数与环境变量) |
| `env`       | 对象       | 否   | 只用于该服务器进程的环境变量，键和值均为字符串，见[参数与环境变量](#参数与环境变量) |
| `platforms` | 字符串数组 | 否   | 适用的系统，见[系统与按系统取值](/docs/manifest/platforms.md) |
| `localBin`  | 字符串数组 | 否   | 先于 `PATH` 查找程序的项目目录，见[项目中的程序](#项目中的程序) |
| `when`      | 对象       | 否   | 按插件设置决定是否使用该条目，见[按设置启用](#按设置启用) |

## 行为

- 服务器经标准输入与标准输出以 LSP 协议通信，与「设置 → 语言服务器」中填写的命令相同。
- 命令行不经过 shell，按空白拆分为程序与参数。含空白的参数可以用单引号或双引号包住。
  管道、重定向、变量展开等 shell 语法不可用。
- 服务器在项目所在的主机上运行。本机项目在本机运行，WSL 项目在对应发行版内运行，
  远程项目在远程主机上运行。程序按该主机上用户登录 shell 的 `PATH` 查找，
  因此 `command` 应写程序名而非本机的绝对路径。
- 插件提供的服务器仅在「语言服务器」模块开启时使用，启动规则与设置中填写的服务器相同。
- 用户已为该语言设置服务器命令时，使用用户的命令，见[优先级与冲突](/docs/usage/priority.md)。
- 清单写了 `requires` 时，服务器启动前先查找这些程序，见[需要的程序](/docs/manifest/requires.md#何时查找)。
- 语言服务器设置中对应语言的行注明「来自 <插件名称>」。

## 支持的功能

Winc 只使用服务器在初始化时声明支持的功能。服务器未声明的功能保持 Winc 自带的行为。

| 功能 | LSP 请求 | 说明 |
| ---- | -------- | ---- |
| 补全 | `textDocument/completion` | |
| 悬停说明 | `textDocument/hover` | |
| 参数提示 | `textDocument/signatureHelp` | |
| 跳转到定义、声明、实现、类型定义 | `textDocument/definition` 等 | |
| 查找引用 | `textDocument/references` | |
| 高亮相同符号 | `textDocument/documentHighlight` | |
| 文档符号与大纲 | `textDocument/documentSymbol` | |
| 重命名 | `textDocument/prepareRename`、`textDocument/rename` | |
| 代码操作 | `textDocument/codeAction` | |
| 格式化 | `textDocument/formatting`、`textDocument/rangeFormatting` | |
| 诊断 | `textDocument/publishDiagnostics`、`textDocument/diagnostic` | |
| 语义着色 | `textDocument/semanticTokens/*` | |
| 内嵌提示 | `textDocument/inlayHint` | |
| 折叠范围 | `textDocument/foldingRange` | 服务器返回结果后，折叠箭头和折叠命令使用服务器的范围。没有结果时使用 Winc 按缩进和标题划分的范围 |
| 联动编辑 | `textDocument/linkedEditingRange` | 光标在标签名等联动范围内停下后请求。修改其中一处时其余各处同步修改，一次撤销同时还原。只在单个光标时生效 |

## 参数与环境变量

`command` 可以写成含参数的命令行，也可以只写程序，参数写在 `args` 中。

```jsonc
"languageServers": [
  {
    "language": "python",
    "command": "pylsp",
    "args": ["--log-file", "/tmp/my pylsp.log", ""],
    "env": { "PYLSP_LOG": "1" }
  }
]
```

- 写了 `args` 时，`command` 整体是程序名或程序路径，不再按空白拆分，`args` 的每一项成为一个参数。参数中的
  空白、引号和空字符串原样保留，以 `~/` 开头的参数也不展开。不写 `args` 时 `command` 仍按上文的规则拆分。
- `args` 中可以用 `${setting:<key>}` 引用本插件的设置，规则与 `command` 中相同，见
  [变量](/docs/manifest/variables.md#引用设置)。其他变量不能使用，条目被丢弃并报告。
- 进程权限按程序判断，规则与不写 `args` 时相同。
- `env` 中的变量只加在这一个服务器进程上，不影响其他服务器。变量名不能为空，不能包含 `=`。
  `env` 的值原样传给进程，不做变量替换。
- 名称以 `WINC_` 开头的变量由 Winc 保留，不区分大小写。写了这样的变量时条目被丢弃并报告。
- `PATH`、`NODE_OPTIONS` 这类会改变程序的查找方式或使程序加载其他代码的变量，只有插件声明了 `"process"`
  时才能设置，变量的完整列表见[权限](/docs/manifest/permissions.md#覆盖规则)。不满足时条目被丢弃并报告。
- 用户在设置的 `lsp.servers.<程序名>.env` 中写了同名变量时，使用用户的值。

## 项目中的程序

默认只按 `PATH` 查找服务器程序。条目写了 `localBin` 时，先从服务器的根目录开始逐级向上查看列出的目录，
找不到再按 `PATH` 查找。

```jsonc
"languageServers": [
  { "language": "typescript", "command": "typescript-language-server --stdio", "localBin": ["node_modules/.bin"] }
]
```

- 写法、Windows 上的扩展名和 `Scripts` 规则与格式化相同，见[格式化与修复](/docs/contributions/formatters.md#项目中的程序)。命令中的程序写成
  路径时不在项目中查找。
- 查找在服务器运行的主机上进行，找到的程序以该主机上的路径启动。
- 在项目中找到的服务器来自项目本身。即使开启了「启动所有项目的语言服务器」，它也不会自动启动，而是先提示
  「要为「<项目>」启用「<服务器>」吗？」，用户为该项目启用后才自动启动。是否来自项目由 `localBin` 的查找
  结果决定，程序是在列出的目录中找到的才算，按 `PATH` 找到的程序即使位于项目目录之下也不算。

## 按设置启用

条目的 `when` 只能写 `settings`，写法见[条件](/docs/manifest/when.md#settings)，键为本插件的设置，值为使条件成立的取值。
条件不成立时该条目不使用，如同插件没有提供它。`when` 中的其他键作为未知字段报告并被忽略。

下例用一个布尔设置把服务器做成可选的，用户在插件的设置中打开或关闭。

```jsonc
"settings": [
  { "key": "languageServer", "title": "启用 zls", "type": "boolean", "default": false }
],
"languageServers": [
  { "language": "zig", "command": "zls", "when": { "settings": { "languageServer": true } } }
]
```

- 设置改变后按新的取值重新判断，受影响语言的服务器随之停止或改用新的命令。
- 同一语言可以写多个条目，只有条件成立的条目参与，例如用一个选项设置在两个服务器之间选择。条件同时成立的
  条目按重复报告。
- 格式化与修复条目的 `when` 规则相同。

## 最小示例

```jsonc
{
  "id": "acme.zls",
  "name": "Zig language server",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "zls" }],
  "contributes": {
    "languageServers": [{ "language": "zig", "command": "zls" }]
  }
}
```

「设置 → 语言服务器」中，Zig 一行注明来自该插件。

![语言服务器设置中的插件条目](/images/g54-language-servers.png)
