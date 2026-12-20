---
title: "查找候选值"
weight: 140
---

`choice` 设置和 `choice` 运行时输入可以写 `discover`，在用户打开菜单时查找候选值，例如项目中的虚拟环境和
`PATH` 中的解释器。清单只声明从哪里找，Winc 在项目所在的主机上查找，本机项目在本机，WSL 项目在发行版内，
远程项目在远程主机上。

| 字段      | 类型                           | 说明                                                         |
| --------- | ------------------------------ | ------------------------------------------------------------ |
| `files`   | 字符串数组，或按系统取值的对象 | 文件模式，相对于项目目录，以 `~/` 开头时相对于主目录         |
| `path`    | 字符串数组，或按系统取值的对象 | 程序名模式，在 `PATH` 的各目录中查找                         |
| `command` | 对象                           | 列出候选值的命令，见[列出命令](#列出命令) |
| `browse`  | `"file"` 或 `"folder"`         | 菜单末尾显示「浏览…」，选择文件或文件夹                      |
| `auto`    | 字符串，或按系统取值的对象     | 选择「自动」时代入的值，见[自动代入的值](#自动代入的值) |

- `discover` 至少写 `files`、`path`、`command` 和 `browse` 中的一项。写了 `discover` 的 `choice` 可以省略
  `options` 和 `default`，写了 `optionLabels` 时仍须写 `options`。
- `discover` 写法有误时条目无效并报告，问题标在出错的字段上。`winc plugin check` 报告同样的问题。

## 文件和程序名

- `files` 的每一项以 `/` 分隔，`\` 也是分隔符。每段可以用 `*` 匹配任意多个字符，用 `?` 匹配一个字符。各段不能为
  空、`.` 或 `..`，不能含有变量和盘符。没有打开项目时相对于主目录。
- `path` 的每一项是一个程序名，可以用 `*` 和 `?`，不能含有路径。只列出可执行的文件。
- 名称以 `.` 开头的文件只与以 `.` 开头的模式相符。Windows 上比较不区分大小写。
- 两者都只列出已有的文件，不运行任何程序，不需要权限。每组至多 16 项，不能重复。模式的每一段展开后至多
  保留 1000 项，多出的不再查看。
- 写成对象时以 `macos`、`linux`、`windows` 和 `default` 为键，按项目所在主机的系统取值，没有该系统的键时取
  `default`，见[命令](/docs/contributions/commands.md#按系统取值)。
- 找到的文件按模式的顺序排列，去掉重复。值为该主机上的绝对路径，菜单中项目目录里的文件写成相对于项目目录的
  路径，主目录里的文件以 `~/` 开头，其余写出绝对路径。写短后与其他项相同时写出绝对路径。当前值和设置页面中
  收起的控件同样这样显示。

## 列出命令

`command` 的写法与插件命令相同，可以写 `command`、`args`、`cwd`、`env`、`shell` 和 `platforms`，各项都可以按
系统取值，见[命令](/docs/contributions/commands.md)。Winc 在后台运行它，标准输出的每一行是一个候选值。

```text
/opt/homebrew/bin/python3.12	Python 3.12 (Homebrew)
/usr/bin/python3
```

- 一行写成 `值<Tab>显示文字`，显示文字可以省略。菜单中显示显示文字，下方以小字写出值。空行、含有控制字符或
  超过 4096 个字符的值被跳过，显示文字至多保留 200 个字符。
- 命令须被清单声明的进程权限覆盖，规则与插件命令相同，见[权限](/docs/manifest/permissions.md#覆盖规则)。不被覆盖时
  该设置或输入无效并报告。插件未开启或权限未批准时命令不运行，菜单中只有文件和程序名的结果。
- 命令只能引用非机密设置、`${project:root}`、`${plugin:dir}`、`${host:os}` 和 `${host:arch}`。打开菜单时不一定
  有当前文件，也不询问输入，引用其他变量时条目无效并报告。
- 输出至多读取 256 KiB，超出时只保留其中完整的行。命令至多运行 10 秒，超时后终止，已输出的行照常列出。
  WSL 项目和远程项目中，超时或关闭菜单后，发行版内或远程主机上的命令同样结束。标准错误被丢弃。

## 菜单

- 只在打开菜单时查找，设置页面、输入对话框和插件对话框都是如此。运行命令时直接使用保存的值，不再查找。
- 菜单立即打开，列出「自动」、`options` 中的各项和当前值，下面一行为「正在查找…」，查找结束后补上找到的各项。
  这种菜单在 macOS 上同样绘制在窗口内，以便更新。
- 「自动」总是第一项，保存为空文字，写了 `auto` 时写成「自动（python3）」。`options` 列在找到的各项前面。
  同一个值只列一次，找到的值至多列出 200 项。
- 当前值不在列表中时仍然列出，查找结束后仍然没有找到时标为「未找到」。
- 一项也没有找到时显示「未找到」。
- 写了 `browse` 时末尾有「浏览…」，打开系统的选择面板，从当前值所在的目录或主目录开始，选中的绝对路径成为
  值。这个值存在时列在找到的各项上方，标为「自定义」。项目在 WSL 发行版或远程主机上时不显示「浏览…」，
  本机的选择面板选中的路径在那里不存在，请从找到的各项中选择。
- 关闭菜单时取消查找，仍在运行的列出命令被终止。
- 运行时输入的值按项目记住，与其他输入相同，见[运行时输入](/docs/contributions/inputs.md)。

## 自动代入的值

`auto` 给出值为空（「自动」）时代入的程序名或路径。

```jsonc
"discover": { "path": ["python3", "python3.?"], "auto": { "windows": "py", "default": "python3" } }
```

- `auto` 是一个程序名、绝对路径或以 `~/` 开头的路径，不能为空，不能含有变量和控制字符，至多 4096 个字符。
- 写成对象时以 `macos`、`linux`、`windows` 和 `default` 为键，按运行命令的主机的系统取值，没有该系统的键时取
  `default`。主机与 `${host:os}` 相同，即本机项目为本机，WSL 项目为 `linux`，远程项目为远程主机，远程主机的
  系统尚未识别时取 `default`。格式化、修复、语言服务器和调试适配器按它们运行的主机取值。没有可取的值时与没有写 `auto`
  相同。
- 值为空时，插件命令、格式化、修复、语言服务器和调试适配器中的 `${setting:<key>}` 以及插件命令中的 `${input:<key>}` 代入
  `auto`，与选中这个值相同，即单独作为 `args` 的一项或命令行中的一个词时代入一个参数，不被去掉，
  `"shell": false` 的 `command` 整个写成引用时启动这个程序。`~/` 与 `file` 设置相同，本机运行插件命令时
  展开为主目录，远程项目和 WSL 中原样传递。
- 菜单中的「自动」、设置页面中收起的控件、输入对话框和记住的输入都写成「自动（python3）」，括号中是项目所在
  主机的系统上的值。没有写 `auto` 时只写「自动」。
- 保存的值仍是空文字。更新插件改变了 `auto`，或项目换到另一系统的主机时，代入的值随之改变。
- `requires` 中引用该设置的一项为空时查找 `auto`，可以不写 `fallback`，见[需要的程序](/docs/manifest/requires.md#引用设置)。

没有写 `auto` 时「自动」的值是空文字，单独作为 `args` 的一项或命令行中的一个词时不代入参数，见
[变量](/docs/manifest/variables.md#展开为参数)。依赖参数位置的写法因此容易出错。
`"args": ["run.sh", "${setting:interpreter}", "${file:path}"]` 选择「自动」时文件路径成为 `run.sh` 的第一个
参数，`"shell": false` 的 `command` 整个写成引用时没有可启动的程序。用这个值启动程序或作为位置参数时请写
`auto`。

## 须选择的输入

运行时输入可以同时写 `discover` 和 `"required": true`。查找结束后一项也没有找到、值又为空时，菜单中显示与
[需要的程序](/docs/manifest/requires.md)相同的提示，包括找不到的程序、说明和「安装方法…」，对话框中该字段的下方显示
同样的提示和链接。提示取自清单顶层或任一命令的 `requires` 中的一项。

1. 输入的 `default` 为 `"${setting:<key>}"` 时，`program` 为 `${setting:<key>}` 的一项。设置为空时提示中写出
   为空时查找的程序，即 `fallback` 或该设置的 `auto`。
2. 没有这样的一项时，`program` 与 `path` 中某个模式相符的一项。引用设置的一项比较为空时查找的程序。

都没有时提示中写出字段的标题。这个提示不阻止运行，也不影响对话框中的其他操作。设置不能写 `required`。

## 示例

```jsonc
{
  "id": "acme.pyrun",
  "name": "Python Run",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": ["process"],
  "requires": [
    {
      "program": "${setting:interpreter}",
      "message": "Install Python 3, or choose an interpreter in the plugin settings.",
      "url": "https://www.python.org/downloads/"
    }
  ],
  "contributes": {
    "settings": [
      {
        "key": "interpreter",
        "title": "Python interpreter",
        "type": "choice",
        "discover": {
          "files": {
            "windows": [".venv/Scripts/python.exe", "venv/Scripts/python.exe"],
            "default": [".venv/bin/python", "venv/bin/python", "~/.pyenv/versions/*/bin/python"]
          },
          "path": ["python3", "python3.?", "python3.??"],
          "auto": { "windows": "py", "default": "python3" },
          "browse": "file"
        }
      }
    ],
    "commands": [
      {
        "id": "run",
        "title": "Python: Run File",
        "shell": false,
        "command": "${setting:interpreter}",
        "args": ["-X", "utf8", "${file:path}"],
        "in": "terminal"
      }
    ]
  }
}
```

- 打开「Python interpreter」的菜单时，Winc 列出项目中的 `.venv` 和 `venv`（Windows 上为 `Scripts` 目录中的
  `python.exe`）、pyenv 安装的各个版本，以及 `PATH` 中的 `python3` 和 `python3.12` 这类程序。`path` 没有写成
  `python3*`，以免列出同样可执行的 `python3-config`。
- 选择「自动」时菜单和收起的控件写成「自动（python3）」，Windows 主机上为「自动（py）」。运行时
  `${setting:interpreter}` 代入 `auto`，命令启动 `python3 -X utf8 <文件>`，Windows 上启动 Python 启动器 `py`。
- 运行前 Winc 在运行命令的主机上查找要启动的程序，选择「自动」时为 `auto` 的值，因此 `requires` 不必写
  `fallback`。找不到时命令不运行并提示。
- 选择某个解释器时代入它的绝对路径。这个文件后来被删除时，运行前的查找提示它不存在，打开菜单时它标为
  「未找到」。
- 「浏览…」可以选择列表之外的解释器，选中的路径标为「自定义」。
- 程序名整个是引用，条目须由 `"process"` 覆盖，见[权限](/docs/manifest/permissions.md#覆盖规则)。
