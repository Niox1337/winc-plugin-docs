---
title: "变量"
weight: 60
---

清单中的命令行可以写 `${...}` 形式的变量，运行时由 Winc 替换为当前文件、项目、设置或用户填写的值。

## 变量一览

| 变量 | 值 |
| ---- | -- |
| `${file:path}` | 当前文档所对应文件的绝对路径 |
| `${file:dir}` | 该文件所在的目录 |
| `${file:name}` | 该文件的文件名，含扩展名 |
| `${file:stem}` | 该文件的文件名，去掉最后一个扩展名 |
| `${file:line}` | 主光标所在的行号，从 1 起 |
| `${file:column}` | 主光标所在的列号，从 1 起 |
| `${file:nearest:<名称>}` | 从当前文件所在目录向上，最近一个含有该名称的目录 |
| `${files:paths}` | 文件树中选中的各项的绝对路径 |
| `${files:names}` | 文件树中选中的各项的名称 |
| `${selection:text}` | 命令作用的文档中主选区的文本 |
| `${selection:startLine}` | 主选区起点所在的行号，从 1 起 |
| `${selection:startColumn}` | 主选区起点所在的列号，从 1 起 |
| `${selection:endLine}` | 主选区终点所在的行号，从 1 起 |
| `${selection:endColumn}` | 主选区终点所在的列号，从 1 起 |
| `${project:root}` | 当前项目目录 |
| `${host:os}` | 运行命令的主机的系统，取值为 `macos`、`linux` 或 `windows` |
| `${host:arch}` | 运行命令的主机的处理器架构，取值为 `x86_64` 或 `aarch64` |
| `${plugin:dir}` | 插件所在的目录，用于启动插件自带的脚本 |
| `${git:repository}` | Git 菜单所在仓库的根目录 |
| `${git:commit}` | Git 菜单所指的完整提交号 |
| `${git:branch}` | Git 菜单所指的分支名 |
| `${git:tag}` | Git 菜单所指的标签名 |
| `${git:stash}` | Git 菜单所指的储藏，例如 `stash@{0}` |
| `${setting:<键>}` | 本插件设置项的当前值，见[设置](/docs/contributions/settings.md) |
| `${input:<键>}` | 用户在运行时填写的值，见[运行时输入](/docs/contributions/inputs.md) |
| `${picker:query}` | 快速打开来源中的查询，见[快速打开来源](/docs/contributions/quick-open.md) |
| `${picker:value}`、`${picker:label}`、`${picker:detail}` | 快速打开来源中选中项的值、文字和说明 |

## 可以使用的位置

