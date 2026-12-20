---
title: "界面语言"
weight: 45
---

`localizations` 的每个条目为 Winc 的界面增加一种语言。需要 Winc 0.3.978 或更高版本，不需要权限。

插件自身的标题和说明的翻译是另一项功能，见[多语言](/docs/manifest/localization.md)。

| 字段   | 类型   | 必需 | 说明 |
| ------ | ------ | ---- | ---- |
| `id`   | 字符串 | 是   | BCP 47 语言标签，例如 `ja`、`pt-BR` |
| `name` | 字符串 | 是   | 以该语言自身书写的名称，例如 `日本語`，显示在语言菜单中 |
| `path` | 字符串 | 是   | 相对于插件目录的 `.ftl` 文件，或含有 `.ftl` 文件的目录，须符合[路径规则](/docs/start/layout.md#路径规则) |

## 语言文件

语言文件使用 [Fluent](https://projectfluent.org/) 格式，每条消息由标识和文字组成。

```ftl
common-cancel = キャンセル
common-save = 保存
common-reveal-in-folder = { $platform ->
    [windows] エクスプローラーで表示
   *[other] フォルダーで表示
}
```

- 消息标识和变量以 Winc 源代码中 `crates/winc-i18n/locales/en-US` 的文件为准。可以把该目录复制到插件中再翻译。
- `$platform` 在所有消息中可用，值为 `macos`、`linux` 或 `windows`。
- `path` 是目录时，按文件名的顺序读取其中全部 `.ftl` 文件，不读取子目录。同一标识出现多次时使用最后一个。
- 语言文件中没有的消息显示英文，因此可以只翻译一部分，Winc 更新后增加的消息也先显示英文。

## 行为

- 开启插件后，该语言出现在「设置」的「界面语言」菜单中，位于内置语言之后。选择后立即生效。
- 「界面语言」为「跟随系统」时，按系统首选语言的顺序选择。内置语言支持的语言使用内置语言，其余的先查找标签相同的
  条目，再查找主语言相同的条目，例如系统语言为 `pt-PT` 时可以使用 `pt-BR`。
- 关闭或移除插件后，界面改用内置语言，所选的语言没有对应的内置语言时为英文。再次开启插件后恢复。
- 内置的 `en-US`、`zh-CN` 和 `zh-Hant` 不能覆盖。
- 两个插件提供相同的 `id` 时的处理见[优先级与冲突](/docs/usage/priority.md#插件之间的冲突)。

以下情况中该条目不加载，并作为插件的问题报告。

- `id` 不是有效的语言标签，或与内置语言相同。
- `path` 不存在，或目录中没有 `.ftl` 文件。
- 任意一个文件无法读取，或含有 Fluent 语法错误。

## 最小示例

```jsonc
{
  "id": "acme.japanese",
  "name": "Japanese interface",
  "version": "1.0.0",
  "winc": ">=0.3.978",
  "contributes": {
    "localizations": [{ "id": "ja", "name": "日本語", "path": "ja" }]
  }
}
```

语言文件放在插件目录的 `ja/` 中，例如 `ja/common.ftl`。
