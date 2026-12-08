---
title: "6. 插件设置"
weight: 60
---

## 6.1 声明

| 字段          | 类型       | 必需            | 说明                                                                                                   |
| ------------- | ---------- | --------------- | ------------------------------------------------------------------------------------------------------ |
| `key`         | 字符串     | 是              | 插件内的设置标识，插件内唯一。以 ASCII 字母开头，由 ASCII 字母、数字、`.`、`-` 和 `_` 组成，区分大小写 |
| `title`       | 字符串     | 是              | 设置页面中显示的标题                                                                                   |
| `description` | 字符串     | 否              | 说明                                                                                                   |
| `type`        | 字符串     | 是              | 见下表                                                                                                 |
| `default`     | 与类型一致 | `secret` 和带 `discover` 的 `choice` 以外必需 | 默认值，须满足全部约束。`secret` 不得填写。带 `discover` 的 `choice` 省略时为空文字，即「自动」 |
| `options`     | 字符串数组 | `flags` 和不带 `discover` 的 `choice` 时必需 | 可选值，不得重复。`flags` 的每一项是原样传递的一个参数，不能为空，不能引用变量，至多 32 项。其他类型不得填写 |
| `optionLabels`| 字符串数组 | 否              | `choice` 和 `flags` 时各选项的显示文字，长度与 `options` 相同，见 [3.10 节](/docs/manifest.md#310-多语言)。其他类型不得填写 |
| `discover`    | 对象       | 否              | `choice` 打开菜单时查找候选值，见 [6.7 节](/docs/settings.md#67-查找候选值)。其他类型不得填写 |
| `flag`        | 字符串或字符串数组 | 否      | `boolean` 作为整个参数引用、值为 `true` 时代入的参数，见 [6.4 节](/docs/settings.md#展开为参数)。其他类型不得填写 |
| `offFlag`     | 字符串或字符串数组 | 否      | `boolean` 值为 `false` 时代入的参数，只能与 `flag` 一起使用。省略时不代入参数                          |
| `placeholder` | 字符串     | 否              | 输入框空白时显示的提示，用于 `string`、`file`、`folder` 和 `secret`                                     |
| `multiline`   | 布尔       | 否              | `string` 为 `true` 时使用多行输入框                                                                     |
| `extensions`  | 字符串数组 | 否              | `file` 可选择的扩展名，小写且不含点号                                                                   |
| `min`、`max`  | 有限数值   | 否              | `number` 的范围，`min` 不得大于 `max`                                                                   |
| `integer`     | 布尔       | 否              | `number` 为 `true` 时只接受整数                                                                         |
| `pattern`     | 字符串     | 否              | `string` 和 `secret` 的值须整体匹配的正则表达式，至多 1 KiB                                             |
| `patternMessage` | 字符串  | 否              | 值不匹配 `pattern` 时显示的说明，见 [3.10 节](/docs/manifest.md#310-多语言)。只能与 `pattern` 一起使用                    |

| `type`    | 值                 | 设置页面中的控件         |
| --------- | ------------------ | ------------------------ |
| `string`  | 字符串             | 文本框，或多行输入框     |
| `boolean` | `true` 或 `false`  | 开关                     |
| `number`  | 有限数值           | 数值输入框               |
| `choice`  | `options` 中的一项，带 `discover` 时见 [6.7 节](/docs/settings.md#67-查找候选值) | 菜单 |
| `flags`   | `options` 中任意几项组成的数组 | 每个选项一个复选框 |
| `file`    | 文件路径           | 文本框和「…」按钮        |
| `folder`  | 文件夹路径         | 文本框和「…」按钮        |
| `secret`  | 字符串             | 遮盖内容的文本框，见 [6.6 节](/docs/settings.md#66-机密设置) |

- `file` 和 `folder` 的值须为绝对路径或以 `~/` 开头，空文字表示未设置。本机运行插件命令时 `~/` 展开为主目录，
  远程项目和 WSL 中原样传递。语言服务器、格式化和修复的命令中，`~/` 与命令中直接写的 `~/` 相同，展开为
  用户主目录。`${setting:<key>}` 代入展开后的路径。「…」按钮打开系统的选择面板，从当前
  值所在的目录或主目录开始，选中的路径显示为绝对路径。
- 多行输入框中回车换行，⌘回车提交。设置页面的行中多行的值以「⏎」连接显示。
- `flags` 的值是勾选的选项组成的数组，例如 `["-Wall", "-Wextra"]`，同一选项只能出现一次，可以为空数组。
  设置页面中各选项的复选框在标题右侧从上往下排列。用键盘选中这一行后，↑ 和 ↓ 先在选项之间移动，空格或
  回车勾选或取消焦点所在的选项。
- 输入的值不满足约束时，控件下方显示 `patternMessage`，或通用的范围、整数、路径说明，值不保存。插件
  对话框中存在这样的值时「应用」和运行命令的按钮不可用。
- `default` 与类型不符或不满足约束、`options` 有误、含有该类型不允许的字段、`pattern` 无法编译或 `key`
  重复的条目无效。`pattern` 须能单独编译，例如 `a)|(b` 无效。未知字段被忽略并作为问题报告，条目照常加载。

## 6.2 存储

用户修改的值保存在用户 `config.json` 的 `plugins.settings` 中，按插件标识和设置标识组织：

```jsonc
{
  "plugins": {
    "settings": {
      "acme.zig": { "optimize": "ReleaseSafe" }
    }
  }
}
```

- 未修改的设置项使用默认值。
- `flags` 的值保存为数组，按 `options` 的顺序写入。
- 保存的值与声明的类型不符，不在 `options` 之中，或不满足约束时，使用默认值。不满足约束的值在插件
  页面中报告一次。带 `discover` 的 `choice` 接受至多 4096 个字符的任何文字。
- `flags` 保存的值只要是字符串数组就继续使用。插件更新后删去了某个选项时，只略去值中已不在 `options` 中的项，
  其余勾选的项照常生效，下次在设置页面修改时只保存仍在 `options` 中的项。
- 机密设置不写入 `config.json`，见 [6.6 节](/docs/settings.md#66-机密设置)。
- 项目配置 `.winc/config.json` 不能设置插件设置的值。

## 6.3 显示

在「设置 → 插件」中点击已安装插件的行（开关以外的位置），或在命令面板中选择「<插件名称>：打开插件
设置」，打开该插件的设置页面。
页面顶部的路径为「设置 › 插件 › <插件名称>」，点击「插件」或按 Esc 返回插件页面，并恢复原来的滚动
位置。页面依次显示：

- 插件名称、版本、标识、状态、文档按钮、启用开关和「…」菜单，下方为插件的详细信息，见 [7.2 节](/docs/enable-approve.md#72-插件状态)。
- 「问题」：插件的条目级问题。没有问题时不显示这一组。
- 「提供」：按种类列出插件提供的内容和可以启动的程序，见 [7.2 节](/docs/enable-approve.md#72-插件状态)。
- 「需要的程序」：插件和它的各命令需要的程序及查找结果，见 [3.12 节](/docs/manifest.md#插件页面)。插件
  不需要程序时不显示这一组。
- 「后台命令」：只在插件声明了命令，或本窗口中运行过它的后台命令时显示。列出正在运行的命令及其「停止」
  按钮，写明在终端运行的命令因终端模块未开启而在后台运行时，副标题为「终端模块未启用，正在后台运行」。
  最后一行为「输出记录」，副标题为本窗口中的运行次数，正在运行的也计入，「查看」打开记录，见
  [5.8 节](/docs/contributions/commands.md#运行状态与输出记录)。
- 「全局设置」，副标题为「对所有项目生效。」：本插件声明的全部设置项。与默认值不同的设置项旁边显示
  「恢复默认」，有改动时分组右侧显示「全部恢复默认」。恢复默认即从 `plugins.settings` 中删除对应的值。
  插件没有声明设置项时不显示这一组。
- 「快捷键」，副标题为「在「快捷键」页中修改。」：只在插件有快捷键行时显示，列出该插件的行和生效的键。
  行标题不再重复插件名称，没有键的行在右侧显示「未设置」。点击一行或按 Enter 打开「快捷键」页并定位到该行。插件处于关闭状态时，这些行注明「插件未开启，快捷键
  不生效。」且不能点击，见 [5.7 节](/docs/contributions/keybindings.md)。
- 「此项目记住的值」，副标题为当前项目名称，未打开项目时为「项目外的文件」：只在插件声明了运行时输入
  时显示，列出当前项目中与默认值不同的值。分组右侧为「编辑…」，有记住的值时另有「清除」，见 [5.13 节](/docs/contributions/inputs.md)。
  没有这样的值时显示「此项目全部使用默认值。」。
- 「按钮与命令」：只在插件声明了按钮或命令时显示，按当前标签逐项注明是否显示，不显示时给出原因，见
  [12.4 节](/docs/diagnostics.md#124-按钮与命令的显示情况)。

全局设置对所有项目生效，记住的值只属于当前项目，两者分组显示，分开保存，修改其中一种不会改动另一种
保存的值。运行时输入的默认值引用了设置时，项目中没有记住值的字段跟随全局设置。插件处于关闭状态时，
设置仍然可以修改。插件被移除时页面返回插件页面。

设置搜索可以按标题和说明找到插件设置项。选择搜索结果时打开该插件的设置页面，滚动到该设置项并高亮。

## 6.4 在命令中引用设置

以下位置可以用 `${setting:<key>}` 引用本插件声明的设置项的当前值：

- 插件命令的 `command`、`args`、`cwd` 和 `env` 的值。
- 语言服务器、格式化和修复的 `command`。

替换规则：

| 位置                                 | 规则                                             |
| ------------------------------------ | ------------------------------------------------ |
| 插件命令的 `command`                 | 按所用 shell 的规则加引号，值作为一个完整参数    |
| 语言服务器、格式化、修复的 `command` | 按 Winc 的命令拆分规则加引号，值作为一个完整参数 |
| `args`、`cwd`、`env` 的值            | 原样替换                                         |

字符串和 `choice` 的值按文字替换，布尔值替换为 `true` 或 `false`，数值替换为其十进制写法。以下几种引用
例外，见下文「展开为参数」。

当前文件与项目的变量（[5.8 节](/docs/contributions/commands.md)）使用同一套替换规则。引用未声明的设置项时，该条目被丢弃并报告。机密设置只能在插件命令的 `env` 中引用，见 [6.6 节](/docs/settings.md#66-机密设置)。程序名中含有引用时，条目须由 `"process"` 覆盖，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。

### 展开为参数

以下引用单独构成 `args` 中的一项，或交给 shell 的 `command` 中单独的一个词时，展开为零到多个参数。在
`command` 中每个参数按所用 shell 的规则单独加引号，在 `args` 中每个参数原样传递：

| 引用的设置或输入             | 展开为                                                                   |
| ---------------------------- | ------------------------------------------------------------------------ |
| 写了 `flag` 的 `boolean`     | 值为 `true` 时为 `flag` 的各项，为 `false` 时为 `offFlag` 的各项         |
| `flags`                      | 勾选的各个选项，按 `options` 的顺序排列                                  |
| `choice`，值为空文字，包括带 `discover` 而没有写 `auto` 时的「自动」 | 不代入参数                       |

没有可代入的参数时，`args` 中的这一项和命令行中的这个词被去掉，不会留下空参数。带 `discover` 的 `choice`
写了 `auto` 时，「自动」代入 `auto` 的值，作为一个参数，见 [6.7 节](/docs/settings.md#自动代入的值)。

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

- 写了 `flag` 的布尔设置或输入和 `flags` 只能这样引用。写在一项或一个词的中间（例如 `-W${setting:warnings}`）、
  引号之内、`"shell": false` 的 `command`、`cwd`、`env` 的值、`output.path`、输入的默认值，或语言服务器、格式化
  和修复的命令中时，条目无效并报告。`choice` 在这些位置仍按文字代入。
- `command` 中单独的一个词指前后是空格、制表符、换行或命令的开头与结尾，且在 Winc 可能使用的每种 shell 中
  都不在引号之内、没有被转义的词。这些 shell 包括 POSIX shell、PowerShell、cmd、fish 和 Nushell。例如
  `cc a\ ${setting:warnings}` 中的反斜杠转义了前面的空格，`` cc a` ${setting:warnings} `` 中的反引号在 PowerShell
  中转义了空格，这两种写法都无效。行尾的引用之后须直接换行：POSIX shell 把换行前的回车（`\r\n` 中的 `\r`）
  当作词的一部分，引用之后紧跟 `\r\n` 时同样无效。
- `flag`、`offFlag` 和 `flags` 的选项原样传递，不能引用变量。`flag` 和 `offFlag` 写成数组时不能为空，至多 32 项。
- `flags` 不能用于 `when.settings` 和对话框行的 `when.values`。写了 `flag` 的布尔设置在条件中仍按 `true` 或
  `false` 比较。
- 带参数的进程权限按替换前的原文比较 `args` 的开头。展开为参数的引用不与权限中的任何一项相同，即使展开后
  与之相同，因此权限要求的参数须原样写在这些引用之前，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。交给 shell 的
  `command` 以这样的引用开头时，展开后可能没有参数，使下一个词成为程序，条目须由 `"process"` 覆盖。

## 6.5 最小示例

```jsonc
{
  "id": "acme.zigbuild",
  "name": "Zig build",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "contributes": {
    "settings": [
      {
        "key": "optimize",
        "title": "Optimize mode",
        "type": "choice",
        "options": ["Debug", "ReleaseSafe", "ReleaseFast", "ReleaseSmall"],
        "default": "Debug"
      }
    ],
    "commands": [
      {
        "id": "build",
        "title": "Zig: Build",
        "command": "zig build",
        "args": ["-Doptimize=${setting:optimize}"],
        "in": "terminal"
      }
    ]
  }
}
```

打开该插件的设置页面，「全局设置」中显示「Optimize mode」，命令 `Zig: Build` 运行时代入所选的值。
下图为另一个插件的设置页面，其中一项已改动，并有当前项目记住的值：

![插件设置](/images/g65-plugin-setting.png)


## 6.6 机密设置

`type` 为 `"secret"` 的设置用于 API 令牌这类值。机密设置的值只保存在操作系统的凭据存储中：macOS 为
钥匙串，Windows 为凭据管理器，其他系统为 Secret Service。条目的服务名为「Winc Plugin」，名称为
`<插件标识>/<设置标识>`。值不写入 `config.json`、`state.json`、日志或其他文件。

- 清单中不能为机密设置写 `default`。机密设置不能出现在 `when.settings`、对话框行的 `when.values` 中，
  也不能作为输入的 `${setting:...}` 默认值。
- `${setting:<key>}` 引用机密设置、`${input:<key>}` 引用机密输入时，只能用于插件命令 `env` 的值。用于
  `command`、`args`、`cwd`、`stdin` 或 `output.path` 时命令无效，因此机密值不会出现在命令行、终端回显的
  命令或进程列表中。值未设置时代入空文字。
- Winc 在启动命令前于后台读取所需的机密值，不在界面线程上访问凭据存储。
- 设置页面和对话框中，已保存的机密设置显示为一串固定的圆点，从不显示内容。尚未查到或没有保存时显示
  「未设置」。编辑时输入框为空，输入的内容整体替换已保存的值，留空提交则保持不变。保存在后台进行。
  在一个窗口中保存或清除后，其他窗口获得焦点时重新查找并更新显示。
- 设置页面中机密设置旁边的「清除」删除已保存的值，「全部恢复默认」同样删除本插件的全部机密设置。
- 系统凭据存储不可用时，控件不可编辑，显示「系统凭据存储不可用。」，命令得到空文字。
- 后台命令的失败通知、输出末尾和问题位置中出现本次用到的机密值时，显示前替换为圆点。
- 停用插件时保留机密设置。移除插件，或以不同的来源重新安装时，删除该插件的全部机密设置。从清单中删去
  某个设置时，已保存的值保持不变。
- 插件页面的详细信息列出插件的机密设置。

```jsonc
"settings": [
  { "key": "token", "title": "API token", "type": "secret", "placeholder": "sk-..." }
],
"commands": [
  {
    "id": "upload",
    "title": "Upload",
    "command": "acme-upload ${file:path}",
    "env": { "ACME_TOKEN": "${setting:token}" },
    "in": "background"
  }
]
```

## 6.7 查找候选值

`choice` 设置和 `choice` 运行时输入可以写 `discover`，在用户打开菜单时查找候选值，例如项目中的虚拟环境和
`PATH` 中的解释器。清单只声明从哪里找，Winc 在项目所在的主机上查找：本机项目在本机，WSL 项目在发行版内，
远程项目在远程主机上。

| 字段      | 类型                           | 说明                                                         |
| --------- | ------------------------------ | ------------------------------------------------------------ |
| `files`   | 字符串数组，或按系统取值的对象 | 文件模式，相对于项目目录，以 `~/` 开头时相对于主目录         |
| `path`    | 字符串数组，或按系统取值的对象 | 程序名模式，在 `PATH` 的各目录中查找                         |
| `command` | 对象                           | 列出候选值的命令，见下文「列出命令」                         |
| `browse`  | `"file"` 或 `"folder"`         | 菜单末尾显示「浏览…」，选择文件或文件夹                      |
| `auto`    | 字符串，或按系统取值的对象     | 选择「自动」时代入的值，见下文「自动代入的值」               |

- `discover` 至少写 `files`、`path`、`command` 和 `browse` 中的一项。写了 `discover` 的 `choice` 可以省略
  `options` 和 `default`，写了 `optionLabels` 时仍须写 `options`。
- `discover` 写法有误时条目无效并报告，问题标在出错的字段上。`winc plugin check` 报告同样的问题。

### 文件和程序名

- `files` 的每一项以 `/` 分隔，`\` 也是分隔符。每段可以用 `*` 匹配任意多个字符，用 `?` 匹配一个字符。各段不能为
  空、`.` 或 `..`，不能含有变量和盘符。没有打开项目时相对于主目录。
- `path` 的每一项是一个程序名，可以用 `*` 和 `?`，不能含有路径。只列出可执行的文件。
- 名称以 `.` 开头的文件只与以 `.` 开头的模式相符。Windows 上比较不区分大小写。
- 两者都只列出已有的文件，不运行任何程序，不需要权限。每组至多 16 项，不能重复。模式的每一段展开后至多
  保留 1000 项，多出的不再查看。
- 写成对象时以 `macos`、`linux`、`windows` 和 `default` 为键，按项目所在主机的系统取值，没有该系统的键时取
  `default`，见 [5.8 节](/docs/contributions/commands.md#按系统取值)。
- 找到的文件按模式的顺序排列，去掉重复。值为该主机上的绝对路径，菜单中项目目录里的文件写成相对于项目目录的
  路径，主目录里的文件以 `~/` 开头，其余写出绝对路径。写短后与其他项相同时写出绝对路径。当前值和设置页面中
  收起的控件同样这样显示。

### 列出命令

`command` 的写法与插件命令相同，可以写 `command`、`args`、`cwd`、`env`、`shell` 和 `platforms`，各项都可以按
系统取值，见 [5.8 节](/docs/contributions/commands.md)。Winc 在后台运行它，标准输出的每一行是一个候选值：

```text
/opt/homebrew/bin/python3.12	Python 3.12 (Homebrew)
/usr/bin/python3
```

- 一行写成 `值<Tab>显示文字`，显示文字可以省略。菜单中显示显示文字，下方以小字写出值。空行、含有控制字符或
  超过 4096 个字符的值被跳过，显示文字至多保留 200 个字符。
- 命令须被清单声明的进程权限覆盖，规则与插件命令相同，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。不被覆盖时
  该设置或输入无效并报告。插件未开启或权限未批准时命令不运行，菜单中只有文件和程序名的结果。
- 命令只能引用非机密设置、`${project:root}`、`${plugin:dir}`、`${host:os}` 和 `${host:arch}`。打开菜单时不一定
  有当前文件，也不询问输入，引用其他变量时条目无效并报告。
- 输出至多读取 256 KiB，超出时只保留其中完整的行。命令至多运行 10 秒，超时后终止，已输出的行照常列出。
  WSL 项目和远程项目中，超时或关闭菜单后，发行版内或远程主机上的命令同样结束。标准错误被丢弃。

### 菜单

- 只在打开菜单时查找，设置页面、输入对话框和插件对话框都是如此。运行命令时直接使用保存的值，不再查找。
- 菜单立即打开，列出「自动」、`options` 中的各项和当前值，下面一行为「正在查找…」，查找结束后补上找到的各项。
  这种菜单在 macOS 上同样绘制在窗口内，以便更新。
- 「自动」总是第一项，保存为空文字，写了 `auto` 时写成「自动（python3）」。`options` 列在找到的各项前面。
  同一个值只列一次，找到的值至多列出 200 项。
- 当前值不在列表中时仍然列出，查找结束后仍然没有找到时标为「未找到」。
- 一项也没有找到时显示「没有找到」。
- 写了 `browse` 时末尾有「浏览…」，打开系统的选择面板，从当前值所在的目录或主目录开始，选中的绝对路径成为
  值。这个值存在时列在找到的各项上方，标为「自定义」。项目在 WSL 发行版或远程主机上时不显示「浏览…」，
  本机的选择面板选中的路径在那里不存在，请从找到的各项中选择。
- 关闭菜单时取消查找，仍在运行的列出命令被终止。
- 运行时输入的值按项目记住，与其他输入相同，见 [5.13 节](/docs/contributions/inputs.md)。

### 自动代入的值

`auto` 给出值为空（「自动」）时代入的程序名或路径：

```jsonc
"discover": { "path": ["python3", "python3.?"], "auto": { "windows": "py", "default": "python3" } }
```

- `auto` 是一个程序名、绝对路径或以 `~/` 开头的路径，不能为空，不能含有变量和控制字符，至多 4096 个字符。
- 写成对象时以 `macos`、`linux`、`windows` 和 `default` 为键，按运行命令的主机的系统取值，没有该系统的键时取
  `default`。主机与 `${host:os}` 相同：本机项目为本机，WSL 项目为 `linux`，远程项目为远程主机，远程主机的
  系统尚未识别时取 `default`。格式化、修复和语言服务器按它们运行的主机取值。没有可取的值时与没有写 `auto`
  相同。
- 值为空时，插件命令、格式化、修复和语言服务器中的 `${setting:<key>}` 以及插件命令中的 `${input:<key>}` 代入
  `auto`，与选中这个值相同：单独作为 `args` 的一项或命令行中的一个词时代入一个参数，不被去掉，
  `"shell": false` 的 `command` 整个写成引用时启动这个程序。`~/` 与 `file` 设置相同，本机运行插件命令时
  展开为主目录，远程项目和 WSL 中原样传递。
- 菜单中的「自动」、设置页面中收起的控件、输入对话框和记住的输入都写成「自动（python3）」，括号中是项目所在
  主机的系统上的值。没有写 `auto` 时只写「自动」。
- 保存的值仍是空文字。更新插件改变了 `auto`，或项目换到另一系统的主机时，代入的值随之改变。
- `requires` 中引用该设置的一项为空时查找 `auto`，可以不写 `fallback`，见 [3.12 节](/docs/manifest.md#引用设置)。

没有写 `auto` 时「自动」的值是空文字，单独作为 `args` 的一项或命令行中的一个词时不代入参数，见
[6.4 节](/docs/settings.md#展开为参数)。依赖参数位置的写法因此容易出错：
`"args": ["run.sh", "${setting:interpreter}", "${file:path}"]` 选择「自动」时文件路径成为 `run.sh` 的第一个
参数，`"shell": false` 的 `command` 整个写成引用时没有可启动的程序。用这个值启动程序或作为位置参数时请写
`auto`。

### 须选择的输入

运行时输入可以同时写 `discover` 和 `"required": true`。查找结束后一项也没有找到、值又为空时，菜单中显示与
[3.12 节](/docs/manifest.md#312-requires)相同的提示：找不到的程序、说明和「安装方法…」，对话框中该字段的下方显示
同样的提示和链接。提示取自清单顶层或任一命令的 `requires` 中的一项：

1. 输入的 `default` 为 `"${setting:<key>}"` 时，`program` 为 `${setting:<key>}` 的一项。设置为空时提示中写出
   为空时查找的程序，即 `fallback` 或该设置的 `auto`。
2. 没有这样的一项时，`program` 与 `path` 中某个模式相符的一项。引用设置的一项比较为空时查找的程序。

都没有时提示中写出字段的标题。这个提示不阻止运行，也不影响对话框中的其他操作。设置不能写 `required`。

### 示例：Python 解释器

```jsonc
{
  "id": "acme.pyrun",
  "name": "Python Run",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": ["process"],
  "requires": [
    {
      "program": "${setting:interpreter}",
      "message": "Install Python 3, or choose an interpreter in the plugin settings.",
      "url": "https://www.python.org/downloads/"
    }
  ],
  "contributes": {
    "settings": [
      {
        "key": "interpreter",
        "title": "Python interpreter",
        "type": "choice",
        "discover": {
          "files": {
            "windows": [".venv/Scripts/python.exe", "venv/Scripts/python.exe"],
            "default": [".venv/bin/python", "venv/bin/python", "~/.pyenv/versions/*/bin/python"]
          },
          "path": ["python3", "python3.?", "python3.??"],
          "auto": { "windows": "py", "default": "python3" },
          "browse": "file"
        }
      }
    ],
    "commands": [
      {
        "id": "run",
        "title": "Python: Run File",
        "shell": false,
        "command": "${setting:interpreter}",
        "args": ["-X", "utf8", "${file:path}"],
        "in": "terminal"
      }
    ]
  }
}
```

- 打开「Python interpreter」的菜单时，Winc 列出项目中的 `.venv` 和 `venv`（Windows 上为 `Scripts` 目录中的
  `python.exe`）、pyenv 安装的各个版本，以及 `PATH` 中的 `python3` 和 `python3.12` 这类程序。`path` 没有写成
  `python3*`，以免列出同样可执行的 `python3-config`。
- 选择「自动」时菜单和收起的控件写成「自动（python3）」，Windows 主机上为「自动（py）」。运行时
  `${setting:interpreter}` 代入 `auto`，命令启动 `python3 -X utf8 <文件>`，Windows 上启动 Python 启动器 `py`。
- 运行前 Winc 在运行命令的主机上查找要启动的程序：选择「自动」时为 `auto` 的值，因此 `requires` 不必写
  `fallback`。找不到时命令不运行并提示。
- 选择某个解释器时代入它的绝对路径。这个文件后来被删除时，运行前的查找提示它不存在，打开菜单时它标为
  「未找到」。
- 「浏览…」可以选择列表之外的解释器，选中的路径标为「自定义」。
- 程序名整个是引用，条目须由 `"process"` 覆盖，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。
