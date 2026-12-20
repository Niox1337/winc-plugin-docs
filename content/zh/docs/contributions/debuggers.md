---
title: "调试适配器"
weight: 55
---

`debuggers` 的每个条目为一种语言提供一个调试适配器，Winc 经调试适配器协议（DAP）与它通信。需要 Winc
0.3.978 或更高版本。

调试是实验性模块，默认关闭。在「设置」中开启「调试」模块后，插件提供的适配器才会使用。Winc 自带 `python`、
`go`、`node` 和 `lldb` 四种类型，其他类型由插件提供。

| 字段        | 类型       | 必需 | 说明                  |
| ----------- | ---------- | ---- | --------------------- |
| `type`      | 字符串     | 是   | 调试器类型，即调试配置中 `type` 的值，见[类型](#类型) |
| `language`  | 字符串     | 是   | 语言标识              |
| `command`   | 字符串     | 是   | 启动适配器的命令行。写了 `args` 时为程序 |
| `args`      | 字符串数组 | 否   | 传给适配器的参数，每项原样成为一个参数 |
| `env`       | 对象       | 否   | 只用于该适配器进程的环境变量，键和值均为字符串 |
| `port`      | 布尔值     | 否   | 为 `true` 时连接适配器监听的端口，默认使用标准输入与标准输出，见[通信方式](#通信方式) |
| `arguments` | 对象       | 否   | 默认的启动参数，见[启动参数](#启动参数) |
| `program`   | 字符串     | 否   | 没有调试配置时用来调试当前文件的启动参数 `program`，见[调试当前文件](#调试当前文件) |
| `platforms` | 字符串数组 | 否   | 适用的系统，见[系统与按系统取值](/docs/manifest/platforms.md) |
| `localBin`  | 字符串数组 | 否   | 先于 `PATH` 查找程序的项目目录，写法见[格式化与修复](/docs/contributions/formatters.md#项目中的程序) |
| `when`      | 对象       | 否   | 按插件设置决定是否使用该条目，只能写 `settings`，见[语言服务器](/docs/contributions/language-servers.md#按设置启用) |

`command`、`args` 和 `env` 的规则与语言服务器相同，见
[参数与环境变量](/docs/contributions/language-servers.md#参数与环境变量)。

## 权限

插件须声明 `"process"`。只允许单个程序的权限不覆盖 `debuggers` 的条目，这样的条目被丢弃并报告。

## 行为

- 适配器在项目所在的主机上运行。本机项目在本机运行，WSL 项目在对应发行版内运行，远程项目在远程主机上运行。
- 程序按该主机上用户登录 shell 的 `PATH` 查找，因此 `command` 应写程序名而非本机的绝对路径。
- 条目写了 `localBin` 时，在项目中找到的适配器直接启动，不像语言服务器那样先请用户为该项目启用。
- 启动适配器前不按清单的 `requires` 查找程序。

## 类型

- 调试配置用 `type` 选择适配器，Winc 自带的类型在前，插件提供的在后。插件写了自带的类型名称时，使用的仍是
  自带的适配器，因此应另取名称。
- 同一插件可以用相同的 `type` 为多种语言各写一个条目。除 `language` 和 `when` 外其余字段都相同时，这些条目合并为一个
  适配器，否则按重复报告。
- 两个插件提供相同的 `type` 时的处理见[优先级与冲突](/docs/usage/priority.md#插件之间的冲突)。

## 通信方式

默认情况下，适配器从标准输入读取消息，并把消息写到标准输出。

`port` 为 `true` 时，适配器自行选择端口并监听，把地址写到标准输出，Winc 随后连接该端口。

- 地址位于一行的末尾，写作 `<主机>:<端口>`，例如 `DAP server listening at: 127.0.0.1:54321`。
- 主机须为 IP 地址或 `localhost`，端口不能为 0。其他的行被跳过。
- 30 秒内没有写出地址时，适配器被终止，调试失败。
- Winc 连接的是适配器所在主机的 `127.0.0.1`，适配器须在该地址上监听。

## 启动参数

`arguments` 给出启动请求的默认参数，内容由适配器决定。调试配置中的同名参数优先。

| 变量 | 值 |
| ---- | ---- |
| `${file}` | 当前文件的路径 |
| `${fileDirname}` | 当前文件所在的目录 |
| `${workspaceFolder}` | 调试配置所属的目录 |

- 变量可以写在 `arguments`、`program` 和调试配置的任意字符串值中，包括嵌套的对象和数组。[清单变量](/docs/manifest/variables.md)
  在 `arguments` 和 `program` 中不能使用。
- 引用了 `${file}` 或 `${fileDirname}` 而没有打开文件时，调试不启动，并显示提示。
- 相对路径的 `program` 和 `cwd` 相对于调试配置所属的目录。没有写 `cwd` 时为该目录。
- 附加到已有的进程（`"request": "attach"`）时不使用 `arguments`，也不补上 `cwd`。

## 调试当前文件

条目写了 `program` 时，用户打开该语言的文件后可以直接调试，不需要调试配置。通常写作 `"${file}"`，适配器以目录为单位
调试时写作 `"${fileDirname}"`。没有写 `program` 时，用户须先写调试配置。

## 调试配置

用户在项目的 `.winc/run.json` 的 `debug` 中写调试配置，用 `type` 选择适配器。

```json
{
  "debug": [
    {
      "name": "Run main",
      "type": "acme-ruby",
      "program": "main.rb",
      "args": ["--verbose"]
    }
  ]
}
```

| 字段 | 说明 |
| ---- | ---- |
| `name` | 显示的名称 |
| `type` | 调试器类型 |
| `request` | `launch` 启动程序，`attach` 附加到已有的进程，默认为 `launch` |
| `build` | 开始调试前在终端中运行的命令，成功后才开始调试 |
| `adapter` | 用来启动适配器的命令，取代插件的 `command`。写了它时，插件的 `args`、`env` 和 `localBin` 都不使用 |
| 其他字段 | 原样传给适配器 |

来自项目的调试配置在第一次使用前和内容改变后请用户确认。

## 用户设置中的适配器命令

需要高于 0.3.978 的 Winc 版本。

适配器装在哪里因机器而异，而 `.winc/run.json` 可能随仓库共享。用户可以改在用户 `config.json` 的
`debug.adapters` 中为本机设置适配器的命令，键是调试器类型。

```json
{
  "debug": {
    "enabled": true,
    "adapters": {
      "lldb": "/opt/homebrew/opt/llvm/bin/lldb-dap",
      "acme-ruby": "acme-ruby-dap --log-level warn"
    }
  }
}
```

- 这条命令取代插件的 `command`。与 `adapter` 一样，插件的 `args`、`env` 和 `localBin` 都不使用。
- 调试配置中的 `adapter` 优先于它。
- 只用于本机上的项目。WSL 和远端的项目仍使用插件的命令。
- 「设置」的「调试」页列出内置的类型，插件的类型在 `config.json` 中写命令。

## 最小示例

```jsonc
{
  "id": "acme.ruby-debug",
  "name": "Ruby debugger",
  "version": "1.0.0",
  "winc": ">=0.3.978",
  "permissions": ["process"],
  "contributes": {
    "debuggers": [
      {
        "type": "acme-ruby",
        "language": "ruby",
        "command": "acme-ruby-dap",
        "program": "${file}"
      }
    ]
  }
}
```

`acme-ruby-dap` 代表任意经标准输入与标准输出通信的调试适配器。开启插件和「调试」模块后，打开一个 Ruby 文件即可开始调试。
