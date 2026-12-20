---
title: "快捷键"
weight: 100
---

`keybindings` 的每个条目将一个按键组合绑定到一个命令目标、一个代码片段，或依次执行的多个步骤。

快捷键只是额外的入口。插件的每个功能都应能不用快捷键使用，常用操作做成[按钮](/docs/contributions/buttons.md)，
其余操作放进[菜单](/docs/contributions/menus.md)，命令本身也总会出现在命令面板中。不要只为一个功能提供
快捷键。用户可以在设置中为任何插件命令另行绑定按键。

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `key` | 字符串 | 是 | 按键写法 |
| `command` | 字符串 | 三选一 | 命令目标，写法见[命令目标](/docs/manifest/targets.md) |
| `snippet` | 字符串或字符串数组 | 三选一 | 内联的片段正文，数组按行连接，语法见[代码片段](/docs/contributions/snippets.md#正文语法) |
| `steps` | 数组 | 三选一 | 依次执行的步骤，见[多个步骤](#多个步骤) |
| `language` | 字符串或字符串数组 | 否 | 只在这些语言的文档中生效的语言标识 |
| `platforms` | 字符串数组 | 否 | 适用的系统，按本机系统判定，见[系统与按系统取值](/docs/manifest/platforms.md) |
| `when` | 对象 | 否 | 生效条件，字段见[条件](/docs/manifest/when.md) |

## 按键写法

按键写法与用户设置 `keyboard.shortcuts` 相同。

- 一段按键由修饰键和键名以 `+` 连接，例如 `cmd+shift+p`。
- 两段组合键以一个空格分隔，例如 `ctrl+k ctrl+s`，最多两段。
- 修饰键为 `ctrl`（或 `control`）、`shift`、`alt`（或 `option`、`opt`）和 `cmd`（或 `command`、`meta`、
  `win`、`super`）。`cmd` 在 macOS 上对应 ⌘ 键，在其他系统上对应 Win 或 Super 键。
- 键名为单个可见字符，`f1` 至 `f12`，`enter`、`tab`、`space`、`escape`、`backspace`、`delete`、`up`、
  `down`、`left`、`right`、`home`、`end`、`pageup`、`pagedown`，以及小键盘键 `numpad0` 至 `numpad9`、
  `numpad_add`、`numpad_subtract`、`numpad_multiply`、`numpad_divide`、`numpad_decimal`。键名为 `+` 时写作
  `ctrl++`。
- 写法不区分大小写。
- 第一段不能是不带修饰键或只带 `shift` 的字符键、小键盘键或 `space`，例如 `a`、`shift+1`。这些键用于输入
  文字，这样的条目不生效，作为问题报告。两段组合键的第二段不受此限制，例如 `ctrl+k a`。

## 限定语言

指定 `language` 的快捷键只在这些语言的文档中生效，在其他文档中同一按键保持原有行为。`language` 适用于所有
目标，包括内置命令和插件命令。未指定 `language` 的快捷键在所有文档中生效。

## 生效条件

`when` 以当前文档和当前项目为对象，与按钮相同。写错时条目无效，被丢弃并报告。

- 条件不满足时，与 `language` 不匹配一样，该条目被跳过，按键交给其后的插件条目、用户快捷键和默认快捷键。
  两段组合键的条目条件不满足时，第一段按键不会开始组合键。
- 焦点不在编辑区时（终端、文件树、设置等），`languages`、`extensions` 和 `fileNames` 不满足，`projectFiles`、
  `settings`、`remote` 和 `platforms` 照常判断。
- `when.platforms` 按运行命令的主机判定，条目本身的 `platforms` 仍按本机系统判定。
- 同时写了 `language` 和 `when` 时，两者都须满足。
- 绑定的插件命令自己写了 `when` 时，两处条件都须满足。

下面的条目在 `.txt` 文档中按 `cmd+/` 插入一段文字，在其他文档中 `cmd+/` 仍为切换注释。

```jsonc
"keybindings": [
  { "key": "cmd+/", "snippet": "Note: $0", "when": { "extensions": ["txt"] } }
]
```

## 多个步骤

`steps` 让一个快捷键在当前文档中依次执行多个内置命令和片段。需要 Winc 0.3.978 或更高版本。

下例把光标移到行尾，再插入一个分号。

```jsonc
"keybindings": [
  { "key": "ctrl+alt+enter", "steps": [{ "command": "cursorLineEnd" }, { "snippet": ";" }] }
]
```

- 数组不能为空。每个步骤是只含 `command` 或只含 `snippet` 的对象，含有其他字段时整个条目无效。
- `command` 只能是在编辑区中可用的内置命令，或 `snippet:<插件标识>.<片段名称>`。不能使用插件命令和对话框。
- `snippet` 的写法与条目的 `snippet` 相同。
- 快捷键只在焦点位于编辑区且当前文档可以编辑时生效。步骤引用了限定语言的命名片段时，只在这些片段都适用的语言中
  生效。
- 某一步无法执行、焦点离开编辑区、切换到其他文档或出现对话框时，其后的步骤不再执行。已经执行的步骤不撤回。
- 任意一步无效时整个条目被丢弃并报告。

## 行为

- 与用户自定义快捷键冲突的插件快捷键不生效。
- 插件快捷键优先于 Winc 的默认快捷键。
- 绑定内置命令时，快捷键只在该命令可用的范围内生效。
- 片段快捷键在有选中文本时把它作为 `TM_SELECTED_TEXT`，可用于包裹选中内容的片段。
- 终端获得焦点时，插件快捷键遵循与内置快捷键相同的规则，含 `cmd` 的组合始终生效。在 macOS 以外的系统上，
  `ctrl+shift` 组合在 shell 提示符处生效，程序运行期间或用户设置了终端程序优先时交给终端。
- 写法无效或目标不存在的条目被丢弃。
- 插件之间按键相同时的处理见[优先级与冲突](/docs/usage/priority.md#插件之间的冲突)。

## 用户改键

用户可以在「设置 → 快捷键」页底部的「插件」一组中修改插件快捷键，也可以直接在 `keyboard.shortcuts` 中按
目标写条目。命令名的写法与快捷键的 `command` 相同。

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

- 一个条目整组取代插件为该目标指定的全部键，空数组表示该目标不设快捷键。插件原来的键随之失效，按下时
  执行默认快捷键。
- 用户指定的键不受插件条目的 `language` 和 `when` 限制，但仍遵循目标本身的规则。命令按自身的 `when` 和
  适用系统判断是否可用，命名片段只在片段声明的语言中插入。
- 未安装或未开启的插件的条目不起作用，也不报告，并保留在配置文件中，插件开启后生效。已开启的插件没有
  提供所写目标时，在该插件的问题中报告。写法不对的命令名在设置问题中报告。
- 「插件」一组只列出已开启的插件，按插件名称排列，每行标题为「<插件名称>：<标题>」。可以修改的行是插件的
  每个命令和每个对话框，以及快捷键指向或用户写了条目的命名片段、页面和动作。修改、冲突处理和「恢复默认」
  与内置命令相同。
- 命令面板中，内置命令、插件命令和插件对话框所在的行，在鼠标指向或选中时右侧出现键盘图标的按钮，提示为
  「编辑」，点击后关闭命令面板，打开「快捷键」页并直接开始修改这一行的快捷键。
- 「设置 → 插件 → 已安装」中该插件的「快捷键」列出同样各行，标题省略插件名称，没有键的行在右侧显示
  「未设置」。
- 插件为内置命令、内联片段或 `steps` 指定的键显示为只读行，注明「由插件指定」。要取代这样的键，把该按键分配给其他
  命令即可。
- 切换键位方案和导入其他编辑器的键位只改动内置命令的条目。「全部恢复默认」保留未开启插件的条目。

## 最小示例

```jsonc
{
  "id": "acme.keys",
  "name": "Acme keys",
  "version": "1.0.0",
  "winc": ">=0.3.601",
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

第二个条目在 Markdown 文档中按 `cmd+k` 插入链接，先选中 `text`，按 Tab 移到 `link`，再按 Tab 移到末尾。在
其他语言中 `cmd+k` 不受影响。

在 Markdown 文档末尾按 `cmd+k` 后，插入链接并选中 `text`。

![按快捷键插入 Markdown 链接](/images/g57-markdown-link.png)
