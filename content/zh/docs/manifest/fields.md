---
title: "基本字段"
weight: 10
---

## 格式

清单文件名为 `plugin.json`，位于插件目录的顶层，使用 UTF-8 编码的 JSONC。JSONC 在 JSON 的基础上允许
`//` 与 `/* */` 注释，以及对象和数组末尾的逗号。文件大小不超过 1 MiB。

## 结构

```jsonc
{
  "$schema": "https://winc.si/schema/plugin.schema.json",
  "id": "acme.zig",
  "name": "Zig tools",
  "version": "1.2.0",
  "winc": ">=0.3.601",
  "description": "Zig 语言支持",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "platforms": ["macos", "linux", "windows"],
  "requires": [],
  "problemPatterns": {},
  "main": { "command": "zig run ${plugin:dir}/main.zig" },
  "contributes": {
    "themes": [],
    "languages": [],
    "grammarFragments": [],
    "fileIcons": [],
    "localizations": [],
    "languageServers": [],
    "debuggers": [],
    "formatters": [],
    "fixers": [],
    "snippets": [],
    "keybindings": [],
    "commands": [],
    "menus": [],
    "buttons": [],
    "pickerProviders": [],
    "settings": [],
    "inputs": [],
    "dialogs": [],
    "pages": []
  }
}
```

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `$schema` | 字符串 | 否 | 结构说明的地址，供编辑器使用，Winc 读取时忽略，见[校验与编辑器支持](/docs/manifest/validation.md#结构说明) |
| `manifestVersion` | 数字 | 否 | 清单格式的版本，只能为 `1` |
| `type` | 字符串 | 否 | 插件的类型，只能为 `"declarative"`，代码插件不写 |
| `license` | 字符串 | 否 | 插件的许可证，例如 `"MIT"`，不能为空 |
| `id` | 字符串 | 是 | 插件标识 |
| `name` | 字符串 | 是 | 显示名称 |
| `version` | 字符串 | 是 | 插件版本 |
| `winc` | 字符串 | 是 | 支持的 Winc 版本范围 |
| `description` | 字符串 | 否 | 插件说明 |
| `categories` | 数组 | 否 | 插件列表中的分类，见 [categories](#categories) |
| `permissions` | 数组 | 否 | 权限列表，见[权限](/docs/manifest/permissions.md) |
| `platforms` | 数组 | 否 | 支持的系统，见[系统与按系统取值](/docs/manifest/platforms.md) |
| `requires` | 数组 | 否 | 插件需要的程序，见[需要的程序](/docs/manifest/requires.md) |
| `problemPatterns` | 对象 | 否 | 命名的问题模式，供命令按名称引用，见[问题模式](/docs/contributions/problem-patterns.md#命名的模式) |
| `main` | 对象 | 否 | 代码插件的进程，见[代码插件的清单](/docs/code-plugins/manifest.md) |
| `contributes` | 对象 | 否 | 各项用法，见[用法](/docs/contributions/_index.md) |

`manifestVersion`、`type` 和 `license` 自 Winc 0.3.978 起可用，较早的版本把它们作为未知字段忽略。取值不符合上表时
清单无效。

全部字段的速查表见[清单字段一览](/docs/reference/manifest-fields.md)。

## id

插件标识用于记录启用状态、批准记录、设置值、主题标识与命令标识。

- 只含小写字母 `a-z`、数字 `0-9`、`.`、`-` 和 `_`。
- 不为空，不以 `.` 结尾，不使用[路径规则](/docs/start/layout.md#路径规则)所列的 Windows 保留名。
- 宜采用「发布者.名称」的形式，例如 `acme.zig`。
- 插件发布后不应更改标识。标识更改后，Winc 将其视为另一个插件。

## name 与 description

`name` 显示在插件列表、命令面板及工具来源说明中，不能为空或只含空白。`description` 显示在插件列表和
插件详情中。两者都可以写成 `%键%`，由语言文件翻译，见[多语言](/docs/manifest/localization.md)。

## version

插件版本须符合语义化版本 2.0.0。

- 形如 `主版本.次版本.修订号`，三段均为不带前导零的非负整数，例如 `1.2.0`。
- 可以附加预发布标识和构建元数据，例如 `1.2.0-beta.1`、`1.2.0+20261205`。
- `1.02.0`、`1.2`、`v1.2.0` 均无效。

用户的批准与插件版本绑定。版本变化后已安装的插件须重新开启，见
[启用与批准](/docs/usage/enable-approve.md#批准)。

## winc

`winc` 声明插件支持的 Winc 版本范围，由一个或多个比较式组成，以 `,` 分隔。全部比较式均成立时，插件与
当前 Winc 兼容。

| 比较式 | 含义 |
| ------ | ---- |
| `>=X.Y.Z` | 不低于 |
| `>X.Y.Z` | 高于 |
| `<=X.Y.Z` | 不高于 |
| `<X.Y.Z` | 低于 |
| `=X.Y.Z` 或 `X.Y.Z` | 等于 |

- 比较式中的版本须为完整的三段式版本。比较式两侧允许空格。
- 不支持 `^`、`~`、`*`、`||` 等写法。
- 写法有误时清单无效。
- 当前 Winc 版本不在范围内时，插件仍列于插件页面，状态为「不兼容」，其用法不加载，插件无法开启。

例如 `">=0.3.601,<0.4.0"` 表示支持 0.3.601 及以上、0.4.0 以下的版本。

下限应写成你开发和测试时所用的最低版本。旧版 Winc 把不认识的字段当作未知字段忽略，下限过低时插件看起来
加载了，却缺少一部分用法。写了正确的下限时，旧版 Winc 把插件标为「不兼容」，用户能看到原因。

## categories

`categories` 声明插件所属的分类，可以写多个。

```jsonc
"categories": ["languages", "formatters"]
```

| 值 | Winc 中显示的名称 |
| ---- | ---- |
| `languages` | 编程语言 |
| `localizations` | 界面语言 |
| `themes` | 主题与图标 |
| `snippets` | 代码片段 |
| `formatters` | 格式化 |
| `debuggers` | 调试 |
| `source-control` | 版本管理 |
| `viewers` | 文件查看 |
| `databases` | 数据库 |
| `ai` | 人工智能 |
| `tools` | 工具 |

- 插件详情显示分类的名称。
- 列表中至少有一个插件写了分类时，用户可以选择一个分类，只看其中的插件。搜索框也能按分类名称找到插件。
- 应选择与用户需求相符的分类。分类不影响插件能做什么。
- 未知或重复的值作为错误报告并忽略，其余的值仍然有效。
- 没有写 `categories` 的插件仍出现在完整列表中，选择某个分类后不显示。

Winc 0.3.1030 及更早的版本把 `categories` 作为未知字段忽略。

## contributes

`contributes` 为对象，其中每个字段是一个数组，对应一类用法。每类用法的字段见[用法](/docs/contributions/_index.md)。

- 未知的字段名作为问题报告，不影响其他字段。清单顶层的未知字段同样被忽略并报告。
- 为与后续版本兼容，清单中不应加入自定义字段。
- `contributes.pages` 声明代码插件的页面，只在清单有有效的 `main` 时生效，见
  [代码插件的清单](/docs/code-plugins/manifest.md)。
