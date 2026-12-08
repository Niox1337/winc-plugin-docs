---
title: "5.3 语言定义"
weight: 30
---

`languages` 中带有 `id` 字段的条目定义一种新语言。

| 字段             | 类型       | 必需 | 说明                                                             |
| ---------------- | ---------- | ---- | ---------------------------------------------------------------- |
| `id`             | 字符串     | 是   | 语言标识，只含小写字母、数字、`.`、`-` 和 `_`，不以 `.` 结尾，不能与内置语言相同 |
| `name`           | 字符串     | 是   | 状态栏与语言选择中显示的名称。指定 `grammar` 时可以省略          |
| `extensions`     | 字符串数组 | 否   | 扩展名                                                           |
| `fileNames`      | 字符串数组 | 否   | 完整文件名                                                       |
| `lineComments`   | 字符串数组 | 否   | 行注释符。第一项用于切换注释                                     |
| `blockComments`  | 数组       | 否   | 块注释的开头与结尾，每项为两个字符串组成的数组                   |
| `nestedComments` | 布尔       | 否   | 块注释是否可以嵌套                                               |
| `indentUnit`     | 字符串     | 否   | 一级缩进的文字，例如四个空格或一个制表符                         |
| `indentAfter`    | 字符串数组 | 否   | 回车时光标前最近的非空白字符属于其中之一，则多缩进一级           |
| `singleQuotes`   | 布尔       | 否   | 单引号是否界定字符串，决定是否自动配对                           |
| `backticks`      | 布尔       | 否   | 反引号是否界定字符串，决定是否自动配对                           |
| `tripleQuotes`   | 布尔       | 否   | 是否支持三引号字符串                                             |
| `surround`       | 字符串数组 | 否   | 选中文字后键入时包围选区的字符，每项一个字符                     |
| `nameChars`      | 字符串数组 | 否   | 名字中间可以出现的额外字符，每项一个字符，用于转到定义和查找用法 |
| `grammar`        | 路径       | 否   | 语法高亮规则文件，见下文「语法高亮」                             |
| `editor`         | 对象       | 否   | 该语言的编辑器默认值，见下文「编辑器默认值」                     |

## 行为

- 指定了 `grammar` 的语言按规则着色，没有指定的语言以纯文本显示。
- 依据语言工作的其他功能均适用于插件定义的语言，包括状态栏的语言显示与选择、注释切换、缩进、
  文件识别、语言服务器、格式化、修复，以及其他插件为其增加的文件类型。
- 插件不能重新定义内置语言。两个插件定义同一语言标识时按冲突处理，见[第 8 节](/docs/priority.md)。
- 插件停用或移除后，其定义的语言不再可用，使用该语言的已打开文档重新识别语言。
- 插件定义的语言只在启用了该插件的窗口中可用。
- 一次运行期间，Winc 为插件定义的语言保留合计 1 MiB 的元数据。内容相同的定义重复加载时不再占用
  容量。容量用尽后新的定义不被注册，插件页面显示提示。重新启动 Winc 后容量恢复。

## 编辑器默认值

`languages` 的任一条目，无论定义语言还是只为已有语言增加文件类型，都可以写 `editor` 对象，为该语言的
文档给出编辑器默认值。

| 字段           | 类型     | 说明                                                                       |
| -------------- | -------- | -------------------------------------------------------------------------- |
| `tabWidth`     | 整数     | 制表符的显示宽度，1 至 16                                                  |
| `insertSpaces` | 布尔     | 为 `false` 时缩进使用制表符。语言指定了缩进单位时不生效，以缩进单位为准     |
| `wordWrap`     | 布尔     | 是否自动换行                                                               |
| `rulers`       | 整数数组 | 长行参考线所在的列，至多 4 项，每项 1 至 400，须严格递增                   |
| `formatOnSave` | 布尔     | 保存时是否格式化                                                           |

- 每一项只在用户 `config.json` 没有设置对应的设置时生效。`editor.rulers` 为空数组与没有设置相同。
- 项目配置中的 `format.onSave`，以及 `.editorconfig` 中的缩进和制表符宽度，同样优先于插件默认值。
  状态栏中的选择和从文件内容检测出的缩进也优先于插件默认值。
- `formatOnSave` 遵守用户配置和项目配置中的 `format.onSaveExclude`，被排除的语言不格式化。
  格式化条目中的 `formatOnSave` 只在该条目是实际使用的格式化命令时生效，见
  [5.5 节](/docs/contributions/formatters.md)。两者都写时以这里的值为准。
