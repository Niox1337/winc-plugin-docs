---
title: "需要的程序"
weight: 40
---

`requires` 声明插件需要的程序。用户运行命令时，Winc 先确认这些程序存在，找不到时不运行命令并给出提示。
Winc 只确认程序或文件存在，不运行它们。

`requires` 可以写在清单顶层，对整个插件生效，也可以写在某个命令中，只对该命令生效。

## 字段

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `program` | 字符串 | 是 | 程序名，不含路径和参数，例如 `cargo`。也可以整个写成 `${setting:<键>}`，见[引用设置](#引用设置) |
| `fallback` | 字符串或按系统取值的对象 | 否 | 引用的设置为空时查找的程序名，只能与引用设置的 `program` 一起使用 |
| `message` | 字符串 | 否 | 提示和插件页面中显示的说明，至多 500 个字符，可以写成 `%键%` 由语言文件翻译 |
| `url` | 字符串 | 否 | 安装或帮助页面的地址，须为带主机名的 `https://` 地址 |
| `install` | 字符串 | 否 | 本插件中安装该程序的命令的标识，不含插件标识，见[安装命令](#安装命令) |

- `requires` 至多 16 项，同一列表中 `program` 的写法不能重复。
- 程序名的规则与[进程权限](/docs/manifest/permissions.md#程序名)中的程序名相同。
- 顶层写法有误的项被忽略并作为问题报告，其余各项照常生效。问题标在出错的字段上，包括未知的键、空的或
  无效的 `program`、不是 `https://` 的 `url`，以及重复的 `program`。`winc plugin check` 报告同样的问题。
- 命令的 `requires` 写法有误时，该命令无效并作为问题报告。

## 找不到时的提示

有程序找不到时命令不运行，Winc 显示提示。消息写出插件名称、找不到的程序和没有运行的命令，下方是 `message`
的说明。提示中的按钮取决于这一项的写法。

| 情况 | 按钮 |
| ---- | ---- |
| 写了 `url` | 「安装方法」，在浏览器中打开该地址 |
| 写了 `install` | 「安装」，运行安装命令。写了 `url` 时「安装方法」仍在 |
| 程序来自有值的设置 | 「打开设置」，打开插件的设置页面并定位到该设置，不提供「安装」 |

## 顶层与命令的列表

命令实际需要的程序是清单顶层的列表加上命令自己的列表。命令写了与顶层相同的 `program` 时，以命令的这一项
代替顶层的那一项，因此命令可以给出更具体的说明。

```jsonc
{
  "id": "typecheck",
  "title": "Type Check",
  "command": "mypy",
  "args": ["."],
  "in": "background",
  "output": "notify",
  "requires": [
    {
      "program": "mypy",
      "message": "%requires.mypy%",
      "url": "https://mypy.readthedocs.io/en/stable/getting_started.html"
    }
  ]
}
```

## 何时查找

- 用户运行命令时。从命令面板、快捷键、菜单、按钮和对话框运行时都会查找，查找先于运行时输入、确认和保存。
  保存时运行的命令（`runOnSave`）同样先查找。
- 插件提供的格式化、修复和语言服务器将要使用时。程序找不到时这一项跳过，不运行。提交前的格式化同样跳过
  这一项。
- 打开插件的设置页面时，见[插件页面中的显示](#插件页面中的显示)。
- 启动 Winc、打开项目和加载插件时不查找。命令、菜单项和按钮不因程序找不到而隐藏。

用户运行命令、手动格式化或修复，以及要求启动语言服务器时，每次都提示。保存时自动运行的命令、保存时格式化
和修复，以及打开文件时启动的语言服务器，在同一窗口中对同一项目的同一程序只提示一次，不在每次保存时重复
提示。

## 查找的位置

查找在命令运行的主机上进行。本机项目在本机，WSL 项目在发行版内，远程项目在远程主机上。格式化和修复在文件
所在的主机上查找，语言服务器在服务器根目录所在的主机上查找。本机项目的命令经 WSL 的 shell 运行时无法确定
发行版，不查找。

程序名先在项目中查找，再按 `PATH` 查找，与查找工具本身的方式相同。

- 命令和插件页面查看插件的语言服务器、调试适配器、格式化和修复的 `localBin` 列出的全部目录。插件没有写 `localBin` 时
  只按 `PATH` 查找。
- 格式化和修复查看自己的 `localBin`，没有写时查看 `node_modules/.bin`、`.venv/bin` 和 `venv/bin`，见
  [格式化与修复](/docs/contributions/formatters.md#项目中的程序)。
- 语言服务器查看自己的 `localBin`，见[语言服务器](/docs/contributions/language-servers.md#项目中的程序)。

无法查询时，例如远程主机没有应答，不阻止运行。

## 引用设置

`program` 整个写成 `${setting:<键>}` 时，查找的对象由该设置的当前值决定。引用的设置须为 `file` 类型，或每个
选项都是程序名、绝对路径或以 `~/` 开头的路径的 `choice` 类型，选项也可以是空文字。引用其他设置、未声明的
设置，或引用只是值的一部分时，该项无效。

- 设置的值是绝对路径或以 `~/` 开头的路径时，该文件须存在。`~/` 相对于运行主机上用户的主目录。
- 设置的值是相对路径时，相对于运行主机上的项目目录，不相对于 Winc 自身的工作目录。该主机上没有打开的项目
  时，命令和格式化、修复相对于当前文件所在的目录，再无当前文件时相对于用户主目录。语言服务器相对于服务器
  根目录。
- 以 `~` 加用户名开头的路径，例如 `~alice/bin/python3`，无法确认，不阻止运行。
- 设置的值是程序名时，与 `program` 写程序名时一样查找。
- 设置为空时查找 `fallback`。没有 `fallback` 时查找该设置的 `discover.auto`，与运行时代入的值相同，见
  [查找候选值](/docs/contributions/discover.md#自动代入的值)。两者都没有时这一项无需查找。
- `fallback` 可以写成以 `macos`、`linux`、`windows` 和 `default` 为键的对象，每个值都是程序名。按查找的主机
  的系统取值，没有该系统的键时取 `default`，主机的系统尚未识别时同样取 `default`。没有可取的值时与没有写
  `fallback` 相同，查找 `discover.auto`。例如 `"fallback": { "windows": "py", "default": "python3" }`。
- 提示和插件页面写出实际查找的对象。设置有值时为设置的值，为空时为 `fallback` 或 `discover.auto`。
- 判断重复时比较 `program` 的写法，因此两项可以引用不同的设置。

下面的插件让脚本使用设置中的 Python 解释器，未设置时使用 `PATH` 中的 `python3`。设置为 `choice` 并写了
`discover.auto` 时不必写 `fallback`，见[查找候选值](/docs/contributions/discover.md#示例)。

```jsonc
{
  "id": "acme.pyscripts",
  "name": "Python scripts",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": ["process"],
  "requires": [
    {
      "program": "${setting:python}",
      "fallback": "python3",
      "message": "%requires.python%",
      "url": "https://www.python.org/downloads/"
    }
  ],
  "contributes": {
    "settings": [
      { "key": "python", "title": "Python 解释器", "type": "file", "default": "", "placeholder": "python3" }
    ],
    "commands": [
      {
        "id": "report",
        "title": "Project Report",
        "command": "sh",
        "args": ["${plugin:dir}/report.sh"],
        "env": { "PYTHON": "${setting:python}" },
        "in": "terminal"
      }
    ]
  }
}
```

```jsonc
// locales/zh-CN.json
{
  "requires.python": "插件的脚本需要 Python 3.11 或更高版本。"
}
```

`report.sh` 用 `"${PYTHON:-python3}"` 运行脚本。未设置解释器时，运行命令前在 `PATH` 中查找 `python3`。设置为
`/opt/homebrew/bin/python3.12` 而该文件不存在时，命令不运行，提示
「Python scripts：未找到「/opt/homebrew/bin/python3.12」，「Project Report」没有运行」，下方为说明，按钮
「打开设置」定位到「Python 解释器」设置。

## 安装命令

`requires` 的一项可以写 `install`，值为本插件中安装该程序的命令的标识，不含插件标识，写法与命令的 `id`
相同。清单顶层的 `requires` 和命令自己的 `requires` 都可以写。

```jsonc
{
  "id": "acme.typecheck",
  "name": "Type check",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [
    { "kind": "process", "command": "mypy" },
    { "kind": "process", "command": "pipx" }
  ],
  "requires": [
    { "program": "mypy", "install": "install-mypy", "url": "https://mypy.readthedocs.io/en/stable/getting_started.html" }
  ],
  "contributes": {
    "commands": [
      { "id": "install-mypy", "title": "Install mypy", "command": "pipx install mypy", "in": "terminal" },
      { "id": "typecheck", "title": "Type Check", "command": "mypy", "args": ["."], "in": "background" }
    ]
  }
}
```

- 「安装」与从命令面板运行这个命令相同，权限、批准、运行时输入和确认照常进行。从设置页面点击时，设置页面先
  关闭，独立的设置窗口则交给编辑窗口运行，使终端和对话框可见。
- 安装命令不要求它自己安装的程序，这个程序找不到时安装命令仍可运行。
- 安装命令以退出码 0 结束后，Winc 在命令运行的主机上刷新查找程序用的 `PATH`，所有窗口都刷新后重新查找
  插件页面中的程序。运行命令的窗口在状态栏提示「已找到「<程序>」」，仍找不到时提示「安装命令已执行完毕，但仍未
  找到「<程序>」。请检查其所在目录是否已加入 PATH。」，同时收起这个程序的「安装」提示。被停止或失败的运行不
  重新查找。
- `install` 的值不是有效的命令标识时，这一项无效并报告。命令不存在时，清单检查（`winc plugin check` 和编辑器
  中的实时检查）报告「<键>的值 … 不是此插件的命令」，提示中不显示「安装」，只保留「安装方法」。

## 插件页面中的显示

插件设置页面的「需要的程序」一组列出插件和它的各命令需要的程序，同一程序只列一次。每行写出程序名或路径和
查找结果，即「正在查找…」「已找到」「未找到」或「无法查找」。

- 未找到和无法查找的行在下方显示说明。写了 `url` 的行带有「安装方法…」链接，点击后在浏览器中打开。已找到和
  正在查找的行不显示说明和链接。
- 写了 `install` 的行在「安装方法…」旁带有「安装」，点击后运行该命令。
- 引用设置的行注明来源。设置有值时写作「来自设置「Python 解释器」」，设置为空而查找 `fallback` 时写作
  「Python 解释器：自动（python3）」。

打开插件的设置页面和插件的设置改变时在后台查找，不影响页面的显示。查找在当前项目所在的主机上进行，没有
打开项目时在本机，先查看插件的 `localBin` 列出的目录，再按 `PATH` 查找。
