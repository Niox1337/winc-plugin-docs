---
title: "2. 插件的组织"
weight: 20
---

## 2.1 插件目录

已安装的插件位于配置文件 `config.json` 所在目录下的 `plugins` 目录：

| 平台           | 路径                                                                 |
| -------------- | -------------------------------------------------------------------- |
| macOS          | `~/Library/Application Support/winc/plugins`                         |
| Windows        | `%APPDATA%\winc\plugins`                                             |
| Linux          | `$XDG_CONFIG_HOME/winc/plugins`，未设置时为 `~/.config/winc/plugins` |
| Windows 便携版 | 可执行文件旁的 `data\plugins`                                        |

插件目录不存在时 Winc 不报告错误，首次安装插件时自动创建。

除插件目录外，用户还可以登记位于任意位置的开发插件目录，见[第 10 节](/docs/develop.md)。

## 2.2 插件的文件结构

```text
plugins/
└── acme.zig/
    ├── plugin.json
    ├── locales/
    │   ├── en-US.json
    │   └── zh-CN.json
    └── themes/
        └── night.json
```

- 插件目录下的每个子目录是一个插件。插件目录中的普通文件和指向目录的符号链接被忽略。
- 每个插件目录须直接包含普通文件 `plugin.json`。该文件不能是符号链接。
- 插件目录的名称不必与插件标识一致，Winc 以清单中的 `id` 识别插件。经设置页面安装的插件存放在以
  插件标识命名的目录中。
- 名称以 `~winc-plugin-` 开头的目录是安装过程使用的临时目录，会被忽略。插件不得使用该前缀。
- 文件 `.winc-plugin-lock` 是安装与移除时使用的锁文件，不得删除或修改。
- 可选的 `locales/` 目录存放界面文字的翻译，见 [3.10 节](/docs/manifest.md#310-多语言)。

## 2.3 路径规则

清单中所有指向插件内文件的路径须满足以下规则：

- 是相对于插件目录的路径，以 `/` 分隔，不使用 `\`。
- 不以 `/` 开头，不含 `..`，不含空段。
- 各段不以 `.` 或空格结尾，不含控制字符和 `\ : < > " | ? *`。
- 各段不使用 Windows 保留名：`con`、`prn`、`aux`、`nul`、`com1` 至 `com9`、`lpt1` 至 `lpt9`，
  段中第一个点号之前的部分同样受此限制。
- 解析符号链接之后仍位于插件目录之内。

这些规则保证同一插件在 macOS、Windows 和 Linux 上行为一致。