| 位置 | 可用的变量 |
| ---- | ---------- |
| 插件命令的 `command`、`args`、`cwd`、`env` | 除 `${picker:...}` 外的全部变量，个别变量另有限制，见下文各节 |
| 快速打开来源的 `command` 和 `accept` | 见[快速打开来源](/docs/contributions/quick-open.md) |
| 语言服务器和调试适配器的 `command`、`args`，格式化和修复的 `command` | 只有 `${setting:<键>}` |
| `requires` 的 `program` | 只有整个值为 `${setting:<键>}` 的写法，见[需要的程序](/docs/manifest/requires.md#引用设置) |
| `when.gitHosts` 的一项 | 只有整个值为 `${setting:<键>}` 的写法，见[条件](/docs/manifest/when.md) |
| 进程权限的 `command` 和 `args` | 只有 `${plugin:dir}`，见[权限](/docs/manifest/permissions.md#插件自带的脚本) |

- 格式化和修复的命令行使用各自的占位符，例如 `{file}`。语言服务器、调试适配器、格式化和修复的命令行中出现 `${file:...}`、`${files:...}`、
  `${project:...}`、`${selection:...}`、`${host:...}`、`${plugin:...}` 或 `${input:...}` 时，该条目被丢弃并
  报告，说明中列出该处可用的写法。格式化和修复的命令行中 `${file:path}` 是个例外，与 `{file}` 相同。
- `file:`、`files:`、`project:`、`selection:`、`host:`、`plugin:`、`git:` 或 `picker:` 之后的名称不在上表中时，该条目被
  丢弃并报告。引用未声明的设置项时同样如此。
- 其他形式的 `${...}`，例如 `${HOME}`，不做替换，交由 shell 处理。`command` 中同时引用了变量时不能写
  `${HOME}`，可以写成 `$HOME`，见[命令](/docs/contributions/commands.md#执行方式)。

## 替换规则

| 位置 | 规则 |
| ---- | ---- |
| 插件命令的 `command` | 按所用 shell 的规则加引号，值作为一个完整参数 |
| 语言服务器、调试适配器、格式化、修复的 `command` | 按 Winc 的命令拆分规则加引号，值作为一个完整参数 |
| `args`、`cwd`、`env` 的值 | 原样替换 |

- 字符串和 `choice` 的值按文字替换，布尔值替换为 `true` 或 `false`，数值替换为其十进制写法。个别引用展开为
  零到多个参数，见[展开为参数](#展开为参数)。
- 路径采用命令运行所在主机的形式。远程项目中为远程主机上的路径。
- 批准记录的是替换前的声明，对不同文件运行同一命令不会再次询问。
- 默认不在运行前保存当前文档，命令读取的是磁盘上的文件内容。需要最新内容时使用 `save`，见
  [命令](/docs/contributions/commands.md#运行前保存)。
- 变量的值须为有效的 UTF-8 文本。

个别 shell 无法安全传递某些值，这时命令不运行并显示提示。由 Winc 直接启动的命令没有这些限制。

| 终端 shell | 不能传递的内容 |
| ---------- | -------------- |
| `cmd.exe` | 含有 `"`、`%`、`!` 或换行的值。引用了变量的 `command` 本身也不能含有 `'`、`%`、`!` 或 `^` |
| PowerShell | 含有 `"` 的值，同时含有空白并以 `\` 结尾的值，以及 `args` 中的空值 |
| Nushell | 写在单引号内的变量，其值不能含有单引号 |

## 变量与命令是否可用

命令引用的变量在当前没有值时，命令不出现在命令面板中，其快捷键不起作用，引用它的菜单项、按钮和对话框按钮
按命令不可用处理。

| 引用的变量 | 要求 |
| ---------- | ---- |
| `${file:...}` | 当前文档对应运行主机上的一个文件 |
| `${file:line}`、`${file:column}` 和选区的行列号 | 该文件已在编辑器中打开，不要求有选区 |
| `${selection:text}` | 命令作用的文档已在编辑器中打开，有非空的选区，且选中文本不超过 64 KiB |
| `${project:root}` | 已打开项目 |
| `${host:os}`、`${host:arch}` | 主机的系统和架构已识别，且架构是上表中的两种之一 |
| `${plugin:dir}` | 命令在本机运行，见[插件目录](#插件目录) |
| `${git:...}` | 从提供该值的 Git 菜单运行，见 [Git 变量](#git-变量) |

从右键菜单运行时，`${file:...}` 描述所点击的文件、目录或标签，光标和选区取该文档的光标和选区，对目录或多个
文件运行时没有选区，见[菜单](/docs/contributions/menus.md#所点击的对象)。

## 文件与项目

- `cwd` 以 `${file:dir}`、`${project:root}`、`${plugin:dir}` 或 `${file:nearest:<名称>}` 开头时，以该目录为
  起点，其余部分仍须符合[路径规则](/docs/start/layout.md#路径规则)。
- `${file:nearest:<名称>}` 的名称是单个文件名或目录名，不能含有 `/` 或 `\`，其余须符合路径规则，例如
  `${file:nearest:Cargo.toml}`、`${file:nearest:package.json}`、`${file:nearest:.git}`。
- 查找从当前文件所在目录开始逐级向上，当前文件在项目目录之内时到项目目录为止，否则到文件系统的根目录为止。
  远程项目中在远程主机上查找，各级一次问完。查找在运行时于后台进行，不阻塞界面。找不到时命令不运行，并提示
  「当前文件的上级目录中没有「<名称>」，命令不可用。」。
- `${files:paths}` 和 `${files:names}` 在 `args` 中只能单独作为一项，展开为每个目标各一个参数。在 `command`
  中展开为按 shell 规则加引号、以空格分隔的各项。不能用于 `cwd`、`env` 和 `output.path`。从命令面板、
  快捷键、标签或编辑区运行时，目标只有当前文件，此时命令同样要求当前文档对应一个文件。
- `${host:os}` 与 `${host:arch}` 按[主机的判定](/docs/manifest/platforms.md#主机的判定)确定主机。

## 光标与选区

行号和列号都从 1 起。列号按从行首起的字符（Unicode 标量值）计，不按字节或 UTF-16 单元计，与状态栏显示的
列号一致。没有选中文本时，选区的起点和终点都是光标。

下面的命令把光标位置交给外部工具。

```jsonc
{
  "id": "blame-line",
  "title": "Blame Current Line",
  "shell": false,
  "command": "git",
  "args": ["blame", "-L", "${file:line},${file:line}", "--", "${file:path}"],
  "cwd": "${file:dir}",
  "in": "background",
  "output": "notify"
}
```

## 插件目录

`${plugin:dir}` 是插件目录在本机上的路径，用于引用插件自带的脚本。

- 只能用于 `command`、`args` 和 `cwd`。写在 `env` 或 `output.path` 中时条目被丢弃并报告。
- 引用了它的命令只在本机运行。插件目录不在本机上、命令的基准目录位于 WSL 发行版或远程主机，或终端 shell 为
  `wsl.exe` 时，命令不可用。
- `${file:nearest:...}` 和 `${plugin:dir}` 不能用于输入的默认值。
- 启动插件自带脚本所需的权限见[权限](/docs/manifest/permissions.md#插件自带的脚本)。

## Git 变量

`${git:...}` 只有从 Git 视图的菜单运行命令时才有值，这些菜单的 `where` 见
[菜单](/docs/contributions/menus.md#git-菜单)。

| 变量 | 有值的菜单 |
| ---- | ---------- |
| `${git:repository}` | 全部 Git 菜单 |
| `${git:commit}` | 提交的菜单，以及属于某个提交的改动文件的菜单 |
| `${git:branch}` | 分支的菜单。远程分支的名称带着远程名，例如 `origin/main` |
| `${git:tag}` | 标签的菜单 |
| `${git:stash}` | 储藏的菜单 |

- 命令引用的每一个 Git 变量都有值时，命令才可用。从命令面板、快捷键、按钮或其他菜单运行时这些变量没有值，
  命令不可用，插件设置页面说明其原因为「只能从提供相应 Git 信息的 Git 菜单运行」。
- 从 Git 菜单运行的命令以仓库所在的主机为准。项目目录与仓库在同一主机上时基准目录为项目目录，否则为仓库的
  根目录。
- `${git:repository}` 展开为绝对路径，在 `output.path` 中只能写在开头。

## 引用设置

`${setting:<键>}` 引用本插件声明的设置项的当前值，`${input:<键>}` 引用运行时输入的值，替换规则相同。

- 机密设置只能在插件命令的 `env` 中引用，见[设置](/docs/contributions/settings.md#机密设置)。
- 程序名中含有引用时，条目须由 `"process"` 覆盖，见[权限](/docs/manifest/permissions.md#覆盖规则)。以
  `${plugin:dir}/` 开头的插件文件除外。

### 展开为参数

以下引用单独构成 `args` 中的一项，或交给 shell 的 `command` 中单独的一个词时，展开为零到多个参数。在
`command` 中每个参数按所用 shell 的规则单独加引号，在 `args` 中每个参数原样传递。

| 引用的设置或输入 | 展开为 |
| ---------------- | ------ |
| 写了 `flag` 的 `boolean` | 值为 `true` 时为 `flag` 的各项，为 `false` 时为 `offFlag` 的各项 |
| `flags` | 勾选的各个选项，按 `options` 的顺序排列 |
| `choice`，值为空文字，包括带 `discover` 而没有写 `auto` 时的「自动」 | 不代入参数 |

没有可代入的参数时，`args` 中的这一项和命令行中的这个词被去掉，不会留下空参数。带 `discover` 的 `choice`
写了 `auto` 时，「自动」代入 `auto` 的值，作为一个参数，见
[查找候选值](/docs/contributions/discover.md#自动代入的值)。

```jsonc
{ "key": "optimize", "title": "Optimize", "type": "boolean", "default": true,
  "flag": "-O2", "offFlag": ["-O0", "-g"] }
```

`"args": ["${setting:optimize}", "main.c"]` 在开启时传入 `-O2 main.c`，关闭时传入 `-O0 -g main.c`。

```jsonc
{ "key": "warnings", "title": "Warnings", "type": "flags", "default": ["-Wall"],
  "options": ["-Wall", "-Wextra", "-Werror"], "optionLabels": ["All", "Extra", "As errors"] }
```

`"command": "cc ${setting:warnings} main.c"` 只勾选 All 时运行 `cc -Wall main.c`，全部取消时运行 `cc main.c`。

```jsonc
{ "key": "std", "title": "Standard", "type": "choice", "default": "",
  "options": ["", "-std=c11", "-std=c17"], "optionLabels": ["Compiler default", "C11", "C17"] }
```

`"args": ["${setting:std}", "main.c"]` 选中 Compiler default 时只传入 `main.c`。

- 写了 `flag` 的布尔设置或输入和 `flags` 只能这样引用。写在一项或一个词的中间（例如
  `-W${setting:warnings}`）、引号之内、`"shell": false` 的 `command`、`cwd`、`env` 的值、`output.path`、输入的
  默认值，或语言服务器、调试适配器、格式化和修复的命令中时，条目无效并报告。`choice` 在这些位置仍按文字代入。
- `command` 中单独的一个词指前后是空格、制表符或命令的开头与结尾，且不在引号之内的词。引号只识别单引号和
  双引号。
- `flag`、`offFlag` 和 `flags` 的选项原样传递，不能引用变量。`flag` 和 `offFlag` 写成数组时不能为空，至多
  32 项。
- `flags` 不能用于 `when.settings` 和对话框行的 `when.values`。写了 `flag` 的布尔设置在条件中仍按 `true` 或
  `false` 比较。
- 带参数的进程权限按替换前的原文比较 `args` 的开头。展开为参数的引用不与权限中的任何一项相同，即使展开后
  与之相同，因此权限要求的参数须原样写在这些引用之前。交给 shell 的 `command` 以这样的引用开头时，展开后
  可能没有参数，使下一个词成为程序，条目须由 `"process"` 覆盖。
