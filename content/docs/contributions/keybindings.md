---
title: "5.7 快捷键"
weight: 70
---

`keybindings` 的每个条目将一个按键组合绑定到一个命令或一个代码片段。

| 字段        | 类型               | 必需   | 说明                                                                 |
| ----------- | ------------------ | ------ | -------------------------------------------------------------------- |
| `key`       | 字符串             | 是     | 按键写法                                                             |
| `command`   | 字符串             | 二选一 | 插件命令的完整标识、内置命令标识、`snippet:<插件标识>.<片段名称>`，或 `dialog:<插件标识>.<对话框标识>` |
| `snippet`   | 字符串或字符串数组 | 二选一 | 内联的片段正文，数组按行连接，语法见 [5.9 节](/docs/contributions/snippets.md)                          |
| `language`  | 字符串或字符串数组 | 否     | 只在这些语言的文档中生效的语言标识                                   |
| `platforms` | 字符串数组         | 否     | 适用的系统，按本机系统判定，见 [3.7 节](/docs/manifest.md#37-platforms)                                |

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

## 命令目标

- 插件命令以完整标识引用，形式为 `<插件标识>.<命令标识>`。可以引用本插件或其他已启用插件的命令。
- 内置命令以命令标识引用，即命令名首字母小写的驼峰形式，例如 `quickOpen`、`toggleComment`。
  常用标识见附录 14.2。
- 代码片段以 `snippet:<插件标识>.<片段名称>` 引用，片段名称是片段文件中的键，见 [5.9 节](/docs/contributions/snippets.md)。也可以不引用
  片段文件，直接用 `snippet` 字段写出正文。
- 片段快捷键在有选中文本时把它作为 `TM_SELECTED_TEXT`，可用于包裹选中内容的片段。
- 对话框以 `dialog:<插件标识>.<对话框标识>` 引用，按下快捷键时打开该对话框，见 [5.14 节](/docs/contributions/dialogs.md)。

## 限定语言

指定 `language` 的快捷键只在这些语言的文档中生效，在其他文档中同一按键保持原有行为。`language`
适用于所有目标，包括内置命令和插件命令。未指定 `language` 的快捷键在所有文档中生效。

## 行为

- 与用户自定义快捷键冲突的插件快捷键不生效。
- 插件快捷键优先于 Winc 的默认快捷键。
- 绑定内置命令时，快捷键只在该命令可用的范围内生效。
- 终端获得焦点时，插件快捷键遵循与内置快捷键相同的规则：含 `cmd` 的组合始终生效。在 macOS 以外的
  系统上，`ctrl+shift` 组合在 shell 提示符处生效，程序运行期间或用户设置了终端程序优先时交给终端。
- 写法无效或目标不存在的条目被丢弃。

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
