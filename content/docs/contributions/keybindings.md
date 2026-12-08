---
title: "5.7 快捷键"
weight: 70
---

`keybindings` 的每个条目将一个按键组合绑定到一个命令或一个代码片段。

快捷键只是额外的入口。插件的每个功能都应能不用快捷键使用：常用操作做成插件栏的按钮
（[5.11 节](/docs/contributions/buttons.md)），其余操作放进菜单（[5.10 节](/docs/contributions/menus.md)），命令本身也总会出现在命令面板中。
不要只为一个功能提供快捷键。用户可以在设置中为任何插件命令另行绑定按键。

| 字段        | 类型               | 必需   | 说明                                                                 |
| ----------- | ------------------ | ------ | -------------------------------------------------------------------- |
| `key`       | 字符串             | 是     | 按键写法                                                             |
| `command`   | 字符串             | 二选一 | 命令目标，写法见下文「命令目标」                                     |
| `snippet`   | 字符串或字符串数组 | 二选一 | 内联的片段正文，数组按行连接，语法见 [5.9 节](/docs/contributions/snippets.md)                          |
| `language`  | 字符串或字符串数组 | 否     | 只在这些语言的文档中生效的语言标识                                   |
| `platforms` | 字符串数组         | 否     | 适用的系统，按本机系统判定，见 [3.7 节](/docs/manifest.md#37-platforms)                                |
| `when`      | 对象               | 否     | 生效条件，字段与菜单相同，见下文「生效条件」                         |

## 按键写法

按键写法与用户设置 `keyboard.shortcuts` 相同：

- 一段按键由修饰键和键名以 `+` 连接，例如 `cmd+shift+p`。
- 两段组合键以一个空格分隔，例如 `ctrl+k ctrl+s`，最多两段。
- 修饰键为 `ctrl`（或 `control`）、`shift`、`alt`（或 `option`、`opt`）和 `cmd`（或 `command`、
  `meta`、`win`、`super`）。`cmd` 在 macOS 上对应 ⌘ 键，在其他系统上对应 Win 或 Super 键。
- 键名为单个可见字符，`f1` 至 `f12`，`enter`、`tab`、`space`、`escape`、`backspace`、`delete`、
  `up`、`down`、`left`、`right`、`home`、`end`、`pageup`、`pagedown`，以及小键盘键 `numpad0` 至
  `numpad9`、`numpad_add`、`numpad_subtract`、`numpad_multiply`、`numpad_divide`、`numpad_decimal`。
  键名为 `+` 时写作 `ctrl++`。
- 写法不区分大小写。
- 第一段不能是不带修饰键或只带 `shift` 的字符键、小键盘键或 `space`，例如 `a`、`shift+1`。这些键
  用于输入文字，这样的条目不生效，作为问题报告。两段组合键的第二段不受此限制，例如 `ctrl+k a`。

## 命令目标

快捷键、菜单（[5.10 节](/docs/contributions/menus.md)）、按钮（[5.11 节](/docs/contributions/buttons.md)）和对话框按钮（[5.14 节](/docs/contributions/dialogs.md)）的 `command` 使用同一套写法：

| 写法                                 | 目标                                       | 示例                     |
| ------------------------------------ | ------------------------------------------ | ------------------------ |
| `<命令标识>`                         | 本插件的命令                               | `build`                  |
| `<插件标识>.<命令标识>`              | 本插件或其他已启用插件的命令               | `acme.luatools.build`    |
| `<内置命令标识>`                     | 内置命令                                   | `toggleComment`          |
| `snippet:<插件标识>.<片段名称>`      | 代码片段，对话框按钮中不可用               | `snippet:acme.lua.func`  |
| `dialog:<插件标识>.<对话框标识>`     | 打开对话框，对话框按钮中不可用             | `dialog:acme.lua.setup`  |

- 不带 `.` 的名称与本插件的某个命令标识相同时指向该命令，即使同名的内置命令存在。否则指向内置命令。
  这样的名称遮住了同名的内置命令，清单检查报告为警告。要指向内置命令，给本插件的命令改一个不与内置命令
  同名的标识，例如把 `format` 改为 `format-file`。菜单、按钮和对话框按钮中的命令同样如此。
- 内置命令标识是命令名首字母小写的驼峰形式，例如 `quickOpen`、`toggleComment`。常用标识见附录 14.2。
- 片段名称是片段文件中的键，见 [5.9 节](/docs/contributions/snippets.md)。也可以不引用片段文件，直接用 `snippet` 字段写出正文。
- 片段快捷键在有选中文本时把它作为 `TM_SELECTED_TEXT`，可用于包裹选中内容的片段。
- 对话框以 `dialog:<插件标识>.<对话框标识>` 引用，按下快捷键时打开该对话框，见 [5.14 节](/docs/contributions/dialogs.md)。

## 限定语言

指定 `language` 的快捷键只在这些语言的文档中生效，在其他文档中同一按键保持原有行为。`language`
适用于所有目标，包括内置命令和插件命令。未指定 `language` 的快捷键在所有文档中生效。

## 生效条件

`when` 的字段、写法和校验与菜单的「显示条件」相同，见 [5.10 节](/docs/contributions/menus.md)，以当前文档和当前项目为对象，
与按钮相同。写错时条目无效，被丢弃并报告。

- 条件不满足时，与 `language` 不匹配一样，该条目被跳过，按键交给其后的插件条目、用户快捷键和默认快捷键。
  两段组合键的条目条件不满足时，第一段按键不会开始组合键。
- 焦点不在编辑区时（终端、文件树、设置等），`languages`、`extensions` 和 `fileNames` 不满足，
  `projectFiles`、`settings`、`remote` 和 `platforms` 照常判断。
- `when.platforms` 按运行命令的主机判定，见 [3.7 节](/docs/manifest.md#37-platforms)。条目本身的 `platforms` 仍按本机系统判定。
- 同时写了 `language` 和 `when` 时，两者都须满足。
- 按键时只比较预先整理好的条件，不读取文件，不启动程序。`projectFiles` 的检查结果尚未就绪时条件不满足。
- 绑定的插件命令自己写了 `when` 时，两处条件都须满足。

以下插件在 `.txt` 文档中按 `cmd+/` 插入一段文字，在其他文档中 `cmd+/` 仍为切换注释：

```jsonc
"keybindings": [
  { "key": "cmd+/", "snippet": "Note: $0", "when": { "extensions": ["txt"] } }
]
```

结合插件设置，可以让用户在几个预设的按键中选择：

```jsonc
"settings": [
  { "key": "runKey", "title": "Run shortcut", "type": "choice",
    "options": ["cmd+r", "f5", "none"], "default": "cmd+r" }
],
"keybindings": [
  { "key": "cmd+r", "command": "acme.run.run", "when": { "settings": { "runKey": "cmd+r" } } },
  { "key": "f5", "command": "acme.run.run", "when": { "settings": { "runKey": "f5" } } }
]
```

## 行为

- 与用户自定义快捷键冲突的插件快捷键不生效。用户为插件目标写的条目见下文「用户改键」。
- 插件快捷键优先于 Winc 的默认快捷键。
- 绑定内置命令时，快捷键只在该命令可用的范围内生效。
- 终端获得焦点时，插件快捷键遵循与内置快捷键相同的规则：含 `cmd` 的组合始终生效。在 macOS 以外的
  系统上，`ctrl+shift` 组合在 shell 提示符处生效，程序运行期间或用户设置了终端程序优先时交给终端。
- 写法无效或目标不存在的条目被丢弃。

## 用户改键

用户可以在「设置 → 快捷键」页底部的「插件」一组中修改插件快捷键，也可以直接在 `keyboard.shortcuts`
中按目标写条目。命令名的写法与快捷键的 `command` 相同：

```json
{
  "keyboard": {
    "shortcuts": {
      "acme.tools.build": ["ctrl+alt+b"],
      "snippet:acme.tools.header": ["ctrl+alt+h"],
      "dialog:acme.tools.release": [],
      "acme.tools.lint": []
    }
  }
}
```

- 一个条目整组取代插件为该目标指定的全部键，空数组表示该目标不设快捷键。插件原来的键随之失效，
  按下时执行默认快捷键。
- 用户指定的键不受插件条目的 `language` 和 `when` 限制，但仍遵循目标本身的规则：命令按自身的 `when`
  和适用系统判断是否可用，命名片段只在片段声明的语言中插入。
- 未安装或未开启的插件的条目不起作用，也不报告，并保留在配置文件中，插件开启后生效。已开启的插件
  没有提供所写目标时，在该插件的详细信息中报告。写法不对的命令名在设置问题中报告。
- 「插件」一组只列出已开启的插件，按插件名称排列，每行标题为「<插件名称>：<标题>」。可以修改的行是
  插件的每个命令，以及快捷键指向或用户写了条目的命名片段和对话框。修改、冲突处理和「恢复默认」与内置
  命令相同。
- 插件设置页面的「快捷键」一组列出该插件的同样各行，标题省略插件名称，没有键的行在右侧显示「未设置」，
  见 [6.3 节](/docs/settings.md#63-显示)。
- 插件为内置命令或内联片段指定的键显示为只读行，注明「由插件指定」。要取代这样的键，把该按键分配给
  其他命令即可。
- 切换键位方案和导入其他编辑器的键位只改动内置命令的条目。「全部恢复默认」保留未开启插件的条目。

## 最小示例

```jsonc
{
  "id": "acme.keys",
  "name": "Acme keys",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "contributes": {
    "keybindings": [
      { "key": "ctrl+k ctrl+c", "command": "toggleComment" },
      {
        "key": "cmd+k",
        "language": "markdown",
        "snippet": "[${1:text}](${2:link})$0"
      }
    ]
  }
}
```

第二个条目在 Markdown 文档中按 `cmd+k` 插入链接，先选中 `text`，按 Tab 移到 `link`，再按 Tab 移到
末尾。在其他语言中 `cmd+k` 不受影响。

在 Markdown 文档末尾按 `cmd+k` 后，插入链接并选中 `text`：

![按快捷键插入 Markdown 链接](/images/g57-markdown-link.png)
