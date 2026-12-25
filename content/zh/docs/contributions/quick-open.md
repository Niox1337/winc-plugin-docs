---
title: "快速打开来源"
weight: 125
---

`pickerProviders` 的每个条目向「快速打开」添加一个来源。插件的一条命令列出候选项，用户选中一项后运行另一条命令。它适合只有在运行时
才能得知的列表，例如分支、任务或搜索结果。插件不需要自己的进程。不支持此字段的旧版 Winc 会忽略它。

| 字段      | 类型   | 必需 | 说明 |
| --------- | ------ | ---- | ---- |
| `id`      | 字符串 | 是   | 插件内的来源标识，只含小写字母、数字、`-` 和 `_` |
| `title`   | 字符串 | 是   | 标题，显示在快速打开、命令面板和快捷键设置中 |
| `trigger` | 字符串 | 否   | 在快速打开中输入后切换到此来源的前缀，见[打开来源](#打开来源) |
| `mode`    | 字符串 | 否   | `"load"`（默认）或 `"query"`，见[筛选](#筛选) |
| `command` | 对象   | 是   | 列出候选项的命令，见[列出候选项](#列出候选项) |
| `accept`  | 对象   | 是   | 选中一项后运行的命令，见[运行选中的项](#运行选中的项) |

一个插件至多声明 32 个来源，标识和前缀在插件内不能重复。

## 示例

以下插件列出项目的本地分支和各分支的最近一次提交，选中后切换到该分支。

```jsonc
{
  "id": "acme.branches",
  "name": "Branches",
  "version": "1.0.0",
  "winc": ">=0.4.0",
  "permissions": [{ "kind": "process", "command": "git" }],
  "contributes": {
    "pickerProviders": [
      {
        "id": "switch",
        "title": "切换分支",
        "trigger": "branch ",
        "command": {
          "command": "git",
          "args": ["for-each-ref", "--format=%(refname:short)%09%(refname:short)%09%(subject)", "refs/heads"],
          "cwd": "${project:root}",
          "shell": false
        },
        "accept": {
          "command": "git",
          "args": ["switch", "${picker:value}"],
          "cwd": "${project:root}",
          "shell": false
        }
      }
    ],
    "buttons": [
      { "command": "picker:acme.branches.switch", "where": "statusBar", "title": "切换分支", "icon": "winc:git-branch" }
    ]
  }
}
```

在快速打开中输入 `branch `（末尾有空格），或点击按钮。前缀之后的文字用来筛选分支。

## 打开来源

来源有三种打开方式。

- **输入前缀。** 快速打开中的文字以 `trigger` 开头时列出该来源，前缀之后的文字是查询。有多个前缀相符时取最长的一个。
- **命令面板。** 显示为「\<插件名称\>：\<标题\>」。
- **命令目标。** `picker:<插件标识>.<来源标识>` 可以写在同一插件的按钮、菜单项或快捷键的 `command` 中，见
  [命令目标](/docs/manifest/targets.md#快速打开来源)。

从命令面板或通过目标打开时不需要前缀，输入的全部文字都是查询。再次运行同一目标会关闭快速打开。

`trigger` 有 1 到 16 个字符。它须以空格结尾，或含有 `-` 和 `_` 之外的符号，以免与文件名混淆。它不能以 `>`、`@`、`#`、`:` 或 `~` 开头，
不能含有点号、斜杠和反斜杠，空格只能出现在末尾。`"npm "` 和 `"="` 有效，`"npm"` 无效。两个插件使用同一前缀时由前一个保留，另一个插件的
页面中报告此问题，它的来源仍可以用另外两种方式打开。

## 列出候选项

`command` 可以有 `command`、`args`、`cwd`、`env`、`shell` 和 `platforms`，写法与[插件命令](/docs/contributions/commands.md)相同，
也可以按系统取值。Winc 在插件命令所在的主机上后台运行它，标准输出的每一行是一个候选项。

```text
值<Tab>文字<Tab>说明
```

- 「文字」是列表中显示的内容，「说明」以淡色显示在它之后。两者都可以省略，省略「文字」时显示值。
- 空行，以及值中含有控制字符或超过 4096 个字符的行被跳过。「文字」和「说明」各至多保留 300 个字符。
- 至多使用 5000 项和 256 KiB 的输出。命令运行满 10 秒后被终止。
- 命令只能引用非机密的设置、`${project:root}`、`${plugin:dir}`、`${host:os}` 和 `${host:arch}`，`"mode": "query"` 时还可以引用
  `${picker:query}`。
- 命令运行失败或超时的时候，已经输出的各项照常列出。没有输出任何项，或命令不能运行时，快速打开在候选项的位置显示原因。

关闭快速打开会终止仍在运行的命令。

## 筛选

| `mode`    | 行为 |
| --------- | ---- |
| `"load"`  | 打开来源时运行一次命令，由 Winc 按「文字」和「说明」筛选，匹配度高的在前 |
| `"query"` | 打开来源时运行命令，输入停顿 150 毫秒后重新运行。Winc 按输出的顺序显示各项，不作筛选 |

`"load"` 响应更快，适合能够完整列出的内容。`"query"` 适合过大而无法全部列出的内容，例如仓库的历史。使用 `"query"` 时，输入变化会终止上一次
的命令，新的候选项列出之前按回车不起作用。

以下来源搜索提交说明，并把选中的提交打开为新文档。

```jsonc
{
  "id": "commits",
  "title": "搜索提交",
  "trigger": "commit ",
  "mode": "query",
  "command": {
    "command": "git",
    "args": ["log", "-n", "100", "-i", "--format=%h%x09%s%x09%an", "--grep=${picker:query}"],
    "cwd": "${project:root}",
    "shell": false
  },
  "accept": {
    "command": "git",
    "args": ["show", "${picker:value}"],
    "cwd": "${project:root}",
    "shell": false,
    "output": { "to": "newDocument", "language": "diff" }
  }
}
```

## 运行选中的项

`accept` 的写法与[插件命令](/docs/contributions/commands.md)相同，但没有 `id` 和 `title`。它可以有 `command`、`args`、`cwd`、`env`、`shell`、
`in`、`stdin`、`output`、`save`、`problemPattern`、`platforms`、`confirm` 和 `requires`，`in` 默认为 `"background"`。

除 Git 变量外，插件命令的变量都可以使用，此外还有以下变量。

| 变量               | 值 |
| ------------------ | -- |
| `${picker:value}`  | 选中项的值 |
| `${picker:label}`  | 选中项的文字 |
| `${picker:detail}` | 选中项的说明，没有时为空 |
| `${picker:query}`  | 选中时的查询 |

- 每个值作为一个参数传递。在由 shell 执行的 `command` 中，值会加上引号，其中的特殊字符不起作用。
- 文件、选区和文档变量指的是打开快速打开时的活动标签。
- 变量没有值或条件不满足时，命令不运行，并显示说明原因的通知。
- 这条命令不出现在命令面板中。

## 权限

两条命令都须在插件的进程权限范围之内，规则与插件命令相同，见[权限](/docs/manifest/permissions.md#覆盖规则)。有命令不在范围内的来源
不可用，插件页面中会报告。
