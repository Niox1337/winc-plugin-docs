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
| `default`     | 与类型一致 | `secret` 以外必需 | 默认值，须满足全部约束。`secret` 不得填写                                                            |
| `options`     | 字符串数组 | `choice` 和 `flags` 时必需 | 可选值，不得重复。`flags` 的每一项是原样传递的一个参数，不能为空，不能引用变量，至多 32 项。其他类型不得填写 |
| `optionLabels`| 字符串数组 | 否              | `choice` 和 `flags` 时各选项的显示文字，长度与 `options` 相同，见 [3.10 节](/docs/manifest.md#310-多语言)。其他类型不得填写 |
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
| `choice`  | `options` 中的一项 | 菜单                     |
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
  页面中报告一次。
- 机密设置不写入 `config.json`，见 [6.6 节](/docs/settings.md#66-机密设置)。
- 项目配置 `.winc/config.json` 不能设置插件设置的值。

## 6.3 显示

在「设置 → 插件」中点击已安装插件的行（开关以外的位置），或在命令面板中选择「<插件名称>：打开插件
设置」，打开该插件的设置页面。
页面顶部的路径为「设置 › 插件 › <插件名称>」，点击「插件」或按 Esc 返回插件页面，并恢复原来的滚动
位置。页面依次显示：

- 插件名称、版本、标识、状态、文档按钮、启用开关和「…」菜单，下方为插件的详细信息，见 [7.2 节](/docs/enable-approve.md#72-插件状态)。
- 「全局设置」，副标题为「对所有项目生效。」：本插件声明的全部设置项。与默认值不同的设置项旁边显示
  「恢复默认」，有改动时分组右侧显示「全部恢复默认」。恢复默认即从 `plugins.settings` 中删除对应的值。
  插件没有声明设置项时不显示这一组。
- 「快捷键」，副标题为「在「快捷键」页中修改。」：只在插件有快捷键行时显示，列出该插件的行和生效的键。
  点击一行或按 Enter 打开「快捷键」页并定位到该行。插件处于关闭状态时，这些行注明「插件未开启，快捷键
  不生效。」且不能点击，见 [5.7 节](/docs/contributions/keybindings.md)。
- 「此项目记住的值」，副标题为当前项目名称，未打开项目时为「项目外的文件」：只在插件声明了运行时输入
  时显示，列出当前项目中与默认值不同的值，提供「编辑…」和「清除」，见 [5.13 节](/docs/contributions/inputs.md)。
  没有这样的值时显示「此项目全部使用默认值。」。
- 插件的条目级问题。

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
| `choice`，值为空文字         | 不代入参数                                                               |

没有可代入的参数时，`args` 中的这一项和命令行中的这个词被去掉，不会留下空参数。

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
