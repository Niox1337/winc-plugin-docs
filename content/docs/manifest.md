---
title: "3. 清单"
weight: 30
---

## 3.1 格式

清单文件为 `plugin.json`，使用 UTF-8 编码的 JSONC，即在 JSON 的基础上允许 `//` 与 `/* */` 注释，
以及对象和数组末尾的逗号。

## 3.2 结构

```jsonc
{
  "$schema": "https://niox1337.github.io/winc-plugin-docs/schema/plugin.schema.json",
  "id": "acme.zig",
  "name": "Zig tools",
  "version": "1.2.0",
  "winc": ">=0.2.441,<0.3.0",
  "description": "Zig 语言支持",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "platforms": ["macos", "linux", "windows"],
  "requires": [],
  "problemPatterns": {},
  "contributes": {
    "themes": [],
    "languages": [],
    "grammarFragments": [],
    "languageServers": [],
    "formatters": [],
    "fixers": [],
    "snippets": [],
    "keybindings": [],
    "commands": [],
    "menus": [],
    "buttons": [],
    "settings": [],
    "inputs": [],
    "dialogs": []
  }
}
```

| 字段          | 类型   | 必需 | 说明                  |
| ------------- | ------ | ---- | --------------------- |
| `$schema`     | 字符串 | 否   | 结构说明地址，见 [3.11 节](/docs/manifest.md#311-结构说明与编辑器支持) |
| `id`          | 字符串 | 是   | 插件标识              |
| `name`        | 字符串 | 是   | 显示名称              |
| `version`     | 字符串 | 是   | 插件版本              |
| `winc`        | 字符串 | 是   | 支持的 Winc 版本范围  |
| `description` | 字符串 | 否   | 插件说明              |
| `permissions` | 数组   | 否   | 权限列表，见[第 4 节](/docs/permissions.md)   |
| `platforms`   | 数组   | 否   | 支持的系统，见 [3.7 节](/docs/manifest.md#37-platforms) |
| `requires`    | 数组   | 否   | 插件需要的程序，见 [3.12 节](/docs/manifest.md#312-requires) |
| `problemPatterns` | 对象 | 否 | 命名的问题模式，供命令按名称引用，见 [5.8 节](/docs/contributions/commands.md#命名的模式) |
| `contributes` | 对象   | 否   | 各项用法，见[第 5 节](/docs/contributions/_index.md)   |

## 3.3 `id`

插件标识用于记录启用状态、批准记录、设置值、主题标识与命令标识。

- 只含小写字母 `a-z`、数字 `0-9`、`.`、`-` 和 `_`。
- 不为空，不为 `.` 或 `..`，不以 `.` 结尾，不使用 [2.3 节](/docs/organization.md#23-路径规则)所列的 Windows 保留名。
- 宜采用「发布者.名称」的形式，例如 `acme.zig`。
- 插件发布后不应更改标识。标识更改后，Winc 将其视为另一个插件。

## 3.4 `name` 与 `description`

`name` 显示在插件页面、命令面板及工具来源说明中，不能为空或只含空白。`description` 显示在插件
页面的详细信息中。

## 3.5 `version`

插件版本须符合语义化版本 2.0.0：

- 形如 `主版本.次版本.修订号`，三段均为不带前导零的非负整数，例如 `1.2.0`。
- 可以附加预发布标识和构建元数据，例如 `1.2.0-beta.1`、`1.2.0+20261205`。
- `1.02.0`、`1.2`、`v1.2.0` 均无效。

用户的批准与插件版本绑定。版本变化后插件须重新启用，见 [7.3 节](/docs/enable-approve.md#73-批准)。

## 3.6 `winc`

`winc` 声明插件支持的 Winc 版本范围，由一个或多个比较式组成，以 `,` 分隔。全部比较式均成立时，
插件与当前 Winc 兼容。

| 比较式              | 含义   |
| ------------------- | ------ |
| `>=X.Y.Z`           | 不低于 |
| `>X.Y.Z`            | 高于   |
| `<=X.Y.Z`           | 不高于 |
| `<X.Y.Z`            | 低于   |
| `=X.Y.Z` 或 `X.Y.Z` | 等于   |

- 比较式中的版本须为完整的三段式版本。比较式两侧允许空格。
- 不支持 `^`、`~`、`*`、`||` 等写法。
- 写法有误时清单无效。
- 当前 Winc 版本不在范围内时，插件仍列于插件页面，状态为「不兼容」，其用法不加载，插件无法启用。

示例：`">=0.2.441,<0.3.0"` 表示支持 0.2.441 及以上、0.3.0 以下的版本。

## 3.7 `platforms`

`platforms` 声明插件支持的系统，取值为 `"macos"`、`"linux"`、`"windows"` 组成的数组。省略时
支持全部三种系统。

`languageServers`、`formatters`、`fixers`、`commands` 与 `keybindings` 的每个条目也可以写
`platforms`，限定该条目适用的系统。条目未写时沿用顶层的 `platforms`。条目所列的系统须包含在
顶层的列表中。

- 数组不能为空，不能含有重复或无法识别的值。顶层写法有误时清单无效，条目写法有误时只丢弃该条目。
- 语言服务器、格式化、修复和命令按程序所在的主机判定：本机项目为本机系统，WSL 项目为 Linux，
  远程项目为远程主机的系统。远程主机的系统尚未识别时，只有同时适用于 macOS 和 Linux 的条目生效。
- 快捷键始终按本机系统判定。
- 不适用于当前系统的条目不加载，也不作为问题报告。权限覆盖仍按条目所列的每一种系统检查，
  见 [4.2 节](/docs/permissions.md#42-覆盖规则)。
- 适用系统互不重叠的条目不冲突，见 [8.2 节](/docs/priority.md#82-插件之间的冲突)。因此同一语言或同一命令标识可以按系统分别提供。
- 菜单项和按钮没有 `platforms` 字段，按所引用的命令判定。命令在当前系统上不适用时，菜单项和按钮
  不显示，也不作为问题报告。需要单独按系统显示时，在 `when` 中写 `platforms`，见 [5.10 节](/docs/contributions/menus.md)。
- 命令需要在同一条目中按系统使用不同的值时，可以把 `command`、`args`、`cwd` 和 `env` 写成按系统取值的
  对象，见 [5.8 节](/docs/contributions/commands.md#按系统取值)，也可以引用 `${host:os}` 和 `${host:arch}`。
- 顶层 `platforms` 不含本机系统时，插件页面中注明「仅支持 …」。插件仍可开启，以便用于远程项目。

示例：Windows 上的 `typescript-language-server` 由 npm 安装为 `.cmd` 文件，须单独提供一项：

```jsonc
{
  "id": "acme.typescript",
  "name": "TypeScript language server",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [
    { "kind": "process", "command": "typescript-language-server" },
    { "kind": "process", "command": "typescript-language-server.cmd" }
  ],
  "contributes": {
    "languageServers": [
      {
        "language": "typescript",
        "command": "typescript-language-server --stdio",
        "platforms": ["macos", "linux"]
      },
      {
        "language": "typescript",
        "command": "typescript-language-server.cmd --stdio",
        "platforms": ["windows"]
      }
    ]
  }
}
```

## 3.8 `contributes`

`contributes` 为对象，其中每个字段是一个数组，对应一类用法。未知的字段名作为问题报告，
不影响其他字段。清单顶层的未知字段同样被忽略并报告。为与后续版本兼容，清单中不应加入自定义字段。

## 3.9 校验与错误处理

校验分为两级，单项错误不影响插件的其余部分。

**清单级错误。** 出现以下情况时，插件状态为「错误」，全部用法不加载：

- 文件不是有效的 JSONC，或顶层不是对象。前者报告解析停下的行、列和原因。
- `id`、`name`、`version`、`winc` 缺失、类型不符或格式无效。
- `description` 不是字符串。
- `permissions` 不是数组，或含有无法识别的权限。
- `platforms` 写法有误。
- 另一个已安装插件使用相同标识。按目录排序在后的插件报告此错误。

**条目级问题。** 出现以下情况时，只丢弃有问题的条目，问题列于插件页面中该插件的详细信息内：

- 某类用法不是数组。
- 某一条目缺少必需字段、类型不符或路径不合规。
- 条目的 `platforms` 写法有误，或含有顶层未列出的系统。
- 清单顶层 `requires` 的某一项写法有误，只忽略这一项，见 [3.12 节](/docs/manifest.md#312-requires)。
- 启动程序的条目未被权限覆盖。说明中写明能覆盖它的权限，例如取自设置的程序须由 `"process"` 覆盖。
- 条目引用了未声明的设置项。
- 条目与其他插件的用法冲突。
- 快捷键的写法或目标无效。
- 主题文件无法读取，或含有无法识别的键或颜色。

**被忽略的内容。** 以下内容不影响加载，同样列于插件页面中，清单编辑器中显示为警告：

- 条目或清单顶层的未知字段，被忽略。名称与某个可用字段相近时，说明中给出该字段。
- 同一对象中重复出现的键，只有最后一个生效。

每个问题写明所在的条目、字段、原因和可用的写法。条目写成 `<用法>[<序号>]`，序号从 1 起，有标识、
键或语言时附在其后，例如：

```text
commands[2]（build）：缺少必需的字段「in」，可用的取值为 "terminal" 或 "background"
```

清单顶层 `requires` 的各项同样写成 `requires[<序号>]`，附上 `program`。不属于任何条目的问题，例如顶层的未知
字段，在插件页面中以 `plugin.json：` 开头。

一个条目无效时，引用它的条目随之被丢弃，问题写明所引用的条目有错误并指出它的位置，而不是说它没有声明。
例如设置 `interpreter` 无效时，引用它的命令报告为：

```text
commands[1]（test）：「env.PYTHON」引用的设置 "interpreter" 有错误，见 settings[1]
```

设置、输入、命令和对话框都是如此。运行无效命令或打开无效对话框的快捷键、菜单、按钮和对话框按钮同样随之
被丢弃，并指向该命令或对话框。修正被引用的条目后，这些问题一并消失。

## 3.10 多语言

插件可以附带界面文字的翻译，按 Winc 当前的界面语言显示标题、说明和按钮文字。

### 语言文件

翻译放在插件目录下的 `locales/` 中，每种语言一个文件，文件名为 `<语言标记>.json`，例如
`en-US.json`、`zh-CN.json`、`zh.json`。文件为 JSONC，顶层是一个对象，把键映射到字符串。键的规则与
设置标识相同。

- 文件路径须满足 [2.3 节](/docs/organization.md#23-路径规则)的规则，不能是符号链接。
- 每个文件不超过 64 KiB，每个插件最多读取 32 个语言文件。
- 不是有效的 JSONC、顶层不是对象、含有无效的键或非字符串的值，或超过大小的文件整个被忽略，并作为
  插件的问题报告。文件名不是有效语言标记的文件被忽略，不报告。

### 引用

清单中可翻译的字段写成 `"%<键>%"` 时，Winc 从语言文件中查找对应的文字。整个值须恰好是一个引用，
其他写法按原文显示，不做部分替换。

可翻译的字段：

| 位置                 | 字段                                                        |
| -------------------- | ----------------------------------------------------------- |
| 清单顶层             | `name`、`description`，`requires` 中的 `message`            |
| `settings`           | `title`、`description`、`placeholder`、`patternMessage`、`optionLabels` |
| `inputs`             | `title`、`description`、`placeholder`、`patternMessage`、`optionLabels` |
| `commands`           | `title`、`confirm`，`requires` 中的 `message`               |
| `menus`、`buttons`   | `title`                                                     |
| `dialogs`            | `title`、`description`，按钮行的 `title`、`description`、`label`，底部按钮的 `title` |

标识、命令、参数、路径、`when`、`options` 的值和默认值等其他字段不翻译，其中的 `%...%` 按普通文字处理。

### 查找顺序

以当前界面语言为准，依次查找：

1. 与界面语言完全相同的文件，例如 `zh-CN.json`。
2. 只有语言部分的文件，例如 `zh.json`，然后是同一语言的其他文件：先取文字相同的，再取地区相同的，
   其余按语言标记的顺序。中文的语言标记没有写出文字时，`zh-TW`、`zh-HK` 和 `zh-MO` 按繁体处理，其他按
   简体处理，因此界面为 `zh-CN` 时 `zh-Hans.json` 先于 `zh-TW.json`。
3. `en-US.json`，然后是 `en.json`。

所有文件中都没有该键时，字段显示 `%<键>%` 原文，插件页面中报告「缺少语言键：<键>」，每个键只报告一次。
名称、标题和按钮行的 `label` 找到的译文为空白，或 `confirm` 找到的译文超过 500 个字符时，同样显示
`%<键>%` 原文并报告。缺少翻译不会使条目无效。

在设置中切换界面语言后，插件的文字立即更新，不需要重启，批准记录和保存的值不受影响。插件名称的
排序使用翻译后的名称。开发插件修改语言文件后，与修改清单一样自动重新加载。

### 选项文字

`choice` 和 `flags` 类型的设置和运行时输入可以写 `optionLabels`，为 `options` 中的每一项提供显示文字。
`optionLabels` 为字符串数组，长度须与 `options` 相同，每一项可以是 `%<键>%` 引用。菜单、复选框和对话框中
显示 `optionLabels` 的文字，保存的值、`${setting:...}`、`${input:...}`、默认值和校验仍使用 `options`
中的值。长度不符或含有非字符串项的条目无效。未写 `optionLabels` 时显示选项的值。

### 最小示例

```jsonc
// plugin.json
{
  "id": "acme.studio",
  "name": "%plugin.name%",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "clang++" }],
  "contributes": {
    "settings": [
      {
        "key": "profile",
        "title": "%profile.title%",
        "type": "choice",
        "options": ["debug", "release"],
        "optionLabels": ["%profile.debug%", "%profile.release%"],
        "default": "debug"
      }
    ],
    "commands": [
      { "id": "build", "title": "%build.title%", "command": "clang++", "args": ["--profile=${setting:profile}"], "in": "terminal" }
    ]
  }
}
```

```jsonc
// locales/en-US.json
{
  "plugin.name": "Build Studio",
  "profile.title": "Profile",
  "profile.debug": "Debug",
  "profile.release": "Release",
  "build.title": "Studio: Build"
}
```

```jsonc
// locales/zh-CN.json
{
  "plugin.name": "构建工作室",
  "profile.title": "构建配置",
  "profile.debug": "调试",
  "profile.release": "发布",
  "build.title": "Studio：构建"
}
```

界面语言为中文时，设置项显示为「构建配置」，菜单中为「调试」和「发布」，命令代入的仍是 `debug` 或
`release`。

## 3.11 结构说明与编辑器支持

清单的结构以 JSON Schema（draft 2020-12）描述，地址为：

```text
https://niox1337.github.io/winc-plugin-docs/schema/plugin.schema.json
```

在清单顶层写入 `"$schema"` 指向该地址后，支持 JSON Schema 的编辑器可以校验清单并补全字段。Winc
读取清单时忽略 `$schema`。

Winc 自身也为清单提供检查与补全。名为 `plugin.json` 且满足以下任一条件的文档按插件清单处理：

- 位于已安装插件的目录中。
- 位于已登记的开发插件目录中，见[第 10 节](/docs/develop.md)。
- 顶层 `$schema` 的值以 `plugin.schema.json` 结尾。

文档打开、改名或另存时判断一次，其他文档不受影响。按插件清单处理的文档具有以下行为：

- **实时检查。** 停止编辑约 0.3 秒后，Winc 以加载插件时相同的规则检查编辑中的内容，把问题显示为
  编辑器中的诊断，来源为「Winc」。问题标在所指的键或值上。路径中途的部分不存在时，标在已找到的最深
  一层的开头。JSONC 语法错误标在解析停下的位置。清单级错误与条目级的无效条目为错误，其余为警告。
  这些诊断与语言服务器的诊断分开保存，互不覆盖。
- **命令目标。** 实时检查还核对菜单、按钮、快捷键与对话框按钮的 `command`：以本插件标识加 `.` 开头的
  须是本插件中的命令，`dialog:` 引用本插件时须是本插件中的对话框，不带 `.` 的须是本插件的命令或内置
  命令，否则报告为错误。指向其他插件的命令和代码片段不检查。
- **补全。** 在对象中补全当前位置可用的字段名，并显示字段说明。插入的形式为 `"字段名": `，光标停在
  值的位置。光标位于有固定取值的字符串中时，补全可用的取值。同时运行 JSON 语言服务器时，两者的
  候选合并显示，同名候选只保留一项。

检查只针对清单本身。主题文件、语言文件等其他文件中的问题仍在插件页面中显示，见
[12.1 节](/docs/diagnostics.md#121-插件页面中的提示)。

## 3.12 `requires`

`requires` 声明插件需要的程序。用户运行命令时，Winc 先确认这些程序存在。有程序找不到时命令不运行，
Winc 显示提示：消息写出插件名称、找不到的程序和没有运行的命令，下方是插件给出的说明，按钮「安装方法」
在浏览器中打开插件给出的页面。程序来自有值的设置时，按钮改为「打开设置」，打开插件的设置页面并定位到
该设置。Winc 只确认程序或文件存在，不运行它们。

| 字段       | 类型   | 必需 | 说明                                                                 |
| ---------- | ------ | ---- | -------------------------------------------------------------------- |
| `program`  | 字符串 | 是   | 程序名，不含路径和参数，例如 `cargo`。也可以整个写成 `${setting:<键>}`，见下文「引用设置」 |
| `fallback` | 字符串或按系统取值的对象 | 否 | 引用的设置为空时查找的程序名，只能与引用设置的 `program` 一起使用，见下文「引用设置」 |
| `message`  | 字符串 | 否   | 提示和插件页面中显示的说明，至多 500 个字符，可以写成 `%键%` 由语言文件翻译 |
| `url`      | 字符串 | 否   | 安装或帮助页面的地址，须为带主机名的 `https://` 地址                 |

- `requires` 至多 16 项，同一列表中 `program` 的写法不能重复。
- 程序名的规则与[进程权限](/docs/permissions.md#41-进程权限)中的程序名相同。
- 命令也可以写 `requires`，见 [5.8 节](/docs/contributions/commands.md#需要的程序)。命令实际需要的程序是清单顶层的列表加上
  命令自己的列表，命令写了与顶层相同的 `program` 时，以命令的这一项代替顶层的那一项。
- 顶层写法有误的项被忽略并作为问题报告，其余各项照常生效。问题标在出错的字段上：未知的键、空的或无效的
  `program`、不是 `https://` 的 `url`，以及重复的 `program`。`winc plugin check` 报告同样的问题。

### 何时查找

- 用户运行命令时。从命令面板、快捷键、菜单、按钮和对话框运行时都会查找，查找先于运行时输入、确认和
  保存。保存时运行的命令（`runOnSave`）同样先查找。
- 插件提供的格式化、修复和语言服务器将要使用时。程序找不到时这一项跳过，不运行。提交前的格式化同样
  跳过这一项。
- 打开插件页面时，见下文「插件页面」。
- 启动 Winc、打开项目和加载插件时不查找。命令、菜单项和按钮不因程序找不到而隐藏。

用户运行命令、手动格式化或修复，以及要求启动语言服务器时，每次都提示。保存时自动运行的命令、保存时
格式化和修复，以及打开文件时启动的语言服务器，在同一窗口中对同一项目的同一程序只提示一次，不在每次
保存时重复提示。

### 查找的位置

查找在命令运行的主机上进行：本机项目在本机，WSL 项目在发行版内，远程项目在远程主机上。格式化和修复
在文件所在的主机上查找，语言服务器在服务器根目录所在的主机上查找。本机项目的命令经 WSL 的 shell 运行时
无法确定发行版，不查找。

程序名先在项目中查找，再按 `PATH` 查找，与查找工具本身的方式相同：

- 命令和插件页面查看插件的语言服务器、格式化和修复的 `localBin` 列出的全部目录。插件没有写 `localBin` 时
  只按 `PATH` 查找。
- 格式化和修复查看自己的 `localBin`，没有写时查看 `node_modules/.bin`、`.venv/bin` 和 `venv/bin`，见
  [5.5 节](/docs/contributions/formatters.md#项目中的程序)。
- 语言服务器查看自己的 `localBin`，见 [5.4 节](/docs/contributions/language-servers.md#项目中的程序)。

无法查询时，例如远程主机没有应答，不阻止运行。

### 引用设置

`program` 整个写成 `${setting:<键>}` 时，查找的对象由该设置的当前值决定。引用的设置须为 `file` 类型，或
每个选项都是程序名、绝对路径或以 `~/` 开头的路径的 `choice` 类型，选项也可以是空文字。引用其他设置、
未声明的设置，或引用只是值的一部分时，该项无效。

- 设置的值是绝对路径或以 `~/` 开头的路径时，该文件须存在。`~/` 相对于运行主机上用户的主目录。
- 设置的值是相对路径时，相对于运行主机上的项目目录，不相对于 Winc 自身的工作目录。该主机上没有打开的
  项目时，命令和格式化、修复相对于当前文件所在的目录，再无当前文件时相对于用户主目录。语言服务器相对于
  服务器根目录。
- 以 `~` 加用户名开头的路径，例如 `~alice/bin/python3`，无法确认，不阻止运行。
- 设置的值是程序名时，与 `program` 写程序名时一样查找。
- 设置为空时查找 `fallback`。没有 `fallback` 时查找该设置的 `discover.auto`，与运行时代入的值相同，见
  [6.7 节](/docs/settings.md#自动代入的值)。两者都没有时这一项无需查找。
- `fallback` 可以写成以 `macos`、`linux`、`windows` 和 `default` 为键的对象，每个值都是程序名。按查找的主机的
  系统取值，没有该系统的键时取 `default`，主机的系统尚未识别时同样取 `default`。没有可取的值时与没有写
  `fallback` 相同，查找 `discover.auto`。例如 `"fallback": { "windows": "py", "default": "python3" }`。
- 提示和插件页面写出实际查找的对象：设置有值时为设置的值，为空时为 `fallback` 或 `discover.auto`。
- 判断重复时比较 `program` 的写法，因此两项可以引用不同的设置。

示例：插件的脚本使用设置中的 Python 解释器，未设置时使用 `PATH` 中的 `python3`。设置为 `choice` 并写了
`discover.auto` 时不必写 `fallback`，见 [6.7 节](/docs/settings.md#示例python-解释器)。

```jsonc
{
  "id": "acme.pyscripts",
  "name": "Python scripts",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": ["process"],
  "requires": [
    {
      "program": "${setting:python}",
      "fallback": "python3",
      "message": "%requires.python%",
      "url": "https://www.python.org/downloads/"
    }
  ],
  "contributes": {
    "settings": [
      { "key": "python", "title": "Python 解释器", "type": "file", "default": "", "placeholder": "python3" }
    ],
    "commands": [
      {
        "id": "report",
        "title": "Project Report",
        "command": "sh",
        "args": ["${plugin:dir}/report.sh"],
        "env": { "PYTHON": "${setting:python}" },
        "in": "terminal"
      }
    ]
  }
}
```

```jsonc
// locales/zh-CN.json
{
  "requires.python": "插件的脚本需要 Python 3.11 或更高版本。"
}
```

`report.sh` 用 `"${PYTHON:-python3}"` 运行脚本。未设置解释器时，运行命令前在 `PATH` 中查找 `python3`。
设置为 `/opt/homebrew/bin/python3.12` 而该文件不存在时，命令不运行，提示
「Python scripts：未找到「/opt/homebrew/bin/python3.12」，「Project Report」没有运行」，下方为说明，按钮「打开设置」
定位到「Python 解释器」设置。

### 插件页面

插件页面的「需要的程序」一组列出插件和它的各命令需要的程序，同一程序只列一次。每行写出程序名或路径
和查找结果：「正在查找…」「已找到」「未找到」或「无法查找」。

- 未找到和无法查找的行在下方显示说明。写了 `url` 的行带有「安装方法…」链接，点击后在浏览器中打开。
  已找到和正在查找的行不显示说明和链接。
- 引用设置的行注明来源。设置有值时写作「来自设置「Python 解释器」」，设置为空而查找 `fallback` 时写作
  「Python 解释器：自动（python3）」。

打开插件页面和插件的设置改变时在后台查找，不影响页面的显示。查找在当前项目所在的主机上进行，没有打开
项目时在本机，先查看插件的 `localBin` 列出的目录，再按 `PATH` 查找。
