---
title: "用法"
weight: 30
---

清单的 `contributes` 对象中，每个字段对应一类用法。这一组页面给出每类用法的字段定义、行为和最小示例。最小
示例均为完整的 `plugin.json`。各类用法共用的规则见[清单](/docs/manifest/_index.md)。

## 外观与语言

| 页面 | `contributes` 中的字段 | 内容 |
| ---- | ---------------------- | ---- |
| [主题](/docs/contributions/themes.md) | `themes` | 配色主题 |
| [文件类型](/docs/contributions/file-types.md) | `languages` | 为已有语言增加扩展名和文件名 |
| [语言定义](/docs/contributions/language-definitions.md) | `languages`、`grammarFragments` | 定义新语言，语法高亮，编辑器默认值 |
| [文件图标](/docs/contributions/file-icons.md) | `fileIcons` | 文件树和标签中的文件图标 |
| [界面语言](/docs/contributions/interface-languages.md) | `localizations` | 为 Winc 的界面增加语言 |

## 工具

| 页面 | `contributes` 中的字段 | 内容 |
| ---- | ---------------------- | ---- |
| [语言服务器](/docs/contributions/language-servers.md) | `languageServers` | 为语言指定语言服务器 |
| [调试适配器](/docs/contributions/debuggers.md) | `debuggers` | 为语言提供调试适配器 |
| [格式化与修复](/docs/contributions/formatters.md) | `formatters`、`fixers` | 格式化命令和自动修复命令 |
| [代码片段](/docs/contributions/snippets.md) | `snippets` | 片段文件，用户与项目片段 |

## 命令与界面

| 页面 | `contributes` 中的字段 | 内容 |
| ---- | ---------------------- | ---- |
| [命令](/docs/contributions/commands.md) | `commands` | 在终端或后台运行程序的命令 |
| [问题模式](/docs/contributions/problem-patterns.md) | 命令的 `problemPattern` | 从命令输出中识别问题位置 |
| [快捷键](/docs/contributions/keybindings.md) | `keybindings` | 把按键绑定到命令、片段或依次执行的多个步骤 |
| [菜单](/docs/contributions/menus.md) | `menus` | 右键菜单、项目菜单和 Git 菜单中的条目 |
| [按钮](/docs/contributions/buttons.md) | `buttons` | 插件栏、标签栏和状态栏的按钮 |
| [快速打开来源](/docs/contributions/quick-open.md) | `pickerProviders` | 由命令列出、供用户在快速打开中选择的内容 |

## 设置与输入

| 页面 | `contributes` 中的字段 | 内容 |
| ---- | ---------------------- | ---- |
| [设置](/docs/contributions/settings.md) | `settings` | 插件的设置项，机密设置 |
| [查找候选值](/docs/contributions/discover.md) | 设置和输入的 `discover` | 打开菜单时列出文件、程序或命令输出 |
| [运行时输入](/docs/contributions/inputs.md) | `inputs` | 运行命令前请用户填写的值 |
| [对话框](/docs/contributions/dialogs.md) | `dialogs` | 集中显示设置、输入和命令按钮的对话框 |

`contributes.pages` 声明代码插件的页面，见[代码插件](/docs/code-plugins/_index.md)。
