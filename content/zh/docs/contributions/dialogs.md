---
title: "对话框"
weight: 160
---

`dialogs` 的每个条目声明一个居中的模态对话框。对话框集中显示插件的部分设置和运行时输入，并提供运行
命令的按钮，用户可以在一处调整插件的值，再一键运行命令。按钮、菜单、快捷键和命令面板都可以打开它。
对话框完全由 Winc 绘制，插件只决定显示哪些行和哪些按钮。每个插件最多 16 个对话框。

| 字段          | 类型       | 必需 | 说明                                                       |
| ------------- | ---------- | ---- | ---------------------------------------------------------- |
| `id`          | 字符串     | 是   | 插件内的对话框标识，规则同命令标识                         |
| `title`       | 字符串     | 是   | 对话框标题，也是命令面板中的标题                           |
| `description` | 字符串     | 否   | 显示在标题下方的一行说明                                   |
| `fields`      | 数组       | 否   | 按显示顺序排列的行，见[字段行](#字段行)，最多 32 行 |
| `footer`      | 对象       | 否   | 底部按钮，见[底部按钮](#底部按钮) |
| `platforms`   | 字符串数组 | 否   | 适用的系统，见[系统与按系统取值](/docs/manifest/platforms.md) |

## 字段行

`fields` 的每一项是以下两种之一。

- 字符串，即本插件 `settings` 或 `inputs` 中的一个标识。设置标识与输入标识互不相同，因此每个标识只对应
  其中一项。同一标识不能出现两次。需要显示条件时写成对象 `{ "key": "<标识>", "when": { ... } }`，
  对象中不能有其他字段。
- 按钮行对象。与其他行一样，左侧为标题和说明，右侧在控件的位置显示一个按钮，字段如下。

| 字段          | 类型   | 必需 | 说明                         |
| ------------- | ------ | ---- | ---------------------------- |
| `title`       | 字符串 | 是   | 左侧的标题                   |
| `description` | 字符串 | 否   | 标题下方的说明               |
| `label`       | 字符串 | 是   | 按钮上的文字                 |
| `command`     | 字符串 | 是   | 点击时运行的命令，见[命令目标](#命令目标) |
| `when`        | 对象   | 否   | 显示这一行的条件，见[行的显示条件](#行的显示条件) |

## 行的显示条件

写了 `when` 的行只在条件满足时显示。`when` 的字段见[条件](/docs/manifest/when.md)，另外可以使用 `values`。

| 字段     | 类型 | 满足条件                                                                             |
| -------- | ---- | ------------------------------------------------------------------------------------ |
| `values` | 对象 | 键为同一对话框中出现的设置或输入的标识，值为一个值或一组值。该行当前显示的值等于其中之一 |

- `values` 按对话框中正在编辑的值判断，修改控件后立即更新，不必先应用。其余字段在对话框打开时和应用
  设置后求值。
- 隐藏的行保留其值。Tab 跳过隐藏的行，隐藏的行不校验，也不影响「应用」和运行命令的按钮。所有行都隐藏
  时仍显示底部按钮。焦点所在的行被隐藏时，焦点移到其后的第一个控件。
- `values` 引用不在本对话框中的标识、机密设置或机密输入、`flags` 类型的设置或输入，或者值不是该设置或输入
  可以取到的值（类型不符、不在 `options` 中或超出范围）时，对话框无效。

```jsonc
"fields": [
  "mode",
  { "key": "remoteHost", "when": { "values": { "mode": "remote" } } }
]
```

## 底部按钮

底部左端始终是 Winc 提供的「关闭」按钮。插件不能移除、改名或替换它。「关闭」放弃修改并关闭对话框，
按 Esc 或点击对话框外部与之相同。

`footer` 为 `{ "left": <按钮>, "right": [<按钮>, ...] }`，两项都可省略。插件的按钮是以下两种之一。

- `{ "title": 字符串, "command": 字符串 }` 是运行命令的按钮，见[应用与运行](#应用与运行)。
- `{ "action": "apply", "title": 字符串 }` 是 Winc 提供的「应用」按钮，`title` 可省略，默认为「应用」。

底部按钮的规则如下。

- `left` 最多一个按钮，紧跟在「关闭」之后。
- `right` 是靠右依次排列的按钮列表，最多 6 个。省略 `right` 等同于 `[{ "action": "apply" }]`，可以写
  `[]` 表示右侧没有按钮。省略 `footer` 时左侧为「关闭」，右侧为「应用」。
- `right` 中的最后一个按钮是主按钮，焦点不在其他按钮上时按回车触发它。`right` 为空时没有主按钮。
- 整个底部最多一个 `apply`。`action` 为其他值、同时写了 `action` 和 `command`、两者都没写，或 `left`
  写成数组或 `null` 时，对话框无效。

## 命令目标

按钮行和底部按钮的 `command` 只能运行命令，可以写本插件的命令标识、插件命令的完整标识，或内置命令标识，
写法见[命令目标](/docs/manifest/targets.md)。不能使用 `snippet:`、`dialog:`、`page:`、`main:` 和 `picker:` 目标，也不能含有
`${input:...}`。命令不存在时，该对话框
不可用，插件页面中报告该按钮的命令既不是内置命令，也不是已启用插件的命令，问题以 `dialogs[<序号>]` 开头。

`fields` 和 `footer` 都没有可用内容的对话框无效，即 `fields` 为空且没有任何运行命令的按钮。标识有误或
重复、`title` 为空、字段标识未知或重复、按钮行缺少 `label` 或 `command` 的条目无效，被丢弃并报告。超出
上限的条目同样被报告。未知字段被忽略并作为问题报告，条目照常加载。

## 打开

- 在快捷键、菜单和按钮的 `command` 中写 `dialog:<插件标识>.<对话框标识>`，打开该对话框。引用的对话框
  不存在时，条目按命令不存在处理。
- 命令面板中每个对话框有一项「<插件名称>：<对话框标题>」，与命令一样可以从该行右侧的按钮直接修改它的快捷键，见
  [快捷键](/docs/contributions/keybindings.md#用户改键)。
- 已停用插件的对话框不能打开。打开对话框不运行程序，也不需要权限。

## 显示

对话框从上到下依次显示以下内容。

1. 标题、插件名称和 `description`。
2. 「全局设置」，副标题为「对所有项目生效。」，按 `fields` 中的顺序列出其中的设置项。没有设置项时
   不显示。
3. 「此项目」，副标题为当前项目名称，未打开项目时为「项目外的文件」，按 `fields` 中的顺序列出其中的
   运行时输入。没有输入时不显示。两个分组分开绘制，与插件设置页面相同。
4. 底部按钮。左端为「关闭」，其后为 `left`，右侧为 `right`，最后一个为主按钮。

按钮行不属于任何一种范围，显示在 `fields` 中位于它之前最近的标识所在的分组中。排在所有标识之前的
按钮行显示在两个分组上方。

- 设置项显示 `config.json` 中 `plugins.settings` 的当前值，没有时显示设置的默认值。设置项的控件与插件
  设置页面相同，布尔设置显示为开关，`flags` 设置显示为一组复选框。
- 输入显示当前项目记住的值，没有时显示默认值，`${setting:...}` 默认值跟随全局设置，见[运行时输入](/docs/contributions/inputs.md)。
- 校验规则与运行时输入对话框相同。存在无效值时「应用」和运行命令的按钮不可用。
- Tab 与 Shift+Tab 在控件和按钮之间移动，按钮行也在其中。焦点在按钮上时，回车或空格触发该按钮。
- 行数较多时字段区可以滚动。

## 应用与运行

- 「应用」校验全部值，全部有效时保存并保持对话框打开。
  - 设置写入 `plugins.settings`，与插件设置页面相同。等于默认值的设置从中删除。
  - 输入按[运行时输入](/docs/contributions/inputs.md)的规则记入当前项目，只记下与默认值不同的值，该项目已记住的其他
    输入保持不变。
  - 未打开项目时输入不保存，只用于从该对话框运行的命令。
- 运行命令的按钮（按钮行或底部按钮）校验全部值，全部有效时先按上述规则应用，再关闭对话框，然后
  运行命令。
  - 插件命令按通常的方式运行，权限和批准规则不变。命令还引用了对话框之外的输入时，仍可能显示运行时
    输入对话框。未能保存的输入值在这一次运行中生效，只用于同一插件的命令。
  - 内置命令与菜单项相同。
  - 命令当前不可用时，按钮显示为不可用。
- 「关闭」、Esc 和点击外部放弃修改。

插件被停用或移除，或对话框已不存在时，对话框关闭。对话框的声明发生变化时，对话框按新的声明重建，
未应用的修改不保留。

## 最小示例

```jsonc
{
  "id": "acme.studio",
  "name": "Build Studio",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "permissions": [{ "kind": "process", "command": "clang++" }],
  "contributes": {
    "settings": [
      { "key": "compiler", "title": "Compiler", "description": "Executable name", "type": "string", "default": "clang++" },
      { "key": "jobs", "title": "Parallel jobs", "type": "number", "default": 8 },
      { "key": "ccache", "title": "Use ccache", "type": "boolean", "default": true },
      { "key": "profile", "title": "Profile", "type": "choice", "options": ["Debug", "Release", "RelWithDebInfo"], "default": "RelWithDebInfo" }
    ],
    "inputs": [
      { "key": "target", "title": "Target name", "type": "text", "default": "demo" },
      { "key": "level", "title": "Opt level", "type": "number", "default": 2, "min": 0, "max": 3 },
      { "key": "strip", "title": "Strip symbols", "type": "boolean", "default": false }
    ],
    "commands": [
      { "id": "check", "title": "Studio: Check", "command": "clang++", "args": ["--version"], "in": "terminal" },
      { "id": "clean", "title": "Studio: Clean", "command": "clang++", "args": ["--clean"], "in": "terminal" },
      { "id": "test", "title": "Studio: Test", "command": "clang++", "args": ["--test", "${input:target}"], "in": "terminal" },
      { "id": "build", "title": "Studio: Build", "command": "clang++", "args": ["-O${input:level}", "-o", "${input:target}"], "in": "terminal" }
    ],
    "dialogs": [
      {
        "id": "studio",
        "title": "Build Configuration",
        "description": "Manage global toolchain settings and project build options",
        "fields": [
          "compiler",
          "jobs",
          "ccache",
          "profile",
          { "title": "Toolchain check", "description": "Verify compiler availability", "label": "Check", "command": "acme.studio.check" },
          "target",
          "level",
          "strip"
        ],
        "footer": {
          "left": { "title": "Clean", "command": "acme.studio.clean" },
          "right": [
            { "action": "apply" },
            { "title": "Test", "command": "acme.studio.test" },
            { "title": "Build", "command": "acme.studio.build" }
          ]
        }
      }
    ],
    "buttons": [
      { "command": "dialog:acme.studio.studio", "where": "statusBar", "title": "Build Configuration" }
    ]
  }
}
```

点击状态栏上的按钮打开对话框。「Toolchain check」位于设置项之后，显示在「全局设置」分组中。点击
「Build」先保存修改，再关闭对话框并运行 `Studio: Build`。

![插件对话框](/images/g514-dialog.png)
