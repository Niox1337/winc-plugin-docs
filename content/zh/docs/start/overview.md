---
title: "概述"
weight: 10
aliases:
  - "/docs/overview/"
---

## 插件是什么

一个 Winc 插件是一个目录，其中有一份清单 `plugin.json` 和清单引用的资源文件。清单声明插件向 Winc
提供的各项内容，统称「用法」，写在 `contributes` 字段中。Winc 读取清单后，把各项用法并入对应功能原有的
查找过程，与用户在设置中填写的内容经由同一套代码生效。

插件分为两种，后一种是前一种的超集。

- **声明式插件** 只有清单和资源文件，不含在 Winc 进程内执行的代码，Winc 也不向它提供编程接口。它能启动的
  只有外部程序，例如语言服务器、调试适配器、格式化工具和命令行工具，并且须事先声明权限，经用户批准。
- **代码插件** 在清单中增加 `main`，指明一个由插件作者提供的程序。Winc 按需把它作为独立的进程启动，
  经标准输入输出以 JSON-RPC 与它交换消息。进程可以绘制自己的页面，读写文件和文档，给出补全、颜色和
  标记。页面仍由 Winc 绘制，进程能做的每件事都经 Winc 执行并按已批准的权限检查。代码插件可以同时使用
  全部声明式用法，见[代码插件](/docs/code-plugins/_index.md)。

能用声明式插件完成的需求不要用代码插件。声明式插件不需要为每个系统发布程序，申请的权限更小，出问题的
方式也更少。两者的取舍见[代码插件概述](/docs/code-plugins/overview.md#如何选择)。

## 用法一览

| 用法 | 清单字段 | 作用 | 是否启动程序 |
| ---- | -------- | ---- | ------------ |
| [主题](/docs/contributions/themes.md) | `themes` | 增加浅色或深色主题 | 否 |
| [文件类型](/docs/contributions/file-types.md) | `languages` | 为已有语言增加扩展名和文件名 | 否 |
| [语言定义](/docs/contributions/language-definitions.md) | `languages`、`grammarFragments` | 定义新的语言，可附带语法高亮规则 | 否 |
| [文件图标](/docs/contributions/file-icons.md) | `fileIcons` | 按扩展名或文件名为文件换用图标 | 否 |
| [界面语言](/docs/contributions/interface-languages.md) | `localizations` | 为 Winc 的界面增加语言 | 否 |
| [语言服务器](/docs/contributions/language-servers.md) | `languageServers` | 为语言指定语言服务器 | 是 |
| [调试适配器](/docs/contributions/debuggers.md) | `debuggers` | 为语言提供调试适配器 | 是 |
| [格式化与修复](/docs/contributions/formatters.md) | `formatters`、`fixers` | 为语言指定格式化命令和自动修复命令 | 是 |
| [代码片段](/docs/contributions/snippets.md) | `snippets` | 为语言提供代码片段，出现在补全列表和命令面板中 | 否 |
| [快捷键](/docs/contributions/keybindings.md) | `keybindings` | 为内置命令、插件命令或代码片段绑定按键 | 否 |
| [命令](/docs/contributions/commands.md) | `commands` | 在命令面板中增加运行程序的命令，可引用当前文件 | 是 |
| [菜单](/docs/contributions/menus.md) | `menus` | 在文件树、标签、编辑区和 Git 视图的右键菜单中加入命令 | 否 |
| [按钮](/docs/contributions/buttons.md) | `buttons` | 在插件栏、标签栏和状态栏上加入运行命令的按钮 | 否 |
| [快速打开来源](/docs/contributions/quick-open.md) | `pickerProviders` | 在快速打开中列出一条命令的输出，选中一项后运行另一条命令 | 是 |
| [设置](/docs/contributions/settings.md) | `settings` | 声明可由用户修改、可在命令中引用的设置项 | 否 |
| [运行时输入](/docs/contributions/inputs.md) | `inputs` | 声明命令运行前向用户询问的值，可按项目记住 | 否 |
| [对话框](/docs/contributions/dialogs.md) | `dialogs` | 在一个对话框中集中修改设置和输入，并提供运行命令的按钮 | 否 |
| [页面](/docs/code-plugins/pages.md) | `pages` | 代码插件在标签页、侧栏、文件树下方的收缩栏、面板、终端面板或预览中绘制的页面 | 是，须有 `main` |

## 插件做不到的事

- 在 Winc 进程内运行代码。需要代码时使用代码插件，它的进程在 Winc 之外运行。
- 声明式插件没有自定义面板和视图。菜单项、按钮和对话框的布局与样式由 Winc 决定。自己的界面由代码插件的
  页面提供。
- 声明式插件不能在运行时生成菜单、按钮或命令。只有在运行时才能得知的列表，例如项目中的任务，可以在
  [快速打开](/docs/contributions/quick-open.md)中提供。命令输出中的问题位置可以用
  [问题模式](/docs/contributions/problem-patterns.md)声明，设置和输入的候选值可以用
  [查找候选值](/docs/contributions/discover.md)列出。
- Winc 不审核社区插件，也不自动安装更新。从 Git 安装的插件可以每天检查一次更新，是否更新由用户决定，
  见[安装、更新与移除](/docs/usage/install.md)。

## 运行开销

插件功能属于可选模块「插件」，默认关闭，在「设置 → 模块」中开启。

- 模块关闭时，Winc 不读取、不列出、不监视插件目录，启动时间与内存占用不受插件影响。
- 模块开启后，清单在后台线程读取，不占用启动过程。
- 各项用法的查询只发生在对应内置功能原本进行查询的位置，不产生逐帧的工作。
- 代码插件的进程在页面、动作或匹配的文档第一次用到它时才启动，空闲五分钟后退出，见
  [进程的生命周期](/docs/code-plugins/lifecycle.md)。
