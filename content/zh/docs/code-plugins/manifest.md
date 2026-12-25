---
title: "代码插件的清单"
weight: 30
---

代码插件的清单是一份普通的 `plugin.json`，格式、`id`、`version`、`winc`、`platforms`、`permissions`、多语言等
与[基本字段](/docs/manifest/fields.md)相同。本页只说明代码插件新增的部分，包括顶层字段 `main`、`contributes.pages`，
以及快捷键、菜单和按钮中的两种新目标。

## main 的字段

`main` 是清单顶层的对象，声明插件进程。有效的 `main` 是页面和 `main:` 动作能够使用的前提。

| 字段         | 类型            | 必需 | 说明                                                                 |
| ------------ | --------------- | ---- | -------------------------------------------------------------------- |
| `command`    | 字符串或对象    | 是   | 启动插件进程的命令行，或按系统取值的命令行，见下文的[command](#command)        |
| `platforms`  | 字符串数组      | 否   | 进程可运行的系统，取值 `"macos"`、`"linux"`、`"windows"`，须包含在顶层 `platforms` 中。省略时沿用顶层 |
| `documents`  | 字符串数组      | 否   | 进程跟踪的文本文档的语言标识，`"*"` 表示所有语言。至多 64 项，见下文的[documents](#documents) |
| `documentPatterns` | 字符串数组 | 否 | 文件名模式，例如 `*.http`，单独或与 `documents` 一起决定进程跟踪哪些文档。至多 32 项，见下文的[documentPatterns](#documentpatterns) |
| `completion` | 对象            | 否   | 进程参与补全列表的声明，见下文的[completion](#completion)                         |
| `formatting` | 对象            | 否   | 进程格式化文档的声明，见下文的[formatting](#formatting)                           |
| `worktrees`  | 布尔值          | 否   | Winc 新建 Git 工作树时是否启动进程，使它收到 `winc/worktreeCreated`。默认 `false`，见[文件夹与工作树](/docs/code-plugins/capabilities.md#文件夹与工作树) |
| `messages`   | 布尔值          | 否   | 同一插件在其他窗口中发出 `winc/postMessage` 时是否启动进程，使它收到 `winc/message`。默认 `false`，见[窗口之间的消息](/docs/code-plugins/capabilities.md#窗口之间的消息) |
| `binaries`   | 对象            | 否   | 按系统与架构声明的预编译程序压缩包，见下文的[binaries](#binaries)               |

`main` 中的未知字段被忽略并作为问题报告，`main` 照常生效。

`main` 无效时，Winc 报告原因并忽略整个 `main`，插件的声明式用法照常加载。此时每个 `pages` 条目被丢弃，
报告为「插件没有有效的顶层「main」，已忽略」，`main:` 目标同样如此，`page:` 目标因页面不存在而被报告为
「不是此插件的页面」。

### command

`command` 可以写成一个字符串，也可以写成按系统取值的对象。

```jsonc
// 字符串
{ "main": { "command": "python3 ${plugin:dir}/main.py" } }

// 按系统取值
{
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/acme-viewer",
      "linux": "${plugin:dir}/.winc-bin/acme-viewer",
      "windows": "${plugin:dir}/.winc-bin/acme-viewer.exe"
    }
  }
}
```

- 命令行按空白拆成词，单引号内的字符原样保留，双引号内 `\"` 与 `\\` 是转义。第一个词是程序，其余是参数。
  引号没有配对时命令无效。
- **不经 shell 启动。** 管道、重定向和变量展开都不起作用，写了也只是普通的参数文字。
- 拆分之后才代入 `${plugin:dir}`，因此插件目录的路径含有空格时，仍然是一个参数。
- 程序名不含路径分隔符时，在用户登录 shell 的 `PATH` 中查找，在 Windows 上没有扩展名的程序名按
  `<名称>.exe` 查找。含有 `/`，或在 Windows 上含有 `\` 或 `:` 的程序按路径使用。找不到程序时进程启动失败，
  见[进程的生命周期](/docs/code-plugins/lifecycle.md)。
- 对象形式的键只能是 `"macos"`、`"linux"`、`"windows"` 和 `"default"`，出现其他键使 `main` 无效，至少要有一项。适用的系统取 `platforms`
  （省略时取顶层 `platforms`，再省略为三种系统）。每个适用的系统使用写了它的键，没有时使用 `default`，两者
  都没有的系统不能启动进程，并且不再算作适用的系统。写了不在适用系统之内的键使 `main` 无效。
- 只能引用变量 `${plugin:dir}`，即插件目录。引用其他变量使 `main` 无效。
- 启动的程序须被插件的进程权限覆盖，每个适用的系统都要检查，见下文的[覆盖 main 的权限](#覆盖-main-的权限)。

### 覆盖 main 的权限

权限须覆盖命令行的第一个词，规则与声明式命令的直接启动相同，见[权限](/docs/manifest/permissions.md#覆盖规则)。

| 权限的写法                                                                | 覆盖的 `main.command`                                  |
| ------------------------------------------------------------------------- | ------------------------------------------------------ |
| `"process"`                                                               | 任何命令                                               |
| `{ "kind": "process", "command": "python3" }`                             | 程序为 `python3` 的命令，参数不限                      |
| `{ "kind": "process", "command": "python3", "args": ["${plugin:dir}/main.py"] }` | 程序为 `python3` 且参数以 `${plugin:dir}/main.py` 开头的命令 |
| `{ "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-viewer" }` | 程序恰为 `${plugin:dir}/.winc-bin/acme-viewer` 的命令  |

比较的是 `${plugin:dir}` 代入之前的原文。程序写成路径时，单个程序名的权限不覆盖它，须用最后一种写法或
`"process"`。Windows 上的程序有 `.exe` 与无扩展名两种写法时，各写一项权限，官方插件即是如此。

用户撤销覆盖 `main` 的权限后，进程不能再启动，插件的「问题」中报告「main：权限未覆盖 …」，见
[代码插件的权限](/docs/code-plugins/permissions.md)。

### platforms

`platforms` 与顶层 `platforms` 的写法相同（见[系统与按系统取值](/docs/manifest/platforms.md)），但只能列出顶层已列出的
系统，不能为空，不能重复。本机系统不在进程适用的系统中时，插件仍然加载，但进程不能启动，页面和动作不可用。
对象形式的 `command` 会进一步把适用的系统收窄为写了命令的系统。

### documents

`documents` 列出语言标识，进程为这些语言的文本文档订阅内容。

- 非空字符串组成的数组，至多 64 项。`"*"` 表示所有语言。重复的项只保留一次。语言标识不做校验。
- 订阅对象是窗口中已读入内存、不超过 16 MiB 的文本文档。有磁盘路径的文档还须通过文件权限的检查，
  见[代码插件的权限](/docs/code-plugins/permissions.md)。
- 有匹配的文档时 Winc 启动进程，并发送 `winc/documentOpened`、`winc/documentChanged` 与
  `winc/documentClosed`，见[文本文档](/docs/code-plugins/documents.md)。进程跟踪着文档时不会空闲退出。
- 预览页面显示期间，进程同样订阅预览所对应的源文档，不要求 `documents`，见
  [文档视图与预览](/docs/code-plugins/document-views.md)。
- `formatting.languages` 中的语言同样被跟踪，如同写在 `documents` 中。

### documentPatterns

`documentPatterns` 列出文件名模式，适合在 Winc 中没有对应语言的文件，以及只关心某种语言中少数文件的插件。能力修订 45 起支持。

```jsonc
// 所有名为 *.http 或 *.rest 的文件，不论语言
{ "main": { "command": "node ${plugin:dir}/main.js", "documentPatterns": ["*.http", "*.rest"] } }

// 只跟踪这些名称的 YAML 文件
{ "main": { "command": "node ${plugin:dir}/main.js", "documents": ["yaml"], "documentPatterns": ["Taskfile.*", "*.compose.yml"] } }
```

- 1 到 32 个互不相同的模式组成的数组。模式只与文件名比较，因此不能含有 `/`、`\` 或 `:`。`*` 匹配任意多个字符，`?` 匹配一个字符。
  Windows 上的文件不区分大小写。
- 没有写 `documents` 时，文件名与某个模式相符的文档都被跟踪，不论语言。写了 `documents` 时，语言和文件名都须相符。
- 没有对应文件的文档不与任何模式相符。
- `formatting.languages` 中的语言不受文件名限制，总是被跟踪。
- 跟踪文档的其他规则与 [documents](#documents) 相同。

### completion

`completion` 让进程向补全列表增加候选，协议见[补全](/docs/code-plugins/completion.md)。

| 字段                | 类型       | 必需 | 说明                                                                 |
| ------------------- | ---------- | ---- | -------------------------------------------------------------------- |
| `languages`         | 字符串数组 | 是   | Winc 就哪些语言的文档询问进程，`"*"` 表示所有语言。非空，至多 64 项  |
| `triggerCharacters` | 字符串数组 | 否   | 输入后立即打开补全的字符，每项恰为一个字符。至多 16 项，重复的项只保留一次 |
| `transform`         | 布尔值     | 否   | 为 `true` 时，Winc 还把语言服务器的候选发给进程，由进程筛选和重排。默认 `false` |

`languages` 只决定询问哪些文档，进程还须通过 `documents` 或 `documentPatterns` 跟踪这些文档，没有跟踪的文档不会被询问。

### formatting

`formatting` 让进程为「格式化文档」「格式化所选内容」和保存时格式化格式化文档。选用格式化工具的顺序和协议见
[格式化](/docs/code-plugins/formatting.md)。

| 字段        | 类型       | 必需 | 说明                                                                 |
| ----------- | ---------- | ---- | -------------------------------------------------------------------- |
| `languages` | 字符串数组 | 是   | 进程格式化的文档的语言，`"*"` 表示所有语言。非空，至多 64 项，重复的项只保留一次 |

进程跟踪这些语言的文档，不必在 `documents` 中列出。进程没有运行时，格式化这些语言的文档会启动它。

### binaries

`binaries` 声明预编译的程序，Winc 在安装或更新插件时下载并解压，插件不必在仓库中附带可执行文件。键是
系统与架构的组合，取 `macos-arm64`、`macos-x64`、`linux-arm64`、`linux-x64`、`windows-arm64`、`windows-x64`，
其中的系统须在适用的系统之内。

| 字段     | 类型   | 必需 | 说明                                                                  |
| -------- | ------ | ---- | --------------------------------------------------------------------- |
| `url`    | 字符串 | 是   | ZIP 压缩包的地址，须以 `https://` 开头，不含空白与控制字符，不超过 2048 字节。允许重定向 |
| `sha256` | 字符串 | 是   | 压缩包内容的 SHA-256，64 位小写十六进制                               |
| `size`   | 整数   | 是   | 压缩包的字节数，1 至 268435456（256 MiB）                             |

安装和更新的行为如下。

- 来源是 Git 仓库、目录或 ZIP 压缩包时，Winc 取出清单中适用于本机系统和架构的一项（本机架构须是 arm64 或
  x64），下载该压缩包，核对字节数和 SHA-256，再解压到插件目录的 `.winc-bin`。来源中原有的 `.winc-bin` 被替换。
  下载使用 `curl`，未安装时使用 `wget`，最长等待 600 秒。
- 压缩包中的文件直接放在 `.winc-bin` 之下，因此程序在压缩包的根目录，清单中写作
  `${plugin:dir}/.winc-bin/<程序名>`。压缩包里标有可执行位的文件在 macOS 与 Linux 上解压后可执行。
  `__MACOSX` 目录和 `._` 开头的文件被跳过。条目的名称须符合[目录结构与路径](/docs/start/layout.md#路径规则)的路径规则。
  `.winc-bin` 中另有一个 `.sha256` 文件，记下压缩包的 SHA-256，更新时据此判断程序是否变化。
- 安装前的选择对话框和替换确认写明「将从 <主机> 下载 <大小>」。
- 声明了 `binaries` 却没有适用于本机的一项时，安装失败，提示「「<插件名称>」没有适用于 <系统> <架构> 的程序。」。
  下载失败提示「无法下载「<插件名称>」的程序：<原因>」，大小或 SHA-256 不符提示「为「<插件名称>」下载的程序与
  插件声明的大小或 SHA-256 不符，未做任何更改。」。
- **不下载的情形。** 开发插件按目录原地加载，Winc 不下载任何内容，须自己把程序放进 `.winc-bin`。没有声明
  `binaries` 的插件也不下载。
- 下载只发生在安装和更新时，插件运行时 Winc 不会下载。

声明 `binaries` 的插件通常用脚本在发布后把各系统压缩包的地址、摘要和大小写进清单，见
[本地化、图标与打包](/docs/code-plugins/packaging.md)。

## 声明页面

`contributes.pages` 数组的每个条目声明一个页面。页面的内容由插件进程绘制，没有有效的 `main` 时所有页面都
被丢弃。一个插件至多声明 32 个页面，多出的条目被忽略并报告「超过 32 项的上限，已忽略」。

| 字段      | 类型       | 必需 | 说明                                                                                   |
| --------- | ---------- | ---- | -------------------------------------------------------------------------------------- |
| `id`      | 字符串     | 是   | 插件内的页面标识，只含小写字母、数字、`-` 和 `_`，不含点号，同一插件中不能重复         |
| `title`   | 字符串     | 是   | 页面标题，非空。可以写成 `%键%` 以引用翻译。标签页页面的标签显示它，文件页面的标签显示文件名 |
| `where`   | 字符串     | 否   | 页面显示的位置，取 `"tab"`（默认）、`"sidebar"`、`"section"`、`"panel"`、`"dock"`、`"preview"`           |
| `opens`   | 字符串数组 | 否   | 由这个页面打开的文件的文件名模式，使页面成为文件页面。非空，至多 32 项                 |
| `preview` | 对象       | 条件 | `where` 为 `"preview"` 时必需，其他位置不能写                                          |
| `icon`    | 字符串     | 否   | 图标，`winc:<名称>` 形式的内置图标，或插件目录中 SVG 文件的相对路径                   |

### 位置

| `where`     | 页面种类     | 实例数                                   | 触发打开的方式                                          |
| ----------- | ------------ | ---------------------------------------- | ------------------------------------------------------- |
| `"tab"`     | 标签页页面   | 没有 `opens` 时一个标签，有 `opens` 时每个文件一个标签 | `page:` 目标，命令面板，或打开匹配的文件              |
| `"sidebar"` | 侧栏页面     | 每个窗口一个                             | `page:` 目标，在侧栏的视图切换中选择                    |
| `"section"` | 收缩栏页面   | 每个窗口一个                             | `page:` 目标，或展开文件树下方的收缩栏                  |
| `"panel"`   | 面板页面     | 每个窗口一个，面板一次显示一个页面       | `page:` 目标显示或收起面板，状态栏右端的按钮同样如此    |
| `"dock"`    | 停靠页面     | 每个窗口在终端面板中一个标签             | `page:` 目标显示终端面板并选中该标签                    |
| `"preview"` | 预览页面     | 每个预览一个                             | 文档的预览菜单中选择，或 `page:` 目标                   |

各位置的绘制、打开、关闭、标签编号与持久化见[页面](/docs/code-plugins/pages.md)，预览见
[文档视图与预览](/docs/code-plugins/document-views.md)。

### opens

`opens` 列出文件名模式，`*` 匹配任意多个字符，`?` 匹配一个字符。插件开启并获批后，从文件树、快速打开、
命令行或恢复的会话中打开匹配的文件时，Winc 在这个页面的标签中打开它，而不是文本编辑器。每个文件一个标签，
标签的标题是文件名。

- 每一项是不含 `/`、`\`、`:` 和控制字符的非空文件名，不能是 `.` 或 `..`，不能重复。
- `opens` 不能与 `where` 的 `"sidebar"`、`"section"`、`"panel"`、`"dock"`、`"preview"` 同时使用。
- 多个页面匹配同一文件时的选择、「打开方式」菜单、默认查看器以及插件设置页面中关闭文件页面的开关，见
  [页面](/docs/code-plugins/pages.md)。

### preview

`where` 为 `"preview"` 时必须写 `preview`，用来决定页面作为哪些文档的预览出现。

| 字段        | 类型       | 必需 | 说明                                                                 |
| ----------- | ---------- | ---- | -------------------------------------------------------------------- |
| `languages` | 字符串数组 | 否   | 精确匹配的语言标识，包括未命名的文档。非空，至多 32 项，不能重复     |
| `patterns`  | 字符串数组 | 否   | 匹配的文件名模式，写法与 `opens` 相同                                |

`languages` 与 `patterns` 至少写一个，否则 `preview` 无效。`preview` 不能与 `opens` 同时使用，也不能写在其他
位置的页面上。

### icon

- 内置图标写作 `winc:<名称>`，名称见[按钮](/docs/contributions/buttons.md#图标)。名称不存在时条目无效。
- 文件图标的扩展名须为 `.svg`（不区分大小写），路径相对于插件目录，符合[目录结构与路径](/docs/start/layout.md#路径规则)的路径规则，
  不能经过符号链接，大小不超过 16 KiB。图标只使用形状的不透明度，按所在位置的颜色绘制并随主题变化，规则与
  按钮图标相同，见[按钮](/docs/contributions/buttons.md#图标)。文件缺失、过大或无法解析时，插件的「问题」中报告
  「无法加载插件图标 …：<原因>。」，页面照常加载，使用默认图标。
- 图标用于侧栏的视图切换、标签页页面的标签和面板页面在状态栏上的按钮。没有图标时分别使用层叠图标、包图标
  和面板图标。文件页面的标签始终显示该文件的图标，停靠页面的标签只显示标题。

## 动作目标

快捷键、菜单和按钮的 `command` 字段除命令、代码片段和对话框之外，再增加两种目标，写法见
[命令目标](/docs/manifest/targets.md)。

| 写法                              | 作用                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `page:<插件标识>.<页面标识>`      | 打开本插件的页面。标签页页面打开或切换到标签，侧栏页面显示该视图，收缩栏页面显示文件视图并展开该收缩栏，面板页面显示面板或在已显示时收起，停靠页面显示终端面板并选中它的标签，预览页面把它选为当前文档的预览 |
| `main:<插件标识>.<动作标识>`      | 把动作交给插件进程，进程收到 `winc/action`，其 `context` 描述触发的来源和对象              |

- `<插件标识>` 必须是本插件的标识，引用其他插件的页面或动作使条目无效，报告「不是此插件的页面」或「不是此插件的动作」。
  标识里的点号以最后一个为界，`main:acme.notes.capture` 的插件是 `acme.notes`，动作是 `capture`。
- 页面标识须是已声明的页面，动作标识不在清单中声明，只要符合 `[a-z0-9_-]+` 即可，含义由进程决定。
- 没有有效的 `main` 时，两种目标都使条目无效。
- 页面或动作所属的插件未开启、未获批、进程命令被权限或系统排除时，对应的按钮和菜单项不显示，快捷键不起作用，
  插件设置页面的「按钮与命令」一组注明原因，见[问题诊断](/docs/usage/diagnostics.md#按钮与命令的显示情况)。
- 按钮和菜单项的 `where`、`title`、`icon`、`when` 的含义不变。动作的对象由 `winc/action` 的 `context` 带给进程，
  菜单 `where` 的位置（文件、目录、标签、编辑区、选区、项目以及各 Git 菜单）决定其中的 `target`，见
  [协议](/docs/code-plugins/protocol.md)。
- 用户可以在 `keyboard.shortcuts` 中按这两种目标写条目，改键的规则与其他目标相同，见
  [快捷键](/docs/contributions/keybindings.md#用户改键)。
- 声明式命令（`commands`）和对话框按钮不能使用这两种目标。对话框按钮写了它们时，对话框不可用，插件的「问题」中
  报告该按钮的命令既不是内置命令，也不是已启用插件的命令。要从对话框触发进程，改为在菜单、按钮或快捷键上使用。
- 动作不出现在命令面板中，页面会出现，标题为「<插件名称>：打开「<页面标题>」」。命令面板中还有每个代码插件的
  「<插件名称>：重新启动进程」和「<插件名称>：查看输出」。

## 启动时机

插件进程不随 Winc 或插件的开启而启动，只在窗口中第一次需要它时启动。以下情形会启动进程。

| 情形                                                                   | 说明                                                                 |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 打开页面                                                               | 打开标签页页面、第一次显示侧栏页面、面板页面或停靠页面、第一次展开收缩栏、打开匹配 `opens` 的文件、显示预览页面 |
| 运行 `main:` 动作                                                      | 通过按钮、菜单项或快捷键                                             |
| 窗口中有匹配 `documents` 或 `documentPatterns` 的文本文档 | 文档已读入内存且不超过 16 MiB。进程近期崩溃时暂缓，见下文                 |
| 格式化语言在 `formatting.languages` 中的文档                           | 「格式化文档」「格式化所选内容」或保存时格式化，见[格式化](/docs/code-plugins/formatting.md) |
| 窗口中新建了 Git 工作树                                                | 仅当 `main.worktrees` 为 `true`                                      |
| 同一插件在其他窗口中发出 `winc/postMessage`                            | 仅当 `main.messages` 为 `true`                                       |
| 用户在页面上点击「重新启动」，或使用「重新启动进程」                   | 强制启动，不受崩溃次数限制                                           |
| 权限或启动命令变化，或切换文件夹之后，窗口中仍有该插件的页面           | Winc 重新启动进程并重新发送这些页面                                  |

启动之后，Winc 先发送 `winc/initialize`，再把已打开的页面依次以 `winc/pageOpened` 重新告知进程，然后才是启动
期间排入的其他消息。进程何时退出、崩溃后如何处理见[进程的生命周期](/docs/code-plugins/lifecycle.md)。

仅开启插件、仅启动 Winc、仅在插件列表中看到它，都不会启动进程。每个窗口对每个插件至多一个进程。

## 校验与错误

代码插件的清单检查与声明式插件的相同（见[校验与编辑器支持](/docs/manifest/validation.md)），问题列在「设置 → 插件」中该插件的「问题」一组，也由
`winc plugin check` 输出。`main` 的问题以 `plugin.json：` 开头，路径写成 `main.command`、`main.binaries.macos-arm64.url`
这样的形式。页面和动作目标的问题写成 `pages[序号]（页面标识）：…`、`buttons[序号]（命令）：…`。

`winc plugin check` 的一行输出形如下面这样。

```text
plugin.json:8:23: 错误: 「main.command」运行的 "python3" 不在「permissions」的范围之内。请添加 "process"，或只覆盖这个程序的 {"kind": "process", "command": "python3"}
```

| 位置                             | 原因                                                           | 提示                                                                       |
| -------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `main`                           | 不是对象                                                       | 「main」须为对象                                                           |
| `main.command`                   | 缺失                                                           | 缺少必需的字段「main.command」                                             |
| `main.command`                   | 不是非空字符串或对象，或命令行引号不配对                       | 「main.command」须为非空字符串 / 「main.command」不是单个程序调用，只有 "process" 权限能覆盖 |
| `main.command`                   | 对象中有 `macos`、`linux`、`windows`、`default` 之外的键       | 已忽略未知的键「main.command.…」，可用的键为 …                             |
| `main.command`                   | 对象中没有适用的系统                                           | 「main.command」不能为空                                                   |
| `main.command.<系统>`            | 写了不在适用系统之内的键                                       | 「main.command.linux」中的 "linux" 不在顶层「platforms」之中               |
| `main.command`                   | 引用了 `${plugin:dir}` 以外的变量                              | 「main.command」中的 … 不能用于「main」，这里只能引用 ${plugin:dir}。未知变量则为「…中的变量 … 不存在」 |
| `main.command`                   | 程序没有被权限覆盖                                             | 「main.command」运行的 "…" 不在「permissions」的范围之内。……               |
| `main.command`                   | 程序有带参数的权限但参数不符                                   | 「main.command」启动 "…"，但它的权限要求「args」以 … 开头                  |
| `main.platforms`                 | 不是字符串数组、系统名无效、不在顶层 `platforms` 中、重复或为空 | 「main.platforms[N]」……，「main.platforms」不能为空                        |
| `main.documents`                 | 不是字符串数组或含空串                                         | 「main.documents」须为字符串数组 / 「main.documents[N]」须为非空字符串      |
| `main.documents`                 | 超过 64 项                                                     | 超过 64 项的上限，已忽略                                                   |
| `main.documentPatterns`          | 不是字符串数组，或为空                                         | 「main.documentPatterns」须为字符串数组 / 「main.documentPatterns」不能为空 |
| `main.documentPatterns`          | 超过 32 项                                                     | 「main.documentPatterns」超过 32 项的上限                                  |
| `main.completion`                | 不是对象，或缺少 `languages`                                   | 「main.completion」须为对象 / 缺少必需的字段「main.completion.languages」  |
| `main.completion.languages`      | 为空或超过 64 项                                               | 「main.completion.languages」不能为空 / 超过 64 项的上限，已忽略           |
| `main.completion.triggerCharacters` | 超过 16 项，或某项不是单个字符                              | 「main.completion.triggerCharacters」超过 16 项的上限 / 「…[N]」须为单个字符 |
| `main.completion.transform`      | 不是布尔值                                                     | 「main.completion.transform」须为 true 或 false                            |
| `main.formatting`                | 不是对象，或缺少 `languages`                                   | 「main.formatting」须为对象 / 缺少必需的字段「main.formatting.languages」  |
| `main.worktrees`                 | 不是布尔值                                                     | 「main.worktrees」须为 true 或 false                                       |
| `main.messages`                  | 不是布尔值                                                     | 「main.messages」须为 true 或 false                                        |
| `main.formatting.languages`      | 为空或超过 64 项                                               | 「main.formatting.languages」不能为空 / 超过 64 项的上限，已忽略           |
| `main.binaries`                  | 不是对象或为空                                                 | 「main.binaries」须为对象 / 「main.binaries」不能为空                      |
| `main.binaries.<键>`             | 键不是六个组合之一                                             | 「main.binaries.…」的值 "…" 无效，可用的取值为 "macos-arm64"、……           |
| `main.binaries.<键>`             | 键中的系统不在适用的系统之内                                   | 「main.binaries.windows-x64」中的 "windows" 不在顶层「platforms」之中      |
| `main.binaries.<键>.url`         | 不是 `https://` 地址，或含空白与控制字符                       | 「…url」的值 "…" 无效，须为以 https:// 开头且不含空白与控制字符的地址      |
| `main.binaries.<键>.url`         | 超过 2048 字节                                                 | 「…url」超过 2048 字节的上限                                               |
| `main.binaries.<键>.sha256`      | 不是 64 位小写十六进制                                         | 「…sha256」的值 "…" 无效，须为 64 位小写十六进制数字                       |
| `main.binaries.<键>.size`        | 缺失、不是整数或超出范围                                       | 缺少必需的字段「…size」/「…size」的值 … 不是整数 /「…size」须为 1 至 268435456 之间的整数 |
| `pages[N]`                       | 没有有效的 `main`                                              | 插件没有有效的顶层「main」，已忽略                                         |
| `pages[N]`                       | 超过 32 个                                                     | 超过 32 项的上限，已忽略                                                   |
| `pages[N].id`                    | 含有大写字母、空格等不允许的字符                               | 「id」的值 "…" 无效，标识只能含有小写字母、数字、- 与 _                    |
| `pages[N].id`                    | 含有点号                                                       | 「id」的值 "…" 含有点号，……可改用 - 或 _                                   |
| `pages[N].id`                    | 与前面的页面重复                                               | 「id」的值 "…" 已被前面的页面使用                                          |
| `pages[N].where`                 | 不是六个取值之一                                               | 「where」的值 "…" 无效，可用的取值为 "tab"、"sidebar"、"section"、"panel"、"dock" 或 "preview" |
| `pages[N].preview`               | `where` 为 `preview` 却没有 `preview`                          | 缺少必需的字段「preview」                                                  |
| `pages[N].preview`               | `where` 不是 `preview` 却写了 `preview`                        | 「preview」不能与「where」同时使用                                         |
| `pages[N].opens`                 | 与 `sidebar`、`section`、`panel`、`dock`、`preview` 同时使用              | 「opens」不能与「where」同时使用                                           |
| `pages[N].opens[M]`              | 含 `/`、`\`、`:`、控制字符，或是 `.`、`..`                     | 「opens[M]」的值 "…" 无效，须为不含 / 的文件名，且不能使用 Windows 不允许的名称或字符 |
| `pages[N].opens`                 | 为空、超过 32 项或有重复                                       | 「opens」不能为空 / 「opens」超过 32 项的上限 / 「opens[M]」中的 … 重复出现 |
| `pages[N].preview`               | `languages` 与 `patterns` 都没有                               | 「preview」不能为空                                                        |
| `pages[N].icon`                  | 不是内置图标，或文件扩展名不是 `.svg`                          | 「icon」的值 "…" 不是内置图标，内置图标有 … / 「icon」须为 SVG 文件       |
| 快捷键、菜单、按钮的 `command`   | 页面不是本插件声明的                                           | 「command」的值 "…" 不是此插件的页面                                       |
| 同上                             | 动作的插件标识不是本插件                                       | 「command」的值 "…" 不是此插件的动作                                       |
| 同上                             | 引用的页面有错误                                               | 「command」的值 "…" 是此插件中有错误的页面，见 pages[N]                    |

页面图标文件的问题在 Winc 加载插件时报告在插件的「问题」中，格式为「无法加载插件图标 <路径>：<原因>。」，原因为
「文件不存在」「不是插件目录中的普通文件」「超过 16 KiB」或「不是有效的 SVG 图像」。

## 示例

### 带页面、动作和菜单的脚本插件

用 Python 编写的笔记插件，包括侧栏页面、标签栏按钮、快捷键动作和文件树菜单。进程只能由 `python3` 启动 `main.py`，
并可读写工作区中的文件。

```json
{
  "id": "acme.notes",
  "name": "Acme Notes",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "python3", "args": ["${plugin:dir}/main.py"] },
    "file"
  ],
  "main": { "command": "python3 ${plugin:dir}/main.py" },
  "contributes": {
    "pages": [
      { "id": "list", "title": "Notes", "where": "sidebar", "icon": "winc:list" },
      { "id": "editor", "title": "Note" }
    ],
    "buttons": [
      { "command": "page:acme.notes.editor", "where": "tabBar", "title": "New note", "icon": "winc:file" }
    ],
    "keybindings": [
      { "key": "ctrl+alt+n", "command": "main:acme.notes.capture" }
    ],
    "menus": [
      {
        "command": "main:acme.notes.add-file",
        "where": ["file"],
        "title": "Add to Notes",
        "when": { "extensions": ["md", "txt"] }
      }
    ]
  }
}
```

### 带预编译程序的文件页面

摘自官方插件 pdfium 并加入 `binaries`，打开 `*.pdf` 时使用自己的查看器，程序随插件安装下载。
该插件声明了 `file` 权限。页面读取自己所显示的文件本身不需要它，见
[代码插件的权限](/docs/code-plugins/permissions.md)。

```json
{
  "id": "acme.viewer",
  "name": "Acme Viewer",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-viewer" },
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/acme-viewer.exe" },
    "file"
  ],
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/acme-viewer",
      "linux": "${plugin:dir}/.winc-bin/acme-viewer",
      "windows": "${plugin:dir}/.winc-bin/acme-viewer.exe"
    },
    "platforms": ["macos", "linux", "windows"],
    "binaries": {
      "macos-arm64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-macos-arm64.zip",
        "sha256": "aad318dfc7e559666848f13bb77a2b6f1e85bad6a53a32866dda7de761fdfd27",
        "size": 4194304
      },
      "macos-x64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-macos-x64.zip",
        "sha256": "528161b1768c8c4e2405591e8734e57acaaffc4b0f45aa74f14deb430d8b104c",
        "size": 4300800
      },
      "linux-arm64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-linux-arm64.zip",
        "sha256": "17d46d4991b2edd5e445342a72ba0cb7cf09e4849b5e98c16408ce11e05c7388",
        "size": 4096000
      },
      "linux-x64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-linux-x64.zip",
        "sha256": "2cc29203eb8483cf10595a15013d5b2e6305a1472b38c933ef0cbaaa27989735",
        "size": 4208640
      },
      "windows-arm64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-windows-arm64.zip",
        "sha256": "604d41bacaf2d2d45aa875439af0ee31dc84692ae22365e6111e38a3310c1c01",
        "size": 4412416
      },
      "windows-x64": {
        "url": "https://example.com/acme-viewer/1.0.0/acme-viewer-windows-x64.zip",
        "sha256": "627893b5f407bcb9d0f52cd7d440c7f09215ae3725f5600356554a73ae06efbd",
        "size": 4521984
      }
    }
  },
  "contributes": {
    "pages": [
      { "id": "pdf", "title": "PDF", "opens": ["*.pdf"], "icon": "icons/pdf.svg" }
    ]
  }
}
```

### 预览页面

摘自官方插件 typst，为 typst 文档提供实时预览。当前文档匹配 `preview` 时，页面才会出现在文档的预览菜单和
命令面板中。

```json
{
  "id": "acme.typst-preview",
  "name": "Acme Typst Preview",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/typst-preview" },
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/typst-preview.exe" },
    "file"
  ],
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/typst-preview",
      "linux": "${plugin:dir}/.winc-bin/typst-preview",
      "windows": "${plugin:dir}/.winc-bin/typst-preview.exe"
    }
  },
  "contributes": {
    "pages": [
      {
        "id": "typeset",
        "title": "Typst preview",
        "icon": "icons/preview.svg",
        "where": "preview",
        "preview": { "languages": ["typst"], "patterns": ["*.typ"] }
      }
    ]
  }
}
```

### 跟踪文档并参与补全的面板插件

进程跟踪 Python 文档，在输入 `.` 或 `(` 时给出候选，并提供一个面板页面。进程可读取这些文档和工作区中的文件，
但不能修改它们。

```json
{
  "id": "acme.hints",
  "name": "Acme Hints",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [{ "kind": "process", "command": "python3" }, "file"],
  "main": {
    "command": "python3 ${plugin:dir}/hints.py",
    "documents": ["python"],
    "completion": {
      "languages": ["python"],
      "triggerCharacters": [".", "("],
      "transform": false
    }
  },
  "contributes": {
    "pages": [
      { "id": "hints", "title": "Hints", "where": "panel", "icon": "winc:help" }
    ],
    "keybindings": [
      { "key": "ctrl+alt+h", "command": "page:acme.hints.hints" }
    ]
  }
}
```
