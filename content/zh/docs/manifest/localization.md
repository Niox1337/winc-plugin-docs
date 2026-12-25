---
title: "多语言"
weight: 50
---

插件可以附带界面文字的翻译，按 Winc 当前的界面语言显示标题、说明和按钮文字。为 Winc 自身的界面增加语言见
[界面语言](/docs/contributions/interface-languages.md)。

## 语言文件

翻译放在插件目录下的 `locales/` 中，每种语言一个文件，文件名为 `<语言标记>.json`，例如 `en-US.json`、
`zh-CN.json`、`zh.json`。文件为 JSONC，顶层是一个对象，把键映射到字符串。键的规则与设置标识相同。

- 文件路径须满足[路径规则](/docs/start/layout.md#路径规则)，不能是符号链接。
- 每个文件不超过 64 KiB，每个插件最多读取 32 个语言文件。
- 不是有效的 JSONC、顶层不是对象、含有无效的键或非字符串的值，或超过大小的文件整个被忽略，并作为插件的
  问题报告。文件名不是有效语言标记的文件被忽略，不报告。

## 引用

清单中可翻译的字段写成 `"%<键>%"` 时，Winc 从语言文件中查找对应的文字。整个值须恰好是一个引用，其他写法
按原文显示，不做部分替换。

| 位置 | 可翻译的字段 |
| ---- | ------------ |
| 清单顶层 | `name`、`description`，`requires` 中的 `message` |
| `settings` | `title`、`description`、`placeholder`、`patternMessage`、`optionLabels` |
| `inputs` | `title`、`description`、`placeholder`、`patternMessage`、`optionLabels` |
| `commands` | `title`、`confirm`，`requires` 中的 `message` |
| `menus`、`buttons` | `title` |
| `pickerProviders` | `title`，`accept` 的 `confirm` 和 `requires` 中的 `message` |
| `dialogs` | `title`、`description`，按钮行的 `title`、`description`、`label`，底部按钮的 `title` |
| `pages` | `title` |

标识、命令、参数、路径、`when`、`options` 的值和默认值等其他字段不翻译，其中的 `%...%` 按普通文字处理。

## 查找顺序

以当前界面语言为准，依次查找。

1. 与界面语言完全相同的文件，例如 `zh-CN.json`。
2. 只有语言部分的文件，例如 `zh.json`，然后是同一语言的其他文件。其他文件中先取文字相同的，再取地区相同的，
   其余按语言标记的顺序。
3. `en-US.json`，然后是 `en.json`。

中文的语言标记没有写出文字时，`zh-TW`、`zh-HK` 和 `zh-MO` 按繁体处理，其他按简体处理。因此界面为 `zh-CN`
时 `zh-Hans.json` 先于 `zh-TW.json`，界面为 `zh-Hant` 时繁体的 `zh-TW.json` 等先于简体的 `zh-CN.json`。

所有文件中都没有该键时，字段显示 `%<键>%` 原文，插件页面中报告「缺少语言键：<键>」，每个键只报告一次。名称、
标题和按钮行的 `label` 找到的译文为空白，或 `confirm` 找到的译文超过 500 个字符时，同样显示 `%<键>%` 原文
并报告。缺少翻译不会使条目无效。

在设置中切换界面语言后，插件的文字立即更新，不需要重启，批准记录和保存的值不受影响。插件名称的排序使用
翻译后的名称。开发插件修改语言文件后，与修改清单一样自动重新加载。

## 选项文字

`choice` 和 `flags` 类型的设置和运行时输入可以写 `optionLabels`，为 `options` 中的每一项提供显示文字。
`optionLabels` 为字符串数组，长度须与 `options` 相同，每一项可以是 `%<键>%` 引用。菜单、复选框和对话框中
显示 `optionLabels` 的文字，保存的值、`${setting:...}`、`${input:...}`、默认值和校验仍使用 `options` 中的值。
长度不符或含有非字符串项的条目无效。未写 `optionLabels` 时显示选项的值。

## 最小示例

```jsonc
// plugin.json
{
  "id": "acme.studio",
  "name": "%plugin.name%",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "clang++" }],
  "contributes": {
    "settings": [
      {
        "key": "profile",
        "title": "%profile.title%",
        "type": "choice",
        "options": ["debug", "release"],
        "optionLabels": ["%profile.debug%", "%profile.release%"],
        "default": "debug"
      }
    ],
    "commands": [
      { "id": "build", "title": "%build.title%", "command": "clang++", "args": ["--profile=${setting:profile}"], "in": "terminal" }
    ]
  }
}
```

```jsonc
// locales/en-US.json
{
  "plugin.name": "Build Studio",
  "profile.title": "Profile",
  "profile.debug": "Debug",
  "profile.release": "Release",
  "build.title": "Studio: Build"
}
```

```jsonc
// locales/zh-CN.json
{
  "plugin.name": "构建工作室",
  "profile.title": "构建配置",
  "profile.debug": "调试",
  "profile.release": "发布",
  "build.title": "Studio：构建"
}
```

界面语言为中文时，设置项显示为「构建配置」，菜单中为「调试」和「发布」，命令代入的仍是 `debug` 或 `release`。
