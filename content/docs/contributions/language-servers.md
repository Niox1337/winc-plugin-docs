---
title: "5.4 语言服务器"
weight: 40
---

`languageServers` 的每个条目为一种语言指定语言服务器。条目须被进程权限覆盖。

| 字段        | 类型       | 必需 | 说明                  |
| ----------- | ---------- | ---- | --------------------- |
| `language`  | 字符串     | 是   | 语言标识              |
| `command`   | 字符串     | 是   | 启动服务器的命令行    |
| `platforms` | 字符串数组 | 否   | 适用的系统，见 [3.7 节](/docs/manifest.md#37-platforms) |
| `localBin`  | 字符串数组 | 否   | 先于 `PATH` 查找程序的项目目录，见下文「项目中的程序」 |
| `when`      | 对象       | 否   | 按插件设置决定是否使用该条目，见下文「按设置启用」 |

## 行为

- 服务器经标准输入与标准输出以 LSP 协议通信，与「设置 → 语言服务器」中填写的命令相同。
- 命令行不经过 shell，按空白拆分为程序与参数。含空白的参数可以用单引号或双引号包住。
  管道、重定向、变量展开等 shell 语法不可用。
- 服务器在项目所在的主机上运行。本机项目在本机运行，WSL 项目在对应发行版内运行，
  远程项目在远程主机上运行。程序按该主机上用户登录 shell 的 `PATH` 查找，
  因此 `command` 应写程序名而非本机的绝对路径。
- 插件提供的服务器仅在「语言服务器」模块开启时使用，启动规则与设置中填写的服务器相同。
- 用户已为该语言设置服务器命令时，使用用户的命令。
- 语言服务器设置中对应语言的行注明「来自 <插件名称>」。

## 项目中的程序

默认只按 `PATH` 查找服务器程序。条目写了 `localBin` 时，先从服务器的根目录开始逐级向上查看列出的目录，
找不到再按 `PATH` 查找：

```jsonc
"languageServers": [
  { "language": "typescript", "command": "typescript-language-server --stdio", "localBin": ["node_modules/.bin"] }
]
```

- 写法、Windows 上的扩展名和 `Scripts` 规则与格式化相同，见 [5.5 节](/docs/contributions/formatters.md#项目中的程序)。命令中的程序写成
  路径时不在项目中查找。
- 查找在服务器运行的主机上进行，找到的程序以该主机上的路径启动。
- 在项目中找到的服务器来自项目本身。即使开启了「启动所有项目的语言服务器」，它也不会自动启动，而是先提示
  「要为「<项目>」启用「<服务器>」吗？」，用户为该项目启用后才自动启动。是否来自项目由 `localBin` 的查找
  结果决定：程序是在列出的目录中找到的才算，按 `PATH` 找到的程序即使位于项目目录之下也不算。

## 按设置启用

条目的 `when` 只能写 `settings`，写法与命令的 `when.settings` 相同：键为本插件的设置，值为使条件成立的取值。
条件不成立时该条目不使用，如同插件没有提供它。`when` 中的其他键作为未知字段报告并被忽略。

用一个布尔设置把服务器做成可选的，用户在插件页面上打开或关闭：

```jsonc
"settings": [
  { "key": "languageServer", "title": "启用 zls", "type": "boolean", "default": false }
],
"languageServers": [
  { "language": "zig", "command": "zls", "when": { "settings": { "languageServer": true } } }
]
```

- 设置改变后按新的取值重新判断，受影响语言的服务器随之停止或改用新的命令。
- 同一语言可以写多个条目，只有条件成立的条目参与，例如用一个选项设置在两个服务器之间选择。条件同时成立的
  条目按重复报告。
- 格式化与修复条目的 `when` 规则相同。

## 最小示例

```jsonc
{
  "id": "acme.zls",
  "name": "Zig language server",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "zls" }],
  "contributes": {
    "languageServers": [{ "language": "zig", "command": "zls" }]
  }
}
```

「设置 → 语言服务器」中，Zig 一行注明来自该插件：

![语言服务器设置中的插件条目](/images/g54-language-servers.png)
