---
title: "语言服务器"
weight: 50
---

`languageServers` 的每个条目为一种语言指定语言服务器。条目须被进程权限覆盖。

| 字段        | 类型       | 必需 | 说明                  |
| ----------- | ---------- | ---- | --------------------- |
| `language`  | 字符串     | 是   | 语言标识              |
| `languages` | 字符串数组 | 否   | 代替 `language` 写多个语言标识，见[更多选项](#更多选项) |
| `command`   | 字符串     | 是   | 启动服务器的命令行。写了 `args` 时为程序 |
| `args`      | 字符串数组 | 否   | 传给服务器的参数，每项原样成为一个参数，见[参数与环境变量](#参数与环境变量) |
| `env`       | 对象       | 否   | 只用于该服务器进程的环境变量，键和值均为字符串，见[参数与环境变量](#参数与环境变量) |
| `platforms` | 字符串数组 | 否   | 适用的系统，见[系统与按系统取值](/docs/manifest/platforms.md) |
| `localBin`  | 字符串数组 | 否   | 先于 `PATH` 查找程序的项目目录，见[项目中的程序](#项目中的程序) |
| `when`      | 对象       | 否   | 按插件设置决定是否使用该条目，见[按设置启用](#按设置启用) |
| 其他字段    |            | 否   | 选用方式、默认选项、项目标记、安装方式和 npm 包，见[更多选项](#更多选项) |

## 行为

- 服务器经标准输入与标准输出以 LSP 协议通信，与「设置 → 语言服务器」中填写的命令相同。
- 命令行不经过 shell，按空白拆分为程序与参数。含空白的参数可以用单引号或双引号包住。
  管道、重定向、变量展开等 shell 语法不可用。
- 服务器在项目所在的主机上运行。本机项目在本机运行，WSL 项目在对应发行版内运行，
  远程项目在远程主机上运行。程序按该主机上用户登录 shell 的 `PATH` 查找，
  因此 `command` 应写程序名而非本机的绝对路径。
- 开启插件后即可使用它提供的服务器，启动规则与设置中填写的服务器相同。早于 0.4.0 的版本还需要开启「语言服务器」模块。
- 用户已为该语言设置服务器命令时，使用用户的命令，见[优先级与冲突](/docs/usage/priority.md)。
- 清单写了 `requires` 时，服务器启动前先查找这些程序，见[需要的程序](/docs/manifest/requires.md#何时查找)。
- 语言服务器设置中对应语言的行注明「来自 <插件名称>」。
- 插件在设置项中写 `"page": "languageServers"`，即可把自己的设置列在「设置 → 语言服务器」中，
  见[设置](/docs/contributions/settings.md#语言服务器页)。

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
- 同一语言可以写多个条目，只有条件成立的条目参与，例如用一个选项设置在两个服务器之间选择。多个条件同时
  成立时，这些条目都是候选，见[一种语言的多个服务器](#一种语言的多个服务器)。
- 格式化与修复条目的 `when` 规则相同。

## 更多选项

本节的字段需要 Winc 0.4.0 或更高版本。Winc 自己的语言插件使用的也是这些字段。

| 字段                    | 类型       | 说明 |
| ----------------------- | ---------- | ---- |
| `languages`             | 字符串数组 | 服务器处理的语言，1 到 32 个，不能重复。`language` 与 `languages` 只写一个 |
| `auto`                  | 布尔值     | 用户没有为该语言选择服务器时是否使用，默认为 `true`。为 `false` 时只列在该语言的服务器菜单中 |
| `versionArgs`           | 字符串数组 | 使程序打印版本后退出的参数，设置页用它确认程序能够运行。不能读取标准输入或项目文件。没有写时只检查程序是否存在 |
| `settingsSection`       | 字符串     | 服务器自身选项在设置中的键，例如 `basedpyright` |
| `initializationOptions` | 对象       | 初始化选项的默认值，见[默认选项](#默认选项) |
| `settings`              | 对象       | 发给服务器的设置的默认值，见[默认选项](#默认选项) |
| `rootMarkers`           | 对象数组   | 标记项目根目录的文件，见[项目根目录](#项目根目录) |
| `install`               | 对象数组   | 服务器的安装方式，见[安装](#安装) |
| `features`              | 字符串数组 | 服务器支持的协议以外的请求。`switchSourceHeader` 是在源文件与头文件之间切换的请求 `textDocument/switchSourceHeader` |
| `tools`                 | 字符串数组 | 服务器自己提供其功能的格式化与检查工具，例如 `clang-format`。该语言的格式化命令是其中之一时，Winc 请求正在运行的服务器，不再查找该程序 |
| `npmPackage`            | 对象       | 服务器所在的 npm 包，见[来自 npm 包的服务器](#来自-npm-包的服务器) |
| `companion`             | 对象       | 与此服务器配合的另一个服务器，见[配合的服务器](#配合的服务器) |

### 一种语言的多个服务器

插件可以为一种语言写多个条目。它们按清单中的顺序成为候选，使用第一个已安装程序的。用户可以在「设置 → 语言服务器」中
改选另一个。`"auto": false` 的条目不会自动选用。

### 默认选项

`initializationOptions` 和 `settings` 给出默认值。用户或项目在 `lsp.servers.<程序名>` 中写的选项按名称覆盖它们。

恰好为 `${project:python}` 的字符串代表项目的 Python 解释器。没有找到解释器时，去掉以它为值的成员。不能使用其他变量。

```jsonc
"languageServers": [
  {
    "language": "python",
    "command": "pyright-langserver",
    "args": ["--stdio"],
    "settingsSection": "python",
    "settings": { "python": { "pythonPath": "${project:python}" } }
  }
]
```

### 项目根目录

`rootMarkers` 是一个分组的列表。Winc 对每一组从文件所在的目录向上查找 `files` 中的名称，直到打开的目录或仓库。
第一个找到标记的组决定根目录，一组中有一个名称匹配即可。

| 字段    | 类型       | 必需 | 说明 |
| ------- | ---------- | ---- | ---- |
| `files` | 字符串数组 | 是   | 文件或目录的名称，不含路径 |
| `pick`  | 字符串     | 否   | 多级目录都有标记时使用哪一级 |

| `pick` 的值      | 使用的目录 |
| ---------------- | ---------- |
| `outermost`      | 最外层的一级，这是默认值 |
| `nearest`        | 离文件最近的一级 |
| `cargoWorkspace` | 最近的没有排除该包的 Cargo 工作区，没有时为最近的一级 |

一种语言有多个条目时，都使用第一个写了标记的条目的标记。没有找到标记时，根目录为打开的目录、仓库或文件所在的目录。

### 安装

没有找到该语言的服务器时，Winc 提供安装操作。`install` 按优先顺序列出安装方式，使用第一个包管理器可用的。
用户同意后在终端中运行安装命令。

| 字段      | 类型   | 必需 | 说明 |
| --------- | ------ | ---- | ---- |
| `via`     | 字符串 | 是   | 安装命令需要的程序，例如 `npm`、`uv`、`brew` 或 `winget`。`apt`、`brew`、`winget`、`scoop` 和 `xcode-select` 只在各自的系统上使用 |
| `command` | 字符串 | 是   | 安装服务器的命令 |

插件的进程权限还须覆盖安装命令，否则条目被丢弃并报告。

```jsonc
"permissions": [
  { "kind": "process", "command": "gopls" },
  { "kind": "process", "command": "go" }
],
"contributes": {
  "languageServers": [
    {
      "language": "go",
      "command": "gopls",
      "rootMarkers": [{ "files": ["go.work"] }, { "files": ["go.mod"], "pick": "nearest" }],
      "install": [{ "via": "go", "command": "go install golang.org/x/tools/gopls@latest" }]
    }
  ]
}
```

### 来自 npm 包的服务器

`npmPackage` 写出服务器所在的包。Winc 在选用服务器前据此检查实际安装的内容。

| 字段      | 类型   | 必需 | 说明 |
| --------- | ------ | ---- | ---- |
| `name`    | 字符串 | 是   | 包名 |
| `loads`   | 对象   | 否   | 服务器从项目或自身的安装位置加载的另一个包中的文件，找不到时跳过此服务器 |
| `without` | 字符串 | 否   | 能够使用的版本中没有的文件的路径。只使用属于这种版本的程序，先在项目的 `node_modules/.bin` 中查找 |

`loads` 有以下字段，均为必需。两段文字可以写成插件译文中的 `%键%`。

| 字段             | 类型   | 说明 |
| ---------------- | ------ | ---- |
| `package`        | 字符串 | 另一个包的名称 |
| `file`           | 字符串 | 该包中文件的路径 |
| `message`        | 字符串 | 因缺少该文件而没有可用的服务器时显示 |
| `installMessage` | 字符串 | 项目中没有该文件时代替安装操作显示，`${command}` 代表安装命令 |

### 配合的服务器

有的服务器需要另一个服务器一起处理同一文档，例如 Vue 的服务器把 TypeScript 的问题交给 TypeScript 的服务器。
`companion` 写出这个服务器。两者使用相同的根目录，此服务器的 `tsserver/request` 通知由配合的服务器应答。
写了 `companion` 的条目还须写 `npmPackage`。

| 字段                    | 类型   | 必需 | 说明 |
| ----------------------- | ------ | ---- | ---- |
| `language`              | 字符串 | 是   | 另一个服务器的语言 |
| `server`                | 字符串 | 是   | 另一个服务器的程序名 |
| `initializationOptions` | 对象   | 是   | 另一个服务器的初始化选项。恰好为 `${server:package}` 的字符串代表此服务器的 npm 包目录 |
| `dependency`            | 字符串 | 否   | npm 包名。项目依赖该包时，另一种语言的文档也使用带有这些选项的同一个服务器 |
| `peer`                  | 对象   | 否   | 对项目中一个 npm 包的最低版本要求 |
| `missing`               | 字符串 | 是   | 没有安装另一个服务器时显示 |
| `unusable`              | 字符串 | 是   | 另一个服务器已安装但不能用于该项目时显示 |
| `packageMissing`        | 字符串 | 是   | 没有找到此服务器的 npm 包时显示 |

`peer` 有以下字段，版本只比较主版本号和次版本号。

| 字段      | 类型   | 必需 | 说明 |
| --------- | ------ | ---- | ---- |
| `package` | 字符串 | 是   | 包名 |
| `minimum` | 字符串 | 是   | 最低版本。此服务器的包在 `peerDependencies` 中写的版本优先 |
| `since`   | 字符串 | 是   | 从此服务器的包的哪个版本起适用 `minimum` |
| `unless`  | 字符串 | 否   | 另一个服务器的一个初始化选项，写作以点号连接的名称。用户设置了它时不检查版本 |
| `message` | 字符串 | 是   | 版本过低时显示，`${required}` 和 `${found}` 代表两个版本 |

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
