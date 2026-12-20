---
title: "系统与按系统取值"
weight: 20
---

插件可以限定自己或某个条目适用的系统，也可以让同一个条目在不同系统上使用不同的值。

## platforms

`platforms` 声明插件支持的系统，取值为 `"macos"`、`"linux"`、`"windows"` 组成的数组。省略时支持全部三种
系统。

`languageServers`、`debuggers`、`formatters`、`fixers`、`commands`、`keybindings` 和 `dialogs` 的每个条目也可以写
`platforms`，限定该条目适用的系统。条目未写时沿用顶层的 `platforms`。条目所列的系统须包含在顶层的列表中。

- 数组不能为空，不能含有重复或无法识别的值。顶层写法有误时清单无效，条目写法有误时只丢弃该条目。
- 不适用于当前系统的条目不加载，也不作为问题报告。权限覆盖仍按条目所列的每一种系统检查，见
  [权限](/docs/manifest/permissions.md#覆盖规则)。
- 适用系统互不重叠的条目不冲突，见[优先级与冲突](/docs/usage/priority.md#插件之间的冲突)。因此同一语言或同一命令
  标识可以按系统分别提供。
- 菜单项和按钮没有 `platforms` 字段，按所引用的命令判定。命令在当前系统上不适用时，菜单项和按钮不显示，
  也不作为问题报告。需要单独按系统显示时，在 `when` 中写 `platforms`，见[条件](/docs/manifest/when.md)。
- 顶层 `platforms` 不含本机系统时，插件列表中注明「仅支持 …」。插件仍可开启，以便用于远程项目。

## 主机的判定

「当前系统」指程序实际运行的主机的系统，不一定是 Winc 所在的系统。

| 项目 | 语言服务器、调试适配器、格式化、修复和命令的主机 |
| ---- | ------------------------------------ |
| 本机项目，或未打开项目 | 本机 |
| WSL 项目 | Linux，处理器架构与本机相同 |
| 远程项目 | 远程主机 |

- 远程主机的系统尚未识别时，只有同时适用于 macOS 和 Linux 的条目生效，识别后随之更新。
- 快捷键条目的 `platforms` 始终按本机系统判定。
- 变量 `${host:os}` 和 `${host:arch}`、`when` 中的 `platforms`、按系统取值的对象都使用同一套判定。

## 按系统提供不同的条目

Windows 上的 `typescript-language-server` 由 npm 安装为 `.cmd` 文件，须单独提供一项。

```jsonc
{
  "id": "acme.typescript",
  "name": "TypeScript language server",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "typescript-language-server" },
    { "kind": "process", "command": "typescript-language-server.cmd" }
  ],
  "contributes": {
    "languageServers": [
      {
        "language": "typescript",
        "command": "typescript-language-server --stdio",
        "platforms": ["macos", "linux"]
      },
      {
        "language": "typescript",
        "command": "typescript-language-server.cmd --stdio",
        "platforms": ["windows"]
      }
    ]
  }
}
```

## 按系统取值

命令的 `command`、`args`、`cwd` 和 `env` 可以写成以系统为键的对象，键为 `macos`、`linux`、`windows` 和
`default`。命令在每个系统上取该系统的值，没有该系统的键时取 `default`。以下命令在 Windows 上启动
`rebar3.cmd`，在其他系统上启动 `rebar3`。

```jsonc
{
  "id": "compile",
  "title": "Rebar3: Compile",
  "shell": false,
  "command": { "default": "rebar3", "windows": "rebar3.cmd" },
  "args": ["compile"],
  "cwd": "${project:root}",
  "in": "background"
}
```

- `env` 的值中有对象时按系统取值，每个系统的值是一组环境变量，某个系统的值整个取代 `default`。不需要额外
  变量的系统写空对象，例如 `"env": { "default": {}, "windows": { "PYTHONUTF8": "1" } }`。
- 命令适用的系统由 `platforms` 决定，未写时为全部系统。某个适用的系统既没有自己的键也没有 `default` 时，
  条目被丢弃并报告。键不是上述四种之一时条目同样被丢弃，报告中列出可用的键。某个键不会用于任何适用的
  系统时只作为问题报告。
- 一个按系统取值的条目等同于按 `platforms` 拆开、共用同一命令标识的几个条目。各系统的值分别检查，问题
  报告注明出错的是哪个系统的值。进程权限同样按各系统实际启动的程序判断，上例须同时声明 `rebar3` 和
  `rebar3.cmd` 的权限。

以下位置同样接受以系统为键的对象，规则相同。

| 位置 | 字段 |
| ---- | ---- |
| [查找候选值](/docs/contributions/discover.md)的 `discover` | `files`、`path`、`auto`，以及 `command` 中的 `command`、`args`、`cwd`、`env` |
| [需要的程序](/docs/manifest/requires.md#引用设置)的 `requires` | `fallback` |
| [代码插件的清单](/docs/code-plugins/manifest.md#command)的 `main` | `command` |

只需要在命令行中写出系统或架构时，也可以引用变量 `${host:os}` 和 `${host:arch}`，见
[变量](/docs/manifest/variables.md)。
