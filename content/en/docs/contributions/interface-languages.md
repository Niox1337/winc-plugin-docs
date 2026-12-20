---
title: "Interface Languages"
weight: 45
---

Each entry in `localizations` adds a language to the interface of Winc. Requires Winc 0.3.978 or later, and needs no
permission.

Translating the titles and descriptions of the plugin itself is a separate feature, see
[Localization](/docs/manifest/localization.md).

| Field  | Type   | Required | Description |
| ------ | ------ | -------- | ----------- |
| `id`   | string | Yes      | BCP 47 language tag, such as `ja` or `pt-BR` |
| `name` | string | Yes      | Name of the language written in that language, such as `日本語`, shown in the language menu |
| `path` | string | Yes      | A `.ftl` file, or a folder that contains `.ftl` files, relative to the plugin folder. It must follow the [path rules](/docs/start/layout.md#path-rules) |

## Language files

Language files use the [Fluent](https://projectfluent.org/) format, where each message has an identifier and a text.

```ftl
common-cancel = キャンセル
common-save = 保存
common-reveal-in-folder = { $platform ->
    [windows] エクスプローラーで表示
   *[other] フォルダーで表示
}
```

- The message identifiers and variables are those of the files in `crates/winc-i18n/locales/en-US` in the Winc source
  code. You can copy that folder into the plugin and translate it.
- `$platform` is available in every message, and its value is `macos`, `linux` or `windows`.
- When `path` is a folder, all `.ftl` files in it are read in the order of their names, and subfolders are not read.
  When the same identifier appears more than once, the last one is used.
- A message that is missing from the language files is shown in English. You can therefore translate only a part, and
  messages added by a Winc update appear in English at first.

## Behavior

- After the plugin is turned on, the language appears in the "Interface Language" menu in "Settings", after the
  built-in languages. Selecting it takes effect immediately.
- When "Interface Language" is "System Default", the preferred languages of the system are tried in order. A language
  that the built-in languages support uses the built-in one. For the others, an entry with the same tag is looked up
  first, and then an entry with the same primary language. For example, `pt-BR` can be used when the system language is
  `pt-PT`.
- After the plugin is turned off or removed, the interface uses a built-in language again, which is English when no
  built-in language matches the selected one. Turning the plugin on again restores the selected language.
- The built-in `en-US`, `zh-CN` and `zh-Hant` cannot be overridden.
- For two plugins that provide the same `id`, see
  [Priority and Conflicts](/docs/usage/priority.md#conflicts-between-plugins).

In the following cases the entry is not loaded and is reported as a problem of the plugin.

- `id` is not a valid language tag, or is the same as a built-in language.
- `path` does not exist, or the folder contains no `.ftl` files.
- Any of the files cannot be read or contains a Fluent syntax error.

## Minimal example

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

The language files are in the `ja/` folder of the plugin, for example `ja/common.ftl`.
