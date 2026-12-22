---
title: "代码插件概述"
weight: 10
---

## 什么是代码插件

代码插件是在声明式插件之上增加了一个主进程的插件。清单中除 `contributes` 之外多出顶层字段 `main`，
它指明一个程序。Winc 在需要时把这个程序作为独立的进程启动，称为插件进程。插件进程与 Winc 之间用
JSON-RPC 2.0 经标准输入和标准输出通信，每条消息带 `Content-Length` 头，格式见[协议](/docs/code-plugins/protocol.md)。

分工如下。

- **Winc 负责界面。** 插件进程不绘制任何控件，也不能访问 Winc 的内存。它向 Winc 发送由节点组成的
  页面内容（`winc/render` 与 `winc/update`），Winc 按自己的布局、字体和主题绘制，并在用户点击、输入
  或滚动时把事件发回进程。节点见[页面节点](/docs/code-plugins/nodes.md)。
- **插件进程负责内容与逻辑。** 它保存自己的状态，决定页面显示什么，处理事件，按需读写文件、运行程序、
  订阅文档的修改并给出补全、颜色和标记。
- **Winc 负责权限与生命周期。** 进程能做的每一件涉及文件、程序和编辑器的事都经 Winc 执行并按已批准的
  权限检查，见[代码插件的权限](/docs/code-plugins/permissions.md)。进程的启动、空闲退出和崩溃处理见
  [进程的生命周期](/docs/code-plugins/lifecycle.md)。

```text
Winc 窗口                                  插件进程
  页面标签 / 侧栏 / 面板 / 预览   <-- winc/render, winc/update ---   页面内容（节点）
  点击、输入、滚动、快捷键        --- winc/click, winc/input ...-->  事件处理
  文件、程序、编辑器、权限检查    <-- winc/readFile, winc/run ...--  按需发出的请求
```

Winc 本身仍不在自己的进程中运行插件代码，也不向插件提供编程接口。代码插件的代码在独立的进程里运行，
通过协议与 Winc 交换消息。

## 与声明式插件的区别

