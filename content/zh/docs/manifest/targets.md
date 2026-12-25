---
title: "命令目标"
weight: 80
---

快捷键、菜单、按钮和对话框按钮的 `command` 字段使用同一套写法，指明触发时运行什么。

## 写法

| 写法 | 目标 | 示例 |
| ---- | ---- | ---- |
| `<命令标识>` | 本插件的命令 | `build` |
| `<插件标识>.<命令标识>` | 本插件或其他已启用插件的命令 | `acme.luatools.build` |
| `<内置命令标识>` | 内置命令 | `toggleComment` |
| `snippet:<插件标识>.<片段名称>` | 插入代码片段 | `snippet:acme.lua.func` |
| `dialog:<插件标识>.<对话框标识>` | 打开对话框 | `dialog:acme.lua.setup` |
| `page:<插件标识>.<页面标识>` | 打开代码插件的页面 | `page:acme.notes.editor` |
| `main:<插件标识>.<动作标识>` | 把动作交给代码插件的进程 | `main:acme.notes.capture` |
| `picker:<插件标识>.<来源标识>` | 打开快速打开来源 | `picker:acme.branches.switch` |

## 各处可用的目标

| 位置 | 命令 | `snippet:` | `dialog:` | `page:`、`main:` 与 `picker:` |
| ---- | ---- | ---------- | --------- | ------------------ |
| 快捷键 | 可用 | 可用 | 可用 | 可用 |
| 菜单 | 可用 | 只能用于 `"editor"` 和 `"selection"` | 可用 | 可用 |
| 按钮 | 可用 | 可用 | 可用 | 可用 |
| 对话框按钮 | 可用 | 不可用 | 不可用 | 不可用 |

## 命令

- 不带 `.` 的名称与本插件的某个命令标识相同时指向该命令，即使同名的内置命令存在。否则指向内置命令。
- 这样的名称遮住了同名的内置命令，清单检查报告为警告。要指向内置命令，给本插件的命令改一个不与内置命令
  同名的标识，例如把 `format` 改为 `format-file`。
- 内置命令标识是命令名首字母小写的驼峰形式，例如 `quickOpen`、`toggleComment`。常用标识见
  [标识一览](/docs/reference/identifiers.md#常用内置命令标识)。
- 绑定内置命令时，条目只在该命令可用的范围内生效。
- 指向的插件命令不可用时，菜单项和按钮不显示，快捷键不起作用。

## 代码片段

- 片段名称是片段文件中的键，见[代码片段](/docs/contributions/snippets.md)。
- 快捷键也可以不引用片段文件，直接用 `snippet` 字段写出正文，见
  [快捷键](/docs/contributions/keybindings.md)。
- 有选中文本时，片段把它作为 `TM_SELECTED_TEXT`，可用于包裹选中内容。

## 对话框

`dialog:<插件标识>.<对话框标识>` 在触发时打开该对话框，见[对话框](/docs/contributions/dialogs.md)。

## 快速打开来源

`picker:` 打开快速打开，并列出本插件在 `contributes.pickerProviders` 中声明的来源，已在显示该来源时关闭快速打开。它只能指向本插件，
不需要 `main`，来源未声明时条目无效并报告。见[快速打开来源](/docs/contributions/quick-open.md)。

## 页面与动作

`page:` 和 `main:` 只能指向本插件，且插件须有有效的 `main`。

- `page:` 打开本插件在 `contributes.pages` 中声明的页面。页面未声明时条目无效并报告。
- `main:` 触发时 Winc 向插件进程发出 `winc/action` 通知，其中带着触发的来源和对象。动作标识不需要预先声明。
- 标识里的点号以最后一个为界，`main:acme.notes.capture` 的插件是 `acme.notes`，动作是 `capture`。

详见[代码插件的清单](/docs/code-plugins/manifest.md#动作目标)。

## 清单检查

编辑器中的实时检查和 `winc plugin check` 核对各处的 `command`。

- 以本插件标识加 `.` 开头的须是本插件中的命令。
- `dialog:` 引用本插件时须是本插件中的对话框。
- 不带 `.` 的须是本插件的命令或内置命令。
- 指向其他插件的命令和代码片段不检查。

不符合时报告为错误。运行时目标不存在的条目被丢弃。
