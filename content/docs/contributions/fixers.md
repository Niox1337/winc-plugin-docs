---
title: "5.6 修复"
weight: 60
---

`fixers` 的每个条目为一种语言指定自动修复命令，通常是 lint 工具的自动修复功能。条目须被进程权限
覆盖。除 `formatOnSave` 外，字段（包括 `localBin`）与命令约定均与格式化相同，对应设置项 `format.fixCommands`。修复
可能改变程序的行为。「保存时修复」开启时，修复在格式化之前执行。

## 最小示例

```jsonc
{
  "id": "acme.ruff",
  "name": "Ruff fixer",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "ruff" }],
  "contributes": {
    "fixers": [
      { "language": "python", "command": "ruff check --fix --stdin-filename {file} -" }
    ]
  }
}
```

对以下文件执行「修复问题」前后，Ruff 删除了未使用的导入，状态栏报告修复结果：

![修复前](/images/g56-ruff-before.png)

![修复后](/images/g56-ruff-after.png)