[概述](/docs/start/overview.md#插件是什么)说明声明式插件不包含运行的代码，只能启动命令行程序。代码插件在
此基础上增加以下能力，其余部分与声明式插件相同。

| 方面         | 声明式插件                                         | 代码插件                                                         |
| ------------ | -------------------------------------------------- | ---------------------------------------------------------------- |
| 清单         | `contributes` 中的各类用法                         | 另有顶层 `main`，以及 `contributes.pages`                        |
| 运行的程序   | 命令、语言服务器、格式化工具由 Winc 在需要时启动   | 另有一个插件进程，按需启动并保持运行，空闲五分钟后退出           |
| 界面         | 命令面板、菜单、按钮、对话框等固定控件             | 页面，由插件进程发送的节点组成，可显示在标签页、侧栏、文件树下方的收缩栏、面板、终端面板和预览中 |
| 与文档的关系 | 命令按文件路径运行                                 | 可订阅文本文档的内容，给出补全、格式化、颜色、行标记，也可作为文件类型的查看器 |
| 权限         | 进程权限                                           | 进程权限，另有 `file`、`edit`、`keys`、`commands` 与 `projects`。`main` 启动的程序也须被进程权限覆盖 |
| 数据         | 设置、运行时输入                                   | 同左。非机密设置的值随初始化和设置变化发给进程                   |

仍然保持不变的内容如下。

- **声明式用法照常生效。** 代码插件可以同时声明主题、语言、文件类型、代码片段、快捷键、命令、菜单、
  按钮、对话框、设置和输入，它们的行为、校验和优先级与声明式插件相同，见[用法](/docs/contributions/_index.md)。
- **批准流程不变。** 插件须由用户开启并批准，批准与插件版本和声明的权限绑定，见
  [启用与批准](/docs/usage/enable-approve.md#批准)。社区插件的确认对话框同样列出可启动的程序，代码插件的主进程
  程序列在其中。
- **安装、更新、开发插件、多语言和 `winc` 版本范围的规则不变**，见[安装、更新与移除](/docs/usage/install.md)、
  [开发插件](/docs/usage/dev-plugins.md)、[多语言](/docs/manifest/localization.md)和[基本字段](/docs/manifest/fields.md#winc)。
- **模块开关不变。** 插件模块关闭时，所有插件包括代码插件都不读取、不启动。

## 如何选择

先判断需求能否用声明式插件完成。声明式插件不需要为每个系统发布程序，权限范围更小，出问题的方式也更少。

| 需求                                                       | 选择                     |
| ---------------------------------------------------------- | ------------------------ |
| 主题、文件类型、语言定义、语法高亮、代码片段、快捷键       | 声明式插件               |
| 在命令面板、菜单或按钮上运行命令行工具，按输出定位问题     | 声明式插件的命令         |
| 接入语言服务器、格式化工具或修复工具                       | 声明式插件               |
| 用一个对话框修改设置，并运行命令                           | 声明式插件的对话框       |
| 自己决定界面，包括表格、列表、表单、图像、动画、进度           | 代码插件，页面           |
| 打开某类文件时使用自己的查看器或编辑器，例如 PDF、笔记本、数据库 | 代码插件，文件页面       |
| 随当前文档实时变化的内容，包括预览、状态栏文字、颜色、行标记   | 代码插件，订阅文档与预览页面 |
| 在补全列表中加入自己的候选，或筛选语言服务器的候选         | 代码插件，补全           |
| 需要长时间保持状态的逻辑，例如与外部服务保持连接并在页面显示结果 | 代码插件                 |

代码插件的代价是作者要为每个目标系统提供可启动的程序，并维护协议的实现。用户批准的权限通常更大，
例如读写工作区文件。能用声明式插件时不要用代码插件。

## 所需的 Winc 版本

清单中的 `winc` 须写成一个下限，即你开发和测试时所用的、已包含 `main` 与 `contributes.pages` 的最低版本，
写法见[基本字段](/docs/manifest/fields.md#winc)。官方代码插件 agent、ipynb、pdfium、image-annotator、typst 和
sqlite-viewer 都写作 `>=0.3.602`。

```json
{ "winc": ">=0.3.602" }
```

不写下限或下限过低时，不认识这些字段的旧版 Winc 会把 `main` 和 `pages` 当作未知字段忽略，插件看起来
加载了，却没有任何页面和动作。写了下限时，旧版 Winc 把插件标为「不兼容」，不加载其用法，见
[基本字段](/docs/manifest/fields.md#winc)。`winc plugin new --code` 生成的清单把 `winc` 写为运行该命令的 Winc 的版本。

## 清单中涉及的字段

| 字段                                | 作用                                                                 | 见                                                    |
| ----------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| `main`                              | 插件进程的启动命令、适用系统、跟踪的文档语言、补全声明和预编译程序   | [代码插件的清单](/docs/code-plugins/manifest.md)           |
| `contributes.pages`                 | 声明页面，决定页面的标题、位置、打开的文件类型和图标                 | [声明页面](/docs/code-plugins/manifest.md#声明页面)，行为见[页面](/docs/code-plugins/pages.md) |
| `page:<插件标识>.<页面标识>`        | 快捷键、菜单和按钮的 `command` 取值之一，打开页面                    | [动作目标](/docs/code-plugins/manifest.md#动作目标)           |
| `main:<插件标识>.<动作标识>`        | 快捷键、菜单和按钮的 `command` 取值之一，把动作交给插件进程          | [动作目标](/docs/code-plugins/manifest.md#动作目标)           |
| `permissions`                       | 在 `process` 之外多出 `file` 与 `edit`，`main` 的命令须被覆盖        | [代码插件的权限](/docs/code-plugins/permissions.md)  |
| `contributes.settings`              | 非机密设置的值在初始化和变化时发给进程                               | [设置](/docs/contributions/settings.md)                          |
| `platforms`、`winc`、`requires`     | 与声明式插件相同                                                     | [基本字段](/docs/manifest/fields.md)                          |

## 最小示例

下面的清单声明了一个用 Python 编写的插件，插件进程是插件目录中的 `main.py`，页面 `hello` 显示在标签页中。

```json
{
  "id": "acme.hello",
  "name": "Acme Hello",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [{ "kind": "process", "command": "python3" }],
  "main": { "command": "python3 ${plugin:dir}/main.py" },
  "contributes": {
    "pages": [{ "id": "hello", "title": "Hello" }]
  }
}
```

- `permissions` 中的 `python3` 覆盖 `main.command` 启动的程序。没有它，`main` 无效，见
  [代码插件的清单](/docs/code-plugins/manifest.md)。
- `${plugin:dir}` 是插件目录，`main.command` 里只能引用这一个变量。
- 页面没有写 `where`，是标签页页面。用户开启并批准插件后，在命令面板中选择「Acme Hello：打开「Hello」」
  即打开页面，此时 Winc 才启动插件进程。
- 进程要对页面的 `winc/pageOpened` 回复 `winc/render`，页面才会显示内容。写法见
  [教程](/docs/code-plugins/tutorial.md)。

用 `winc plugin new --code <插件标识>` 或「设置 → 插件 → 添加插件 → 新建代码插件」可以生成一个完整的、
用 Python 3 标准库编写的代码插件，其中有页面、标签栏按钮、一个设置和一个键盘动作。

## 阅读指南

第一次接触时，建议依次阅读本页、[教程](/docs/code-plugins/tutorial.md)、[代码插件的清单](/docs/code-plugins/manifest.md)和
[代码插件的权限](/docs/code-plugins/permissions.md)，需要某类消息的参数时再查其余各页。全部页面的列表见
[代码插件](/docs/code-plugins/_index.md)，每条消息由哪一页说明见[完整的消息索引](/docs/code-plugins/protocol.md#完整的消息索引)。
