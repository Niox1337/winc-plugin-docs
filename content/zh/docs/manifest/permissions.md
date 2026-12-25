---
title: "权限"
weight: 30
aliases:
  - "/docs/permissions/"
---

`permissions` 列出插件需要的权限。用户开启插件时看到这份列表并决定是否批准，Winc 只加载被权限覆盖的条目。

## 权限种类

| 写法 | 含义 | 批准时的显示 |
| ---- | ---- | ------------ |
| `"process"` | 可以启动任意程序 | 启动程序 |
| `{ "kind": "process", "command": "<程序名>" }` | 只能启动指定程序 | 启动 <程序名> |
| `{ "kind": "process", "command": "<程序>", "args": [...] }` | 只能不经 shell 启动指定程序，参数须以所列各项开头 | 启动 <程序> <参数…> |
| `"file"` 或 `{ "kind": "file", "scope": "workspace" }` | 读写当前工作区目录内的文件 | 读写工作区目录内的文件 |
| `{ "kind": "file", "scope": "all" }` | 读写本机和工作区所在主机上所有可访问的文件 | 读写本机和工作区 SSH 主机上所有可访问的文件 |
| `"edit"` | 经编辑器修改工作区内的文本文件 | 修改工作区内的文件 |
| `"keys"` | 读取在文本编辑区中键入的按键 | 读取在编辑区中键入的按键 |
| `"commands"` | 执行编辑器命令，向编辑区输入按键，设置选区 | 执行编辑器命令，向编辑区输入按键 |
| `"projects"` | 列出最近的项目和其他窗口打开的项目，并打开它们 | 查看最近的项目和其他窗口打开的项目，并打开它们 |

- 进程权限用于一切启动外部程序的条目，即语言服务器、调试适配器、格式化、修复、命令、选项的列出命令、快速打开来源的命令和
  代码插件的 `main`。
  本页说明进程权限。
- `file`、`edit`、`keys`、`commands` 和 `projects` 只对代码插件有意义，它们限定代码插件通过协议提出的请求，见
  [代码插件的权限](/docs/code-plugins/permissions.md)。
- `permissions` 中可以同时列出多项，重复项会被合并。无法识别的权限使清单无效。
- 批准时 `${plugin:dir}` 显示为「<插件目录>」。含有空白、引号、`<` 或 `>` 的程序名和参数加上引号显示，以便
  分清各项的边界。权限中含有控制字符时清单无效。
- 插件设置页「提供」一组的「可启动的程序」一行和社区插件确认对话框只列出程序，不带「启动」，`"process"` 写作
  「任意程序」。

## 覆盖规则

一个启动程序的条目在满足以下任一条件时被覆盖。

1. 插件声明了 `"process"`。
2. 插件声明了 `{ "kind": "process", "command": P }`，且条目的命令行是单一程序，其程序名与 `P` 相同。
3. 插件声明了 `{ "kind": "process", "command": P, "args": A }`，条目是 `"shell": false` 的命令，程序与 `P` 相同，
   且 `args` 的开头逐项与 `A` 相同。

