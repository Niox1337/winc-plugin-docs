---
title: "5.5 格式化"
weight: 50
---

`formatters` 的每个条目为一种语言指定格式化命令。条目须被进程权限覆盖。

| 字段           | 类型       | 必需 | 说明                                         |
| -------------- | ---------- | ---- | -------------------------------------------- |
| `language`     | 字符串     | 是   | 内置语言或插件定义的语言的标识               |
| `command`      | 字符串     | 是   | 格式化命令行，见下文「命令约定」             |
| `platforms`    | 字符串数组 | 否   | 命令可运行的系统，与语言服务器相同           |
| `formatOnSave` | 布尔       | 否   | 为 `true` 时该语言默认开启「保存时格式化」   |
| `localBin`     | 字符串数组 | 否   | 先于 `PATH` 查找程序的项目目录，见下文「项目中的程序」 |
| `when`         | 对象       | 否   | 按插件设置决定是否使用该条目，规则与[语言服务器](/docs/contributions/language-servers.md#按设置启用)相同 |

## 命令约定

格式化命令与设置项 `format.commands` 的约定相同：

- Winc 将编辑器中的文档内容写入命令的标准输入，并以命令的标准输出替换文档内容。命令以非零状态
  退出时，文档不被修改，Winc 显示错误。
- 命令行不经过 shell，按空白拆分。参数开头的 `~/` 替换为用户主目录。
- 命令行中可以使用以下占位符：

| 占位符                           | 替换为                                        |
| -------------------------------- | --------------------------------------------- |
| `{file}`、`${file:path}`         | 被格式化文件的完整路径                        |
| `{rust-edition}`                 | 文件所属 crate 的 Rust 版次                   |
| `{start-line}`、`{end-line}`     | 格式化选区时，第一行与最后一行的行号，从 1 起 |
| `{end-column}`                   | 选区最后一行的结束列号，从 1 起               |
| `{start-offset}`、`{end-offset}` | 选区在内容中的起止偏移，以 UTF-16 码元计      |

- `${file:path}` 与插件命令中的写法相同，在这里等同于 `{file}`。插件命令的其他变量不能用于格式化命令。
- `{file}` 作为选项的值传入时（例如 `--stdin-filepath {file}`），命令据此推断语法和查找配置，
  内容仍取自标准输入。`{file}` 作为独立参数传入时（例如 `gofmt {file}`），命令读取的是磁盘上的
  文件而非编辑器中的内容，因此应优先采用前一种方式。
- 「保存时格式化」同样使用插件的格式化命令。

## 项目中的程序

命令中的程序只写名称时，Winc 先在项目中查找，再按 `PATH` 查找。默认从被格式化文件所在目录开始逐级向上，查看
每一级的 `node_modules/.bin`、`.venv/bin` 和 `venv/bin`，Windows 上为 `node_modules/.bin`、`.venv/Scripts` 和
`venv/Scripts`。条目写了 `localBin` 时改为查看列出的目录：

```jsonc
"formatters": [
  { "language": "javascript", "command": "prettier --stdin-filepath {file}", "localBin": ["node_modules/.bin"] },
  { "language": "python", "command": "ruff format --stdin-filename {file} -", "localBin": [".venv/bin"] }
]
```

- `localBin` 至多 8 项，每项是以 `/` 分隔的相对路径，须符合 [2.3 节](/docs/organization.md#23-路径规则)的路径规则，不能含有变量。
  每一项相对于查找经过的每一级目录，因此 monorepo 上层安装的程序也能找到。
- 查找在文件所在的主机上进行：WSL 项目在发行版内查找，远程项目在远程主机上查找，各级一次问完。
- 写了 `localBin` 时，Windows 上依次尝试 `<程序名>.exe`、`<程序名>.cmd` 和 `<程序名>.bat`，最后一段为 `bin` 的
  目录同时按 `Scripts` 查找。因此 `prettier` 能找到 `node_modules/.bin/prettier.cmd`，`.venv/bin` 也能找到 Windows
  虚拟环境中的程序。在 `PATH` 中查找时仍按 [4.2 节](/docs/permissions.md#42-覆盖规则)只认 `.exe`。
- 在项目中找到的程序来自项目本身，第一次运行前与设置中的格式化命令一样请用户确认，选择按程序所在的那一级
  目录记住。用户不允许时改为在 `PATH` 中查找同名程序。
- 进程权限按程序名判断，与程序在项目中还是在 `PATH` 中找到无关。

## 默认开启保存时格式化

条目写 `"formatOnSave": true` 时，该语言的文档默认在保存前格式化：

```jsonc
"formatters": [{ "language": "zig", "command": "zig fmt --stdin", "formatOnSave": true }]
```

- 只有这一条是该语言实际使用的格式化命令时才生效。条目因冲突落选、权限未覆盖或引用的设置不可用而
  不生效时，它的 `formatOnSave` 也不生效。用户或项目为该语言设置了自己的格式化命令（`format.commands`）
  时同样不生效，插件不会为用户自己的命令开启保存时格式化。
- 条目写了 `platforms` 时，按文件所在的系统判断，WSL 和 SSH 项目中的文件按远端的系统判断。
- 用户 `config.json` 或项目配置设置了 `format.onSave` 时以设置为准，`format.onSaveExclude` 中的语言
  不格式化。在 `languages` 中为该语言写了 `"editor": { "formatOnSave": ... }` 时，以那里的值为准，见
  [5.3 节](/docs/contributions/language-definitions.md)「编辑器默认值」。
- 用户没有设置 `format.onSave` 时，「设置 → 格式化」中保存时的「格式化」开关显示为开启，说明中列出
  插件开启了此项的语言。关闭开关即写入 `false`，对所有语言关闭，说明中注明哪些插件默认值不再生效，
  「恢复默认」回到按插件的设置。
- `formatOnSave` 只能写在格式化条目中。写在语言服务器或修复条目中时作为未知字段报告。
- 插件设置页面「提供」一组中的「保存时格式化」一行列出写了 `"formatOnSave": true` 的语言，见 [7.2 节](/docs/enable-approve.md#72-插件状态)。

## 最小示例

```jsonc
{
  "id": "acme.zigfmt",
  "name": "Zig formatter",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "contributes": {
    "formatters": [{ "language": "zig", "command": "zig fmt --stdin" }]
  }
}
```

「设置 → 格式化」中，Zig 一行注明来自该插件：

![格式化设置中的插件条目](/images/g55-formatters.png)
