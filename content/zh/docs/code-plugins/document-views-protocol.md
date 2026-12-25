---
title: "文档视图的消息"
weight: 190
---

本页逐条说明文档视图使用的消息，包括布局、图块、文字层、批注、暂存保存、源位置映射、释放与取消。节点、协商、调度和预览页面见[文档视图与预览](/docs/code-plugins/document-views.md)。

约定如下。

- 示例中 `->` 表示 Winc 发给插件，`<-` 表示插件发给 Winc，`#` 后面是 JSON-RPC 请求的 id，通知没有 id。帧头和 `jsonrpc` 字段省略。
- 页面从 0 开始编号。坐标原点在页面的左上角，`x` 向右增大，`y` 向下增大，单位是页面单位，单位的大小由插件自己决定，例如 PDF 使用磅。同一个视图内必须保持一致。
- 文字偏移按 Unicode 标量计数，不是字节，也不是 UTF-16 单元。行号和列号从 1 开始。
- 所有请求在 Winc 一侧使用正整数 id，插件应在应答中原样回送。应答要么含 `result`，要么含 `error`。
- 错误的 `message` 会显示给用户。Winc 只对 `-32005` 和 `-32001` 做特殊处理，取消使用 `-32800`，其他错误码只决定是否成功。错误码的完整含义见[协议](/docs/code-plugins/protocol.md)。

## winc/viewLayout

打开一个快照，插件应答每页的尺寸和这个视图的能力。预览页面的每个新版本和节点的每个新 `layoutRevision` 都会使用一个新的快照，文件页面在还原之后也会使用新的快照。

### 布局请求

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `view` | 整数 | 视图编号 |
| `snapshot` | 整数 | 快照编号 |
| `page` | 字符串 | 页面标识，即清单中的页面 `id` |
| `tab` | 整数 | 页面的标签编号 |
| `id` | 字符串 | `documentView` 节点的标识 |
| `input` | 对象 | 输入，按 `kind` 分为三种 |

`input` 的三种形式如下。

| `kind` | 出现的页面 | 字段 |
| --- | --- | --- |
| `file` | 文件页面 | `path`、`remote`、`content` |
| `document` | 预览页面 | `document`、`revision` |
| `generated` | 没有文件的标签页页面、侧栏页面、收缩栏页面、面板页面、停靠页面 | 无其他字段 |

`file` 输入的字段如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `path` | 字符串或 `null` | 文件的本机绝对路径。SSH 文件为 `null` |
| `remote` | 对象或 `null` | SSH 文件为 `{host, path}`，本机文件为 `null` |
| `content` | 对象 | Winc 为这次请求准备的本机输入快照 |

`content` 的字段如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `token` | 整数 | 一次性令牌，Winc 用它标识这次读取 |
| `path` | 字符串 | 快照文件的本机路径，位于 Winc 的私有临时目录中 |
| `remote` | `null` | 始终为 `null`，SSH 文件的快照也保存在本机 |
| `bytes` | 整数 | 快照的字节数，等于文件的实际长度 |

- 插件只读取 `content.path`，并在应答之前读完。应答之后快照可能随时被删除。
- `path` 和 `remote` 说明文件的位置，用于显示、保存和解析相对引用，排版本身不需要再读取原文件。SSH 文件的内容已经复制到本机，插件不需要访问远端。
- 文件超过 256 MiB（`fileBytes`）时 Winc 不会发出请求，视图显示「无法打开文档视图。」。
- `document` 输入没有文件内容，插件使用自己通过文档订阅同步的文本，`document` 与 `revision` 指明要排版的源文档版本。插件改变节点的 `layoutRevision` 之后，Winc 用新的 `snapshot` 再次请求同一个版本，此时插件重新排版，而不是返回之前的结果。见[文档视图与预览](/docs/code-plugins/document-views.md) 的预览页面一节。