调试适配器只能由 `"process"` 覆盖，见[调试适配器](/docs/contributions/debuggers.md#权限)。

未被覆盖的条目被丢弃，插件页面写明原因，例如带参数的权限只覆盖 `"shell": false` 的命令，或命令的 `args` 与
权限要求的开头不符。条目适用于多种系统时，须在每一种系统的规则下都被覆盖。

### 程序名

程序名是命令行的第一个词。

- 权限中的程序名 `P` 只能由字母、数字和 `. _ - +` 组成，只覆盖在 `PATH` 中查找的同名程序。
- 条目的程序名含有 `/` 或 `\`，或在 Windows 上含有 `:` 时是一个程序路径，不由程序名权限覆盖，即使路径的最后
  一部分与 `P` 相同。启动程序路径的条目须由 `"process"` 覆盖，插件自带的程序用下文
  [插件自带的脚本](#插件自带的脚本)中的写法。
- 程序名本身引用了设置值时，条目只能由 `"process"` 覆盖，见[变量](/docs/manifest/variables.md#引用设置)。
- 在 Windows 上，比较不区分大小写，没有扩展名的程序名按 `<程序名>.exe` 比较。因此 `zls` 覆盖 `zls` 与
  `zls.exe`，但不覆盖 `zls.cmd`，`prettier.cmd` 只覆盖 `prettier.cmd`。只由数字组成的后缀不算扩展名，例如
  `python3.12` 按 `python3.12.exe` 比较。

### 单一程序

「单一程序」的判定按命令行的执行方式区分。

- **插件命令**的命令行交由 shell 执行。只有由一个程序和普通参数组成的命令行才算单一程序。含有以下任一内容的
  命令行不算单一程序，须由 `"process"` 覆盖。这些内容包括管道和命令分隔符（如 `|`、`&&`），重定向（`<`、`>`），
  命令替换与变量（`$`、反引号、`%`），通配符（`*`、`?`、`[`），其他 shell 特殊字符，以及换行。引号可用于包住
  含空格的参数。
- **语言服务器、调试适配器、格式化和修复**的命令行不经过 shell，由 Winc 拆分为参数。第一个参数即程序名，其余参数及
  `{file}` 等占位符均视为普通参数。
- **`"shell": false` 的插件命令**以 `command` 为程序名，`args` 中的各项均视为普通参数，见
  [命令](/docs/contributions/commands.md#直接启动)。
- **选项的列出命令**，即 `discover` 中的 `command`，按插件命令的规则判断，包括 shell、`"shell": false` 和按
  系统取值的规则。不被覆盖时该设置或输入无效，插件页面注明原因。`files` 和 `path` 只列出已有的文件，不启动
  程序，不需要权限。见[查找候选值](/docs/contributions/discover.md)。

### 环境变量

插件命令、语言服务器和调试适配器的 `env` 设置以下变量时，条目只能由 `"process"` 覆盖，因为这些变量会改变程序的查找方式，
或使程序和它启动的解释器加载其他代码。

- `PATH`、`PATHEXT`、`ComSpec`、`PSModulePath`、`HOME`、`ZDOTDIR`、`ENV`、`BASH_ENV`、`SHELLOPTS`、
  `BASHOPTS`、`PS4`、`XDG_CONFIG_HOME`、`XDG_CONFIG_DIRS`、`XDG_DATA_DIRS`、`GCONV_PATH`。
- `NODE_OPTIONS`、`NODE_PATH`、`VSCODE_INSPECTOR_OPTIONS`、`PYTHONPATH`、`PYTHONHOME`、`PYTHONSTARTUP`、
  `PERL5OPT`、`PERL5LIB`、`PERLLIB`、`RUBYOPT`、`RUBYLIB`、`LUA_INIT`、`JAVA_TOOL_OPTIONS`、`JDK_JAVA_OPTIONS`、`_JAVA_OPTIONS`。
- 以 `LD_`、`DYLD_` 或 `BASH_FUNC_` 开头的变量。

变量名的比较不区分大小写。用户撤销 `"process"` 后，设置了这些变量的命令同样不再被覆盖。

### Windows 上实际启动的程序

插件条目在 Windows 上启动的程序与上述比较规则一致，本机与远程 Windows 主机相同。

- 没有扩展名的程序只查找 `<程序名>.exe`，不按 `PATHEXT` 尝试 `.cmd`、`.bat` 等扩展名。`PATH` 中排在前面的
  同名 `.cmd` 或 `.bat` 文件不会被使用。
- 写明扩展名的程序，例如 `prettier.cmd`、`gradlew.bat`，只查找该文件。
- 插件命令交由 shell 执行前，Winc 把命令行的第一个词换成上述文件。PowerShell 中同名的别名、函数或脚本不会
  代替它运行。
- 语言服务器和格式化设置中的「未找到」提示使用同一查找规则。
- 用户在设置中填写的命令不受此规则影响，仍按 `PATHEXT` 查找。

## 插件自带的脚本

较长的命令可以写成插件目录中的脚本，以 `${plugin:dir}` 引用，再用带 `args` 的权限只允许以指定的解释器启动
这个脚本。

```jsonc
{
  "id": "acme.rust-tests",
  "name": "Rust tests",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "sh", "args": ["${plugin:dir}/scripts/test.sh"] },
    { "kind": "process", "command": "powershell",
      "args": ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "${plugin:dir}/scripts/test.ps1"] }
  ],
  "contributes": {
    "commands": [
      {
        "id": "test-file",
        "title": "Test Current File",
        "shell": false,
        "command": { "default": "sh", "windows": "powershell" },
        "args": {
          "default": ["${plugin:dir}/scripts/test.sh", "${file:path}", "${file:nearest:Cargo.toml}"],
          "windows": ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File",
                      "${plugin:dir}/scripts/test.ps1", "${file:path}", "${file:nearest:Cargo.toml}"]
        },
        "in": "terminal",
        "problemPattern": "winc:rustc"
      }
    ]
  }
}
```

- 带 `args` 的权限只覆盖 `"shell": false` 的命令。`P` 是程序名时按上文的程序名规则比较。`P` 以
  `${plugin:dir}/` 开头时须与命令的 `command` 原文相同，这时可以省略 `args`，表示以任意参数直接启动该文件。
- `args` 按替换变量之前的原文逐项比较，命令的参数须以这几项开头，之后可以有其他参数。上例只允许
  `sh <插件目录>/scripts/test.sh …`，不允许 `sh -c …` 或启动其他脚本。
- 展开为参数的引用不与权限中的任何一项相同，即使展开后与之相同，见
  [变量](/docs/manifest/variables.md#展开为参数)。例如
  `{ "kind": "process", "command": "git", "args": ["status"] }` 覆盖 `"args": ["status", "${setting:format}"]`，
  不覆盖 `"args": ["${setting:format}", "status"]`。
- 权限中只能引用 `${plugin:dir}`，引用其他变量时清单无效。`${plugin:dir}` 可以出现在 `args` 的任意一项中，
  在 `command` 中只能写在开头，其后的部分须符合[路径规则](/docs/start/layout.md#路径规则)。
- 交由 shell 执行的命令不受带 `args` 的权限覆盖。`{ "kind": "process", "command": "sh" }` 这样的单个程序权限
  仍然覆盖以任何参数启动 `sh`，只声明带 `args` 的权限才能把 `sh` 限定在插件自带的脚本上。
- 脚本是插件文件的一部分，与清单一同安装和更新。`winc plugin pack` 会把命令和权限以 `${plugin:dir}/` 引用的
  脚本一并打包并保留可执行位，见[命令行工具](/docs/usage/cli.md#pack)。引用 `${plugin:dir}` 的命令只在本机
  运行。
- 上例的脚本中运行 cargo 时，建议加上 `--message-format=short`，`winc:rustc` 能从每一行中取得问题的级别和
  说明，见[问题模式](/docs/contributions/problem-patterns.md#内置模式)。

## 最小示例

下面的插件只允许启动 `zls` 和 `zig`。

```jsonc
{
  "id": "acme.zig",
  "name": "Zig tools",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "zls" },
    { "kind": "process", "command": "zig" }
  ],
  "contributes": {
    "languageServers": [{ "language": "zig", "command": "zls" }],
    "formatters": [{ "language": "zig", "command": "zig fmt --stdin" }]
  }
}
```

开启该插件时，确认对话框逐项列出两项权限。

![开启 acme.zig 时的确认对话框](/images/g43-consent-permissions.png)

## 声明原则

- 插件只应声明实际需要的权限。只含主题、文件类型、语言定义或快捷键的插件不应声明进程权限。
- 能以单个程序的权限覆盖时，应优先声明单个程序的权限，而非 `"process"`。
- 插件说明中应列出插件会启动的程序，以及用户需要预先安装的软件。
- 开启非开发插件时，Winc 对每个版本都会先请用户勾选确认一次，无论该插件是否声明了权限，见
  [启用与批准](/docs/usage/enable-approve.md#批准)。
