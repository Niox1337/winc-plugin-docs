---
title: "10. 开发插件"
weight: 100
---

开发插件是位于插件目录之外、由用户登记路径的插件目录，用于在开发者自己的工作目录中编写和调试插件。

## 10.1 登记

在「设置 → 插件」中选择「安装开发插件…」，然后选择插件目录。也可以用「新建插件…」创建新的插件
目录，Winc 创建后自动登记，见 [10.4 节](/docs/develop.md#104-新建插件)。Winc 在用户 `config.json` 的
`plugins.dev` 中记录该路径：

```jsonc
{
  "plugins": {
    "dev": ["/Users/me/src/acme-zig"]
  }
}
```

## 10.2 行为

- Winc 直接使用该目录，不复制文件。
- 该目录与插件目录一样被递归监视。`plugin.json`、主题文件或其他文件保存后，
  Winc 在约 0.2 秒内重新读取插件并在所有窗口中应用。
- 开发插件覆盖相同标识的已安装插件。被覆盖的已安装插件显示「已被开发插件覆盖」，其用法不生效。
- 开发插件与已安装插件经过相同的批准流程。其详细信息中显示目录路径和「开发」标记。
- 移除开发插件只删除登记的路径，不删除目录中的任何文件。

开发插件覆盖已安装插件时的插件页面：

![开发插件覆盖已安装插件](/images/g10-development.png)

## 10.3 开发流程

1. 用「新建插件…」创建插件目录，或在工作目录中创建只含 `id`、`name`、`version`、`winc` 的清单并
   登记为开发插件。确认其出现在插件页面中，然后开启。
2. 逐项加入用法，每次保存后检查插件详细信息中的问题。
3. 开发期间保持 `version` 不变，以免每次保存后都需要重新开启插件。
4. 完成后修改版本号，按[第 11 节](/docs/publish.md)发布。

## 10.4 新建插件

在「设置 → 插件」中选择「新建插件…」，或在命令面板中执行「插件：新建插件…」，在对话框中填写：

| 行       | 说明                                                       |
| -------- | ---------------------------------------------------------- |
| 插件标识 | 新插件的 `id`，须符合 [3.3 节](/docs/manifest.md#33-id)的规则               |
| 名称     | 新插件的显示名称                                           |
| 位置     | 插件目录所在的文件夹，默认为用户主目录。插件目录为 `<位置>/<标识>` |

插件目录已存在且不为空时，Winc 拒绝创建并在对话框中说明。创建后的目录结构如下：

```text
acme.tools/
├── plugin.json
└── locales/
    └── en-US.json
```

生成的清单含 `$schema`、`id`、`version`（`0.1.0`）、`winc`（不低于当前 Winc 版本）、一个在终端中
回显当前文件名的示例命令及其所需的进程权限。名称与命令标题写在 `locales/en-US.json` 中，清单以
`%键%` 引用，见 [3.10 节](/docs/manifest.md#310-多语言)：

```jsonc
{
  "$schema": "https://niox1337.github.io/winc-plugin-docs/schema/plugin.schema.json",
  "id": "acme.tools",
  "name": "%plugin.name%",
  "version": "0.1.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "echo" }],
  "contributes": {
    "commands": [
      {
        "id": "echo-file-name",
        "title": "%command.echo-file-name%",
        "command": "echo",
        "args": ["${file:name}"],
        "in": "terminal"
      }
    ]
  }
}
```

创建完成后，Winc 把该目录登记为开发插件，在编辑器中打开 `plugin.json`，插件出现在插件页面中。
新插件与其他开发插件一样需要开启和批准后才生效，见[第 7 节](/docs/enable-approve.md)。
