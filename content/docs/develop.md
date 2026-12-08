---
title: "10. 开发插件"
weight: 100
---

开发插件是位于插件目录之外、由用户登记路径的插件目录，用于在开发者自己的工作目录中编写和调试插件。

## 10.1 登记

在「设置 → 插件」中选择「加载开发插件」，然后选择插件目录。也可以用「新建插件」创建新的插件
目录，Winc 创建后自动登记，见 [10.4 节](/docs/develop.md#104-新建插件)。Winc 在用户 `config.json` 的
`plugins.dev` 中记录该路径：

```jsonc
{
  "plugins": {
    "dev": ["/Users/me/src/acme-zig"]
  }
}
```

路径按目录的真实路径记录，经符号链接选择的目录记为其指向的目录。已登记的目录不重复登记。插件目录
之中的文件夹已作为已安装的插件加载，不能登记为开发插件，Winc 显示相应的提示。

## 10.2 行为

- Winc 直接使用该目录，不复制文件。
- 该目录与插件目录一样被递归监视。`plugin.json`、主题文件或其他文件保存后，
  Winc 在约 0.2 秒内重新读取插件并在所有窗口中应用。
- 开发插件覆盖相同标识的已安装插件。被覆盖的已安装插件显示「已被开发插件覆盖」，其用法不生效。
- 开发插件与已安装插件经过相同的批准流程。其详细信息中显示目录路径和「开发」标记。
- 开发插件的批准按插件目录记录，不继承同一标识的已安装插件的批准和授予的权限。开发插件的开启、确认和
  移除不改变已安装插件的批准记录，见 [7.3 节](/docs/enable-approve.md#73-批准)。
- 开发插件批准之后，修改 `version` 不需要重新开启或批准。
- 开发插件修改权限声明后保持开启：已授予且仍声明的权限保持授予，删去的权限随之移除。新声明的权限
  不授予，Winc 显示一条提示「「<名称>」声明了新的权限：…。允许之前这些权限保持关闭。」，点击「允许」后
  授予。新权限在允许之前记为待定，不显示为已撤销。错过提示时，再次开启插件时会重新提示，也可以在插件的
  「…」菜单中授予。新权限授予之前，需要这些权限的用法不生效，并在插件页面中报告。
- 移除开发插件只删除登记的路径，不删除目录中的任何文件。

开发插件覆盖已安装插件时的插件页面：

![开发插件覆盖已安装插件](/images/g10-development.png)

## 10.3 开发流程

1. 用「新建插件」创建插件目录，或在工作目录中创建只含 `id`、`name`、`version`、`winc` 的清单并
   登记为开发插件。确认其出现在插件页面中，然后开启。
2. 逐项加入用法，每次保存后检查插件详细信息中的问题。
3. 后台命令开始运行后，在插件页面「后台命令」一组的「输出记录」中查看每次运行的输出和结束方式，运行
   途中的输出随即写入。命令运行过久时用同组的「停止」结束，见
   [5.8 节](/docs/contributions/commands.md#运行状态与输出记录)。
4. 需要新的权限时直接写入 `permissions`，保存后在提示中允许。
5. 完成后修改版本号，按[第 11 节](/docs/publish.md)发布。

## 10.4 新建插件

在「设置 → 插件」中选择「新建插件」，或在命令面板中执行「插件：新建插件…」，在对话框中填写：

| 行       | 说明                                                       |
| -------- | ---------------------------------------------------------- |
| 插件标识 | 新插件的 `id`，须符合 [3.3 节](/docs/manifest.md#33-id)的规则               |
| 名称     | 新插件的显示名称                                           |
| 位置     | 插件目录所在的文件夹，默认为用户主目录。插件目录为 `<位置>/<标识>` |

命令行的 `winc plugin new <插件标识>` 生成同样的目录，见 [11.7 节](/docs/publish.md#117-命令行工具)。

插件目录已存在且不为空时，Winc 拒绝创建并在对话框中说明。写入中途失败时，已写入的文件被删除，
修正问题后可以直接重试。创建后的目录结构如下：

```text
acme.tools/
├── plugin.json
├── OVERVIEW.md
├── CHANGELOG.md
├── icons/
│   └── git-status.svg
└── locales/
    ├── en-US.json
    └── zh-CN.json
```

生成的清单含 `$schema`、`id`、`description`、`version`（`0.1.0`）、`winc`（不低于当前 Winc 版本）、
一个在终端中运行 `git status --short --branch` 的示例命令及其所需的进程权限，以及插件栏中运行该命令的
按钮。命令的 `when` 限定在含有 `.git` 的项目中，按钮随之只在这些项目中显示，见 [5.11 节](/docs/contributions/buttons.md)。
`git` 在 macOS、Linux 和 Windows 上都以同名程序提供，因此示例在三种系统上都能运行。

名称、说明与命令标题写在 `locales/en-US.json` 和 `locales/zh-CN.json` 中，清单以 `%键%` 引用，见
[3.10 节](/docs/manifest.md#310-多语言)。`OVERVIEW.md` 是插件的介绍，`CHANGELOG.md` 是更新日志，见
[11.1 节](/docs/publish.md#111-发布前检查)。按钮图标的规则见 [5.11 节](/docs/contributions/buttons.md)「图标」。

```jsonc
{
  "$schema": "https://niox1337.github.io/winc-plugin-docs/schema/plugin.schema.json",
  "id": "acme.tools",
  "name": "%plugin.name%",
  "description": "%plugin.description%",
  "version": "0.1.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "git" }],
  "contributes": {
    "commands": [
      {
        "id": "git-status",
        "title": "%command.git-status%",
        "command": "git",
        "args": ["status", "--short", "--branch"],
        "in": "terminal",
        "when": { "projectFiles": [".git"] }
      }
    ],
    "buttons": [
      {
        "command": "git-status",
        "where": "toolbar",
        "title": "%command.git-status%",
        "icon": "icons/git-status.svg"
      }
    ]
  }
}
```

创建完成后，Winc 把该目录登记为开发插件，在编辑器中打开 `plugin.json`，插件出现在插件页面中。
新插件与其他开发插件一样需要开启和批准后才生效，见[第 7 节](/docs/enable-approve.md)。
