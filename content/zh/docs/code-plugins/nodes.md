---
title: "页面节点"
weight: 110
---

页面的内容是一棵节点树。插件进程用 `winc/render` 的 `nodes` 数组整体设置内容，用 `winc/update` 的 `node`
替换其中的一个节点。两条通知的参数和渲染流程见[渲染与局部更新](/docs/code-plugins/rendering.md)，事件的送达见
[页面事件与焦点](/docs/code-plugins/events.md)，本章只讲节点本身。

本章分为三页。

- 本页讲节点树的通用规则，包括类型一览、标识 `id`、字段的读取方式、单位和颜色、图标、各项上限、事件，
  以及布局节点 `box`、`tabs`、`tree`、`separator`、`documentView` 和 `canvas`。
- [内容节点](/docs/code-plugins/nodes-content.md)讲显示内容的节点，包括文字、代码、链接、列表、进度条、
  Markdown、公式、表格、图片、矢量图和动画。
- [控件节点](/docs/code-plugins/nodes-controls.md)讲可以交互的节点，包括按钮、输入框、复选框、选择框、滑块和播放控件，
  并给出组合示例。

## 节点树

每个节点是一个 JSON 对象，必需的字段只有 `type`，其余字段随类型而定。容器节点 `box` 和 `tabs` 用
`children` 数组放子节点，其他节点没有子节点。

```json
{
  "page": "main",
  "nodes": [
    {"type": "heading", "text": "导出"},
    {"type": "box", "id": "form", "children": [
      {"type": "input", "id": "name", "label": "名称", "value": "report"},
      {"type": "button", "id": "go", "text": "导出", "primary": true}
    ]}
  ]
}
```

