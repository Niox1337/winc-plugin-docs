---
title: "5.8 命令"
weight: 80
---

`commands` 的每个条目在命令面板中增加一条运行程序的命令。条目须被进程权限覆盖。

| 字段        | 类型            | 必需 | 说明                                     |
| ----------- | --------------- | ---- | ---------------------------------------- |
| `id`        | 字符串          | 是   | 插件内的命令标识，只含小写字母、数字、`-` 和 `_` |
| `title`     | 字符串          | 是   | 命令面板中显示的标题                     |
| `command`   | 字符串或对象    | 是   | 交由 shell 执行的命令行。`shell` 为 `false` 时为要启动的程序 |
| `shell`     | 布尔值          | 否   | 为 `false` 时不经 shell 直接启动程序，默认为 `true`，见下文「直接启动」 |
| `args`      | 字符串数组或对象 | 否  | 追加在命令行之后的参数，每项原样传给程序 |
| `cwd`       | 字符串、`null` 或对象 | 否 | 工作目录，相对于项目目录             |
| `env`       | 对象            | 否   | 额外的环境变量，键和值均为字符串         |
| `in`        | 字符串          | 是   | 运行方式，`"terminal"` 或 `"background"` |
| `platforms` | 字符串数组      | 否   | 适用的系统，见 [3.7 节](/docs/manifest.md#37-platforms)                    |
| `stdin`     | 字符串          | 否   | 写入标准输入的文本，见下文「标准输入与输出」，默认值以外只用于后台运行 |
| `output`    | 字符串或对象    | 否   | 标准输出的去向，见下文「标准输入与输出」，默认值以外只用于后台运行 |
| `save`      | 字符串          | 否   | 运行前保存的范围，见下文「运行前保存」     |
| `problemPattern` | 字符串、对象或数组 | 否 | 从输出中识别问题位置，见下文「问题位置」 |
| `runOnSave` | 布尔值或对象    | 否   | 保存文档后自动运行，见下文「保存时运行」   |
| `confirm`   | 字符串          | 否   | 运行前请用户确认的文字，见下文「运行前确认」 |
| `requires`  | 数组            | 否   | 命令需要的程序，见下文「需要的程序」       |
| `when`      | 对象            | 否   | 命令可用的条件，字段与菜单的 `when` 相同，见 [5.10 节](/docs/contributions/menus.md) |

除 `id`、`title`、`in`、`shell`、`platforms`、`confirm`、`requires` 和 `when` 外，各字段与运行配置文件 `.winc/run.json` 相同。
`command`、`args`、`cwd` 和 `env` 写成对象时按系统分别取值，见下文「按系统取值」。按系统取值和问题模式的名称
只用于插件。条目中的未知字段被忽略并作为问题报告，条目照常加载。

## 标识与显示

命令的完整标识为 `<插件标识>.<命令标识>`。命令标识不含 `.`，因此完整标识中最后一个 `.` 之前是插件标识。
命令在命令面板中显示标题与插件名称，按标题、插件名称或完整标识均可检索。

同一插件中的多个条目可以使用相同的命令标识，作为同一命令的不同写法。适用的系统互不重叠，
或者 `when` 互斥的条目之间不冲突。两个条目都写了下列某一字段且取值没有交集时，`when` 互斥：

- `settings` 中的同一个键。
- `extensions`，不区分大小写。
- `languages`。
- `fileNames`，两个条目都适用于 Windows 时不区分大小写。
- `remote`。
- `when` 中的 `platforms`。

不同字段之间不比较，例如一个条目写 `extensions`、另一个写 `languages` 时仍然冲突。冲突时插件页面中报告
「本插件在 commands 中多次提供 …」，重叠之处只使用第一个条目。运行时使用第一个条件满足的条目。
命令面板、「快捷键」页面和用户快捷键按命令标识只列出一项，设置改变后，快捷键、菜单项和按钮随之使用
条件满足的条目。

示例：按设置选择编译器，三个条目共用标识 `compile-file`：

```jsonc
"commands": [
  { "id": "compile-file", "title": "%command.compileFile%", "command": "gcc",
    "args": ["-fsyntax-only", "${file:path}"], "in": "background",
    "when": { "extensions": ["c"], "settings": { "cCompiler": "gcc" } } },
  { "id": "compile-file", "title": "%command.compileFile%", "command": "clang",
    "args": ["-fsyntax-only", "${file:path}"], "in": "background",
    "when": { "extensions": ["c"], "settings": { "cCompiler": "clang" } } },
  { "id": "compile-file", "title": "%command.compileFile%", "command": "g++",
    "args": ["-fsyntax-only", "${file:path}"], "in": "background",
    "when": { "extensions": ["cpp"], "settings": { "cxxCompiler": "g++" } } }
]
```

## 执行方式

- `command` 交由 shell 执行，使用的 shell 取决于运行方式，见下文「运行方式」。`"shell": false` 的命令见下文
  「直接启动」。
- `args` 中的每一项按所用 shell 的规则加引号后追加到命令行末尾，参数内容原样传给程序。
  需要 shell 展开的内容应写在 `command` 中。单独构成一项的开关、多选或空选项的引用展开为零到多个参数，
  见 [6.4 节](/docs/settings.md#展开为参数)。
- 基准目录为当前项目目录。未打开项目时为当前文件所在目录，再无当前文件时为用户主目录。
  `cwd` 相对于基准目录，须符合 [2.3 节](/docs/organization.md#23-路径规则)的路径规则。`cwd` 为 `"."` 或 `null` 时使用基准目录本身。
- `env` 中的变量追加在 Winc 的环境变量之上。变量名不能为空，不能包含 `=`。

### 直接启动

`"shell": false` 时，`command` 只写要启动的程序，参数写在 `args` 中，命令行不经 shell 解释：

- `command` 为程序名或程序路径。含有 `/` 或 `\` 的路径可以含空格。不含路径分隔符的值中有空白时视为带有参数，
  条目被丢弃并报告。程序路径之后又写了以 `-` 或 `${` 开头的词时同样视为带有参数。相对的程序路径相对于
  命令的工作目录。`${files:paths}` 和 `${files:names}` 不能用于 `command`。
- `args` 中的每一项成为程序的一个参数，变量按原文替换，`*`、`$`、`|` 等字符没有特殊含义。展开为参数的引用
  每个参数各成为一个参数，见 [6.4 节](/docs/settings.md#展开为参数)。`command` 中不能使用这样的引用。
- 本机的后台命令由 Winc 直接启动，环境与后台运行相同，见下文「运行方式」。在终端中运行的命令以及 WSL 和远程
  项目中的命令仍经所用的 shell 启动，但程序和每个参数都按该 shell 的规则写成一个词，不做任何展开，终端中
  加载的 shell 配置（例如 `PATH`）照常生效。与 shell 内建命令同名的程序（例如 `eval`、`cd`）经 `env` 启动，
  运行的是 `PATH` 中的程序。`cmd.exe` 中程序名总是加双引号，且不在当前目录中查找程序。
- Windows 上没有扩展名的程序按 `<程序名>.exe` 查找，规则与 [4.2 节](/docs/permissions.md#42-覆盖规则)相同，`.cmd`、`.bat` 程序须写明
  扩展名。程序名含有控制字符，或终端 shell 为 `cmd.exe` 时含有 `"`、`%`、`!`，命令不运行并显示提示。
- 进程权限按程序和参数判断，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。程序名中含有变量时，除以 `${plugin:dir}/` 开头的插件文件外，
  条目须由 `"process"` 覆盖。展开为参数的引用不算作带参数的权限要求的开头参数。

```jsonc
{
  "id": "check",
  "title": "Cargo Check",
  "shell": false,
  "command": "cargo",
  "args": ["check", "--message-format=short"],
  "in": "background",
  "save": "all",
  "problemPattern": "winc:rustc"
}
```

### 按系统取值

`command`、`args`、`cwd` 和 `env` 可以写成以系统为键的对象，键为 `macos`、`linux`、`windows` 和 `default`。
命令在每个系统上取该系统的值，没有该系统的键时取 `default`。以下命令在 Windows 上启动 `rebar3.cmd`，
在其他系统上启动 `rebar3`：

```jsonc
{
  "id": "compile",
  "title": "Rebar3: Compile",
  "shell": false,
  "command": { "default": "rebar3", "windows": "rebar3.cmd" },
  "args": ["compile"],
  "cwd": "${project:root}",
  "in": "background"
}
```

- `env` 的值中有对象时按系统取值，每个系统的值是一组环境变量。不需要额外变量的系统写空对象，例如
  `"env": { "default": {}, "windows": { "PYTHONUTF8": "1" } }`。
- 命令适用的系统由 `platforms` 决定，未写时为全部系统。某个适用的系统既没有自己的键也没有 `default` 时，
  条目被丢弃并报告。键不是上述四种之一时条目同样被丢弃，报告中列出可用的键。某个键不会用于任何适用的
  系统时只作为问题报告。
- 一个按系统取值的条目等同于按 `platforms` 拆开、共用同一命令标识的几个条目。各系统的值分别按本节的规则
  检查，问题报告注明出错的是哪个系统的值。进程权限同样按各系统实际启动的程序判断，上例须同时声明
  `rebar3` 和 `rebar3.cmd` 的权限。

## 运行方式

| `in`           | 行为                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `"terminal"`   | 在终端标签页中运行，行为与运行配置相同。输出上方显示命令行，程序结束后显示退出码，再次运行时复用原标签页。终端模块关闭时改为后台运行 |
| `"background"` | 在后台运行。成功时按 `output` 处理输出，见下文「标准输入与输出」。失败时显示通知，消息为「<标题> 运行失败 · <结束方式>」，结束方式与输出记录中的写法相同，例如「以退出码 1 结束」，下方为输出的最后 3 个非空行，通知中的「查看输出」打开插件的输出记录。运行时间上限为 1 小时，超时后进程被终止 |

- 终端运行使用用户的 shell：macOS 与 Linux 为 `$SHELL`（未设置时为 `/bin/sh`），Windows 为 PowerShell，
  用户在设置中指定了终端 shell 时使用该 shell。shell 以交互方式启动，加载用户的 shell 配置。fish 与
  Nushell 中变量的值按该 shell 的规则加引号。
- 后台运行不使用用户的 shell 和终端 shell 设置：macOS 与 Linux 由 `/bin/sh` 执行，Windows 由 PowerShell
  执行。环境变量与语言服务器和格式化工具相同，macOS 与 Linux 上取自用户登录 shell 的环境，`PATH` 中有
  用户自己安装的程序。环境中另设 `NO_COLOR=1`。
- WSL 项目中的命令在发行版内运行：用户的登录 shell 先设置环境，命令行再由 `/bin/sh` 执行，因此命令行
  按 POSIX shell 的规则书写，与登录 shell 是哪一种无关。远程项目见下文「远程项目」。

### 运行状态与输出记录

后台运行的命令在本窗口中登记运行状态，从命令面板、快捷键、菜单、按钮或对话框运行，以及保存时运行，
都是如此。在终端中运行的命令不登记，也不写入输出记录。

- 插件页面的「后台命令」一组逐项列出正在运行的命令，每项右侧有「停止」，只停止这一次运行。按钮的运行
  状态和按钮停止哪些运行见 [5.11 节](/docs/contributions/buttons.md#运行中的命令)。
- 停止时 Winc 结束命令启动的整个进程组，并提示「已停止「<标题>」。」。停止的运行不按 `output` 处理输出，
  也不更新问题位置的诊断。
- WSL 项目和远程项目中，停止或超时后，发行版内或远程主机上的命令及其启动的进程同样结束。命令自己转入
  后台并脱离进程组的进程不受影响。
- 每次运行开始时，插件的输出记录写入一行开始时间和命令标题。运行途中读到的标准输出和标准错误按行随即
  写入，结束时写入一行结束时间和结束方式，例如「以退出码 1 结束」或「已停止」。输出中插件机密设置的
  值换成圆点。
- 同一插件的几次运行同时进行时，输出按读到的先后写入。改为写入另一次运行的输出前，先写一行
  「「<标题>」（续）」，标明之后的内容属于哪次运行。
- 每个插件的记录最多保留 256 KiB，超出时从开头删去整行，并在开头注明。
- 一行超过 16 KiB 时只写入前 16 KiB，末尾加「…」，该行其余部分直到下一个换行都不写入。
- 「后台命令」一组中「输出记录」一行的「查看」，以及失败通知中的「查看输出」，在只读标签页中打开记录，
  标题为「「<名称>」输出」。打开记录后，这个插件带「查看输出」的失败通知随之关闭。运行一开始就可以打开，标签页开着时，新的输出随即追加到末尾。插件改名后，
  标签页在下次追加输出时改用新名称。插件移除后标签页保留，但不再更新。
- 关闭窗口时，窗口中仍在运行的后台命令与「停止」一样被结束。
- 记录只保存在当前窗口中，关闭窗口后不保留。

## 引用当前文件与项目

`command`、`args`、`cwd` 和 `env` 的值中可以使用以下变量：

| 变量                | 值                                 |
| ------------------- | ---------------------------------- |
| `${file:path}`      | 当前文档所对应文件的绝对路径       |
| `${file:dir}`       | 该文件所在的目录                   |
| `${file:name}`      | 该文件的文件名，含扩展名           |
| `${file:stem}`      | 该文件的文件名，去掉最后一个扩展名 |
| `${file:line}`      | 主光标所在的行号，从 1 起          |
| `${project:root}`   | 当前项目目录                       |
| `${selection:text}` | 命令作用的文档中主选区的文本       |
| `${files:paths}`    | 文件树中选中的各项的绝对路径       |
| `${files:names}`    | 文件树中选中的各项的名称           |
| `${host:os}`        | 运行命令的主机的系统：`macos`、`linux` 或 `windows` |
| `${host:arch}`      | 运行命令的主机的处理器架构：`x86_64` 或 `aarch64` |
| `${file:nearest:<名称>}` | 从当前文件所在目录向上，最近一个含有该名称的目录 |
| `${plugin:dir}`     | 插件所在的目录，用于启动插件自带的脚本 |

- 替换规则与设置引用相同，见 [6.4 节](/docs/settings.md#64-在命令中引用设置)：在 `command` 中按所用 shell 的规则加引号，在 `args`、
  `cwd` 和 `env` 的值中原样替换。
- 路径采用命令运行所在主机的形式。远程项目中为远程主机上的路径。
- `cwd` 以 `${file:dir}`、`${project:root}`、`${plugin:dir}` 或 `${file:nearest:<名称>}` 开头时，以该目录为起点，
  其余部分仍须符合 [2.3 节](/docs/organization.md#23-路径规则)的路径规则。
- 引用了 `${file:...}` 的命令要求当前文档对应运行主机上的一个文件，引用了 `${project:root}`
  的命令要求已打开项目。条件不满足时，命令不出现在命令面板中，其快捷键不起作用。
- 写了 `when` 的命令只在条件对当前文件和项目成立时可用。不可用时命令不出现在命令面板中，快捷键不起
  作用，引用它的菜单项、按钮和对话框按钮按命令不可用处理。
- 引用了 `${selection:text}` 的命令要求它作用的文档已在编辑器中打开、有非空的选区，且选中文本不超过 64 KiB。
  从右键菜单对标签或已打开的文件运行时，取该文档的选区。对目录或多个文件运行时没有选区。
- `${host:os}` 与 `${host:arch}` 按 [3.7 节](/docs/manifest.md#37-platforms)的规则确定主机：本机项目为本机，WSL 项目的系统为
  `linux`、架构与本机相同，远程项目为远程主机。远程主机的系统或架构尚未识别，或架构不是上表中的两种时，
  引用了相应变量的命令不可用。
- 从右键菜单运行时，`${file:...}` 描述所点击的文件、目录或标签，见 [5.10 节](/docs/contributions/menus.md)。
- 批准记录的是替换前的声明，对不同文件运行同一命令不会再次询问。
- 默认不在运行前保存当前文档，命令读取的是磁盘上的文件内容。需要最新内容时使用 `save`，见下文「运行前保存」。
- `${files:paths}` 和 `${files:names}` 在 `args` 中只能单独作为一项，展开为每个目标各一个参数。在 `command`
  中展开为按 shell 规则加引号、以空格分隔的各项。不能用于 `cwd`、`env` 和 `output.path`。从命令面板、快捷键、
  标签或编辑区运行时，目标只有当前文件，此时命令同样要求当前文档对应一个文件。文件树中的多选见 [5.10 节](/docs/contributions/menus.md)。
- 变量的值须为有效的 UTF-8 文本。用户把终端 shell 设为 `cmd.exe` 时，终端运行的命令中含有 `"`、`%`、`!`
  或换行的值无法安全传递，命令不运行并显示提示。经 PowerShell 运行的命令行中，PowerShell 传给外部程序时
  会被拆开或丢弃的值，即含有 `"`、同时含有空白并以 `\` 结尾的值，以及 `args` 中的空值，同样使命令不运行
  并显示提示。由 Winc 直接启动的命令没有这些限制。终端 shell 为
  Nushell 时，写在单引号或反引号内的变量的值不能含有同一种引号。
- `${file:nearest:<名称>}` 的名称是单个文件名或目录名，不能含有 `/` 或 `\`，其余须符合
  [2.3 节](/docs/organization.md#23-路径规则)的路径规则，例如
  `${file:nearest:Cargo.toml}`、`${file:nearest:package.json}`、`${file:nearest:.git}`。查找从当前文件所在目录
  开始逐级向上，当前文件在项目目录之内时到项目目录为止，否则到文件系统的根目录为止。远程项目中在远程主机上
  查找，各级一次问完。查找在运行时于后台进行，不阻塞界面。找不到时命令不运行，并提示「当前文件的上级目录中
  没有「<名称>」，命令不可用。」。
- `${plugin:dir}` 是插件目录在本机上的路径，只能用于 `command`、`args` 和 `cwd`，用于引用插件自带的脚本，权限
  的写法见 [4.2 节](/docs/permissions.md#42-覆盖规则)。写在 `env` 或 `output.path` 中时条目被丢弃并报告。引用了它的命令只在
  本机运行：插件目录不在本机上、命令的基准目录位于 WSL 发行版或远程主机，或终端 shell 为 `wsl.exe` 时，
  命令不可用。
- `${file:nearest:...}` 和 `${plugin:dir}` 不能用于输入的默认值。
- `file:`、`project:`、`selection:`、`host:` 或 `plugin:` 之后的名称不在上表中时，该条目被丢弃并报告。其他形式的 `${...}`，
  例如 `${HOME}`，不做替换，交由 shell 处理。
- 这些变量只能用于插件命令。语言服务器、格式化和修复的命令行使用各自的占位符，其中出现
  `${file:...}`（包括 `${file:nearest:...}`）、`${files:...}`、`${project:...}`、`${selection:...}`、`${host:...}`、
  `${plugin:...}` 或 `${input:...}` 时，该条目被丢弃并报告，说明中列出该处
  可用的写法。格式化和修复的命令行中 `${file:path}` 是个例外，与 `{file}` 相同。
- 程序名中含有变量时，条目须由 `"process"` 覆盖，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。
- 需要用户在运行时填写的值使用 `${input:<key>}`，见 [5.13 节](/docs/contributions/inputs.md)。

以下插件把当前 Markdown 文件导出为同目录下的同名 PDF 文件：

```jsonc
{
  "id": "acme.mdpdf",
  "name": "Markdown to PDF",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "pandoc" }],
  "contributes": {
    "commands": [
      {
        "id": "export",
        "title": "Export to PDF",
        "command": "pandoc",
        "args": ["${file:path}", "-o", "${file:dir}/${file:stem}.pdf"],
        "cwd": "${file:dir}",
        "in": "background"
      }
    ]
  }
}
```

导出完成后，生成的 PDF 出现在文件树中，可由 Winc 的 PDF 预览打开。

## 标准输入与输出

后台运行的命令可以从当前文档读取文本，并把输出放回编辑器，适合排序、格式转换、调用 `jq` 等文本处理。

`stdin` 的取值：

| 值            | 写入标准输入的内容                               |
| ------------- | ------------------------------------------------ |
| `"none"`      | 不写入，默认值                                   |
| `"selection"` | 主选区的文本。命令要求当前编辑器有非空的选区     |
| `"document"`  | 当前文档的全部文本。命令要求有当前文档           |

文本以 UTF-8 写入，写完后关闭标准输入，上限为 16 MiB。

`output` 可以写成字符串，也可以写成对象 `{ "to": ..., ... }`，字符串是只含 `to` 的对象的简写：

| `to`                 | 成功退出后标准输出的去向                                            | 附加字段                       |
| -------------------- | ------------------------------------------------------------------- | ------------------------------ |
| `"notify"`           | 在通知中显示标准输出的最后 4 KiB，默认值                            | 无                             |
| `"replaceSelection"` | 替换主选区。命令要求非空的选区                                      | 无                             |
| `"insert"`           | 插入到主光标处                                                      | 无                             |
| `"replaceDocument"`  | 替换整个文档，光标保持原来的行和列                                  | 无                             |
| `"newDocument"`      | 新建一个未命名文档                                                  | `language`：可选的语言标识     |
| `"clipboard"`        | 写入剪贴板并显示提示                                                | 无                             |
| `"open"`             | 打开命令生成的文件。Winc 能打开的文件在 Winc 中打开，其他文件交给系统默认程序 | `path`：必需，相对于基准目录 |
| `"openFolder"`       | 打开标准输出最后一个非空行所指的文件夹，见下文                      | 无                             |

- 输出按 UTF-8 读取，无效字节被替换，上限为 16 MiB，超过时运行失败。只使用标准输出，标准错误只出现在失败通知和输出记录中。
- `notify` 去掉输出首尾的空白后显示。输出为空，或命令写了 `problemPattern` 时不显示输出：从命令面板等处手动运行的
  命令在状态栏提示已完成，声明了 `runOnSave` 的命令不提示。
- `replaceSelection` 和 `insert` 去掉输出末尾单独的一个换行符。`replaceSelection` 在选中文本本身以换行符结尾时保留它。
- 修改编辑器的三种去向合为一步撤销。运行期间文档被修改或关闭时，输出不会写入，并显示提示。
- 非零退出、超时或无法启动时不使用输出，照常显示失败通知。
- `open` 的 `path` 相对于基准目录，可以使用本节的变量和 `${input:<key>}`。`${file:dir}`、`${file:path}`、
  `${project:root}` 等展开为绝对路径的变量只能写在开头，展开后的路径须位于基准目录之内。去掉基准目录之后的
  部分须符合 [2.3 节](/docs/organization.md#23-路径规则)的路径规则。运行成功但文件不存在时显示提示。
- `openFolder` 取标准输出中最后一个非空的行，去掉首尾空白后作为文件夹的路径，适合克隆仓库、从模板新建项目
  这类命令。路径可以是绝对路径，也可以相对于命令的工作目录。解析符号链接之后，该文件夹须已经存在，并且是
  工作目录本身或位于其中。没有这样的行、路径在工作目录之外、不存在或不是文件夹时显示提示，不打开任何文件夹。
- 当前窗口没有打开文件夹时，`openFolder` 在当前窗口打开该文件夹，否则在新窗口中打开，当前窗口不变。该文件夹
  已经开在某个窗口中时切换到那个窗口。WSL 项目和远程项目中输出的是发行版内或远程主机上的路径，文件夹在同一
  发行版或主机上打开，与文件树中的「在新窗口中打开」相同。
- `"in": "terminal"` 的命令只能使用默认的 `"stdin": "none"` 和 `"output": "notify"`，其他取值只能用于
  `"in": "background"` 的命令。

以下命令把选中的 JSON 用 `jq` 排版后放回原处：

```jsonc
{
  "id": "format-json",
  "title": "Format JSON Selection",
  "command": "jq",
  "args": ["."],
  "in": "background",
  "stdin": "selection",
  "output": "replaceSelection"
}
```

上文的导出 PDF 命令加上 `"output": { "to": "open", "path": "${file:dir}/${file:stem}.pdf" }` 后，导出完成即打开 PDF。

## 运行前保存

| `save`   | 行为                                     |
| -------- | ---------------------------------------- |
| `"none"` | 不保存，默认值                           |
| `"file"` | 当前文档有未保存的修改且对应文件时先保存 |
| `"all"`  | 与「全部保存」相同                       |

未命名文档不保存。保存失败或用户取消时，命令不运行。从命令面板、快捷键、菜单、按钮和对话框运行时都会先保存。

## 运行前确认

写了 `confirm` 的命令在运行前弹出提示框，正文为 `confirm` 的文字，下方为命令标题，按钮为「运行」和
「取消」。选择「运行」后命令才运行，选择「取消」或按 Esc 时不做任何事。

```jsonc
{
  "id": "deploy",
  "title": "Deploy to Production",
  "command": "./deploy.sh",
  "in": "terminal",
  "save": "all",
  "confirm": "将把当前分支部署到生产服务器。"
}
```

- `confirm` 须为非空字符串，至多 500 个字符，可以写成 `%键%` 由语言文件翻译。不符合时条目被丢弃并报告。
- 顺序为：先询问运行时输入（见 [5.13 节](/docs/contributions/inputs.md)），再确认，再按 `save` 保存，最后运行。取消时
  文档不保存，已记住的输入值保留。
- 从命令面板、快捷键、菜单、按钮和对话框运行时都会确认。对话框中运行命令的按钮先应用对话框中的值，
  再确认，取消时已应用的值保留。
- 同一窗口同时只有一个确认。确认等待回答期间，再次运行写了 `confirm` 的命令不起作用。
- 写了 `confirm` 的命令不能保存时运行。同时写了 `runOnSave` 时，`runOnSave` 被忽略并报告，命令本身保留。

## 需要的程序

`requires` 列出命令运行前须能找到的程序，写法与清单顶层的 `requires` 相同，见
[3.12 节](/docs/manifest.md#312-requires)。命令实际需要的程序是清单顶层的列表加上命令自己的列表。命令写了与顶层
相同的 `program` 时，以命令的这一项代替顶层的那一项，因此命令可以给出更具体的说明。

```jsonc
{
  "id": "typecheck",
  "title": "Type Check",
  "command": "mypy",
  "args": ["."],
  "in": "background",
  "output": "notify",
  "requires": [
    {
      "program": "mypy",
      "message": "%requires.mypy%",
      "url": "https://mypy.readthedocs.io/en/stable/getting_started.html"
    }
  ]
}
```

- 运行前在命令运行的主机上查找，先于运行时输入、确认和保存。有程序找不到时命令不运行，提示写出找不到的
  程序和 `message`，按钮「安装方法」在浏览器中打开 `url`。
- 查找时先查看插件的语言服务器、格式化和修复的 `localBin` 列出的目录，再按 `PATH` 查找。
- 从命令面板、快捷键、菜单、按钮和对话框运行时每次都查找，每次都提示。保存时运行的命令找不到程序时
  不运行，在同一窗口中对同一项目的同一程序只提示一次。
- 命令、菜单项和按钮不因程序找不到而隐藏。
- 命令的 `requires` 写法有误时，该命令无效并作为问题报告。

## 问题位置

`problemPattern` 可以是一个模式对象、一个模式名称，或至多 4 项的数组，数组的每一项是模式对象或名称。名称
见下文「命名的模式」和「内置模式」。每个模式对象用正则表达式从输出中识别一个问题：

| 字段        | 类型   | 必需 | 说明                                       |
| ----------- | ------ | ---- | ------------------------------------------ |
| `regexp`    | 字符串 | 是   | 正则表达式，按行匹配，至多 1 KiB           |
| `file`      | 整数   | 是   | 文件路径所在的捕获组                       |
| `line`      | 整数   | 是   | 行号所在的捕获组                           |
| `message`   | 整数   | 是   | 说明文字所在的捕获组                       |
| `column`    | 整数   | 否   | 列号所在的捕获组                           |
| `endLine`   | 整数   | 否   | 结束行号所在的捕获组                       |
| `endColumn` | 整数   | 否   | 结束列号所在的捕获组                       |
| `severity`  | 整数   | 否   | 级别所在的捕获组                           |
| `code`      | 整数   | 否   | 问题代码所在的捕获组                       |

- 捕获组的序号为 1 至 9。正则表达式使用 Rust `regex` 的语法，无法解析时条目无效。
- 匹配前去掉输出中的 ANSI 控制序列。相对路径相对于命令的工作目录。在 Windows 上运行时，MSYS2 和
  Git Bash 中的程序报告的 `/c/Users/me/a.c` 按 `C:/Users/me/a.c` 解析。
- 行号和列号从 1 起。列号按行内的 UTF-8 字节计，与 clang、Go 等编译器的报告一致，只含 ASCII 的行上与按字符
  计相同。列号落在多字节字符中间时取该字符，超出行尾时取行尾。
- 级别不区分大小写：`error` 为错误，`warning` 或 `warn` 为警告，`info`、`information` 或 `note` 为信息，
  `hint` 为提示。没有级别或无法识别时按错误处理。
- 后台运行结束后，无论成败，识别出的问题作为诊断显示在对应文件中，与语言服务器的诊断显示方式相同，来源为插件名称。
  同一命令再次运行时替换上一次的结果，没有匹配时清除。插件的诊断与语言服务器的诊断互不影响。关闭项目、
  停用或移除插件时清除。每个命令至多保留 1000 条。失败通知的消息末尾注明识别出的问题数，例如「发现 2 个问题」，没有识别出问题时不写。
- 终端模块关闭时，写明在终端运行的命令改为后台运行，识别出的问题同样作为诊断显示。
- 终端运行不产生诊断。按住 ⌘（其他系统为 Ctrl）指向终端中一行时，先用该命令的模式匹配这一行，
  匹配到的位置成为可点击的文件链接，之后才使用终端原有的链接识别。

```jsonc
"problemPattern": {
  "regexp": "^(.+?):(\\d+):(\\d+): (error|warning): (.*)$",
  "file": 1, "line": 2, "column": 3, "severity": 4, "message": 5
}
```

### 命名的模式

多个命令使用同一组模式时，在清单顶层的 `problemPatterns` 中为它命名，命令中只写名称：

```jsonc
{
  "id": "acme.maven",
  "name": "Maven",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "mvn" }],
  "problemPatterns": {
    "maven": {
      "regexp": "^\\[(ERROR|WARNING)\\] (.+?):\\[(\\d+),(\\d+)\\] (.*)$",
      "severity": 1, "file": 2, "line": 3, "column": 4, "message": 5
    }
  },
  "contributes": {
    "commands": [
      { "id": "compile", "title": "Maven: Compile", "command": "mvn", "args": ["compile"],
        "in": "background", "problemPattern": "maven" },
      { "id": "test", "title": "Maven: Test", "command": "mvn", "args": ["test"],
        "in": "background", "problemPattern": "maven" }
    ]
  }
}
```

- `problemPatterns` 是对象，键为名称，以 ASCII 字母开头，只含字母、数字、`.`、`-` 和 `_`。值的写法与命令的
  `problemPattern` 相同，可以引用内置模式，不能引用本插件的其他名称。
- 名称只在本插件内有效。命令引用了未定义的名称时条目被丢弃，报告中列出可用的名称。
- 命名的模式有误时作为问题报告，引用它的命令随之被丢弃。
- 数组至多 4 项，一个名称算一项，名称展开出的多个模式不另计。

### 内置模式

以 `winc:` 开头的名称是 Winc 内置的模式，不必声明，可以单独使用，也可以与自己的模式写在同一个数组中，例如
`["winc:gcc", { "regexp": ..., ... }]`：

| 名称          | 识别的输出                                                                                     |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `winc:gcc`    | gcc、clang 及格式相同的工具：`文件:行:列: 级别: 说明`。列可以省略，级别为 `error`、`warning` 或 `note`，可带 `fatal ` 或 `runtime ` 前缀，末尾的 `[-W…]` 作为问题代码 |
| `winc:rustc`  | rustc 与 cargo：`--message-format=short` 的单行格式，默认格式中的 `--> 文件:行:列`，以及 `panicked at 文件:行:列` |
| `winc:tsc`    | TypeScript 编译器：`文件(行,列): error TS…: 说明`，以及 `--pretty` 的 `文件:行:列 - error TS…: 说明` |
| `winc:go`     | go build、go vet 与 go test：`文件.go:行:列: 说明`，列可以省略，可带 `vet: ` 前缀。另有测试失败时缩进的 `文件.go:行: 说明` |
| `winc:python` | Python 回溯中的 `File "文件", line 行`，跳过 `<frozen …>`、`<string>` 等不是文件的项。pytest 默认回溯末尾的 `文件.py:行: 异常类名`，类名以大写字母开头。另有 mypy 的 `文件:行: 级别: 说明  [代码]` 和 Ruff 的 `文件:行:列: 代码 说明` |

各模式识别的输出示例：

```text
src/main.c:12:5: error: use of undeclared identifier 'count'
src/main.c:8:9: warning: unused variable 'tmp' [-Wunused-variable]
```

`winc:gcc` 识别出 `src/main.c` 第 12 行第 5 列的错误，以及第 8 行第 9 列的警告，后者的问题代码为
`-Wunused-variable`。

```text
src/lib.rs:4:5: error[E0308]: mismatched types
  --> src/lib.rs:10:9
thread 'tests::parse' panicked at src/lib.rs:31:9:
```

`winc:rustc` 识别出三个问题。第一行为错误，问题代码为 `E0308`。后两行没有级别，按错误处理，说明分别为
`--> src/lib.rs:10:9` 和 `thread 'tests::parse' panicked`。默认格式中的 `-->` 行不含错误说明和级别，
因此 cargo 与 rustc 的命令建议加上 `--message-format=short`，使每个问题的级别、问题代码和说明都在同一行中。

```text
src/app.ts(3,7): error TS2322: Type 'string' is not assignable to type 'number'.
src/app.ts:9:13 - error TS6133: 'unused' is declared but its value is never read.
```

`winc:tsc` 识别出两个错误，问题代码分别为 `TS2322` 和 `TS6133`。

```text
./main.go:9:2: undefined: Printl
vet: ./server.go:21:3: unreachable code
    handler_test.go:42: got 404, want 200
```

`winc:go` 识别出三个问题，均按错误处理，第三行没有列号。

```text
  File "/home/me/app/main.py", line 7, in <module>
main.py:12: error: Incompatible return value type (got "str", expected "int")  [return-value]
main.py:3:1: F401 `os` imported but unused
tests/test_total.py:14: AssertionError
```

`winc:python` 识别出四个问题。第一行的说明为 `File "/home/me/app/main.py", line 7, in <module>`。第二行为
错误，问题代码为 `return-value`。第三行没有级别，按错误处理，问题代码为 `F401`，说明从 `F401` 起到行尾为止。
第四行是 pytest 默认的 `--tb=auto` 在一项测试失败时写出的最后一行，按错误处理，说明为 `AssertionError`。
回溯中其他帧的 `文件.py:行: in 函数` 不算问题。用 `--tb=native` 时 pytest 写出 Python 回溯，由第一种格式识别，
每一帧各为一个问题。`--tb=short`、`--tb=line` 和 `--tb=no` 的输出不被识别。

## 保存时运行

`runOnSave` 为 `true` 时，用户每次成功保存文档后运行该命令，当前文件为刚保存的文档。为 `false` 时与省略相同，
保存时不运行。写成对象时，对象的字段与菜单的 `when` 相同，见 [5.10 节](/docs/contributions/menus.md)，条件对刚保存的文档成立时才运行。

- 只能用于 `"in": "background"` 的命令，`output` 只能是 `"notify"`，不能引用 `${input:...}` 和
  `${selection:text}`，`stdin` 不能为 `"selection"`。
- 保存、另存为、全部保存和命令自身的 `save` 都会触发。保存时格式化完成后只触发一次。命令为自身的
  `save` 保存文档时，同一命令对该文档只运行一次。
- 同一命令对同一文件同时只运行一次。运行期间再次保存时，结束后补运行一次，期间多次保存也只补一次。
  停止这次运行时，等待的补运行随之取消。
- 只对已开启并已批准的插件生效，同样受 `platforms` 和进程权限的约束。失败时显示通知，不会抢走焦点。
- 没有插件声明 `runOnSave` 时，保存不产生额外的工作。

## 远程项目

当前项目位于远程主机时，命令经 SSH 在远程主机上运行，工作目录为远程项目目录。POSIX 主机上由远程用户的
登录 shell 设置环境，命令行再由 `/bin/sh` 执行，命令行按 POSIX shell 的规则书写。Windows 主机使用 PowerShell。
命令所需的程序须安装在远程主机上。

## 停用时

插件停用或移除后，其命令立即从命令面板中移除，排队等待的运行被取消并显示通知，已经运行的进程不受影响。
插件更新后命令声明或权限有变化时，排队等待的运行同样被取消。只修改设置值时，排队等待的运行仍按排队时的值运行。

## 最小示例

```jsonc
{
  "id": "acme.build",
  "name": "Acme build",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "make" }],
  "contributes": {
    "commands": [
      { "id": "build", "title": "Build", "command": "make", "args": ["all"], "in": "terminal" }
    ]
  }
}
```

在命令面板中输入 Build，列出该命令，右侧为插件名称。执行后命令在终端面板中运行 `make all`：

![命令面板中的插件命令](/images/g58-palette.png)