### 布局应答

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `pages` | 数组 | 是 | 1 到 4096 项，按视觉顺序排列，旋转和裁剪之后的页面 |
| `features` | 字符串数组 | 否 | 这个快照实际提供的功能。只能是节点声明的子集，省略表示全部提供 |
| `version` | 整数 | 可编辑时必需 | 批注历史的版本，非负整数，之后的编辑以它为基线 |
| `readOnly` | 布尔 | 否 | 为 `false` 并且节点声明了 `tools`、`features` 含 `annotations` 时视图可编辑，省略或 `true` 表示只读 |
| `canUndo` | 布尔 | 可编辑时必需 | 是否可以撤销 |
| `canRedo` | 布尔 | 可编辑时必需 | 是否可以重做 |
| `sourceRange` | 对象 | 否 | `{start, end}`，源文档开头和结尾在页面中的位置，两者都是 `{index, x, y}`。供映射位置的预览使用，见[目的与行为](#目的与行为) |

`pages` 的每一项如下。

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `width` | 数 | 是 | 页面宽度，大于 0，不超过 1000000 |
| `height` | 数 | 是 | 页面高度，大于 0，不超过 1000000 |
| `stamp` | 字符串 | 否 | 页面内容的标记，最多 64 个字符。预览页面可以用它让 Winc 在新旧快照之间重用图块和文字层 |

`stamp` 的约定如下。在同一个预览视图内，标记与尺寸都相同的页面，承诺像素、文字、链接和链接目标完全相同。标记在两个快照中各自唯一时，页面换位后仍可以重用。标记重复时，只在页号不变且尺寸相同时才重用。对同一源文档版本重新排版时也是如此，因此内容随被包含的文件变化的页面需要换一个标记。缺少标记或标记超过 64 个字符时，不重用。

可编辑布局的额外要求如下。

- 视图必须属于文件页面，并且没有与它同时存在的另一个可编辑视图。预览页面和 `generated` 页面返回可编辑布局时，Winc 拒绝这个应答。
- 节点声明了 `annotations` 但没有有效的 `tools` 时，布局即使返回 `readOnly` 为 `false` 也按只读处理。
- 当文档没有未保存的修改时，Winc 把文档的版本对齐为布局中的 `version`。

下面是只读布局和可编辑布局的例子，取自官方插件 pdfium。

```text
-> winc/viewLayout #11 {"view":9,"snapshot":23,"page":"pdf","tab":42,"id":"output","input":{"kind":"file","path":"/work/report.pdf","remote":null,"content":{"token":61,"path":"/stage/input","remote":null,"bytes":8412}}}
<- #11 {"pages":[{"width":612,"height":792}],"features":["text","links"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
<- #11 {"pages":[{"width":612,"height":792,"stamp":"p1"}],"features":["text","links","annotations"],"version":0,"readOnly":false,"canUndo":false,"canRedo":false}
```

上面两条 `<- #11` 是同一个请求的两种可能的应答，实际只会发送其中一条。

SSH 文件的请求把 `path` 换成 `null`，把 `remote` 换成对象。

```json
{
  "kind": "file",
  "path": null,
  "remote": {"host": "build-box", "path": "/home/dev/report.pdf"},
  "content": {"token": 62, "path": "/stage/input", "remote": null, "bytes": 8412}
}
```

### 布局错误

- 插件可以返回任意错误。`error.message` 显示在视图中，并作为错误通知弹出。预览页面改为显示错误条，并可以带有 `error.data.diagnostics`，字段见[文档视图与预览](/docs/code-plugins/document-views.md) 的诊断一节。
- `-32005` 表示繁忙，Winc 稍后重试。`-32001` 表示超出限制，Winc 先释放同一个插件上可以释放的隐藏视图再重试，没有可释放的视图时错误信息保持显示。
- 页数、尺寸、字段类型不符合上表，或带有 `sourceRange` 而其中没有位于页面之内的有效 `start` 和 `end` 时，应答作废，视图显示「无法打开文档视图。」。
- 超时为 60 秒。

## winc/viewTile

请求插件渲染页面的一块光栅，或者整页的 SVG。

### 光栅请求

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `view`、`snapshot` | 整数 | 视图和快照 |
| `index` | 整数 | 页号，从 0 开始 |
| `size` | `[宽, 高]` | 整页光栅的像素大小 |
| `rect` | `[x, y, 宽, 高]` | 图块在整页光栅中的区域，单位是物理像素，右边和下边不含 |
| `scale` | 数 | 每个页面单位对应的物理像素数 |
| `devicePixelRatio` | 数 | 每个逻辑像素对应的物理像素数 |
| `format` | 字符串 | `rgbaFile` 或 `rgbaBase64` |
| `target` | 对象 | 只在 `rgbaFile` 时出现，`{token, path, remote}`，`remote` 为 `null` |

- `size` 是 `round(页面宽 × scale)` 与 `round(页面高 × scale)`，插件应按它缩放页面内容，`rect` 在这个光栅之内。
- `x` 和 `y` 是图块边长的整数倍，边缘的图块可以更小。`rgbaFile` 的图块边长最大为 512，`rgbaBase64` 最大为 256，整页光栅每边最大为 131072。
- 同一个页面会因缩放和窗格不同而被请求多个 `size`。较小的 `size` 通常是一个覆盖整页的低分辨率图块。

### 像素格式

两种传输格式使用同一种像素，非预乘的 RGBA8，每个像素 4 字节，行从上到下，每行从左到右，没有行填充。字节数必须恰好等于 `rect` 的宽乘高乘 4，不多不少。

`rgbaFile` 如下。

- `target.path` 是 Winc 创建的空文件，位于本机的私有目录中。插件原地填入像素，关闭文件，并在应答中回送令牌和字节数。
- 应答为 `{token, bytes}`，`token` 必须等于请求中的令牌，`bytes` 必须等于图块的字节数。
- 令牌只能使用一次。插件不得替换、重命名或删除该文件，也不得建立指向它的硬链接。Winc 在读取前后核对文件仍是同一个普通文件，长度和修改时间没有变化，不符时应答被拒绝。

`rgbaBase64` 如下。

- 请求中没有 `target`，应答为 `{data}`，`data` 是标准 base64 字符串，带 `=` 填充。
- `data` 的长度必须等于 `ceil(字节数 / 3) × 4`，解码后的字节数必须等于图块的字节数。

```text
-> winc/viewTile #12 {"view":9,"snapshot":23,"index":0,"size":[1224,1584],"rect":[0,0,512,512],"scale":2,"devicePixelRatio":2,"format":"rgbaFile","target":{"token":78,"path":"/stage/tile","remote":null}}
<- #12 {"token":78,"bytes":1048576}
-> winc/viewTile #13 {"view":9,"snapshot":23,"index":0,"size":[1224,1584],"rect":[0,0,1,1],"scale":2,"devicePixelRatio":2,"format":"rgbaBase64"}
<- #13 {"data":"/////w=="}
```

第二个例子是只有一个像素的图块，四个字节都是 `0xFF`。

### SVG 请求

节点的 `formats` 含 `svg` 并且被 Winc 采用时，Winc 对每个页面先发出一个整页的请求。

```text
-> winc/viewTile #14 {"view":10,"snapshot":24,"index":0,"format":"svg"}
<- #14 {"svg":"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'><circle cx='10' cy='10' r='5'/></svg>"}
```

请求中没有 `size`、`rect`、`scale`、`target`。对 SVG 的要求如下。

- 整个应答的 JSON 不超过 1 MiB，解析后的图形不超过 2 MiB。
- 只使用路径。文字必须先转成路径，不得使用 `text`、`style`、`image`、`filter`、`script`、`foreignObject`、`feImage` 元素。
- 引用只能指向文档内部，`href` 和 `url(...)` 的目标必须以 `#` 开头。不得出现 `<!DOCTYPE`、`data:` 和 `@import`。
- 所引用的资源不得缺失。

Winc 在后台线程按页面的 `size` 和 `rect` 栅格化区域。目标光栅的长边超过 8192 像素时，有栅格格式的节点改用栅格格式，只有 `svg` 的节点则把分辨率限制在 8192 像素以内。SVG 不合格或者插件返回错误时，该页在当前快照中改为请求栅格格式，没有栅格格式时提示「无法显示此矢量页。」。超时为 5 秒。

## winc/viewLayer

文字层和批注层使用同一个方法，由 `kind` 区分。批注层见[批注](#批注)，本节说明文字层。

### 文字层请求

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `view`、`snapshot` | 整数 | 视图和快照 |
| `index` | 整数 | 页号 |
| `kind` | 字符串 | 文字层为 `"text"` |
| `start` | 整数 | 起始偏移，单位是 Unicode 标量，第一次为 0，之后为上一块的 `next` |
| `geometry` | 布尔 | 为 `true` 时需要几何信息，`false` 时只要文字 |

### 文字层应答

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `start` | 整数 | 是 | 回送请求中的 `start` |
| `text` | 字符串 | 是 | 从 `start` 开始的文字，按逻辑顺序。空字符串表示这一页没有可提取的文字 |
| `next` | 整数或 `null` | 是 | 下一块的起始偏移。已经到达页尾时为 `null`，否则必须等于 `start` 加这一块的标量数，这一块不能为空 |
| `runs` | 数组 | `geometry` 为 `true` 时必需 | 文字段的几何信息，可以是空数组 |
| `links` | 数组 | 否 | 链接，`geometry` 为 `false` 时被忽略 |

规则如下。

- 偏移都是从这一页的开头起算的 Unicode 标量数，区间左闭右开。
- 一页最多 262144 字节的 UTF-8 文字（`pageTextBytes`），最多分 256 块。应答的 JSON 超过 524288 字节（`layerBytes`）时无效，需要分块返回。
- 没有文字的页面返回空字符串。Winc 把它当作没有文字。
- 同一页的各块依次请求，Winc 在收到最后一块（`next` 为 `null`）之后才使用这一页。
- Winc 在拼接各块之后把字簇对齐到字素边界，并合并重叠的范围。

`runs` 的每一项描述一段方向和行相同的文字。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `start`、`end` | 整数 | 段落的偏移范围。`start` 不得小于上一段的 `end` 和这一块的 `start`，`end` 大于 `start` 并且不超过这一块的结尾 |
| `line` | 整数 | 视觉行的编号，同一行的段落使用相同的值。三击选择一行时按它分组 |
| `level` | 整数 | 双向文字的嵌入层级，0 到 255 |
| `direction` | 字符串 | `ltr`、`rtl`、`ttb` 或 `btt` |
| `quad` | 8 个数 | 整段文字的外框，四个点 `x0, y0, x1, y1, x2, y2, x3, y3`，按顺序围成四边形，单位是页面单位。包围盒的宽和高必须大于 0，每个数的绝对值不超过 2000000 |
| `clusters` | 数组 | 字簇，依次覆盖整段文字 |

字簇有两种写法。

| 写法 | 含义 |
| --- | --- |
| `[end, quad]` | `end` 是字簇结束处的偏移，`quad` 是它的 8 个数的外框 |
| `[end, from, to]` | `from` 和 `to` 是沿段落的主轴量度的距离，`from` 不大于 `to`。主轴是 `quad` 的第 1 点指向第 2 点的方向，原点是第 1 点，垂直方向取整个段落的厚度，即第 1 点到第 4 点的距离。`from` 等于 `to` 的字簇没有宽度，只保留逻辑偏移，不参与点击测试 |

字簇的 `end` 逐个增大，第一个字簇从段落的 `start` 开始，最后一个字簇的 `end` 必须恰好等于段落的 `end`。一页最多 65536 个字簇（`pageClusters`），超过时应答无效。

`links` 的每一项如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `start`、`end` | 整数 | 链接覆盖的文字范围，在这一块之内，`start` 不大于 `end` |
| `quad` | 8 个数 | 链接的点击区域，规则同上 |
| `target` | 对象 | 目标，见下表 |

| `target.kind` | 字段 | 点击的效果 |
| --- | --- | --- |
| `url` | `url` | 提示用户确认后在浏览器中打开。只接受 `http`、`https`、`mailto`，不超过 2048 个字符，不含控制字符。不合格的链接被丢弃，不使整个应答失败 |
| `page` | `position`，即 `{index, x, y}`，也可以把三个字段直接放在 `target` 中 | 滚动到该页的该位置。`index` 须小于页数 |
| `id` | `id` | 向插件发出 `winc/click`，见[文档视图与预览](/docs/code-plugins/document-views.md)。标识的规则同按钮标识，无效的被丢弃 |

其他的 `kind` 被丢弃。一页最多 4096 个链接（`pageLinks`），超过时应答无效。

完整的例子，页面上的文字 `fi` 是一个字簇，同时是一个链接。

```text
-> winc/viewLayer #15 {"view":9,"snapshot":23,"index":0,"kind":"text","start":0,"geometry":true}
<- #15 {"start":0,"text":"fi","runs":[{"start":0,"end":2,"line":0,"level":0,"direction":"ltr","quad":[10,10,20,10,20,24,10,24],"clusters":[[2,[10,10,20,10,20,24,10,24]]]}],"links":[{"start":0,"end":2,"quad":[10,10,20,10,20,24,10,24],"target":{"kind":"url","url":"https://example.org/"}}],"next":null}
```

没有几何的请求和应答如下。

```text
-> winc/viewLayer #16 {"view":9,"snapshot":23,"index":0,"kind":"text","start":0,"geometry":false}
<- #16 {"start":0,"text":"fi","next":null}
```

内部链接和标识链接的目标如下。

```json
{"kind": "page", "position": {"index": 0, "x": 10, "y": 20}}
{"kind": "id", "id": "chart"}
```

文字层被拒绝或者超时时，该页不再请求文字层，首次发生时提示「此页的文字不可用。」。超时为 5 秒。

## 批注

文档视图的批注由插件保存和管理历史，Winc 负责工具栏和指针操作，并把操作按顺序发给插件。只有文件页面可以编辑批注，而且每个文件页面只有一个可编辑视图。

### 声明工具

节点中 `features` 含 `annotations`，并带有 `tools` 数组，布局应答中 `readOnly` 为 `false`，视图才可编辑。`tools` 最多 32 项，按显示顺序排列，每个已知的 `kind` 只能出现一次，出现重复、超过 32 项、数值越界或类型不符时，整个节点无效。无法识别的 `kind` 被忽略。

| `kind` | 默认标题 | 可用字段 |
| --- | --- | --- |
| `select` | 选择和移动 | 无 |
| `pen` | 画笔 | `color`、`width`、`opacity`、`pressure` |
| `highlighter` | 荧光笔 | `color`、`width`、`opacity`、`pressure` |
| `line` | 直线 | `color`、`width`、`opacity` |
| `arrow` | 箭头 | `color`、`width`、`opacity` |
| `rectangle` | 矩形 | `color`、`width`、`opacity` |
| `ellipse` | 椭圆 | `color`、`width`、`opacity` |
| `text` | 文本框，按 Ctrl 或 Command 加回车完成 | `color`、`fontSize`、`opacity` |
| `eraser` | 擦除批注 | 无 |

所有工具都可以带 `title` 和 `icon`。字段说明如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `kind` | 字符串 | 必需，工具种类 |
| `title` | 字符串 | 悬停提示，最多 128 个字符，覆盖默认标题 |
| `icon` | 字符串 | 工具图标，写法同页面按钮的 `icon`，见[页面节点](/docs/code-plugins/nodes.md)。无效时使用默认图标 |
| `color` | 字符串 | 初始颜色，`#rrggbb`，十六进制不区分大小写 |
| `width` | 数 | 线宽，0.25 到 200，单位是页面单位 |
| `fontSize` | 数 | 只用于 `text`，4 到 512，单位是页面单位 |
| `opacity` | 数 | 不透明度，0 到 1 |
| `pressure` | 布尔 | 是否记录笔压，只对 `pen` 和 `highlighter` 有效 |

缺省的取值如下。

| 工具 | `color` | `width` 或 `fontSize` | `opacity` | `pressure` |
| --- | --- | --- | --- | --- |
| `pen` | `#2563eb` | 2 | 1 | `true` |
| `highlighter` | `#facc15` | 14 | 0.4 | `true` |
| `line`、`arrow`、`rectangle`、`ellipse` | `#dc2626` | 2 | 1 | `true` |
| `text` | `#111827` | 14 | 1 | `true` |

初始选中的是 `select`，没有 `select` 时选中第一项。用户可以在窗口内改变颜色、线宽和字号，这些改变保存在窗口会话中，重新渲染工具表不变时保留，隐藏视图被释放后再显示时恢复。

### 批注对象

对象的坐标都在所在页面之内，`x` 在 0 到页面宽度之间，`y` 在 0 到页面高度之间。

| 字段 | 适用的 `kind` | 类型 | 说明 |
| --- | --- | --- | --- |
| `id` | 全部 | 字符串 | 稳定的标识，每个存储的对象必须有，同一页内唯一，规则同按钮标识，最多 128 个字符。Winc 发给插件的 `add` 对象不含 `id` |
| `kind` | 全部 | 字符串 | `pen`、`highlighter`、`line`、`arrow`、`rectangle`、`ellipse`、`text` |
| `color` | 全部 | 字符串 | `#rrggbb` |
| `opacity` | 全部 | 数 | 0 到 1 |
| `width` | 除 `text` 外 | 数 | 0.25 到 200 |
| `fontSize` | `text` | 数 | 4 到 512 |
| `points` | `pen`、`highlighter` | 数组 | 1 到 4096 个 `[x, y, pressure]`，`pressure` 为 `null` 或 0 到 1 的数 |
| `from`、`to` | `line`、`arrow` | `[x, y]` | 两个端点 |
| `rect` | `rectangle`、`ellipse`、`text` | `[x, y, 宽, 高]` | 椭圆使用外接矩形。宽和高不小于 0.001，且 `x` 加宽、`y` 加高不超出页面 |
| `text` | `text` | 字符串 | 1 到 10000 个字符，不含 NUL，可以有换行 |

Winc 把绘制的笔压舍入到十分位，最小为 0.1。发给插件的采样保留原始的数值。

```json
[
  {"kind": "pen", "color": "#2563eb", "width": 2, "opacity": 1, "points": [[20, 20, null], [30, 40, 0.5]]},
  {"kind": "arrow", "color": "#dc2626", "width": 2, "opacity": 1, "from": [20, 20], "to": [30, 40]},
  {"kind": "rectangle", "color": "#dc2626", "width": 2, "opacity": 1, "rect": [20, 20, 100, 40]},
  {"kind": "text", "color": "#111827", "fontSize": 14, "opacity": 1, "rect": [20, 20, 100, 40], "text": "中文批注"}
]
```

一页最多 2048 个对象（`pageObjects`），对象存储的估计字节数超过 8 MiB 时应答无效。

### 批注层的读取

可见的页面需要时，Winc 对每页分块读取已有的批注对象。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `view`、`snapshot` | 整数 | 视图和快照 |
| `index` | 整数 | 页号 |
| `version` | 整数 | 当前批注历史的版本 |
| `kind` | 字符串 | `"objects"` |
| `start` | 整数 | 起始的对象偏移，第一次为 0 |

应答如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | 整数 | 必须等于请求的 `version`，否则作废 |
| `objects` | 数组 | 按绘制顺序排列的对象，每个对象含 `id` |
| `next` | 整数或 `null` | 最后一块为 `null`，否则必须等于 `start` 加这一块的对象数 |

```text
-> winc/viewLayer #17 {"view":9,"snapshot":23,"index":0,"version":1,"kind":"objects","start":0}
<- #17 {"version":1,"objects":[{"id":"a1","kind":"arrow","from":[20,20],"to":[30,40],"color":"#dc2626","width":2,"opacity":1}],"next":null}
```

应答的 JSON 同样不超过 524288 字节。被拒绝时，这一页不再读取，并提示「无法打开文档视图。」。超时为 5 秒。

可编辑布局的基础图块里不得含有可编辑的对象，批注由 Winc 在图块之上用对象数据绘制，擦除或移动时才不会残留。Winc 对繁重的批注层在后台绘制成透明图块，失败的图块最多重试两次。

### winc/viewEdit

用户在批注工具上的每个操作，Winc 转成一个编辑请求，逐个发送，上一个应答之后才发下一个。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `view`、`snapshot` | 整数 | 视图和快照 |
| `version` | 整数 | Winc 所知的当前历史版本 |
| `sequence` | 整数 | 从 1 开始，每个被接受的操作加 1 |
| `operation` | 对象 | 操作，见下表 |

`operation` 的种类如下。

| `kind` | 字段 | 说明 |
| --- | --- | --- |
| `add` | `index`、`object` | 在第 `index` 页添加对象，`object` 不含 `id`，由插件分配。新对象应排在绘制顺序的最后 |
| `replace` | `index`、`id`、`object` | 用 `object` 替换第 `index` 页的 `id` 对象。文本框改字，以及矩形、椭圆、文本框改变大小时使用 |
| `move` | `index`、`ids`、`dx`、`dy` | 按页面单位平移对象，Winc 已经把位移限制在页面之内 |
| `remove` | `index`、`ids` | 删除对象，橡皮擦或 Delete 键使用 |
| `undo` | 无 | 撤销一步，没有页号 |
| `redo` | 无 | 重做一步，没有页号 |

`ids` 是字符串数组，当前的 Winc 每次只放一个标识，插件应按数组处理。

应答如下。

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `sequence` | 整数 | 是 | 回送请求中的序号 |
| `version` | 整数 | 是 | 新的历史版本，必须大于请求中的 `version` |
| `dirty` | 布尔 | 是 | 历史相对于最近保存的版本是否有修改 |
| `canUndo` | 布尔 | 是 | 是否可以撤销 |
| `canRedo` | 布尔 | 是 | 是否可以重做 |
| `changes` | 数组 | 与 `invalidate` 二选一 | 受影响的页面，每项 `{index, remove, put}` |
| `invalidate` | 整数数组 | 与 `changes` 二选一 | 需要重新读取批注层的页号 |

`changes` 每项的字段如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `index` | 整数 | 页号 |
| `remove` | 字符串数组 | 删除的对象标识 |
| `put` | 对象数组 | 新增或替换的对象，必须含 `id`。已有的标识原位替换，新的标识追加到末尾 |

- `changes` 只有一项，这一项就是被编辑的页面，并且 Winc 已经读完这一页的批注层时，Winc 直接更新本地数据，`put` 中的对象必须是完整有效的对象。其他情形，例如撤销、重做或者 `changes` 含多页，Winc 丢弃相关页的缓存并重新读取，`invalidate` 列出的页号同样如此。操作影响的页面较多或者数据量较大时，使用 `invalidate` 更合适。
- 请求的 `snapshot` 或 `version` 已过时，或者操作无法执行时，插件返回错误，不得修改文档。Winc 把 `error.message`（最多 256 个字符）作为错误通知显示，并放弃这个操作。
- 重试沿用原来的 `version` 和 `sequence`，插件须识别并拒绝已经应用过的版本。
- 应答的 JSON 不超过 524288 字节。超时为 30 秒。应答无效或者版本、序号不符时，Winc 无法核实批注状态，提示「无法核实批注状态。请关闭并重新打开文件以重新载入。」，之后不再发出编辑。

```text
-> winc/viewEdit #18 {"view":9,"snapshot":23,"version":0,"sequence":1,"operation":{"kind":"add","index":0,"object":{"kind":"pen","color":"#2563eb","opacity":1,"width":2,"points":[[20,20,null],[30,40,0.5]]}}}
<- #18 {"sequence":1,"version":1,"dirty":true,"canUndo":true,"canRedo":false,"changes":[{"index":0,"remove":[],"put":[{"id":"a1","kind":"pen","color":"#2563eb","opacity":1,"width":2,"points":[[20,20,null],[30,40,0.5]]}]}]}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":true,"version":1}
-> winc/viewEdit #19 {"view":9,"snapshot":23,"version":1,"sequence":2,"operation":{"kind":"undo"}}
<- #19 {"sequence":2,"version":2,"dirty":true,"canUndo":false,"canRedo":true,"invalidate":[0]}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":true,"version":2}
```

其他操作的写法如下。

```json
[
  {"kind": "replace", "index": 0, "id": "a1", "object": {"kind": "text", "rect": [20, 20, 100, 40], "text": "中文批注", "fontSize": 14, "color": "#111827", "opacity": 1}},
  {"kind": "move", "index": 0, "ids": ["a1"], "dx": 2, "dy": -1},
  {"kind": "remove", "index": 0, "ids": ["a1"]},
  {"kind": "redo"}
]
```

### 修改状态

每个 `winc/viewEdit` 应答之后，插件发出 `winc/setDirty`，其中的 `version` 与应答相同，`dirty` 取应答中的 `dirty`。Winc 把这个报告排在前面已经收到的编辑应答之后处理，即使应答仍在解码中。`winc/setDirty` 的完整字段见[文件页面](/docs/code-plugins/file-pages.md)。

下列任一项成立时，页面处于修改状态。有尚未确认的批注操作，历史相对于最近保存的版本有修改，或页面的输入框有未提交的修改。它们各自独立，互不覆盖。

### 工具栏与指针操作

工具栏由 Winc 绘制，按钮依次是各个工具、颜色、减小线宽（文本框工具为减小字号）、增大线宽（增大字号）、撤销、重做、保存和恢复，以及缩小、缩放比例（单击还原为 100%）和放大。保存和恢复只在文件页面中出现，并且在没有修改或有请求进行中时不可用。选择和擦除工具不使用颜色和线宽，颜色、线宽按钮不可用。

| 用户操作 | 发出的操作 |
| --- | --- |
| 画笔、荧光笔拖动 | 松开后一个 `add`，点是 `[x, y, pressure]`，间距小于 0.65 个逻辑像素的采样被丢弃，达到 4096 点时丢弃每隔一个的点 |
| 直线、箭头、矩形、椭圆拖动 | 松开后一个 `add` |
| 文本框拖出区域，输入文字，按 Ctrl 或 Command 加回车 | 一个 `add`。草稿被拒绝时，文字和选区恢复 |
| 选择工具点击对象 | 选中，不发请求 |
| 选择工具拖动对象 | 松开后一个 `move`，位移不足 2 个逻辑像素时不发出 |
| 选择工具拖动矩形、椭圆或文本框的角 | 松开后一个 `replace` |
| 选择工具双击文本框 | 重新编辑文字，确认后一个 `replace` |
| 橡皮擦在对象上按下并松开 | 一个 `remove`，整个对象被擦除 |
| Delete、Backspace | 对选中的对象发出 `remove` |
| 撤销、重做 | `undo`、`redo` |

文本框没有拖出区域而只是点击时，使用默认大小，宽为字号的 15 倍，高为字号的 5 倍，受页面边界限制。待发送的操作最多 32 个、2 MiB，超出时提示「批注队列已满，请等待当前编辑完成。」。

### 恢复文本

插件进程停止，但批注页面仍有未保存的修改时，页面保留下来。Winc 把已确认的操作记录为恢复副本，用户尝试保存时，提示「此页面已无法保存。最近的恢复副本可能不包含最新修改。」，并可以把副本在新文件中打开。插件通过 `winc/setDirty` 自己给出 `checkpoint` 时，以插件给出的为准。恢复副本最多 64 KiB，由逐行的 JSON 组成。

- 第一行可以是 `{"incomplete":true}`，表示历史不完整，较早的操作因空间不足被丢弃。
- 之后每个已确认的操作占一行，内容就是发给插件的 `operation`。
- `pen` 和 `highlighter` 的 `add` 与 `replace` 例外，它们的长笔画以紧凑的二进制形式记录。

```json
{"kind": "add", "index": 0, "id": "a1", "tool": "pen", "width": 2, "rgb": 2467563, "opacity": 1, "xyF32PressureU16LE": "AACgQQAA..."}
```

`xyF32PressureU16LE` 是 base64。解码后每个采样 10 个字节，依次是小端的 32 位浮点数 `x`，小端的 32 位浮点数 `y`，小端的无符号 16 位整数笔压。笔压为 0 到 1 时乘 65534 取整，没有笔压时为 65535。恢复副本的末尾还可以有尚未提交的文本框草稿。

被拒绝的操作会让依赖它的撤销和重做命令一并取消。

## 暂存保存

大文件和 SSH 文件不适合在插件与 Winc 之间用 JSON 传输。暂存保存让 Winc 提供本机的临时文件，输入时给插件一份只读快照，保存时给插件一个空的输出文件。插件只读写这些文件，由 Winc 校验并原子地发布到目标位置，包括通过 SSH 上传。使用暂存保存的页面不需要 `file` 权限，也不使用 `winc/writeFile`。普通文件页面的保存流程见[文件页面](/docs/code-plugins/file-pages.md)。

### 暂存读取

文件页面可以请求自己文件的完整暂存副本，不使用文档视图也可以。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `tab` | 整数 | 页面的标签编号，必需 |
| `path` 或 `remote` | 字符串或对象 | 文件位置，必须是这个页面自己的文件。SSH 文件用 `remote` 给出 `{host, path}` |
| `staged` | 布尔 | 必须为 `true`，并且不得带 `offset` 和 `length` |

应答为 `{content}`，`content` 的字段同 `winc/viewLayout` 的 `content`，包括 `token`、`path`、`remote`（始终为 `null`）和 `bytes`。

```text
<- winc/readFile #31 {"tab":42,"path":"/work/report.ipynb","staged":true}
-> #31 {"content":{"token":61,"path":"/stage/input","remote":null,"bytes":50000000}}
```

规则如下。

- 文件上限为 256 MiB（`fileBytes`），不适用普通读取的 16 MiB 限制。
- 插件须在第一次 `winc/setDirty` 之前读完快照，之后 Winc 释放它。
- **成功的暂存读取使这个标签进入暂存保存。** 之后的 `winc/save` 带有 `output`，不再使用 `saveToken` 和 `winc/writeFile`。没有成功读取的标签不进入暂存保存。
- 标签有未保存的修改，已有另一个暂存读取，或者正在保存时，Winc 返回错误码 `-32011`。暂存的输入与图块共用的额度（每个窗口 512 MiB）用尽时返回 `-32005`。无法读取文件时返回 `-32007`，工作区或连接改变时返回 `-32006`。

### winc/save

暂存保存时，Winc 向插件发出带有 `output` 的 `winc/save`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `page`、`tab` | 字符串、整数 | 页面标识和标签编号 |
| `version` | 整数 | 要保存的版本。有文档视图时是批注历史的版本 |
| `path`、`remote` | 字符串或 `null`、对象或 `null` | 保存的目标位置，另存为时是用户选择的位置，SSH 目标 `path` 为 `null` |
| `saveToken` | 字符串 | 为兼容而保留，暂存保存忽略它，也不得用它调用 `winc/writeFile` |
| `view`、`snapshot` | 整数 | 只在有文档视图时出现 |
| `output` | 对象 | `{token, path, remote, maxBytes}`，`path` 是 Winc 创建的空文件，`remote` 为 `null`，`maxBytes` 为 268435456 |

插件把完整的保存结果写入 `output.path`，原地填写，关闭文件后再应答。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | 整数 | 回送请求中的版本 |
| `token` | 整数 | 回送 `output.token` |
| `bytes` | 整数 | 文件的精确字节数，不超过 `maxBytes`。文档视图的结果至少 1 字节 |

Winc 核对应答，以及输出文件仍是同一个普通文件、长度与 `bytes` 一致，再检查目标的原有版本，成功后原子地替换目标文件。没有已知版本的目标，例如新建的另存为目标，只能创建新文件。发布发生冲突，例如目标自读取以来已经改变时，用户看到「文件已更改或无法确认原有内容。请使用「另存为」保存新副本。」，其他失败显示「文件页面未能确认当前修改，标签已保留。」。

插件应在确认之前保持编辑为修改状态。保存请求的超时为 60 秒，从发出请求时算起。

### winc/saveFinished

Winc 发布结束后，向插件发出通知，报告 `output.token` 对应的保存结果。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `page`、`tab` | 字符串、整数 | 页面标识和标签编号 |
| `version` | 整数 | 保存的版本 |
| `token` | 整数 | 输出令牌 |
| `saved` | 布尔 | 是否已经发布 |
| `reason` | 字符串 | 只在失败时出现，`timeout`（超过期限）、`sessionLost`（工作区或 SSH 连接已改变）或 `saveFailed`（其他原因） |
| `message` | 字符串 | 只在失败时出现，失败的原因，取插件应答的 `error.message`，或者冲突提示，都没有时为「文件页面未能确认当前修改，标签已保留。」 |

成功只对保存的那个版本有效。插件收到之后，应把当前的历史与已发布的版本比较，再用 `winc/setDirty` 报告，历史仍是已发布的版本时 `dirty` 为 `false`，之后有新的编辑则保持 `true`。Winc 在对账之前，把比已发布版本更新的历史保持为修改状态。

```text
-> winc/save #20 {"page":"pdf","tab":42,"view":9,"snapshot":23,"version":1,"path":"/work/report.pdf","remote":null,"saveToken":"opaque","output":{"token":90,"path":"/stage/save","remote":null,"maxBytes":268435456}}
<- #20 {"version":1,"token":90,"bytes":9201}
-> winc/saveFinished {"page":"pdf","tab":42,"version":1,"token":90,"saved":true}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":false,"version":1}
```

失败时的通知如下。

```json
{"page": "pdf", "tab": 42, "version": 1, "token": 90, "saved": false, "reason": "saveFailed", "message": "文件页面未能确认当前修改，标签已保留。"}
```

### winc/revert

用户选择「恢复为磁盘上的文件」，并在提示「再次选择恢复即可放弃未保存的批注。」之后再次选择，Winc 重新读取文件，向插件发出 `winc/revert`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `page`、`tab` | 字符串、整数 | 页面标识和标签编号 |
| `view` | 整数 | 视图编号 |
| `snapshot` | 整数 | 新快照的编号，不同于当前的快照 |
| `version` | 整数 | 当前的历史版本 |
| `content` | 对象 | 新读取的文件快照，字段同 `winc/viewLayout` 的 `content` |

应答是 `winc/viewLayout` 的应答，新的 `version` 必须大于请求中的 `version`，历史为空（`canUndo` 和 `canRedo` 为 `false`），并且 `readOnly` 为 `false`。成功后，Winc 换用新的快照，丢弃旧快照的缓存和批注历史，并对旧快照发出 `winc/releaseView`。失败时旧快照保持可用。插件返回错误时，Winc 把 `error.message` 作为错误通知显示。应答不合格，或者在重试之后仍然失败时，提示「文件已更改或无法确认原有内容。请使用「另存为」保存新副本。」。超时为 60 秒，超时之后 Winc 退避重试，仍沿用原来的版本。

```text
-> winc/revert #21 {"page":"pdf","tab":42,"view":9,"snapshot":26,"version":2,"content":{"token":92,"path":"/stage/fresh","remote":null,"bytes":9201}}
<- #21 {"pages":[{"width":612,"height":792}],"features":["text","links","annotations"],"version":3,"readOnly":false,"canUndo":false,"canRedo":false}
-> winc/releaseView {"view":9,"snapshot":23}
```

关闭标签并选择不保存时，带有可编辑文档视图的页面不会收到 `winc/revert`，Winc 直接丢弃修改，所以修改状态只在用户选择「恢复为磁盘上的文件」时清除。没有文档视图的文件页面丢弃修改时，`winc/revert` 的参数为 `page`、`tab`、`path`、`remote`、`version`，见[文件页面](/docs/code-plugins/file-pages.md)。

## winc/viewMap

声明了 `sourceMap` 的预览视图使用它在源文档位置与页面位置之间映射。

### 映射请求

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `view`、`snapshot` | 整数 | 视图和快照 |
| `purpose` | 字符串 | `scroll` 或 `jump` |
| `source` | 对象 | 源文档位置 `{document, revision, line, column}`，与 `position` 二选一 |
| `position` | 对象 | 页面位置 `{index, x, y}`，与 `source` 二选一 |

每个请求只含 `source` 或 `position` 之一。插件返回另一侧的位置，没有对应位置时返回 `null`。

### 映射应答

正向映射（请求含 `source`）如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `position` | 对象 | `{index, x, y}`，页号和页内坐标，`x` 和 `y` 不超过页面尺寸。Winc 也接受把 `index`、`x`、`y` 直接放在结果中 |
| `anchors` | 数组 | 可选，最多 128 项，每项 `{line, column, position}` |

反向映射（请求含 `position`）如下。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `source` | 对象 | `{document, revision, line, column}`，`line` 和 `column` 从 1 开始 |

源文件之外的被包含文件，`source` 中 `document` 和 `revision` 都为 `null`，并带有 `path` 或 `remote`，位置的规则同文件位置。这只在 `jump` 中有效。

```text
-> winc/viewMap #22 {"view":10,"snapshot":24,"purpose":"scroll","source":{"document":17,"revision":109,"line":38,"column":1}}
<- #22 {"position":{"index":2,"x":72,"y":164},"anchors":[{"line":34,"column":1,"position":{"index":2,"x":72,"y":112}},{"line":38,"column":1,"position":{"index":2,"x":72,"y":164}}]}
-> winc/viewMap #23 {"view":10,"snapshot":24,"purpose":"jump","position":{"index":2,"x":103.5,"y":165.25}}
<- #23 {"source":{"document":17,"revision":109,"path":"/work/report.typ","remote":null,"line":38,"column":7}}
```

源文档从第二页开始、到第五页结束时，布局应答的 `sourceRange` 如下。

```json
{"start": {"index": 1, "x": 72, "y": 96}, "end": {"index": 4, "x": 72, "y": 530}}
```

### 目的与行为

- **`scroll`。** 用户滚动编辑器或预览时发出，用来让另一侧跟着滚动。Winc 只保留最近的一个目标，每个视图每秒最多发出 20 个。滚动用的 `source` 的列固定为 1。
- **`jump`。** 用户在预览中单击（没有拖动，也不在链接上）、执行「转到源代码」、或执行「在预览中显示」时发出。`jump` 立即发出，不受频率限制，插件应返回最接近的有意义的位置。
- **`anchors`。** 同一个版本内相邻的锚点。每项的 `line` 和 `column` 从 1 开始，`position` 同上。Winc 要求所有锚点都在文档之内，页面位置有效，并且行号和页面中的纵向位置都严格递增，否则丢弃整个列表。滚动位置落在两个锚点之间时，Winc 直接线性插值，不再发出请求。锚点中不得出现 `document`、`revision`、`path`。
- **源文档的两端。** 编辑器滚动到顶部或底部，或者预览滚动到源文档的开头或结尾时，Winc 让另一侧滚动到对应的一端，不发出请求。布局应答没有 `sourceRange` 时，两端是全部页面的首尾。源文档只占其中一部分页面时，例如在整份文档中显示的一章，用 `sourceRange` 给出它开头和结尾的位置。开头与预览的顶部对齐，结尾与预览的底部对齐。预览显示开头之前或结尾之后的页面时，编辑器停在顶部或底部。`x` 须有效，但不影响滚动。
- 反向映射时，返回的 `document` 和 `revision` 必须等于当前显示的源文档和版本，行号须在文档之内，否则忽略。这样旧版本的应答不会误跳转。
- 只有显式的 `jump` 才可以打开另一个文件，并且受 `winc/openFile` 的权限检查约束。
- 超时为 5 秒。返回 `null`、错误，或者不合格的应答时，Winc 不滚动也不跳转，并在输出记录中写入拒绝记录。
- 只在预览显示的就是源文档最新已投递的版本时才发出请求。

## 释放与取消

### winc/releaseView

```json
{"view": 9, "snapshot": 23}
```

```json
{"view": 9}
```

- 带 `snapshot` 时只释放那一个快照，不影响同一个视图中它的后继者。省略 `snapshot` 时释放整个视图。
- 通知，不需要应答。插件收到后立即释放对应的资源，包括尚未应答的排版状态。
- 快照被替换、请求被取消时发出的时机见[文档视图与预览](/docs/code-plugins/document-views.md)。

### $/cancelRequest

```json
{"id": 101}
```

- 取消 Winc 之前发出的请求 `id`。通知，不需要应答。
- 取消只是建议。插件可以应答结果，也可以返回错误码 `-32800`，消息为 `Cancelled`。已取消的请求的应答被丢弃。
- 插件取消自己发出的请求（`winc/run`、`winc/readFile`、`winc/showDiff`、`winc/showPick`、`winc/showInput`）时，使用的是同一个通知，见[协议](/docs/code-plugins/protocol.md)。

## 典型的编辑与保存流程

下面的流程汇总官方插件 pdfium 的示例，省略了与文档视图无关的消息。

```text
-> winc/viewLayout #11 {...}
<- #11 {"pages":[{"width":612,"height":792}],"features":["text","links","annotations"],"version":0,"readOnly":false,"canUndo":false,"canRedo":false}
-> winc/viewLayer #17 {"view":9,"snapshot":23,"index":0,"version":0,"kind":"objects","start":0}
<- #17 {"version":0,"objects":[],"next":null}
-> winc/viewEdit #18 {"view":9,"snapshot":23,"version":0,"sequence":1,"operation":{"kind":"add","index":0,"object":{...}}}
<- #18 {"sequence":1,"version":1,"dirty":true,"canUndo":true,"canRedo":false,"changes":[...]}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":true,"version":1}
-> winc/save #20 {"page":"pdf","tab":42,"view":9,"snapshot":23,"version":1,...,"output":{"token":90,"path":"/stage/save","remote":null,"maxBytes":268435456}}
<- #20 {"version":1,"token":90,"bytes":9201}
-> winc/saveFinished {"page":"pdf","tab":42,"version":1,"token":90,"saved":true}
<- winc/setDirty {"page":"pdf","tab":42,"dirty":false,"version":1}
-> winc/pageMoved {"page":"pdf","tab":42,"path":"/work/moved.pdf","remote":null}
-> winc/revert #21 {"page":"pdf","tab":42,"view":9,"snapshot":26,"version":2,"content":{...}}
<- #21 {"pages":[...],"version":3,"readOnly":false,"canUndo":false,"canRedo":false}
-> winc/releaseView {"view":9,"snapshot":23}
-> winc/releaseView {"view":9}
-> winc/pageClosed {"page":"pdf","tab":42}
-> winc/exit {}
```

`winc/pageMoved` 的字段见[页面](/docs/code-plugins/pages.md)。
