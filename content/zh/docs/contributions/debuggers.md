---
title: "调试适配器"
weight: 55
---

`debuggers` 的每个条目为一种语言提供一个调试适配器，Winc 经调试适配器协议（DAP）与它通信。需要 Winc
0.3.978 或更高版本。

调试是实验性功能。从 Winc 0.4.0 起，开启提供调试适配器的插件即可使用，并需要开启「终端」模块。更早的版本还需要在
「设置」中开启「调试」模块。`python`、`go`、`node` 和 `lldb` 四种类型由 Winc 自己的语言插件提供，没有安装时可在开始调试时选择安装。其他类型由其他插件提供。

| 字段        | 类型       | 必需 | 说明                  |
| ----------- | ---------- | ---- | --------------------- |
| `type`      | 字符串     | 是   | 调试器类型，即调试配置中 `type` 的值，见[类型](#类型) |
| `language`  | 字符串     | 是   | 语言标识              |
| `languages` | 字符串数组 | 否   | 代替 `language` 写多个语言标识，见[更多选项](#更多选项) |
| `command`   | 字符串     | 是   | 启动适配器的命令行。写了 `args` 时为程序 |
| `args`      | 字符串数组 | 否   | 传给适配器的参数，每项原样成为一个参数 |
| `env`       | 对象       | 否   | 只用于该适配器进程的环境变量，键和值均为字符串 |
| `port`      | 布尔值     | 否   | 为 `true` 时连接适配器监听的端口，默认使用标准输入与标准输出，见[通信方式](#通信方式) |
| `arguments` | 对象       | 否   | 默认的启动参数，见[启动参数](#启动参数) |
| `program`   | 字符串     | 否   | 没有调试配置时用来调试当前文件的启动参数 `program`，见[调试当前文件](#调试当前文件) |
| 其他字段    |            | 否   | 多条命令、共用参数、项目解释器和安装提示，见[更多选项](#更多选项) |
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

- 调试配置用 `type` 选择适配器。插件写了 Winc 自己的语言插件的类型名称时，取代原来的适配器，因此不打算取代时应
  另取名称。Winc 0.4.0 之前使用的仍是自带的适配器。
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

## 更多选项

本节的字段需要 Winc 0.4.0 或更高版本。

| 字段                 | 类型             | 说明 |
| -------------------- | ---------------- | ---- |
| `languages`          | 字符串数组       | 适配器调试的语言，1 到 32 个，不能重复。`language` 与 `languages` 只写一个 |
| `commands`           | 字符串数组或对象 | 代替 `command` 的一组命令行，依次尝试，由第一个能找到程序的启动适配器。可以按系统各写一组，见[系统与按系统取值](/docs/manifest/platforms.md)。第一个参数是不存在的 `.js` 文件时跳过该命令。不能与 `args` 同时写 |
| `commonArguments`    | 对象             | 启动和附加请求都有的参数。`arguments` 和调试配置按名称覆盖它们。可以使用[启动参数](#启动参数)中的变量 |
| `envFormat`          | 字符串           | 适配器接受的参数 `env` 的形式。默认的 `object` 按调试配置中的写法传递名称和值，`list` 传递 `名称=值` 的数组 |
| `interpreter`        | 对象             | 运行适配器的项目解释器，见[项目解释器](#项目解释器) |
| `rootMarkers`        | 字符串数组       | 标记被调试程序所属项目目录的文件和目录名。使用程序上方最近的含有其中之一的目录，最远到打开的目录 |
| `importPathVariable` | 字符串           | 保存模块导入目录的环境变量，例如 `PYTHONPATH`。启动请求在其中追加由 `rootMarkers` 找到的项目目录、工作目录和打开的目录 |
| `nativePrograms`     | 布尔值           | Winc 为 C、C++ 和 Rust 源文件生成的调试配置使用此适配器 |
| `install`            | 字符串或对象     | 安装适配器的命令，可以按系统各写一条。只在适配器不能启动时作为提示显示，不会运行 |

### 项目解释器

有的适配器是属于项目解释器的模块。`interpreter` 使该解释器代替命令运行适配器。

| 字段          | 类型       | 必需 | 说明 |
| ------------- | ---------- | ---- | ---- |
| `language`    | 字符串     | 是   | 解释器的语言，优先使用用户为该语言选择的解释器 |
| `paths`       | 字符串数组 | 是   | 相对于项目目录的路径，依次在由 `rootMarkers` 找到的目录和打开的目录中查找 |
| `args`        | 字符串数组 | 否   | 使解释器启动适配器的参数 |
| `installArgs` | 字符串数组 | 否   | 使解释器安装适配器的参数，只在安装提示中显示 |

没有找到解释器时尝试各条命令。设置或调试配置中的命令优先。

```jsonc
"debuggers": [
  {
    "type": "acme-python",
    "language": "python",
    "commands": {
      "windows": ["python -m acme_dap"],
      "default": ["python3 -m acme_dap", "python -m acme_dap"]
    },
    "program": "${file}",
    "interpreter": {
      "language": "python",
      "paths": [".venv/bin/python", ".venv/Scripts/python.exe"],
      "args": ["-m", "acme_dap"],
      "installArgs": ["-m", "pip", "install", "acme-dap"]
    },
    "rootMarkers": ["pyproject.toml", ".venv"],
    "importPathVariable": "PYTHONPATH",
    "install": "python3 -m pip install acme-dap"
  }
]
```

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
- 「设置」的「调试」页列出 Winc 自己的语言插件的类型，其他类型在 `config.json` 中写命令。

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

`acme-ruby-dap` 代表任意经标准输入与标准输出通信的调试适配器。开启插件和「终端」模块后，打开一个 Ruby 文件即可开始调试。