- 文档的语言确定或改变时，以及插件或设置改变时查找默认值，绘制时不再计算。
- 自动换行的默认值按当前文档的语言判断。差异视图沿用用户设置。
- 用户没有设置自动换行而插件为某些语言给出了自动换行的默认值时，切换自动换行以当前生效的值为起点，
  只作用于当前文档的语言，取代插件为该语言给出的值，在本窗口中保持，不写入用户设置。其他语言仍按
  插件的默认值。在差异视图中切换，以及没有插件给出自动换行的默认值时，切换后的值写入用户设置。
- 两个插件为同一语言的同一项给出默认值时按冲突处理，见 [8.2 节](/docs/priority.md#82-插件之间的冲突)。同一插件中为同一
  语言写了多个条目时，先出现的条目中的值生效，其余报告为「本插件在 … 中多次提供 …」。
- `editor` 不是对象或取值有误时，整个条目无效。其中的未知字段被忽略并作为问题报告。
- 插件设置页面「提供」一组中的「语言的编辑器默认值」一行列出插件给出了编辑器默认值的语言，见 [7.2 节](/docs/enable-approve.md#72-插件状态)。

```jsonc
"languages": [
  { "language": "yaml", "editor": { "tabWidth": 2, "rulers": [80] } }
]
```

## 最小示例

```jsonc
{
  "id": "acme.mylang",
  "name": "MyLang",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "contributes": {
    "languages": [
      {
        "id": "mylang",
        "name": "MyLang",
        "extensions": ["my"],
        "lineComments": ["//"],
        "blockComments": [["/*", "*/"]],
        "indentUnit": "    ",
        "indentAfter": ["{"]
      }
    ]
  }
}
```

`.my` 文件以 MyLang 打开，状态栏显示 MyLang，「切换注释」插入 `//`：

![MyLang 文件](/images/g53-mylang.png)

## 语法高亮

新语言可以用 `grammar` 指定一份规则文件，`contributes.grammarFragments` 列出多份规则共用的片段文件。
两者都是插件内的路径，遵循 [2.3 节](/docs/organization.md#23-路径规则)的规则。只给已有语言增加文件类型的条目（带 `language` 字段）
不能指定 `grammar`。

```jsonc
{
  "id": "demo.brew",
  "name": "Brew",
  "version": "0.1.0",
  "winc": ">=0.2.441",
  "contributes": {
    "languages": [{ "id": "brew", "grammar": "syntax/brew.syntax" }],
    "grammarFragments": ["syntax/common.syntax"]
  }
}
```

**元数据的来源**：规则文件同时可以写名称、扩展名、注释符和编辑元数据。清单中写出的字段优先，包括
空数组和 `false`。清单没有写的字段取自规则文件，因此可以只维护规则文件。清单和规则文件都没有写名称时，
名称为语言标识。

**规则文件格式**：每行一条指令，`#` 开始注释。顶格的行是指令，缩进的行属于上一条 `mode`、
`fragment` 或 `keywords`。正则写在 `/…/` 中，正则中的斜线写成 `\/`。

```text
language brew                 # 须与清单中的 id 相同
name Brew
extensions brew
comment line "#"
comment block /* */
indent-after "{"
indent-unit "  "

keywords keyword              # 关键字表，word 规则匹配到的名字按表分类
  recipe let if else then for every repeat until run
keywords builtin
  true false none
role word before ( -> function           # 后一个 token 以 ( 开头的名字
role word after let -> variable          # 前一个 token 是 let 的名字
role word capitalized -> type            # 首字母大写且含小写字母的名字

mode code                     # 第一个模式是起始模式
  /#.*/                comment
  /\/\*/               comment push block
  /"/                  string push text
  /```sh/              tag embed bash delim "" "```"
  @numbers                    # 展开片段
  @spaces
  /[A-Za-z_][A-Za-z0-9_]*/   word

mode block kind comment       # kind 是没有规则匹配的字符的类别
  /\*\//               comment pop

mode text kind string eol-pop # 行尾退出
  /\\./                escape
  /\$\{/               interpolation push hole
  /"/                  string pop

mode hole
  /\}/                 interpolation pop
  /[A-Za-z_][A-Za-z0-9_]*/   variable
```

片段文件只含 `fragment` 定义：

```text
fragment spaces
  /[ \t]+/   skip
fragment numbers
  /[0-9]+(?:\.[0-9]+)?(?:ml|min|g)?/   number
```

以上规则对 `morning.brew` 的着色效果，其中的 shell 与 JSON 片段由 `embed` 嵌入内置语法：

![Brew 语法高亮](/images/g53-brew-highlighting.png)

**类别**：`text skip word keyword builtin type string escape number comment function decorator
property variable tag attribute heading emphasis strong link inserted deleted warning separator
interpolation`。颜色由当前主题决定，主题无需为插件语言做任何修改。

**规则的动作**（每条至多一个）：

| 动作                                | 含义                                                  |
| ----------------------------------- | ----------------------------------------------------- |
| `push 模式` / `pop` / `switch 模式` | 进入、退出、替换模式                                  |
| `open` / `close`                    | 当前模式的括号计数加一、减一，计数为零时 `close` 退出 |
| `embed 语言`                        | 嵌入另一种语言，直到定界符                            |
| `embed-info`                        | 嵌入信息字符串指明的语言（代码块的围栏）              |

**规则的选项**：

| 选项                       | 含义                                                   |
| -------------------------- | ------------------------------------------------------ |
| `delim "去除" "模板"`      | 动态定界符：匹配文字去掉两端的指定字符后代入模板的 `$` |
| `delim-run`                | 定界符取开头同一字符的连续部分（围栏）                 |
| `delim-line`               | 定界符只在独占一行时结束                               |
| `next-line`                | 进入的模式从下一行开始（here 文档）                    |
| `ahead N` / `ahead /正则/` | 之后的部分只用于判断，不属于本 token                   |
| `lead N` / `lead /正则/`   | 开头的部分按普通文本着色                               |
| `lead-space`               | 开头的空白不着色                                       |
| `else 类别`                | `word` 规则中不是关键字的名字的类别                    |
| `if-not-value`             | 前一个 token 不是值时启用（区分正则与除号）            |
| `value` / `not-value`      | 本 token 是否算作值                                    |

**模式的选项**：

| 选项          | 含义                                                                      |
| ------------- | ------------------------------------------------------------------------- |
| `kind 类别`   | 没有规则匹配的字符的类别                                                  |
| `eol-pop`     | 行尾退出                                                                  |
| `fallthrough` | 没有规则匹配时不消耗字符，退回上一层                                      |
| `base 模式`   | 本模式的规则之后再试另一个模式的规则                                      |
| `until-delim` | 延续到动态定界符。`line` 独占一行，`indent` 可缩进，`prefix` 之后可有文字 |
| `close 类别`  | 定界符的类别                                                              |

**匹配**：同一模式的规则从当前位置锚定匹配，取匹配最长的规则，等长时按定义顺序。匹配按行进行。
正则不支持环视与反向引用。

**嵌入与继承**：`embed` 和 `embed-info` 可以嵌入任一内置语言（例如 `bash`、`json`、`javascript`），
也可以嵌入同一窗口中任一插件定义的语言。`extends <id>` 继承同一窗口中另一份插件规则，同名模式中本语言
的规则排在父语言之前，片段可以覆盖。共用片段在同一窗口的所有插件之间共享。内置语言不能被继承。

**加载与着色**：

- 规则文件随清单在后台读取。打开文件时只解析规则，首次需要着色时在后台编译，完成前按纯文本显示，
  完成后自动重新着色。
- 开发插件的规则文件保存后，已打开的文档按新规则重新着色。插件停用或移除后，其语言的文档改为
  纯文本或重新识别语言。
- 着色不启动任何程序，不需要权限。
- 规则只在启用了该插件的窗口中生效。

**容量**：以下上限按窗口计算，由该窗口启用的全部插件共用。

- 每个规则文件或片段文件最多 64 KiB。
- 每个窗口最多 64 种带规则的语言和 64 个共用片段文件。
- 展开后每种语言最多 128 个模式、512 条规则。
- 模式最多嵌套 16 层，嵌入最多 8 层，动态定界符最多 128 字节。

**错误**：规则文件不存在、无法解析、`language` 与清单 `id` 不同、继承的语言不存在或形成循环、
超出容量，都在插件页面显示为「语法高亮：<文件>:<行>: <原因>」。编译时发现的错误同样显示在插件页面。
出错的语言仍可使用，以纯文本显示。
