---
title: "主题"
weight: 10
aliases:
  - "/docs/contributions/theme/"
---

`themes` 是主题文件路径的数组，路径相对于插件目录。

## 主题文件格式

主题文件与「设置 → 外观」中「新建主题」生成的用户主题文件格式相同。

| 字段        | 类型   | 说明                                             |
| ----------- | ------ | ------------------------------------------------ |
| `name`      | 字符串 | 显示名称                                         |
| `base`      | 字符串 | 继承的内置主题标识。省略时使用同一外观的默认主题 |
| `dark`      | 布尔   | 是否为深色主题。省略时与 `base` 一致             |
| `tintedTab` | 布尔   | 标签页是否着色                                   |
| `colors`    | 对象   | 颜色，键见[标识一览](/docs/reference/identifiers.md#主题颜色键) |

颜色写作 `#RRGGBB` 或 `#RGB`。未写出的颜色取自 `base`。无法识别的键或颜色作为问题报告，
主题的其余部分照常生效。

## 行为

- 插件主题的标识为 `plugin:<插件标识>/<路径>`，例如 `plugin:acme.themes/themes/dusk.json`，
  不会与内置主题或用户主题重复。
- 主题按 `dark` 列入浅色或深色主题列表，显示名称取自 `name`。
- 正在使用的插件主题因插件停用、移除或文件删除而不再可用时，Winc 按用户主题被删除的方式回退。

## 最小示例

清单 `plugin.json` 如下。

```jsonc
{
  "id": "acme.themes",
  "name": "Acme Themes",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "contributes": {
    "themes": ["themes/dusk.json"]
  }
}
```

主题文件 `themes/dusk.json` 如下。

```jsonc
{
  "name": "Dusk",
  "base": "winc-night",
  "colors": {
    "accent": "#7AA2F7",
    "syntax": { "keyword": "#BB9AF7", "string": "#9ECE6A" }
  }
}
```

开启插件并在「设置 → 外观」的深色主题中选择 Dusk 后，强调色与关键字、字符串的颜色取自主题文件，其余颜色取自 `winc-night`。

![Dusk 主题](/images/g51-theme-dusk.png)

## 转换其他编辑器的主题

VS Code 配色主题可以用「设置 → 外观」中的「导入 VS Code 配色主题…」转换，也可以用
[`winc plugin import-vscode`](/docs/usage/cli.md#import-vscode) 转换为插件。

Zed 主题可以用社区工具 [zed2winc](https://github.com/Ameenz7/winc-gpui-themes#convert-a-zed-theme) 转换，
它基于 `import-vscode`，不由 Winc 团队维护。
