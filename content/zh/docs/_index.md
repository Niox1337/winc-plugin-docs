---
title: "Winc 插件开发文档"
description: "Winc 插件的清单格式、各类用法、权限与批准、安装与发布，以及代码插件的协议。"
url: "/zh/"
aliases:
  - "/docs/"
---

本文档面向插件作者，说明怎样为 Winc 编写、调试和发布插件。

## 用 wp 编写插件

[wp](https://github.com/Niox1337/wp) 是面向插件作者的命令行工具，需要在 Winc 之外单独安装。它一次问一个问题，生成能通过检查的插件目录，之后还能测试、发布插件，并把插件登记到 Winc Registry。支持 macOS、Linux 和 Windows。

```bash
npm install -g winc-wp
wp init
```

| 任务 | 命令 |
| ---- | ---- |
| 新建插件，声明式插件或带有独立进程的插件 | `wp init` |
| 添加命令、页面、设置、权限或其他用法 | `wp add` |
| 在加载或发布之前找出问题 | `wp check`、`wp lint`、`wp test` |
| 在 Winc 中试用插件 | `wp dev`、`wp link` |
| 发布插件并登记到 Winc Registry | `wp release`、`wp publish` |
| 离线搜索本文档的英文版 | `wp docs QUERY` |

`wp <命令> --help` 说明一条命令及其参数，`wp language` 可以在英文和简体中文之间切换。wp 生成的文件与下面各页描述的相同，所以这些页面也说明了 wp 生成的内容。

## 目录

| 分组 | 内容 |
| ---- | ---- |
| [入门](/docs/start/_index.md) | 插件是什么，能做什么，怎样新建第一个插件，插件目录的结构 |
| [清单](/docs/manifest/_index.md) | `plugin.json` 的基本字段、权限、多语言、变量、条件和校验规则 |
| [用法](/docs/contributions/_index.md) | `contributes` 中每一类用法的字段、行为和示例 |
| [使用与分发](/docs/usage/_index.md) | 安装、启用与批准、优先级、开发插件、命令行工具、发布和排查 |
| [代码插件](/docs/code-plugins/_index.md) | 带有独立进程和页面的插件，包括协议、页面节点、文件与文档 |
| [参考](/docs/reference/_index.md) | 清单字段一览、内置标识和相关配置项 |

第一次编写插件时，建议先读[概述](/docs/start/overview.md)和[第一个插件](/docs/start/first-plugin.md)，
再按需要查阅[用法](/docs/contributions/_index.md)中的对应页面。
