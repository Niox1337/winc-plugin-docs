---
title: "清单字段一览"
weight: 10
---

本页列出 `plugin.json` 中每个对象接受的字段。带 `?` 的字段可以省略。字段的含义和取值规则见各字段所在的页面，
编辑时也可以依靠结构说明的补全和检查，见[校验与编辑器支持](/docs/manifest/validation.md#结构说明)。

## 顶层

| 字段 | 类型 | 必需 | 说明 |
| ---- | ---- | ---- | ---- |
| `$schema` | 字符串 | 否 | 结构说明的地址，只供编辑器使用，读取时忽略 |
| `manifestVersion` | 数字 | 否 | 清单格式的版本，只能为 `1` |
| `type` | 字符串 | 否 | 插件的类型，只能为 `"declarative"` |
| `license` | 字符串 | 否 | 插件的许可证 |
| `id` | 字符串 | 是 | 插件标识，见[基本字段](/docs/manifest/fields.md) |
| `name` | 字符串 | 是 | 显示名称 |
| `version` | 字符串 | 是 | 三段式语义化版本 |
| `winc` | 字符串 | 是 | 所需的 Winc 版本范围 |
| `description` | 字符串 | 否 | 一行说明 |
| `categories` | 数组 | 否 | 插件列表中的分类，见[基本字段](/docs/manifest/fields.md#categories) |
| `platforms` | 数组 | 否 | 支持的系统，见[系统与按系统取值](/docs/manifest/platforms.md) |
| `permissions` | 数组 | 否 | 见[权限](/docs/manifest/permissions.md) |
| `requires` | 数组 | 否 | 见[需要的程序](/docs/manifest/requires.md) |
| `problemPatterns` | 对象 | 否 | 名称到问题模式的映射，见[问题模式](/docs/contributions/problem-patterns.md) |
| `main` | 对象 | 否 | 代码插件的进程，见[代码插件的清单](/docs/code-plugins/manifest.md) |
| `contributes` | 对象 | 否 | 各类用法，见下文 |

```text
permissions   "process" | "file" | "edit" | "keys" | "commands" | "projects" | { kind, command?, args?, scope? }
              kind     "process" | "file" | "edit"
              scope    "workspace" | "all"，只用于 file 权限
requires      [{ program, fallback?, message?, url?, install? }]
platforms     ["macos" | "linux" | "windows"]
categories    ["languages" | "localizations" | "themes" | "snippets" | "formatters" | "debuggers"
               | "source-control" | "viewers" | "databases" | "ai" | "tools"]
main          { command, platforms?, documents?, documentPatterns?, completion?, formatting?, worktrees?, messages?, binaries? }
              completion   { languages?, triggerCharacters?, transform? }
              formatting   { languages }
              binaries     { "<系统>-<架构>": { url, sha256, size } }
                           键为 macos-arm64 macos-x64 linux-arm64 linux-x64 windows-arm64 windows-x64
```

## contributes

| 字段 | 页面 |
| ---- | ---- |
| `themes` | [主题](/docs/contributions/themes.md) |
| `languages` | [文件类型](/docs/contributions/file-types.md)与[语言定义](/docs/contributions/language-definitions.md) |
| `grammarFragments` | [语言定义](/docs/contributions/language-definitions.md) |
| `fileIcons` | [文件图标](/docs/contributions/file-icons.md) |
| `localizations` | [界面语言](/docs/contributions/interface-languages.md) |
| `languageServers` | [语言服务器](/docs/contributions/language-servers.md) |
| `debuggers` | [调试适配器](/docs/contributions/debuggers.md) |
| `formatters` 与 `fixers` | [格式化与修复](/docs/contributions/formatters.md) |
| `snippets` | [代码片段](/docs/contributions/snippets.md) |
| `keybindings` | [快捷键](/docs/contributions/keybindings.md) |
| `commands` | [命令](/docs/contributions/commands.md) |
| `menus` | [菜单](/docs/contributions/menus.md) |
| `buttons` | [按钮](/docs/contributions/buttons.md) |
| `pickerProviders` | [快速打开来源](/docs/contributions/quick-open.md) |
| `settings` | [设置](/docs/contributions/settings.md) |
| `inputs` | [运行时输入](/docs/contributions/inputs.md) |
| `dialogs` | [对话框](/docs/contributions/dialogs.md) |
| `pages` | [页面](/docs/code-plugins/pages.md)，只用于代码插件 |

```text
contributes
├── themes             [路径]
├── languages          [{ language, extensions?, fileNames?, editor?, folding? }]          文件类型
│                      [{ id, name, extensions?, fileNames?, editor?, grammar?, extends?,   语言定义
│                         lineComments?, blockComments?, nestedComments?, indentUnit?,
│                         indentAfter?, singleQuotes?, backticks?, tripleQuotes?,
│                         surround?, nameChars?, folding? }]
│                      editor   { tabWidth?, insertSpaces?, wordWrap?, rulers?, formatOnSave? }
│                      folding  { imports? }
├── grammarFragments   [路径]
├── fileIcons          [{ icon, extensions?, fileNames? }]        extensions 与 fileNames 至少一项
├── localizations      [{ id, name, path }]
├── languageServers    [{ language | languages, command, args?, env?, platforms?,       启动程序
│                         localBin?, when?, auto?, versionArgs?, settingsSection?,
│                         initializationOptions?, settings?, rootMarkers?, install?,
│                         features?, tools?, npmPackage?, companion? }]
├── debuggers          [{ type, language | languages, command | commands, args?,         启动程序
│                         env?, port?, arguments?, commonArguments?, envFormat?, program?,
│                         interpreter?, rootMarkers?, importPathVariable?, nativePrograms?,
│                         install?, platforms?, localBin?, when? }]
├── formatters         [{ language, command, platforms?, localBin?, formatOnSave?, when? }] 启动程序
├── fixers             [{ language, command, platforms?, localBin?, when? }]                启动程序
├── snippets           [{ language, path }]
├── keybindings        [{ key, command | snippet | steps, language?, platforms?, when? }]
│                      steps    [{ command } | { snippet }]
├── commands           [{ id, title, command, args?, cwd?, env?, shell?, in, stdin?,        启动程序
│                         output?, save?, problemPattern?, runOnSave?, when?, platforms?,
│                         confirm?, requires? }]
│                      command、args、cwd、env 可以写成 { macos?, linux?, windows?, default? }
│                      output   去向的名称，或 { to, path?, language?, title? }
├── menus              [{ command, where, title?, icon?, position?, when? }]
├── buttons            [{ command, where, title, icon?, when? }]
├── pickerProviders    [{ id, title, trigger?, mode?, command, accept }]                    启动程序
│                      command  { command, args?, cwd?, env?, shell?, platforms? }
│                      accept   { command, args?, cwd?, env?, shell?, in?, stdin?, output?, save?,
│                                 problemPattern?, platforms?, confirm?, requires? }
├── settings           [{ key, title, description?, type, default?, placeholder?, multiline?,
│                         extensions?, options?, optionLabels?, min?, max?, integer?,
│                         pattern?, patternMessage?, flag?, offFlag?, discover?, page? }]
├── inputs             [{ key, title, description?, type, default?, required?, remember?,
│                         placeholder?, pattern?, patternMessage?, min?, max?, integer?,
│                         options?, optionLabels?, extensions?, flag?, offFlag?, discover? }]
│                      discover   { files?, path?, command?, browse?, auto? }
│                      discover.command   { command, args?, cwd?, env?, shell?, platforms? }
├── dialogs            [{ id, title, description?, fields?, footer?, platforms? }]
│                      fields   [键 | { key, when? } | { title, description?, label, command, when? }]
│                      footer   { left?, right? }，按钮为 { title, command?, action? }
└── pages              [{ id, title, opens?, where?, icon?, preview? }]          需要 main
```

## 条件与问题模式

```text
when             { languages?, extensions?, fileNames?, projectFiles?, gitHosts?, settings?,
                   remote?, platforms? }
                 对话框行的 when 另有 values
                 languageServers、debuggers、formatters、fixers 的 when 只接受 settings
problemPattern   内置模式或命名模式的名称，或下面的模式对象，或至多 4 项的数组
                 { regexp, file?, line?, column?, endLine?, endColumn?, severity?, message?, code? }
```

## 枚举字段的取值

| 字段 | 取值 |
| ---- | ---- |
| 命令的 `in` | `terminal` `background` |
| 命令的 `stdin` | `none` `selection` `document` |
| 命令的 `save` | `none` `file` `all` |
| 命令的 `output` | `notify` `replaceSelection` `replaceSelectionAndKeep` `insert` `replaceDocument` `newDocument` `clipboard` `open` `openFolder` `popup` |
| 菜单项的 `where` | `file` `folder` `tab` `editor` `selection` `project` `commit` `change` `branch` `tag` `stash` `repository` |
| 菜单项的 `position` | `start` `end` |
| 按钮的 `where` | `tabBar` `statusBar` `toolbar` |
| 设置的 `type` | `string` `boolean` `number` `choice` `flags` `file` `folder` `secret` |
| 输入的 `type` | `text` `number` `boolean` `choice` `flags` `file` `folder` `saveFile` `secret` |
| `discover` 的 `browse` | `file` `folder` |
| 快速打开来源的 `mode` | `load` `query` |
| 对话框底部按钮的 `action` | `apply` |
| 页面的 `where` | `tab` `sidebar` `section` `panel` `dock` `preview` |
| 片段文件的 `language` | 语言标识，或表示所有语言的 `*` |

输入的各类型在公共字段 `key`、`title`、`description`、`type`、`default`、`required`、`remember` 之外，只接受下表所列的字段。
出现所属类型不接受的字段时，该输入无效。

| 类型 | 另外接受的字段 |
| ---- | -------------- |
| `text` 与 `secret` | `placeholder` `pattern` `patternMessage` |
| `number` | `min` `max` `integer` |
| `boolean` | `flag` `offFlag` |
| `choice` | `options` `optionLabels` `discover` |
| `flags` | `options` `optionLabels` |
| `file` 与 `saveFile` | `extensions` |
| `folder` | 无 |
