---
title: "条件"
weight: 70
---

`when` 对象限定一个条目在什么情况下生效。菜单项、按钮、快捷键、命令、`runOnSave` 和对话框的行使用同一组
字段。语言服务器、调试适配器、格式化和修复的 `when` 只接受其中的 `settings`。

## 判定方式

`when` 中列出的每个字段都须满足，同一字段中的值满足其一即可。未写 `when` 的条目始终满足。

```jsonc
"when": {
  "extensions": ["md", "markdown"],
  "settings": { "exportEnabled": true }
}
```

上例要求文件扩展名为 `md` 或 `markdown`，同时设置 `exportEnabled` 为开启。

## 字段

| 字段 | 类型 | 满足条件 |
| ---- | ---- | -------- |
| `languages` | 字符串数组 | 目标文档的语言标识在列表中。未打开的文件按文件名识别语言 |
| `extensions` | 字符串数组 | 目标文件名以列表中某一项结尾。扩展名不含开头的 `.`，可以含多段，如 `blade.php`，不区分大小写 |
| `fileNames` | 字符串数组 | 目标文件名在列表中。程序所在主机为 Windows 时不区分大小写 |
| `projectFiles` | 字符串数组 | 项目目录下存在列表中的某个路径。未打开项目时不满足 |
| `gitHosts` | 字符串数组 | 项目所在 Git 仓库的远程地址的主机与列表中的某一项相符 |
| `settings` | 对象 | 键为本插件的设置标识，值为一个值或一组值。设置的当前值等于其中之一 |
| `remote` | 布尔 | 为 `true` 时只在远程项目中满足，包括 SSH 和 WSL。为 `false` 时只在本机项目或未打开项目时满足 |
| `platforms` | 字符串数组 | 运行命令的主机的系统在列表中，取值为 `macos`、`linux`、`windows` |
| `values` | 对象 | 只用于对话框的行，按对话框中当前显示的值判断，见[对话框](/docs/contributions/dialogs.md) |

- `when` 中的未知字段被忽略并作为问题报告，条目照常加载。
- 空字符串、`extensions` 中含有 `/`、以 `.` 开头或结尾或含有空段的名称，以及 `fileNames` 中含有 `/` 的名称
  使条目无效。
- 目录没有扩展名，也没有语言。对目录使用 `languages` 或 `extensions` 时条件不满足。
- `languages` 中的语言标识在所有已启用插件和内置语言中都不存在时，插件页面中报告「未知语言」，该值不会满足。
- 判断时只比较预先整理好的条件，不读取文件，不启动程序。

## projectFiles

- 路径以 `/` 分隔，例如 `.github/workflows` 或 `src/main.rs`，至多 8 段。
- 路径不能以 `/` 开头，不能含有 `\`、空段、`.` 或 `..` 段。
- 每一段可以用 `*` 匹配段内任意文字，例如 `*.csproj`。
- 被文件树排除的条目同样可见，例如 `target`、`node_modules`。
- Winc 只列出路径各段所在的目录，每个目录至多列出一次，一次检查至多列出 256 个目录。这些目录中的条目变化
  后，条件随之更新。检查结果尚未就绪时条件不满足。

## gitHosts

`gitHosts` 按项目目录所在的 Git 仓库判断，与 Git 面板使用同一个仓库。

- 有 `origin` 时只看 `origin`，否则看全部远程。未打开项目、项目不在仓库中或仓库没有远程时不满足。
- 主机取自远程地址，小写，不含用户名、端口和路径，支持 `https://`、`ssh://`、`git://` 和
  `git@host:group/repo.git` 写法。`file://` 地址与本地路径没有主机。
- 每一项可以是主机模式，只含小写 ASCII 字母、数字、`.`、`-` 和 `*`，`*` 匹配主机中任意文字，例如
  `github.com`、`*.github.com`、`gitlab.*`、`*gitlab*`。
- 每一项也可以写成 `${setting:<标识>}`，引用本插件的字符串设置。设置的当前值按地址或单独的主机读取，取出的
  主机须完全相同，值为空时不满足。设置改变后条件随之更新。
- 其他写法使条目无效，引用不存在的设置、机密设置或非字符串设置同样使条目无效。
- Winc 只在有已启用的插件使用 `gitHosts` 时读取仓库的 `config` 文件，不运行 `git`，工作树和子模块的 `.git`
  文件所指的目录也会跟随。读取在后台进行，读完之前条件不满足。该文件改变后条件随之更新。

## settings

`settings` 的值须是该设置可以取到的值。

- 值与设置同类型，选项设置须为 `options` 之一，数值须在 `min` 与 `max` 之间，并满足 `integer` 与 `pattern`
  等约束。
- 未知的设置标识、机密设置、`flags` 设置和不符合声明的值使条目无效。
- 设置改变后条件随之更新。

结合插件设置，可以让用户在几个预设的按键中选择。

```jsonc
"settings": [
  { "key": "runKey", "title": "Run shortcut", "type": "choice",
    "options": ["cmd+r", "f5", "none"], "default": "cmd+r" }
],
"keybindings": [
  { "key": "cmd+r", "command": "acme.run.run", "when": { "settings": { "runKey": "cmd+r" } } },
  { "key": "f5", "command": "acme.run.run", "when": { "settings": { "runKey": "f5" } } }
]
```

## platforms

`when.platforms` 按[主机的判定](/docs/manifest/platforms.md#主机的判定)确定主机。本机项目和未打开项目时为
本机，WSL 项目为 Linux，远程项目为远程主机。

- 远程主机的系统尚未识别时，只有同时列出 `macos` 和 `linux` 才满足，识别后条件随之更新。
- 写法规则与条目的 `platforms` 相同，有误时条目无效。它不必包含在顶层 `platforms` 之内。
- 快捷键条目自己的 `platforms` 按本机系统判定，`when.platforms` 仍按运行命令的主机判定。

## 各处的对象

| 条目 | 判断的对象 |
| ---- | ---------- |
| 菜单项 | 所点击的文件、目录或标签，以及当前项目 |
| 按钮、快捷键 | 当前文档和当前项目 |
| 命令 | 命令作用的文件和当前项目 |
| `runOnSave` | 被保存的文件 |
| 对话框的行 | 当前文档和当前项目，`values` 按对话框中的值 |

- 菜单项、按钮和快捷键只在所运行的命令可用时生效，插件命令自己写的 `when` 因此同样作用于它们。条件与命令
  相同时不必重复，条目的 `when` 只需写出比命令更窄的条件。
- 快捷键在焦点不在编辑区时（终端、文件树、设置等），`languages`、`extensions` 和 `fileNames` 不满足，其余
  字段照常判断，见[快捷键](/docs/contributions/keybindings.md#生效条件)。
- 同一插件中命令标识相同而 `when` 互斥的条目不冲突，可以并存，见
  [优先级与冲突](/docs/usage/priority.md#插件之间的冲突)。
