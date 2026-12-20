---
title: "运行时输入"
weight: 150
---

有些值只有用户在运行时才能给出，例如编译的输出文件、包含目录或目标名称。`inputs` 声明这些字段，
引用了它们的命令运行前，Winc 显示一个对话框请用户填写。对话框完全由 Winc 绘制，插件只提供字段的
类型、标识、标题和默认值，不能指定布局或样式。`inputs` 由插件的全部命令共用，每个插件最多 16 项。

| 字段          | 类型       | 必需 | 说明                                                                                     |
| ------------- | ---------- | ---- | ---------------------------------------------------------------------------------------- |
| `key`         | 字符串     | 是   | 插件内的输入标识，规则同设置标识，不能与本插件的设置标识相同                             |
| `title`       | 字符串     | 是   | 对话框中显示的标题                                                                       |
| `description` | 字符串     | 否   | 显示在标题下方的说明                                                                     |
| `type`        | 字符串     | 是   | 见下表                                                                                   |
| `default`     | 与类型一致 | 否   | 默认值，也可以引用本插件的设置。`file` 和 `folder` 还可以写候选路径数组，见[候选默认值](#候选默认值) |
| `required`    | 布尔值     | 否   | 是否必须填写，默认为 `true`。只对 `text`、`file`、`folder`、`saveFile` 和 `secret` 有效。带 `discover` 的 `choice` 写 `true` 时，一项也没有找到时提示所需的程序，见[查找候选值](/docs/contributions/discover.md#须选择的输入) |
| `remember`    | 布尔值     | 否   | 是否允许按项目记住，默认为 `true`。为 `false` 时该字段从不保存，每次运行都询问           |

| `type`     | 值                   | 对话框中的控件         | 附加字段                                         |
| ---------- | -------------------- | ---------------------- | ------------------------------------------------ |
| `text`     | 字符串               | 文本框                 | `placeholder` 为空白时显示的提示。`pattern` 和 `patternMessage` 见[设置](/docs/contributions/settings.md#声明) |
| `number`   | 有限数值             | 数值输入框             | `min` 和 `max` 为可选的范围，`min` 不得大于 `max`。`integer` 为 `true` 时只接受整数 |
| `boolean`  | `true` 或 `false`    | 复选框                 | `flag` 和 `offFlag` 为作为整个参数引用时代入的参数，见[变量](/docs/manifest/variables.md#展开为参数) |
| `choice`   | `options` 中的一项，带 `discover` 时见[查找候选值](/docs/contributions/discover.md) | 菜单 | `options` 在没有 `discover` 时必需，非空且不重复。`optionLabels` 为可选的显示文字，见[多语言](/docs/manifest/localization.md#选项文字)。`discover` 在打开菜单时查找候选值 |
| `flags`    | `options` 中任意几项组成的数组 | 每个选项一个复选框 | `options` 必需，规则同 `flags` 设置，见[设置](/docs/contributions/settings.md#声明)。`optionLabels` 同 `choice` |
| `file`     | 已有文件的路径       | 文本框和「浏览」按钮   | `extensions` 可选，为小写的扩展名列表，不含开头的点号，可以含多段 |
| `folder`   | 已有文件夹的路径     | 文本框和「浏览」按钮   | 无                                               |
| `saveFile` | 将要创建或覆盖的文件 | 文本框和「浏览」按钮   | `extensions` 同上 |
| `secret`   | 字符串               | 遮盖内容的文本框       | `placeholder`、`pattern`、`patternMessage` 同 `text` |

- `text`、`file`、`folder` 和 `saveFile` 的 `default` 可以使用[变量](/docs/manifest/variables.md)中的 `${file:...}`、
  `${project:root}`、`${host:...}` 以及 `${setting:<key>}`，在对话框打开时展开。`${selection:text}` 和 `${input:...}`
  不能用于默认值。变量在当时不可用时，该字段留空。
- `number`、`boolean`、`choice` 和 `flags` 的 `default` 可以写成字符串 `"${setting:<key>}"`，整个值只能是这一个
  引用。所引用的设置须为同类型，即 `number` 引用 `number` 设置，`boolean` 引用 `boolean` 设置，`choice`
  引用 `choice` 或 `string` 设置，`flags` 引用 `flags` 设置。设置的当前值不满足字段的范围或不在 `options`
  中时，按没有默认值处理。
- `flags` 的 `default` 也可以直接写成选项组成的数组，同一选项只能出现一次。
- 没有默认值时，`boolean` 为未勾选，`choice` 为第一项，带 `discover` 的 `choice` 为空文字「自动」，`flags`
  不勾选任何一项，`text` 和路径字段为空，`number` 为空。
- `secret` 输入不能有 `default`，`remember` 只能省略或为 `false`。对话框每次打开时该字段为空，值从不
  保存。`${input:<key>}` 引用机密输入时只能用于 `env` 的值，见[设置](/docs/contributions/settings.md#机密设置)。
- `key` 无效或重复、缺少 `title`、`type` 未知、`default` 与类型、范围、`integer` 或 `pattern` 不符、`options` 有误、`min` 大于
  `max`、含有该类型不允许的字段的条目无效，被丢弃并报告。超出 16 项的条目同样被报告。未知字段被忽略并
  作为问题报告，条目照常加载。

## 候选默认值

`file` 和 `folder` 的 `default` 可以写成字符串数组，列出 1 至 16 个候选路径，取第一个存在的作为默认值。

```jsonc
"inputs": [
  { "key": "entry", "title": "Entry file", "type": "file", "extensions": ["py"],
    "default": ["main.py", "app.py", "manage.py", "src/*/__main__.py"] }
]
```

- 每个候选路径的写法与 `when` 的 `projectFiles` 相同，见[条件](/docs/manifest/when.md#projectfiles)。路径相对于项目目录，以 `/`
  分隔，至多 8 段，每段可以用 `*`。不能含有变量，不能以 `~` 开头，不能是绝对路径。
- 按数组顺序取第一个有匹配的候选。同一段中的 `*` 匹配多项时，按名称的字节序逐个尝试，取第一个满足
  要求的路径。
- `file` 只匹配普通文件，并须符合 `extensions`。`folder` 只匹配目录。种类或扩展名不符的条目跳过。
  中间各段经过的符号链接按目录处理，最后一段的符号链接按所指对象判断。
- 候选路径与 `projectFiles` 一同在后台检查，共用每次检查至多列出 256 个目录的上限，目录中的条目变化
  后随之更新。打开对话框和运行命令时只读取检查结果，不访问磁盘。远程项目和 WSL 项目同样适用。
- 没有候选存在、检查尚未完成或未打开项目时，该字段没有默认值。必填的字段因此显示对话框，由用户选择。
- 对话框中按相对于项目的路径显示，命令中代入绝对路径。选择的值与当时的候选结果相同时不保存，以后
  继续跟随候选。
- 已经打开的对话框不随检查结果更新，下一次打开或运行时使用新的结果。
- 数组为空、超过 16 项，或某一项写法有误时，该输入无效并报告。其他类型的输入不能写数组。

## 引用

`${input:<key>}` 只能用于插件命令的 `command`、`args`、`cwd`、`env` 的值和 `output` 的 `path`，替换规则与
`${setting:...}` 相同，见[变量](/docs/manifest/variables.md#引用设置)。布尔值替换为 `true` 或 `false`，数值替换为其
十进制写法。写了 `flag` 的布尔输入、`flags` 输入和值为空文字的 `choice` 输入单独作为一项或一个词时展开为
零到多个参数，见[变量](/docs/manifest/variables.md#展开为参数)。

例如以下输入让用户在运行时选择警告选项，默认勾选全局设置 `warnings` 中勾选的选项，勾选 All 和 Extra
时运行 `cc -fsyntax-only -Wall -Wextra <文件>`。

```jsonc
"inputs": [
  { "key": "extra", "title": "Extra warnings", "type": "flags", "default": "${setting:warnings}",
    "options": ["-Wall", "-Wextra", "-Werror"], "optionLabels": ["All", "Extra", "As errors"] }
],
"commands": [
  { "id": "check", "title": "C: Check", "in": "terminal", "shell": false, "command": "cc",
    "args": ["-fsyntax-only", "${input:extra}", "${file:path}"] }
]
```

- `file`、`folder` 和 `saveFile` 代入的是绝对路径。用户输入的相对路径相对于项目目录，未打开项目时
  相对于当前文件所在目录。对话框中按用户输入的形式显示和保存路径，在项目目录内选择的路径显示为
  相对路径。
- 以 `~/` 开头的路径相对于本机的主目录，字符串形式的 `default` 也可以这样写，例如 `"default": "~/"` 默认
  为主目录。WSL 项目和远程项目中不展开 `~/`，它按普通的相对路径处理。
- 引用未声明的输入时，该命令被丢弃并报告。
- 语言服务器、调试适配器、格式化、修复、菜单、按钮和快捷键中出现 `${input:...}` 时，该条目被丢弃并报告。
  这些位置运行时没有用户在场，或者本身不是命令。
- 程序名中含有输入引用时，条目须由 `"process"` 覆盖，见[权限](/docs/manifest/permissions.md#覆盖规则)。

## 运行

从命令面板、快捷键、菜单或按钮运行命令时，过程如下。

1. Winc 按声明顺序收集命令引用的输入。没有引用时照常运行。
2. 当前项目已为该插件保存过输入，且没有 `remember` 为 `false` 的字段时，不显示对话框直接运行。记住了值
   的字段使用记住的值，其余字段使用当时的默认值。任一字段的值无效或没有可用的值时，改为显示对话框。
3. 否则显示对话框。已记住的字段填入记住的值，其余字段填入默认值。记住的值已经无效时，例如文件已被
   删除、选项已不在 `options` 中或数值超出范围，该字段标出错误，需要重新填写。`flags` 字段记住的值中已不在
   `options` 中的项被略去，其余项照常使用，不因此显示对话框。
4. 点击「运行」时校验全部字段，勾选了「为此项目记住这些值」时保存，然后运行命令。从右键菜单运行时，
   命令仍作用于所点击的对象。「取消」或 Esc 不运行任何内容。

按住 ⌥（Windows 和 Linux 上为 Alt）在命令面板中选择命令，或点击菜单项或按钮，总是显示对话框，
即使全部值都已记住。

对话框的行为如下。

- 标题为命令标题，副标题为插件名称。每个字段一行，左侧为标题，右侧为控件，说明显示在标题下方，
  校验错误显示在控件下方。存在无效字段时「运行」不可用。
- 必填的文本和路径字段空着时，输入框中的提示写明「必填」。字段没有 `placeholder` 时提示即为「必填」，
  有时写作「<提示文字>（必填）」。
- 按钮上方显示「将运行：…」，即按当前填写的值代入后的命令行，随输入更新。`${plugin:dir}` 代入插件目录，
  `${file:path}`、`${project:root}` 等当前文件与项目的变量代入打开对话框时的值，没有值的变量、选中的文字和
  多个文件的变量按原样显示。机密设置显示为圆点。空参数和含有空白或引号的参数加引号显示。
- 命令写了 `cwd` 或 `env` 时，命令行下方另起一行显示「工作目录：…」和「环境变量：…」，值按同样的规则代入。
- Tab 与 Shift+Tab 在字段之间移动，回车在全部字段有效时运行，Esc 取消。
- 带 `discover` 的 `choice` 字段在打开菜单时查找候选值，见[查找候选值](/docs/contributions/discover.md)。值为空时控件显示
  「自动」，写了 `discover.auto` 时显示「自动（值）」，运行时代入 `auto`。
- `flags` 字段的每个选项一行复选框。焦点在该字段上时 ↑ 和 ↓ 在选项之间移动，空格勾选或取消焦点所在的
  选项，点击选项同样切换。预览中勾选的选项各为一个参数。
- 「浏览」打开系统的文件或文件夹对话框，从当前值所在的目录或项目目录开始。远程项目中只有 `folder`
  显示「浏览」，使用 Winc 的远程文件夹选择器，`file` 和 `saveFile` 只能直接输入路径。
- 远程项目中输入路径时只检查格式和扩展名，文件或文件夹是否存在在点击「运行」时检查。
- 同时最多显示 8 个字段，更多字段时字段区可以滚动。
- 插件被停用、移除或其用法发生变化时，对话框关闭。运行命令的对话框在打开它时的目录关闭或换成另一个
  目录时同样关闭。

## 记住的值

记住的值由 Winc 保存在 `state.json` 的 `pluginInputs` 中，按项目目录、插件标识和输入标识组织，
不写入用户 `config.json`。未打开项目时的单个文件共用一组记住的值。最多保留 50 个项目，超出时丢弃
最久未使用的项目。保存的值与字段类型不再相符时被忽略。`flags` 的值保存为按 `options` 顺序排列的数组，
「此项目记住的值」中列出所勾选选项的显示文字，没有勾选时显示「无」。

保存时只记下与默认值不同的字段，与默认值相同的字段不保存，以后继续跟随默认值。默认值引用了设置时，
这类字段跟随全局设置，修改插件设置后，下一次运行即使用新值。把字段改回默认值并保存，就取消了该项目
对这个字段的覆盖。所有字段都与默认值相同时，Winc 仍记下该项目已确认过输入，以后运行不再询问。

记住的值可以在以下位置修改或清除。

- 插件设置页面的「此项目记住的值」分组，见[设置](/docs/contributions/settings.md#显示)。「编辑…」打开同一对话框，主按钮为「保存」，
  只保存不运行。「清除」删除当前项目中该插件的全部记住的值。
- 命令面板中每个声明了输入的已启用插件有一项「<插件名称>：编辑记住的值」，打开同一个保存对话框。
- 插件声明的对话框，见[对话框](/docs/contributions/dialogs.md)。
- 按住 ⌥ 或 Alt 运行命令。

## 最小示例

```jsonc
{
  "id": "acme.cpp",
  "name": "C++ Tools",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "clang++" }],
  "contributes": {
    "settings": [
      { "key": "defaultJobs", "title": "Parallel jobs", "type": "number", "default": 4 }
    ],
    "inputs": [
      { "key": "output", "title": "Output file", "type": "saveFile", "default": "build/${file:stem}" },
      { "key": "std", "title": "C++ standard", "type": "choice", "options": ["c++17", "c++20", "c++23"], "default": "c++20" },
      { "key": "jobs", "title": "Parallel jobs", "type": "number", "default": "${setting:defaultJobs}", "min": 1, "max": 64 },
      { "key": "message", "title": "Message", "type": "text", "remember": false }
    ],
    "commands": [
      {
        "id": "compile",
        "title": "C++: Compile",
        "command": "clang++",
        "args": ["${file:path}", "-std=${input:std}", "-o", "${input:output}", "-j${input:jobs}"],
        "in": "terminal"
      }
    ]
  }
}
```

Parallel jobs 默认取全局设置 `defaultJobs` 的值。某个项目把它改成别的数字并记住后，这个项目固定使用
改过的值，其他项目仍然跟随全局设置。

运行 `C++: Compile` 时显示输入对话框。下图中 Parallel jobs 超出范围，控件下方显示错误，「运行」不可用。

![运行时输入对话框](/images/g513-inputs-dialog.png)
