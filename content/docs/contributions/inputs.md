---
title: "5.13 运行时输入"
weight: 130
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
| `default`     | 与类型一致 | 否   | 默认值，也可以引用本插件的设置，见下文                                                   |
| `required`    | 布尔值     | 否   | 是否必须填写，默认为 `true`。只对 `text`、`file`、`folder` 和 `saveFile` 有效            |
| `remember`    | 布尔值     | 否   | 是否允许按项目记住，默认为 `true`。为 `false` 时该字段从不保存，每次运行都询问           |

| `type`     | 值                   | 对话框中的控件         | 附加字段                                         |
| ---------- | -------------------- | ---------------------- | ------------------------------------------------ |
| `text`     | 字符串               | 文本框                 | `placeholder`：空白时显示的提示。`pattern`、`patternMessage`：见 [6.1 节](/docs/settings.md#61-声明) |
| `number`   | 有限数值             | 数值输入框             | `min`、`max`：可选的范围，`min` 不得大于 `max`。`integer`：为 `true` 时只接受整数 |
| `boolean`  | `true` 或 `false`    | 复选框                 | 无                                               |
| `choice`   | `options` 中的一项   | 菜单                   | `options`：必需，非空且不重复。`optionLabels`：可选的显示文字，见 [3.10 节](/docs/manifest.md#310-多语言) |
| `file`     | 已有文件的路径       | 文本框和「浏览」按钮   | `extensions`：可选，小写且不含点号的扩展名列表   |
| `folder`   | 已有文件夹的路径     | 文本框和「浏览」按钮   | 无                                               |
| `saveFile` | 将要创建或覆盖的文件 | 文本框和「浏览」按钮   | `extensions`：同上                               |
| `secret`   | 字符串               | 遮盖内容的文本框       | `placeholder`、`pattern`、`patternMessage`：同 `text` |

- `text`、`file`、`folder` 和 `saveFile` 的 `default` 可以使用 [5.8 节](/docs/contributions/commands.md)的 `${file:...}`、
  `${project:root}`、`${host:...}` 以及 `${setting:<key>}`，在对话框打开时展开。`${selection:text}` 和 `${input:...}`
  不能用于默认值。变量在当时不可用时，该字段留空。
- `number`、`boolean` 和 `choice` 的 `default` 可以写成字符串 `"${setting:<key>}"`，整个值只能是这一个
  引用。所引用的设置须为同类型：`number` 引用 `number` 设置，`boolean` 引用 `boolean` 设置，`choice`
  引用 `choice` 或 `string` 设置。设置的当前值不满足字段的范围或不在 `options` 中时，按没有默认值处理。
- 没有默认值时，`boolean` 为未勾选，`choice` 为第一项，`text` 和路径字段为空，`number` 为空。
- `secret` 输入不能有 `default`，`remember` 只能省略或为 `false`。对话框每次打开时该字段为空，值从不
  保存。`${input:<key>}` 引用机密输入时只能用于 `env` 的值，见 [6.6 节](/docs/settings.md#66-机密设置)。
- `key` 无效或重复、缺少 `title`、`type` 未知、`default` 与类型、范围、`integer` 或 `pattern` 不符、`options` 有误、`min` 大于
  `max`、含有该类型不允许的字段的条目无效，被丢弃并报告。超出 16 项的条目同样被报告。

## 引用

`${input:<key>}` 只能用于插件命令的 `command`、`args`、`cwd` 和 `env` 的值，替换规则与
`${setting:...}` 相同，见 [6.4 节](/docs/settings.md#64-在命令中引用设置)。布尔值替换为 `true` 或 `false`，数值替换为其
十进制写法。

- `file`、`folder` 和 `saveFile` 代入的是绝对路径。用户输入的相对路径相对于项目目录，未打开项目时
  相对于当前文件所在目录。对话框中按用户输入的形式显示和保存路径，在项目目录内选择的路径显示为
  相对路径。
- 引用未声明的输入时，该命令被丢弃并报告。
- 语言服务器、格式化、修复、菜单、按钮和快捷键中出现 `${input:...}` 时，该条目被丢弃并报告。
  这些位置运行时没有用户在场，或者本身不是命令。
- 程序名中含有输入引用时，条目须由 `"process"` 覆盖，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。

## 运行

从命令面板、快捷键、菜单或按钮运行命令时：

1. Winc 按声明顺序收集命令引用的输入。没有引用时照常运行。
2. 当前项目已为该插件保存过输入，且没有 `remember` 为 `false` 的字段时，不显示对话框直接运行。记住了值
   的字段使用记住的值，其余字段使用当时的默认值。任一字段的值无效或没有可用的值时，改为显示对话框。
3. 否则显示对话框。已记住的字段填入记住的值，其余字段填入默认值。记住的值已经无效时，例如文件已被
   删除、选项已不在 `options` 中或数值超出范围，该字段标出错误，需要重新填写。
4. 点击「运行」时校验全部字段，勾选了「为此项目记住这些值」时保存，然后运行命令。从右键菜单运行时，
   命令仍作用于所点击的对象。「取消」或 Esc 不运行任何内容。

按住 ⌥（Windows 和 Linux 上为 Alt）在命令面板中选择命令，或点击菜单项或按钮，总是显示对话框，
即使全部值都已记住。

对话框中：

- 标题为命令标题，副标题为插件名称。每个字段一行，左侧为标题，右侧为控件，说明显示在标题下方，
  校验错误显示在控件下方。存在无效字段时「运行」不可用。
- Tab 与 Shift+Tab 在字段之间移动，回车在全部字段有效时运行，Esc 取消。
- 「浏览」打开系统的文件或文件夹对话框，从当前值所在的目录或项目目录开始。远程项目中只有 `folder`
  显示「浏览」，使用 Winc 的远程文件夹选择器，`file` 和 `saveFile` 只能直接输入路径。
- 同时最多显示 8 个字段，更多字段时字段区可以滚动。
- 插件被停用、移除或其用法发生变化时，对话框关闭。

## 记住的值

记住的值由 Winc 保存在 `state.json` 的 `pluginInputs` 中，按项目目录、插件标识和输入标识组织，
不写入用户 `config.json`。未打开项目时的单个文件共用一组记住的值。最多保留 50 个项目，超出时丢弃
最久未使用的项目。保存的值与字段类型不再相符时被忽略。

保存时只记下与默认值不同的字段，与默认值相同的字段不保存，以后继续跟随默认值。默认值引用了设置时，
这类字段跟随全局设置：修改插件设置后，下一次运行即使用新值。把字段改回默认值并保存，就取消了该项目
对这个字段的覆盖。所有字段都与默认值相同时，Winc 仍记下该项目已确认过输入，以后运行不再询问。

记住的值可以在以下位置修改或清除：

- 插件设置页面的「此项目记住的值」分组，见 [6.3 节](/docs/settings.md#63-显示)。「编辑…」打开同一对话框，主按钮为「保存」，
  只保存不运行。「清除」删除当前项目中该插件的全部记住的值。
- 命令面板中每个声明了输入的已启用插件有一项「<插件名称>：编辑记住的值」，打开同一个保存对话框。
- 插件声明的对话框，见 [5.14 节](/docs/contributions/dialogs.md)。
- 按住 ⌥ 或 Alt 运行命令，见上文。

## 最小示例

```jsonc
{
  "id": "acme.cpp",
  "name": "C++ Tools",
  "version": "1.0.0",
  "winc": ">=0.2.441",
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

运行 `C++: Compile` 时显示输入对话框。下图中 Parallel jobs 超出范围，控件下方显示错误，「运行」不可用：

![运行时输入对话框](/images/g513-inputs-dialog.png)
