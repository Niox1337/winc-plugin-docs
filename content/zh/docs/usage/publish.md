---
title: "发布"
weight: 60
aliases:
  - "/docs/publish/"
---

插件可以以 Git 仓库或 `.zip` 压缩包发布，两种方式可以同时采用。声明式插件放在 GitHub 的公开仓库中时，
还可以列入 Winc 的插件列表。

## 发布前检查

- `id` 一经发布不应再修改。用户的批准记录、插件设置值和 Git 来源记录都以标识关联，修改标识后 Winc 将其视为
  另一个插件。
- `version` 为三段式语义化版本，每次发布都应递增。
- `winc` 写明插件所需的最低 Winc 版本。用到较新版本才支持的字段时，相应提高此版本。
- `permissions` 只声明实际需要的权限，能以单个程序覆盖时不使用 `"process"`，见[权限](/docs/manifest/permissions.md#声明原则)。
- `name` 与 `description` 应能让用户在插件页面和确认对话框中认出插件。
- 准备好[说明文档](#说明文档)，其中列出插件会启动的程序、用户需要预先安装的软件，以及支持的系统，见
  [问题诊断](/docs/usage/diagnostics.md#跨平台要求)。
- 在插件目录中运行 `winc plugin check`，确认没有错误，见[命令行工具](/docs/usage/cli.md#check)。
- 将插件目录登记为开发插件并开启，确认插件页面中没有问题提示，见[问题诊断](/docs/usage/diagnostics.md#插件页面中的提示)。
  逐项检查各项用法的效果。
- 插件目录中不得含有符号链接或特殊文件，路径须符合[路径规则](/docs/start/layout.md#路径规则)。片段文件与
  语法规则文件均不得超过 64 KiB。

## 说明文档

插件目录顶层可以放三种说明文档，文件名不区分大小写。

| 文件 | 界面中的名称 | 用途 |
| ---- | ------------ | ---- |
| `OVERVIEW.md` 或 `OVERVIEW.<语言标记>.md` | 「介绍」 | 用几段文字说明插件的用途、所需的软件和支持的系统 |
| `README.md` 或 `README` | 「README」 | 完整的说明 |
| `CHANGELOG.md` | 「更新日志」 | 各版本的变化，更新插件时用户可以先阅读 |

文件存在时，插件的「⋯」菜单中依次出现「介绍」「README」和「更新日志」，插件详情和插件设置页面的顶部也有同样的
按钮。

- 文件在只读的阅读标签中以 Markdown 显示，标题为「<插件名> 介绍」「<插件名> README」或「<插件名> 更新日志」。
  再次打开时切换到已有的标签。
- 只显示普通文件，各份介绍不超过 64 KiB，其余不超过 1 MiB。符号链接不显示。
- 相对链接和相对路径的图片只在插件目录之内解析。离开插件目录或经过符号链接的路径不加载。远程图片按
  Markdown 预览的设置处理。
- 一个仓库含有多个插件时，每个插件目录各放一份。

### 多种语言的介绍

介绍可以按语言提供多份。除 `OVERVIEW.md` 外，每种语言可以放一份 `OVERVIEW.<语言标记>.md`，例如
`OVERVIEW.zh-CN.md`、`OVERVIEW.en.md`。

- 语言标记按 BCP 47 校验并规范化，例如 `OVERVIEW.zh-cn.md` 按 `zh-CN` 处理。标记无效的文件不算介绍。规范化后
  标记相同的文件只取文件名排在前面的一份。
- 打开介绍时按界面语言选择一份，顺序如下。

1. 与界面语言同一语言的带标记文件。其中先取完全相同的标记，再取只有语言部分的标记，然后是同一语言的其他
   标记，文字相同的在前，其次是地区相同的，其余按标记顺序。
2. 不带标记的 `OVERVIEW.md`。
3. `en-US` 与 `en`。
4. 其他语言的带标记文件，按标记顺序。

例如界面为简体中文时依次为 `zh-CN`、`zh`、其他中文标记、`OVERVIEW.md`、`en-US`、`en`，最后才是 `fr` 等其他语言。

## 以 Git 仓库发布

- 将插件推送到任意支持 HTTPS 克隆的仓库。`plugin.json` 放在仓库根目录，或放在第一层的一个子目录中，见
  [安装、更新与移除](/docs/usage/install.md#从-git-仓库安装)。
- 用户安装与「更新插件」始终取默认分支的最新提交，因此默认分支应始终处于可发布的状态。尚未完成的修改应在
  其他分支上进行。
- Winc 不下载子模块和 Git LFS 文件，插件所需的文件须直接提交到仓库中。
- 在说明文档中给出仓库的 HTTPS 克隆地址，例如 `https://github.com/acme/winc-zig.git`。用户在
  「添加插件 → 从 Git 地址安装」中粘贴此地址即可安装。

## 以压缩包发布

- 压缩包的结构见[安装、更新与移除](/docs/usage/install.md#压缩包格式)。文件名建议采用 `<名称>-<版本>.zip`。
- 推荐用 `winc plugin pack` 打包。它先检查插件，只打包插件用到的文件，见[命令行工具](/docs/usage/cli.md#pack)。
- 也可以用其他工具打包。插件以 Git 管理时，可以只打包已提交的文件，避免带入 `.git` 目录和本机的临时文件。

```sh
git archive --format=zip --prefix=acme-zig/ -o acme-zig-1.2.0.zip HEAD
```

- 压缩包可以附在仓库的 Release 中或放在任意下载站点。用户通过「添加插件 → 选择 ZIP 压缩包」安装。

## 列入市场

「设置 → 插件」的「浏览」标签显示在 [Winc Registry](https://github.com/DEEIX-AI/winc-registry) 中登记的插件，见
[安装、更新与移除](/docs/usage/install.md#市场)。目前只能登记声明式插件。

1. 把插件放在公开的 GitHub 仓库的 `plugins/<名称>/` 目录中，包含 `plugin.json`、`README.md`、`LICENSE` 和引用的全部
   文件。README 显示在插件的详情中。
2. 合并到默认分支。
3. 在 Winc Registry 中提交一个拉取请求，其中只有一个文件 `plugins/<插件标识>.toml`，写明仓库、目录、版本和完整的
   提交号。各字段见[登记说明](https://github.com/DEEIX-AI/winc-registry/blob/main/.github/CONTRIBUTING.zh-CN.md)。

命令行工具 [wp](https://github.com/Niox1337/wp) 可以检查插件并准备拉取请求。它需要已登录的 GitHub CLI，提交拉取请求
之前会先询问。

```sh
npm install -g winc-wp
wp publish plugins/zig
```

维护者审查并合并拉取请求之后，插件出现在 Winc 中。以 `winc.` 开头的标识保留给官方插件。

## 发布更新

1. 修改 `version`。需要更高版本的 Winc 时同时修改 `winc`。
2. 在 `CHANGELOG.md` 中写明变化，新增或变更的权限单独列出。
3. 将修改推送到默认分支，或发布新的压缩包。
4. 已列入市场的插件，再向 Winc Registry 提交一个拉取请求，写入新的 `version` 和 `commit`。合并之后，从插件列表安装的
   用户才能获得新版本。`wp release` 和 `wp publish` 可以完成这些步骤。

用户通过「更新」「更新插件」或重新安装获得新版本，见[安装、更新与移除](/docs/usage/install.md#更新)。版本变化
后插件回到关闭状态，用户须再次确认开启，见[启用与批准](/docs/usage/enable-approve.md#批准)。设置项的 `key` 不应
随意更改，更改后用户原有的设置值不再生效。

## 用户看到的内容

用户开启插件时看到社区插件确认对话框，内容依次为插件名称、风险说明、Git 来源（从 Git 安装时）、插件声明的
权限和插件提供的内容。用户勾选确认之后才能开启插件。

![用户开启社区插件时看到的确认对话框](/images/settings-plugins-consent-checked.png)

因此作者应使用清晰的插件名称，只声明必要的权限，并确保说明文档中给出的仓库地址与用户安装时使用的地址一致，
便于用户核对来源。
