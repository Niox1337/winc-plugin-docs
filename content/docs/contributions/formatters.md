---
title: "5.5 格式化"
weight: 50
---

`formatters` 的每个条目为一种语言指定格式化命令。条目须被进程权限覆盖。字段与语言服务器相同：
`language`、`command` 与可选的 `platforms`。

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
