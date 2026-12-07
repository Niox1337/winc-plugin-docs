---
title: "5.2 文件类型"
weight: 20
---

`languages` 中 `language` 字段为已有语言标识的条目，为该语言增加文件类型。

| 字段         | 类型       | 必需 | 说明                           |
| ------------ | ---------- | ---- | ------------------------------ |
| `language`   | 字符串     | 是   | 内置语言或插件定义的语言的标识 |
| `extensions` | 字符串数组 | 否   | 扩展名，不含点号               |
| `fileNames`  | 字符串数组 | 否   | 完整文件名                     |
| `editor`     | 对象       | 否   | 该语言的编辑器默认值，见 [5.3 节](/docs/contributions/language-definitions.md)「编辑器默认值」 |

- 扩展名不含 `.` 和 `/`，比较时不区分大小写。不支持多段扩展名。
- 文件名不含 `/`，比较时区分大小写。
- 引用的语言既不是内置语言，也不是已启用插件定义的语言时，该条目在插件启用时被丢弃并报告。

## 识别顺序

打开文件时，Winc 按以下顺序确定语言，取第一个结果：

1. 用户设置 `editor.extensionLanguages` 中的扩展名。
2. 插件声明的完整文件名。
3. 插件声明的扩展名。
4. 内置的文件名与扩展名规则。
5. 首行 `#!` 中的解释器。
6. 纯文本。

插件文件类型发生变化时，已打开的文档重新识别语言。

## 最小示例

```jsonc
{
  "id": "acme.zon",
  "name": "ZON files",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "contributes": {
    "languages": [
      { "language": "zig", "extensions": ["zon"], "fileNames": ["build.zig.zon"] }
    ]
  }
}
```

`build.zig.zon` 按 Zig 识别并着色，状态栏显示 Zig：

![build.zig.zon 按 Zig 识别](/images/g52-zon-as-zig.png)
