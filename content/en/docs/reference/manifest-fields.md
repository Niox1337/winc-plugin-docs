---
title: "Manifest Field Reference"
weight: 10
---

This page lists the fields each object in `plugin.json` accepts. A field marked with `?` can be omitted. The
meaning of a field and the rules for its values are on the page where the field belongs. While editing, you can
also rely on completion and checking from the schema, see
[Validation and Editor Support](/docs/manifest/validation.md#schema).

## Top level

| Field | Type | Required | Description |
| ---- | ---- | ---- | ---- |
| `$schema` | string | No | The address of the schema, used only by editors and ignored when read |
| `manifestVersion` | number | No | The version of the manifest format, only `1` |
| `type` | string | No | The type of the plugin, only `"declarative"` |
| `license` | string | No | The license of the plugin |
| `id` | string | Yes | The plugin identifier, see [Basic Fields](/docs/manifest/fields.md) |
| `name` | string | Yes | The display name |
| `version` | string | Yes | A three-part semantic version |
| `winc` | string | Yes | The range of Winc versions required |
| `description` | string | No | A one-line description |
| `categories` | array | No | The categories in the plugin list, see [Basic Fields](/docs/manifest/fields.md#categories) |
| `platforms` | array | No | The supported platforms, see [Platforms and Per-Platform Values](/docs/manifest/platforms.md) |
| `permissions` | array | No | See [Permissions](/docs/manifest/permissions.md) |
| `requires` | array | No | See [Required Programs](/docs/manifest/requires.md) |
| `problemPatterns` | object | No | A map from names to problem patterns, see [Problem Patterns](/docs/contributions/problem-patterns.md) |
| `main` | object | No | The process of a code plugin, see [Code Plugin Manifest](/docs/code-plugins/manifest.md) |
| `contributes` | object | No | The contributions, see below |

```text
permissions   "process" | "file" | "edit" | "keys" | "commands" | "projects" | { kind, command?, args?, scope? }
              kind     "process" | "file" | "edit"
              scope    "workspace" | "all", used only for file permissions
requires      [{ program, fallback?, message?, url?, install? }]
platforms     ["macos" | "linux" | "windows"]
categories    ["languages" | "localizations" | "themes" | "snippets" | "formatters" | "debuggers"
               | "source-control" | "viewers" | "databases" | "ai" | "tools"]
main          { command, platforms?, documents?, documentPatterns?, completion?, formatting?, worktrees?, messages?, binaries? }
              completion   { languages?, triggerCharacters?, transform? }
              formatting   { languages }
              binaries     { "<platform>-<architecture>": { url, sha256, size } }
                           keys are macos-arm64 macos-x64 linux-arm64 linux-x64 windows-arm64 windows-x64
```

## contributes

| Field | Page |
| ---- | ---- |
| `themes` | [Themes](/docs/contributions/themes.md) |
| `languages` | [File Types](/docs/contributions/file-types.md) and [Language Definitions](/docs/contributions/language-definitions.md) |
| `grammarFragments` | [Language Definitions](/docs/contributions/language-definitions.md) |
| `fileIcons` | [File Icons](/docs/contributions/file-icons.md) |
| `localizations` | [Interface Languages](/docs/contributions/interface-languages.md) |
| `languageServers` | [Language Servers](/docs/contributions/language-servers.md) |
| `debuggers` | [Debug Adapters](/docs/contributions/debuggers.md) |
| `formatters` and `fixers` | [Formatters and Fixers](/docs/contributions/formatters.md) |
| `snippets` | [Snippets](/docs/contributions/snippets.md) |
| `keybindings` | [Keybindings](/docs/contributions/keybindings.md) |
| `commands` | [Commands](/docs/contributions/commands.md) |
| `menus` | [Menus](/docs/contributions/menus.md) |
| `buttons` | [Buttons](/docs/contributions/buttons.md) |
| `pickerProviders` | [Quick Open Sources](/docs/contributions/quick-open.md) |
| `settings` | [Settings](/docs/contributions/settings.md) |
| `inputs` | [Runtime Inputs](/docs/contributions/inputs.md) |
| `dialogs` | [Dialogs](/docs/contributions/dialogs.md) |
| `pages` | [Pages](/docs/code-plugins/pages.md), used only for code plugins |

```text
contributes
├── themes             [path]
├── languages          [{ language, extensions?, fileNames?, editor?, folding? }]          file types
│                      [{ id, name, extensions?, fileNames?, editor?, grammar?, extends?,   language definitions
│                         lineComments?, blockComments?, nestedComments?, indentUnit?,
│                         indentAfter?, singleQuotes?, backticks?, tripleQuotes?,
│                         surround?, nameChars?, folding? }]
│                      editor   { tabWidth?, insertSpaces?, wordWrap?, rulers?, formatOnSave? }
│                      folding  { imports? }
├── grammarFragments   [path]
├── fileIcons          [{ icon, extensions?, fileNames? }]        at least one of extensions and fileNames
├── localizations      [{ id, name, path }]
├── languageServers    [{ language | languages, command, args?, env?, platforms?,       starts programs
│                         localBin?, when?, auto?, versionArgs?, settingsSection?,
│                         initializationOptions?, settings?, rootMarkers?, install?,
│                         features?, tools?, npmPackage?, companion? }]
├── debuggers          [{ type, language | languages, command | commands, args?,         starts programs
│                         env?, port?, arguments?, commonArguments?, envFormat?, program?,
│                         interpreter?, rootMarkers?, importPathVariable?, nativePrograms?,
│                         install?, platforms?, localBin?, when? }]
├── formatters         [{ language, command, platforms?, localBin?, formatOnSave?, when? }] starts programs
├── fixers             [{ language, command, platforms?, localBin?, when? }]                starts programs
├── snippets           [{ language, path }]
├── keybindings        [{ key, command | snippet | steps, language?, platforms?, when? }]
│                      steps    [{ command } | { snippet }]
├── commands           [{ id, title, command, args?, cwd?, env?, shell?, in, stdin?,        starts programs
│                         output?, save?, problemPattern?, runOnSave?, when?, platforms?,
│                         confirm?, requires? }]
│                      command, args, cwd and env can be written as { macos?, linux?, windows?, default? }
│                      output   the name of a destination, or { to, path?, language?, title? }
├── menus              [{ command, where, title?, icon?, position?, when? }]
├── buttons            [{ command, where, title, icon?, when? }]
├── pickerProviders    [{ id, title, trigger?, mode?, command, accept }]                    starts programs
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
│                      fields   [key | { key, when? } | { title, description?, label, command, when? }]
│                      footer   { left?, right? }, where a button is { title, command?, action? }
└── pages              [{ id, title, opens?, where?, icon?, preview? }]          requires main
```

## Conditions and problem patterns

```text
when             { languages?, extensions?, fileNames?, projectFiles?, gitHosts?, settings?,
                   remote?, platforms? }
                 the when of a dialog row also has values
                 the when of languageServers, debuggers, formatters and fixers accepts only settings
problemPattern   the name of a built-in or named pattern, or a pattern object below, or an array of at most 4 items
                 { regexp, file?, line?, column?, endLine?, endColumn?, severity?, message?, code? }
```

## Values of enumerated fields

| Field | Values |
| ---- | ---- |
| `in` of a command | `terminal` `background` |
| `stdin` of a command | `none` `selection` `document` |
| `save` of a command | `none` `file` `all` |
| `output` of a command | `notify` `replaceSelection` `replaceSelectionAndKeep` `insert` `replaceDocument` `newDocument` `clipboard` `open` `openFolder` `popup` |
| `where` of a menu item | `file` `folder` `tab` `editor` `selection` `project` `commit` `change` `branch` `tag` `stash` `repository` |
| `position` of a menu item | `start` `end` |
| `where` of a button | `tabBar` `statusBar` `toolbar` |
| `type` of a setting | `string` `boolean` `number` `choice` `flags` `file` `folder` `secret` |
| `type` of an input | `text` `number` `boolean` `choice` `flags` `file` `folder` `saveFile` `secret` |
| `browse` of `discover` | `file` `folder` |
| `mode` of a Quick Open source | `load` `query` |
| `action` of a dialog footer button | `apply` |
| `where` of a page | `tab` `sidebar` `section` `panel` `dock` `preview` |
| `language` of a snippet file | A language identifier, or `*` for all languages |

Besides the common fields `key`, `title`, `description`, `type`, `default`, `required` and `remember`, each type
of input accepts only the fields listed in the following table. An input that has a field its type does not
accept is invalid.

| Type | Additional accepted fields |
| ---- | -------------- |
| `text` and `secret` | `placeholder` `pattern` `patternMessage` |
| `number` | `min` `max` `integer` |
| `boolean` | `flag` `offFlag` |
| `choice` | `options` `optionLabels` `discover` |
| `flags` | `options` `optionLabels` |
| `file` and `saveFile` | `extensions` |
| `folder` | None |
