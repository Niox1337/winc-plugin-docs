---
title: "Localization"
weight: 50
---

A plugin can ship translations of its interface text, and Winc shows titles, descriptions and button text in
its current interface language. To add a language to the interface of Winc itself, see
[Interface Languages](/docs/contributions/interface-languages.md).

## Locale files

Translations go in `locales/` inside the plugin folder, one file per language. The file name is
`<language tag>.json`, for example `en-US.json`, `zh-CN.json` and `zh.json`. The file is JSONC, and its top
level is an object that maps keys to strings. The rules for keys are the same as for setting identifiers.

- The file path must satisfy the [path rules](/docs/start/layout.md#path-rules) and cannot be a symbolic link.
- Each file cannot exceed 64 KiB, and at most 32 locale files are read per plugin.
- A file that is not valid JSONC, whose top level is not an object, that contains an invalid key or a
  non-string value, or that exceeds the size limit is ignored entirely and reported as a problem of the
  plugin. A file whose name is not a valid language tag is ignored and not reported.

## References

When a translatable field in the manifest is written as `"%<key>%"`, Winc looks up the corresponding text in
the locale files. The whole value must be exactly one reference. Any other form is shown as written, with no
partial substitution.

| Location | Translatable fields |
| ---- | ------------ |
| Manifest top level | `name`, `description`, and `message` in `requires` |
| `settings` | `title`, `description`, `placeholder`, `patternMessage`, `optionLabels` |
| `inputs` | `title`, `description`, `placeholder`, `patternMessage`, `optionLabels` |
| `commands` | `title`, `confirm`, and `message` in `requires` |
| `menus`, `buttons` | `title` |
| `pickerProviders` | `title`, and in `accept` the `confirm` and the `message` in `requires` |
| `dialogs` | `title`, `description`, the `title`, `description` and `label` of button rows, the `title` of footer buttons |
| `pages` | `title` |

Other fields are not translated, such as identifiers, commands, arguments, paths, `when`, the values of
`options` and default values. Any `%...%` in them is treated as ordinary text.

## Lookup order

Lookup is based on the current interface language and proceeds in this order.

1. The file that exactly matches the interface language, for example `zh-CN.json`.
2. The file with only the language part, for example `zh.json`, then other files of the same language. Among
   the other files, those with the same script come first, then those with the same region, and the rest
   follow the order of the language tags.
3. `en-US.json`, then `en.json`.

When a Chinese language tag does not state the script, `zh-TW`, `zh-HK` and `zh-MO` are treated as Traditional
and the others as Simplified. So when the interface is `zh-CN`, `zh-Hans.json` comes before `zh-TW.json`, and
when the interface is `zh-Hant`, Traditional files such as `zh-TW.json` come before the Simplified
`zh-CN.json`.

When no file has the key, the field shows the literal `%<key>%`, the plugin page reports "Missing locale key:
\<key>", and each key is reported only once. The same literal `%<key>%` is shown and reported when the
translation found for a name, a title or the `label` of a button row is blank, or when the translation found
for `confirm` exceeds 500 characters. A missing translation does not make an entry invalid.

After you switch the interface language in settings, the plugin's text updates immediately with no restart,
and approval records and saved values are not affected. Plugin names are sorted by their translated names.
When you change a locale file of a development plugin, it reloads automatically, the same as when you change
the manifest.

## Option text

Settings and runtime inputs of type `choice` and `flags` can have `optionLabels`, which provides display text
for each item of `options`. `optionLabels` is an array of strings whose length must equal that of `options`,
and each item can be a `%<key>%` reference. Menus, checkboxes and dialogs show the text from `optionLabels`,
while saved values, `${setting:...}`, `${input:...}`, default values and validation still use the values in
`options`. An entry whose length does not match or that contains a non-string item is invalid. When
`optionLabels` is omitted, the option values are shown.

## Minimal example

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

When the interface language is Chinese, the setting is shown as "构建配置" and the menu shows "调试" and
"发布", while the command still receives `debug` or `release`.