节点自上而下排成一列，页面是一个正文列，默认最宽 720 逻辑像素，见下文的[页面宽度](#页面宽度)。

### 节点类型

`winc/initialize` 的应答在 `capabilities.nodes` 中列出 Winc 接受的全部类型，在 `capabilities.nodeProperties`
中按类型列出每个类型接受的字段名。`type` 为下表以外的值时，节点被丢弃。

| `type`         | 作用                                   | 必须有 `id` | 发出的事件                           |
| -------------- | -------------------------------------- | ----------- | ------------------------------------ |
| `documentView` | 由插件按视口提供图像的文档视图         | 是          | `winc/click`（文档内链接）           |
| `canvas`       | 由插件绘制并接收输入的图片             | 是          | 无，输入随 `winc/canvasFrame` 到达   |
| `heading`      | 标题                                   | 否          | 无                                   |
| `text`         | 段落，可带样式、等宽或色调             | 否          | `winc/click`（文字段中的标识链接）   |
| `separator`    | 分隔线                                 | 否          | 无                                   |
| `button`       | 按钮                                   | 是          | `winc/click`                         |
| `code`         | 代码块，或可编辑的代码框               | 可编辑时是  | `winc/input`、`winc/submit`（可编辑）|
| `link`         | 链接                                   | 无 `url` 时是 | `winc/click`（无 `url` 时）        |
| `list`         | 无序或有序列表                         | 否          | 无                                   |
| `progress`     | 进度条                                 | 否          | 无                                   |
| `input`        | 输入框                                 | 是          | `winc/input`、`winc/submit`          |
| `checkbox`     | 复选框或切换按钮                       | 是          | `winc/change`                        |
| `select`       | 选择框                                 | 是          | `winc/change`                        |
| `slider`       | 滑块                                   | 是          | `winc/change`                        |
| `play`         | 按固定间隔递增数值的播放控件           | 是          | `winc/change`                        |
| `markdown`     | Markdown 文字                          | 否          | `winc/click`（链接）、`winc/activate`|
| `math`         | LaTeX 公式                             | 否          | 无                                   |
| `table`        | 表格                                   | 否          | 无                                   |
| `image`        | 位图或 SVG 图片                        | 否          | `winc/click`（热点）                 |
| `svg`          | 矢量图                                 | 否          | `winc/click`（热点）                 |
| `animation`    | 逐帧播放的图片或矢量图                 | 否          | 无                                   |
| `box`          | 把子节点排成一列或一行的容器           | 否          | `winc/activate`、`winc/click`、`winc/drop` |
| `tabs`         | 标签组或折叠面板                       | 否          | `winc/change`                        |
| `tree`         | 文件树样式的嵌套列表                   | 是          | `winc/click`、`winc/change`          |

「必须有 `id`」指缺少有效且唯一的 `id` 时节点被丢弃。其他节点的 `id` 可以省略，但没有 `id` 就不能用
`winc/update` 替换它，`box` 的滚动位置保持、`activate`、`click` 和 `drop` 也依赖 `id`。

### 事件字段

节点上的用户操作通过下表的通知送回插件。通知的完整参数、合并和送达顺序见[页面事件与焦点](/docs/code-plugins/events.md)，
这里只列出识别节点的字段。所有事件都带 `page`，页面有标签编号时还带 `tab`，文件页面的编辑类事件还可能带
`version`。

| 通知            | 来自                                         | 识别节点的字段                      | 其他字段                       |
| --------------- | -------------------------------------------- | ----------------------------------- | ------------------------------ |
| `winc/click`    | 按钮、无 `url` 的链接、指向标识的文字段链接、带 `id` 的热点、`click` 为 `true` 的 `box` | `id`               |                                |
| `winc/click`    | `markdown` 中不能直接打开的链接              | `url`（没有 `id`）                  |                                |
| `winc/click`    | `tree` 的一行                                | `id`                                | `item` 表示该项的 `id`         |
| `winc/input`    | `input`、可编辑的 `code`                     | `id`                                | `value` 表示当前全文，每帧最多一条 |
| `winc/submit`   | `input`、可编辑的 `code`                     | `id`                                | `value` 表示当前全文              |
| `winc/change`   | `checkbox`、`select`、`slider`、`play`、`tree`、有 `id` 的 `tabs` | `id`          | `property` 和 `value`，`tree` 的展开还有 `item` |
| `winc/activate` | 带 `id` 且 `activate` 为 `true` 的 `box` 和 `markdown` | `id`                   |                                |
| `winc/key`      | 声明了 `keys` 的 `input`                     | `id`                                | `key` 表示声明的按键名            |
| `winc/paste`    | `images` 为 `true` 的 `input`                | `id`                                | `mime` 和 `data` 表示图片类型和 base64 内容 |
| `winc/drop`     | `images` 为 `true` 的 `input`，`drop` 为 `true` 的 `box` | `id`                  | `paths` 表示放下的文件的绝对路径  |

`winc/change` 的 `property` 与 `value` 对应如下，字段名也在 `capabilities.changeProperties` 中列出。

| 节点       | `property`  | `value` 的类型                                   |
| ---------- | ----------- | ------------------------------------------------ |
| `checkbox` | `value`     | 布尔值                                           |
| `select`   | `value`     | 选项序号（从 0 起）或 `null`，`multi` 为序号数组 |
| `slider`   | `value`     | 数字，范围滑块为 `[下限, 上限]`                  |
| `play`     | `value`     | 数字                                             |
| `play`     | `playing`   | 布尔值                                           |
| `play`     | `repeat`    | 布尔值                                           |
| `tabs`     | `selected`  | 打开的子节点序号，没有打开的折叠面板为 `null`    |
| `tree`     | `selected`  | 选中项的 `id`，没有选中时为 `null`               |
| `tree`     | `expanded`  | 布尔值，对应 `item` 给出的项                     |

用户在页面上的改动先留在本页，直到插件再次渲染这个控件，因此插件不必为了显示用户的选择而重新渲染。
`tabs` 只有带 `id` 时才发出 `winc/change`。

## 通用规则

### 字段的读取

- `type` 必须是字符串且是上表中的类型，否则节点无效。
- 不认识的字段被忽略，不报错。因此插件需要用到较新的字段时，应先在 `capabilities.nodeProperties` 中确认当前
  Winc 接受它。较旧的 Winc 会忽略不认识的字段，页面照常显示但没有该字段的效果。
- 布尔字段只有字面值 `true` 才算真，`false`、缺失和其他类型的值都算假。个别默认为真的字段单独注明，如
  `slider` 的 `readout` 和 `play` 的 `showRepeat`。
- 可选字段的类型不对时，大多数按缺失处理。个别字段的值不合法会使整个节点无效，各节点的说明中写明。
- 无效的节点连同它的全部子节点被丢弃，并计入被丢弃的节点数，见下文的[上限](#上限)。同级的其他节点不受影响。
- 节点的字段名一律是驼峰式，例如 `maxHeight`、`showRepeat`。

### 节点标识 id

`id` 是字符串，用于识别事件来自哪个节点、用 `winc/update` 替换节点、`winc/setInput` 改写输入框，以及 Winc
在更新时保持滚动位置和焦点。

| 规则             | 内容                                                                                       |
| ---------------- | ------------------------------------------------------------------------------------------ |
| 长度             | 1 到 128 个字符（按字符计，不是字节）                                                      |
| 字符             | 不限字符集，只是不能以 U+0000 开头。建议使用 ASCII，并按用途加前缀，如 `msg:12`            |
| 保留后缀         | `checkbox`、`select`、`slider`、`play`、`input` 和可编辑 `code` 的 `id` 不能以 U+0001 加 `hi` 结尾，否则节点无效 |
| 唯一性           | 在一次 `winc/render` 的整棵树中唯一。标签页中没有显示的子节点也算                          |
| 类型不对         | 在渲染中，`id` 不是字符串或不合法时按没有 `id` 处理。在 `winc/update` 的替换节点中会使替换被拒绝 |

需要 `id` 的节点是 `button`、无 `url` 的 `link`、`checkbox`、`select`、`slider`、`play`、`input`、可编辑的
`code`、`tree`、`documentView` 和 `canvas`。它们缺少合法的 `id`，或者 `id` 与前面的节点重复时，被丢弃。

不需要 `id` 的节点重复使用已有的 `id` 时，节点保留，但去掉 `id`。也就是说，先出现的节点拥有这个 `id`。

`tree` 中各项的 `id` 与节点标识无关，另有规则，见 [tree](#tree)。

热点的 `id` 和文字段链接的 `id` 是事件标识，不是节点标识，不参与唯一性检查，也不需要与节点 `id` 区别开。
但它们同样须是 1 到 128 个字符的合法字符串，且不以 U+0000 开头。

`winc/update` 的替换节点继承目标的 `id`，替换节点省略 `id`，或者它的 `id` 与替换范围之外的节点冲突时，用目标
的 `id`。

### 文字

下表的字符数按字符计。超出上限时，渲染中截取到上限，`winc/update` 中整个替换被拒绝，因为更新不允许截断内容。

| 内容                                                        | 上限（字符） |
| ----------------------------------------------------------- | ------------ |
| `heading`、`button`、`link`、`progress` 的 `text`            | 2000         |
| `list` 的每一项、`tabs` 的每个标题                           | 2000         |
| `label`、`placeholder`、`select` 的每个选项、`alt`           | 2000         |
| `tree` 各项的 `text`、`detail` 和 `file`                     | 2000         |
| `tooltip`（节点、热点和 `tree` 的项）                        | 500          |
| 表格的每个单元格和 `caption`                                 | 2000         |
| `text` 的 `text` 或全部 `spans` 的文字合计                   | 100000       |
| `input` 的 `value`                                           | 10000        |
| 可编辑 `code` 的 `text`                                      | 100000       |
| 只读 `code` 的 `text`                                        | 2000         |
| `code` 的 `language`                                         | 32           |
| 动画每一帧的标签                                             | 200          |
| `math` 的 `latex`                                            | 10000        |
| `markdown` 的 `source`                                       | 262144 字节  |

控制字符的处理如下。

- `label`、`placeholder`、选项、标题、`alt`、帧标签以及 `tree` 各项的 `text` 和 `detail` 中的控制字符换成空格，单行显示。
- `tooltip`、文字段的文字和表格单元格保留换行。`\r\n` 和单独的 `\r` 都按 `\n` 处理，其他控制字符换成空格。
- 输入框的 `value` 保留制表符。单行输入框中的换行换成空格，多行输入框保留换行。

一个页面中全部节点的文字合计最多 1000000 个字符，包含输入框和可编辑代码框的当前内容，见下文的[上限](#上限)。

### 悬停提示 tooltip

`button`、`input`、`code`（可编辑时）、`checkbox`、`select`、`slider`、`play`、图片的热点和 `tree` 的项可以带 `tooltip`。
指针悬停时显示，最多 500 个字符，可以含换行。去掉首尾空白后为空的提示等于没有提示。

没有 `title` 字段。`tabs` 的 `titles` 是各子节点的标题，页面标签的标题用 `winc/setTitle` 设置，见
[渲染与局部更新](/docs/code-plugins/rendering.md)。

### 无障碍名称

节点没有专门的无障碍字段。只显示图标的紧凑按钮用 `tooltip` 作为无障碍名称，没有 `tooltip` 时用 `text`。
图片和矢量图的 `alt` 是图片无法显示时的替代文字。

### 单位

| 量                         | 单位                                        |
| -------------------------- | ------------------------------------------- |
| 间距 `gap`、`maxHeight`、图片和动画的 `width`、`height`、热点坐标、文档视图和画布的 `height` | 逻辑像素（随系统缩放换算为物理像素） |
| `play` 的 `interval`、动画的 `durations` | 毫秒                          |
| `progress` 的 `value`      | 0 到 1 的小数                               |
| `slider`、`play` 的 `min`、`max`、`step`、`value` | 由插件自定的数值，没有单位   |

数值字段收到 JSON 数字之外的值时按缺失处理，个别字段会使节点无效，见各节点的说明。

### 颜色

节点中只有文字段的 `fg` 和 `bg`，以及 `tone` 的色调可以指定颜色，其他颜色都取自当前主题。

| 写法               | 含义                                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `#rrggbb`          | 六位十六进制 RGB，不区分大小写。不接受三位简写、透明度和颜色名                               |
| `ansi:<名称>`      | 终端的 16 色之一，按当前主题的终端配色绘制，并像终端文字一样调整到可读                       |
| `info`、`success`、`warning`、`error` | 用于 `tone`，色调由主题决定                                 |

`ansi:` 后的名称区分大小写，取值为 `black`、`red`、`green`、`yellow`、`blue`、`magenta`、`cyan`、`white`，
以及它们加 `bright` 前缀的写法，如 `brightBlack`、`brightBlue`、`brightWhite`。无法识别的颜色按没有指定处理，
文字用正文色。

SVG 图片内部的颜色按 SVG 自己的写法。其中的 `currentColor` 取页面的正文颜色，所以随主题变化。

### 色调 tone

`tone` 的取值是 `info`、`success`、`warning`、`error`，其他值按缺失处理。`text` 节点带 `tone` 时文字落在带
色调的圆角底色上，`progress` 节点带 `tone` 时进度条用这个色调，没有时用强调色。

## 图标

`button` 的 `icon`、紧凑 `select` 的 `icon` 和 `tree` 各项的 `icon` 接受同一种值，与声明式插件按钮的 `icon` 规则一致，见
[按钮](/docs/contributions/buttons.md)。值是字符串，最长 1024 字节，有两种写法。

### 内置图标

写作 `winc:<名称>`，使用 Winc 自己按钮所用的同一套线形图标，随主题变化。名称不在下表中时图标无效。
`capabilities.builtinIcons` 列出当前 Winc 支持的名称，不含 `winc:` 前缀。

| 用途       | 名称 |
| ---------- | ---- |
| 运行与调试 | `winc:run`、`winc:launch`、`winc:stop`、`winc:pause`、`winc:restart`、`winc:refresh`、`winc:sync`、`winc:debug` |
| 构建与测试 | `winc:test`、`winc:check`、`winc:task`、`winc:checklist`、`winc:build`、`winc:hammer`、`winc:settings`、`winc:configure`、`winc:package`、`winc:deploy` |
| 终端与脚本 | `winc:terminal`、`winc:script` |
| 传送       | `winc:export`、`winc:upload`、`winc:download`、`winc:send`、`winc:share` |
| 编辑       | `winc:format`、`winc:lint`、`winc:diff`、`winc:search`、`winc:filter`、`winc:clean`、`winc:delete`、`winc:copy`、`winc:save`、`winc:list`、`winc:generate`、`winc:print`、`winc:add` |
| 状态       | `winc:history`、`winc:clock`、`winc:info`、`winc:warning`、`winc:error`、`winc:help` |
| 文件       | `winc:code`、`winc:file`、`winc:file-code`、`winc:document`、`winc:folder`、`winc:open`、`winc:preview`、`winc:markdown`、`winc:archive` |
| 服务       | `winc:server`、`winc:cloud`、`winc:globe`、`winc:database`、`winc:container`、`winc:cpu`、`winc:layers` |
| 版本控制   | `winc:git-branch`、`winc:git-commit`、`winc:tag`、`winc:link` |
| 安全       | `winc:key`、`winc:lock` |

以上共 66 个名称。图形与[按钮](/docs/contributions/buttons.md#图标)中的说明相同，`winc:add` 是加号。

### 图标文件

写作相对插件目录的路径，如 `icons/send.svg`。

- 路径用 `/` 分隔，不能为绝对路径，不能含 `..`，不能含空的路径段，路径段不能以点或空格结尾，不能含
  `\`、`:`、`<`、`>`、`"`、`|`、`?`、`*` 和控制字符，也不能是 Windows 的保留设备名。
- 扩展名须为 `.svg`，不区分大小写。
- 路径上的目录和文件都不能是符号链接。
- 文件大小上限为 16 KiB（16384 字节），须是 UTF-8 文本，根元素须是 `<svg>`。
- 图标按最长边 16 逻辑像素显示，保持宽高比，并按屏幕缩放栅格化。
- 图标只使用形状的不透明度，以按钮的文字色绘制，随主题变化，图标中的颜色不起作用。
- 图标中的文字不会绘制，须先转换为路径。外部图片不加载。

`icon` 无效、文件缺失、过大或无法解析时，图标不显示，按钮改为显示文字。因此带 `icon` 的按钮必须同时给出
`text`。`tree` 的项以淡色文字的颜色绘制图标，`icon` 无法显示时改用它的 `file`。

图标在读取消息时解析，其 SVG 原文和解析结果计入页面 8 MiB 的元数据预算。Winc 在后台按显示比例栅格化图标。

## 上限

节点树整体的上限如下。单个节点的字段上限见各节点的说明。

| 上限                         | 值        | `capabilities.limits` 中的名称 |
| ---------------------------- | --------- | ------------------------------ |
| 页面的节点数（含嵌套）       | 4096      | `nodes`                        |
| 一条消息中最多检查的节点数   | 16384     | `scannedNodes`                 |
| 容器 `box` 和 `tabs` 的嵌套层数 | 8      | `depth`                        |
| 控件数                       | 4096      | `controls`                     |
| 普通输入框数                 | 64        | `inputs`                       |
| 可编辑代码框数               | 1024      | `codeInputs`                   |
| 页面的文字合计（字符）       | 1000000   | `pageText`                     |
| 页面的元数据                 | 8 MiB     | `pageMetadata`                 |
| 页面的排版块数               | 4096      | `pageBlocks`                   |
| 页面的表格单元格数           | 50000     | `pageTableCells`               |
| 页面中 `tree` 的项数         | 10000     | `treeItems`                    |
| `tree` 各项的嵌套层数        | 32        | `treeDepth`                    |
| `id` 的字符数                | 128       | `id`                           |
| `tree` 的项的 `id` 的字符数  | 1024      | `treeItemId`                   |
| `winc/render`、`winc/update` 的消息正文 | 4 MiB | `message`        |

说明如下。

- 控件包括按钮、输入框、可编辑代码框、复选框、选择框、滑块、播放控件、无 `url` 的链接、`tabs`、`tree`、动画，以及
  `activate` 为 `true` 的 `box` 和 `markdown`。
- 容器的层数只数 `box` 和 `tabs`。页面顶层的容器是第 1 层，因此最多嵌套 8 层容器，第 8 层容器中还可以放
  非容器节点。
- 排版块数由 `markdown`、`math` 和 `table` 共享，嵌套的块和生成的块也计入。
- 元数据预算包括节点存储、文字、子节点索引、富文本段、链接目标、`tree` 的项、解析后的排版数据和图片的元数据，如帧标签、
  名称和热点。内嵌图片的数据另计，见[其他能力](/docs/code-plugins/capabilities.md)中的 `winc/putImage`。
- 整个窗口还有输入框文字合计 16000000 个字符（`windowFieldText`）和同时播放 4096 个播放控件
  （`playTimers`）的上限，见[渲染与局部更新](/docs/code-plugins/rendering.md#限额与丢弃)。

### 超出上限时

渲染（`winc/render`）如下。

- 无效的节点、放不进上限的节点和重复的必需 `id` 节点被丢弃，保留的节点继续显示。被丢弃的节点连同其子节点
  不再读取，只有这个节点本身计入被丢弃的节点数。
- 保留的节点数达到 4096，或检查过的节点数达到 16384 时，该层剩下的节点全部被丢弃。
- 被丢弃的节点数大于零时，Winc 在插件的输出记录中写一行，`页面 "<页面>" 有 N 个节点或树形列表的项因无效或超出上限而被丢弃`。
  渲染本身不失败。
- `tabs` 超过 64 个子节点时，多出的子节点被丢弃并计数。

局部更新（`winc/update`）如下。

- **替换节点是严格读取的。** 节点自身或任一子节点无效、超出上限需要截取，或带有不合法的 `id`，整个替换被拒绝，
  页面保持原来的内容，Winc 在输出记录中写一行
  `已忽略一条消息：winc/update 的参数有误："node" 缺失或类型不对`，并计入无效消息。
- 替换后整个页面会超出节点、层数、控件或元数据的上限时，更新同样不生效，Winc 在输出记录中写
  `页面 "<页面>" 有 1 个节点或树形列表的项因无效或超出上限而被丢弃`。
- 替换后超出页面文字总量、窗口输入框文字总量或播放控件的限额时，受影响的标签保留原内容，Winc 在输出记录中写
  `页面「<页面>」超出文字或播放控件限额，受影响的标签保留原内容。`。
- 页面中没有 `id` 对应的节点时，写 `已忽略 winc/update：页面 "<页面>" 没有打开的节点 "<id>"`。
- 唯一例外是可编辑代码框的只读预览，见[内容节点](/docs/code-plugins/nodes-content.md)。

被拒绝的更新不会改变页面，因此插件应当让每个替换节点自成一体，并在发送前按本章的上限自行截取。

## 页面宽度

`winc/render` 和 `winc/update` 的 `width` 字段取 `"wide"` 时，正文列最宽 1200 逻辑像素，否则最宽 720 逻辑像素。
窗格较窄时正文列按窗格宽度收窄，两侧留白。省略 `width` 时，渲染取默认的 720，更新保持当前的宽度。表格和
文档视图较多的页面适合用 `"wide"`，官方插件 sqlite-viewer 渲染数据库页面时就用它。

## 布局节点

### box

`box` 把子节点排成一列或一行，也用作卡片、可滚动区域和可聚焦的行。它是最常用的容器。

| 字段         | 类型       | 必需 | 默认   | 说明                                                                                     |
| ------------ | ---------- | ---- | ------ | ---------------------------------------------------------------------------------------- |
| `id`         | 字符串     | 否   | 无     | 局部更新、滚动位置保持和 `activate` 需要                                                 |
| `children`   | 节点数组   | 否   | 空     | 存在但不是数组时节点无效                                                                 |
| `direction`  | 字符串     | 否   | `"column"` | `"row"` 横排，其他值竖排                                                             |
| `gap`        | 数         | 否   | 按布局 | 子节点之间的间距，取整后限制在 0 到 64 逻辑像素。存在但不是数字（`null` 除外）时节点无效。更新中超出范围被拒绝 |
| `style`      | 字符串     | 否   | 无     | `"card"` 画成卡片，其他值是普通容器                                                       |
| `selected`   | 布尔值     | 否   | `false` | 卡片为真时有强调色边框。非卡片的容器为真时用主题中被选中的列表行的颜色绘制，不论是否有 `click`      |
| `maxHeight`  | 数         | 否   | 无     | 高度上限，取整，最小 1，含内边距。内容更高时在容器内滚动。非正数和非数字按缺失处理         |
| `anchor`     | 字符串     | 否   | 无     | `"end"` 表示滚动容器起始在底部，并随新增内容滚动，直到读者向上滚动                            |
| `grow`       | 布尔值     | 否   | `false` | 占满页面剩余的高度，内容在容器内滚动                                                      |
| `align`      | 字符串     | 否   | 无     | `"center"` 表示竖排容器中的子节点居中                                                        |
| `activate`   | 布尔值     | 否   | `false` | 双击或聚焦后按回车时发出 `winc/activate`，需要 `id`                                       |
| `click`      | 布尔值     | 否   | `false` | 整个容器是一个点击目标，点击时发出 `winc/click`，需要唯一的 `id`，见下文的[点击](#点击)          |
| `drop`       | 布尔值     | 否   | `false` | 接收拖来的文件并发出 `winc/drop`，需要唯一的 `id`，见下文的[接收文件](#接收文件)                     |
| `backdrop`   | 对象       | 否   | 无     | 一个 `svg` 节点，画在子节点之后作为背景。其他类型的节点使整个 `box` 无效                   |

#### 竖排和横排

- 竖排（默认）中，子节点自上而下排列。相邻的子节点间距默认为 12 逻辑像素，标题前为 20，标题后为 8，两个
  按钮之间为 8。设置了 `gap` 后，所有相邻节点都用这个间距。
- 竖排时相邻的按钮排在同一排，两个按钮之间留 8 逻辑像素，放不下的按钮换到下一排。
- 横排（`direction` 为 `"row"`）中，按钮、输入框、复选框、选择框、滑块、播放控件、链接、图片、矢量图和
  动画保持自己的宽度，其余子节点平分剩下的宽度，每个至少 160 逻辑像素。横排中的输入框（可编辑代码框除外）宽
  200 逻辑像素加标签的宽度。一排放不下的子节点换到下一排。横排默认间距为 8 逻辑像素，设置 `gap` 后同时
  作用于子节点之间和各排之间。
- 横排忽略 `align`。

#### 卡片

`"style": "card"` 给容器加上内边距、淡色底和 1 像素圆角边框。卡片内边距为 12 逻辑像素。`selected`
为 `true` 时边框用强调色，用来表示列表中的当前项。不是卡片的容器没有边框，`selected` 为 `true` 时整个容器用主题中被选中的
列表行的颜色绘制，可以和 `click` 一起做可选的列表行，也可以单独使用。

#### 滚动

- 设置了 `maxHeight`，或 `grow` 为 `true` 时，容器有自己的滚动条。滚轮先滚动最内层的容器，滚到头后再滚动外层
  容器和页面。滚动条在悬停和滚动时出现，可以拖动滑块或点击轨道。滚动条画在容器的右边缘之上，不占用也不缩窄内容的宽度，
  所以竖排容器的子节点，例如顶栏、聊天卡片和输入区，不论外层容器是否滚动，左右边缘都一致。
- `grow` 只在竖排的 `box` 是页面顶层的子节点，或者是另一个也在增长的竖排 `box` 的子节点时生效，在横排
  或其他容器中被忽略。生效时页面正好占满可见高度，不再整体滚动，兄弟节点占去高度后剩下的高度分给增长的
  容器。多个增长的兄弟平分剩余高度。固定在上方的标题和固定在下方的输入区因此始终可见。兄弟节点加起来已经
  比页面高时，增长的容器没有高度，页面照常滚动。增长的容器忽略 `maxHeight`。
- `anchor: "end"` 对带 `maxHeight` 的容器和增长的容器有效。容器起始在底部，内容增加时跟随，读者向上滚动后
  保持位置，回到底部后再次跟随。聊天记录适合用它。
- 页面和各层滚动容器更新时，Winc 保持可见的焦点控件或第一个带 `id` 的可见节点在原位，除非页面在顶部或读者正在
  手动滚动。因此滚动区域中的子节点应使用稳定的 `id`。

#### 居中

`align: "center"` 使竖排容器的子节点在水平方向居中。

- 按钮、链接、控件、图片和动画按自己的宽度居中，文字按最长一行的宽度居中，所以折行的段落仍然左对齐。
- 输入框、代码、列表、Markdown 和卡片这类占满整列的子节点保持原来的宽度。
- 一排按钮整体居中。居中的容器中没有 `align` 的竖排容器，其子节点同样居中，卡片、滚动容器和增长的容器除外。
- 增长的容器带 `align` 时，内容不足一屏则竖直方向也居中。内容较高时从顶部开始并滚动。

#### 激活

`activate: true` 且有 `id` 的 `box` 可以获得键盘焦点。双击容器内部时，Winc 向插件发出 `winc/activate`，
`id` 是最内层的这样的节点，此时不选中单词。容器内的链接、输入框、按钮和其他控件保持自己的行为，单击、拖选
和三击选择也和原来一样。`Tab` 键或 `winc/focus` 可以把焦点移到它，按回车发出同样的通知。

`activate` 常和卡片一起用来做列表中的可打开项，见[控件节点](/docs/code-plugins/nodes-controls.md#带卡片的列表)中
的列表示例。

#### 点击

`click: true` 且有唯一 `id` 的 `box` 整体是一个点击目标，适合做可点击的列表行或卡片。

- 指针移到容器上时 Winc 画出悬停的背景并显示手形指针。点击容器内的任何位置，Winc 向插件发出 `winc/click`，参数与按钮的点击相同。
  `page`、`tab`（页面有标签编号时）和 `id`。
- 容器内的按钮、链接、输入框和其他控件保持自己的行为，先于容器接收点击。点击容器会把键盘焦点从输入框移走，与点击按钮相同。
- 在可点击的容器内按下鼠标不会开始选择文字。
- 可点击的容器计入页面的控件数上限，见[协议限额](/docs/code-plugins/limits.md)。没有有效且唯一的 `id` 时 `click` 被忽略。
- `click` 缺省为 `false`，也可以用 `winc/update` 改变。

#### 接收文件

`drop: true` 且有唯一 `id` 的 `box` 接收从系统文件管理器、本窗口或其他窗口的文件树拖来的文件，每次放下发一条 `winc/drop`，参数是 `page`、`tab`、`id` 和
`paths`。字段、数量限制、授权和不发送的情形与输入框的 `images` 相同，见 `input` 节点的
[图片与文件](/docs/code-plugins/nodes-controls.md#图片与文件)。来自系统和其他窗口的文件拖到容器上方时 Winc 高亮容器。没有有效且唯一的 `id` 时 `drop` 被忽略。

#### 背景图

`backdrop` 是一个 `svg` 节点对象，字段和上限与页面中的 `svg` 节点相同，见
[内容节点](/docs/code-plugins/nodes-content.md)，但 `hotspots` 一律被丢弃。

- 背景图按显示尺寸绘制在容器可见区域的正中，被容器裁剪，容器比图小时也是这样。
- 它不随增长容器或带 `maxHeight` 容器的内容滚动，也不能交互、聚焦、选择，不属于页面文字。
- 用 `winc/update` 或重新渲染替换这个 `box` 时，背景图随之更新或移除。
- 官方插件 agent 在空聊天中用背景图画一个淡色的智能体图标。

```json
{
  "type": "box",
  "id": "view",
  "grow": true,
  "gap": 12,
  "children": [],
  "backdrop": {"type": "svg", "source": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 16 16\"><g opacity=\"0.2\"><rect x=\"4\" y=\"4\" width=\"8\" height=\"8\" rx=\"1.5\" fill=\"currentColor\"/></g></svg>", "width": 96, "height": 96, "alt": "agent"}
}
```

### tabs

`tabs` 每次只显示一个子节点，默认画成一排标题，下方是打开的子节点，`kind` 为 `"accordion"` 时每个子节点
各有一个标题，点击标题展开或收起该子节点。

| 字段       | 类型           | 必需 | 默认     | 说明                                                                           |
| ---------- | -------------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `id`       | 字符串         | 否   | 无       | 有 `id` 才发出 `winc/change`，也才能局部更新                                    |
| `kind`     | 字符串         | 否   | `"tabs"` | `"tabs"` 或 `"accordion"`，其他值使节点无效                                    |
| `children` | 节点数组       | 是   | 无       | 子节点，不是数组时节点无效。最多保留 64 个                                      |
| `titles`   | 字符串数组     | 否   | 空       | 各子节点的标题，对应 `children` 的同一位置。非字符串的项按空标题处理            |
| `selected` | 非负整数或 `null` | 否 | 无      | 打开的子节点序号。其他类型的值使节点无效                                       |

- 标题为空或缺失时，用子节点的序号（从 1 起）作为标题。标题一排放不下时换到下一排。
- **标签组（`"tabs"`）总有一个子节点打开。** `selected` 缺失或为 `null` 时打开第一个，超出范围时打开最后一个。
  折叠面板可以全部收起，`selected` 为 `null`、缺失或超出范围时都不打开。
- 用户选择另一个子节点时，Winc 发出 `winc/change`，`property` 为 `selected`，`value` 为新的序号，折叠面板
  收起时为 `null`。每个节点每帧最多发一次。用户的选择留在本页，直到插件再次渲染这个节点。
- 键盘上，左右方向键在标签组中切换子节点，点击标题时焦点移到该标题。
- 子节点被丢弃（无效或放不进上限）时，它的标题随之去掉，之后的标题和选中序号一并前移。选中的子节点被丢弃时，
  折叠面板收起，标签组选中后一个，在末尾时选中前一个。
- 没有显示的子节点仍然计入节点数、控件数和 `id` 唯一性的范围，它们的输入框保留当前文字。

```json
{
  "type": "tabs",
  "id": "view",
  "titles": ["数据", "结构"],
  "selected": 0,
  "children": [
    {"type": "box", "id": "view-data", "children": [{"type": "text", "text": "共 120 行"}]},
    {"type": "box", "id": "view-structure", "children": [{"type": "text", "text": "3 列"}]}
  ]
}
```

官方插件 agent 用折叠面板显示智能体的思考过程，标题随进度变化，收起时 `selected` 为 `null`，展开时为 `0`。

```json
{
  "type": "tabs",
  "kind": "accordion",
  "id": "t7",
  "titles": ["思考中..."],
  "selected": null,
  "children": [{"type": "text", "muted": true, "text": "先读取配置文件。"}]
}
```

### tree

`tree` 用外观和操作与 Winc 文件树相同的行显示嵌套的项，适合文件列表、大纲和其他层级内容。各项是普通数据，不是节点，因此一个
`tree` 不论有多少项，都只算一个节点和一个控件。能力修订 44 起支持。

| 字段       | 类型           | 必需 | 默认     | 说明                                                                           |
| ---------- | -------------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `id`       | 字符串         | 是   | 无       | 缺少合法且唯一的 `id` 时节点无效                                               |
| `items`    | 对象数组       | 是   | 无       | 最上一级的各项，可以为空。不是数组时节点无效                                   |
| `selected` | 字符串或 `null` | 否  | 无       | 选中项的 `id`，`null` 表示不选中任何项。其他类型的值使节点无效                 |

每一项的字段如下。

| 字段         | 类型           | 必需 | 默认    | 说明                                                                        |
| ------------ | -------------- | ---- | ------- | --------------------------------------------------------------------------- |
| `id`         | 字符串         | 是   | 无      | 1 到 1024 个字符，在这棵树中唯一。可以直接用文件路径                        |
| `text`       | 字符串         | 是   | 无      | 名称                                                                        |
| `detail`     | 字符串         | 否   | 无      | 名称之后的淡色文字                                                          |
| `icon`       | 字符串         | 否   | 无      | 名称之前的图标，见[图标](#图标)。`winc:folder` 画成文件树的目录图标，展开时为打开的样子 |
| `file`       | 字符串         | 否   | 无      | 文件名。没有 `icon` 或 `icon` 无法读取时，画出该文件名的文件类型图标。它只是一个名称，Winc 不查找也不打开这个文件 |
| `mark`       | 字符串         | 否   | 无      | `added`、`modified`、`deleted`、`renamed`、`untracked`、`ignored` 或 `conflict`，与[文件标记](/docs/code-plugins/decorations.md#文件标记)的种类相同。其他值被忽略 |
| `count`      | 非负整数       | 否   | 无      | 显示在右端的数字。其他值被忽略                                              |
| `tooltip`    | 字符串         | 否   | 无      | 这一行的悬停提示                                                            |
| `expanded`   | 布尔值         | 否   | 无      | 是否展开。没有给出时，项一开始是收起的                                      |
| `expandable` | 布尔值         | 否   | `false` | 在子项尚未发来的项上画出箭头                                                |
| `items`      | 对象数组       | 否   | 空      | 子项，这一项展开时显示在下一级                                              |

#### 显示

- 每行高 24 逻辑像素，每一级缩进 16 逻辑像素。没有 `icon` 和 `file` 时，名称从图标的位置开始。
- `mark` 像文件树那样给名称着色，并在右端加上状态字母，有箭头的项加的是圆点。`ignored` 只让名称变暗。
- 行宽不够时，Winc 先截短 `detail`，再让名称的末尾淡出，两者都不换行。标记和计数始终完整显示。项没有 `tooltip` 时，指针停在
  没有完整显示的行上会显示完整的名称和说明。
- 在侧栏页面、收缩栏页面、面板页面和停靠页面中，与正文列等宽的树铺到页面两侧，放在没有内边距的 `box` 中也一样。

#### 展开与选中

- 有子项的项带箭头。要按需加载子项，把 `expandable` 设为 `true`，用户展开这一项之后再发送带有子项的树。
- 用户的点击和按键由 Winc 立即显示。页面渲染或更新后，展开和选中状态按项的 `id` 保留。
- `expanded` 和 `selected` 只在与上一次渲染中的值不同时才采用。因此插件可以重复给出初始值，也可以不给出，用户的选择都会保留。
  之后要改变状态，发送另一个值，或者在一次没有给出该值的渲染之后再次发送同一个值。
- `selected` 重复 Winc 在最近一秒内报告过的项时，不会把选中移回去，因此迟到的回应不会覆盖用户更新的选择。
- `selected` 指定的项还不在树中时，等它出现后再选中，除非用户在此之前选中了别的项。
- 选中的项不再存在时，Winc 选中仍然存在的最近的上级，没有这样的上级时不选中任何项，并发出 `winc/change`。

#### 树的事件

| 通知          | 时机                               | 字段                                                                         |
| ------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| `winc/change` | 选中的项改变                       | `id` 为树的标识，`property` 为 `selected`，`value` 为项的 `id` 或 `null`。每帧最多一条 |
| `winc/change` | 一项展开或收起                     | `id` 为树的标识，另有 `item`，`property` 为 `expanded`，`value` 为布尔值     |
| `winc/click`  | 点击一行，或在它上面按回车或空格   | `id` 为树的标识，另有 `item`                                                 |

`item` 是树中该项的 `id`。在一行上按下鼠标即选中它，在同一项上松开才算点击。点击有箭头的项还会展开或收起它。
一次点击产生的通知依次为选中、展开和 `winc/click`。

#### 树的键盘操作

一棵树在 `Tab` 顺序中只占一个焦点，没有任何项的树被跳过。焦点在树上时，它使用以下按键。

| 按键                | 作用                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------ |
| 上、下              | 选中上一行或下一行。没有选中的行时都选中第一行                                             |
| Home、End           | 选中第一行或最后一行                                                                       |
| PageUp、PageDown    | 把选中移动一屏                                                                             |
| 右                  | 展开收起的项，已经展开时移到下一行                                                         |
| 左                  | 收起展开的项，否则移到上级                                                                 |
| 回车、空格          | 等于点击选中的行                                                                           |

开启 Vim 模式时，`j`、`k`、`h`、`l`、`gg`、`G` 和 `o` 的作用与 Winc 自己的列表中相同。

#### 树的上限

- 一个页面中的各棵树合计最多 10000 项（`treeItems`），最多嵌套 32 层（`treeDepth`）。
- `text`、`detail` 和 `file` 各自最多 2000 个字符（`treeItemText`），`tooltip` 最多 500 个，项的 `id` 最多 1024 个（`treeItemId`）。
- `text`、`detail` 和 `tooltip` 计入页面的文字合计，各项和它们的图标计入页面的元数据。
- 渲染时，没有合法 `id`、`id` 重复或没有 `text` 的项连同子项被丢弃，超出上限的项也被丢弃，它们与被丢弃的节点一起计数。
  含有这样的项的局部更新整个被拒绝。

```json
{
  "type": "tree",
  "id": "changes",
  "selected": "src/main.rs",
  "items": [
    {"id": "src", "text": "src", "icon": "winc:folder", "expanded": true, "items": [
      {"id": "src/main.rs", "text": "main.rs", "file": "main.rs", "mark": "modified", "count": 3},
      {"id": "src/view.rs", "text": "view.rs", "detail": "新文件", "file": "view.rs", "mark": "added"}
    ]},
    {"id": "target", "text": "target", "icon": "winc:folder", "mark": "ignored", "expandable": true}
  ]
}
```

用户点击 `target` 时，插件收到以下通知。

```text
winc/change {"page":"files","tab":12,"id":"changes","property":"selected","value":"target"}
winc/change {"page":"files","tab":12,"id":"changes","item":"target","property":"expanded","value":true}
winc/click {"page":"files","tab":12,"id":"changes","item":"target"}
```

### separator

`separator` 画一条横贯正文列的 1 像素分隔线，没有专有字段，只接受通用的 `id`。

```json
{"type": "separator"}
```

### documentView

`documentView` 是由插件按视口提供图像的文档视图，用于 PDF、排版结果和批注这类需要分块绘制的内容。它是页面节点
树的一部分，但协议、字段和消息由[文档视图与预览](/docs/code-plugins/document-views.md)讲解。在节点树中它
遵循这些规则。

- 必须有合法的、唯一的 `id`，否则被丢弃。
- 没有 `height` 时占满可用区域，此时它必须是页面顶层唯一的节点。
- 有 `height`（96 到 4096 的整数，逻辑像素）时可以嵌入页面，放在顶层或容器中，页面中连同画布最多 8 个。
- 嵌套在容器中而没有 `height` 的 `documentView` 被丢弃。
- 它不能有 `children`。

```json
{"type": "documentView", "id": "output", "version": 1, "formats": ["rgbaFile", "rgbaBase64"], "features": ["text", "links"], "height": 360}
```

### canvas

`canvas` 显示插件绘制的一幅图片，并把鼠标、滚轮、捏合和按键输入交给插件，用于 3D 模型、关系图和地图这类内容。字段和
消息见[画布](/docs/code-plugins/canvas.md)。`id`、`height` 和位置的规则与 `documentView` 相同。

```json
{"type": "canvas", "id": "model", "version": 1, "formats": ["rgbaFile", "rgbaBase64"], "height": 320, "label": "齿轮"}
```
