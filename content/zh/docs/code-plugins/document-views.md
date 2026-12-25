---
title: "文档视图与预览"
weight: 180
---

文档视图让代码插件把一份文档显示成一列页面，例如 PDF、图片或排版后的文档。插件不向界面直接绘制像素，而是在 `winc/render` 中放置一个 `documentView` 节点。Winc 负责排版页面、滚动、缩放、选择文字、查找和缓存，只在需要时向插件请求当前可见部分的图块、文字层和批注层。

本页说明节点、协商、视图的生命周期、Winc 的调度行为、用户操作、预览页面和限制。各条消息的字段、应答和完整示例见[文档视图的消息](/docs/code-plugins/document-views-protocol.md)。

## 概述

### 分工

| 由 Winc 负责 | 由插件负责 |
| --- | --- |
| 页面的纵向排列、适应宽度、滚动条、缩放和横向平移 | 解析文档并给出每页的尺寸 |
| 决定请求哪些图块、什么分辨率和多少个并发请求 | 渲染被请求的图块，返回直排 RGBA 像素或 SVG |
| 缓存图块和文字层，在窗格之间共享快照 | 提供文字层、链接和批注对象 |
| 选择文字、复制、查找、链接点击、键盘导航 | 保存批注的历史并回答编辑操作 |
| 绘制批注工具栏，把指针操作转成编辑操作 | 在暂存文件中写出完整的保存结果 |
| 读取输入文件，发布保存结果，处理 SSH | 释放已关闭的视图和快照 |

### 三种用法

| 用法 | 页面 | 输入种类 | 典型插件 |
| --- | --- | --- | --- |
| 阅读和批注文件 | 文件页面，清单中的 `opens` 匹配文件名 | `file` | 官方插件 pdfium、image-annotator |
| 预览一份源文档 | 预览页面，清单中 `where` 为 `"preview"` | `document` | 官方插件 typst |
| 显示插件自己生成的内容 | 标签页页面、侧栏页面、收缩栏页面、面板页面或停靠页面，没有文件 | `generated` | 无 |

文件页面的保存方式见[文件页面](/docs/code-plugins/file-pages.md)，页面和节点的通用规则见[页面](/docs/code-plugins/pages.md) 和[页面节点](/docs/code-plugins/nodes.md)。

### 标识

- `view` 是 Winc 分配的视图编号，一个视图对应页面中的一个 `documentView` 节点的一次挂载。
- `snapshot` 是 Winc 分配的快照编号。一个视图在同一时刻只有一个当前快照。预览页面每次为新版本或新的 `layoutRevision` 排版时换用新的快照，文件页面在还原后换用新的快照。
- `version` 是批注历史的版本，由插件管理，只在可编辑的视图中出现。
- `view` 和 `snapshot` 都是不超过 9007199254740991 的正整数，插件须按整数处理。插件内部的请求 id 与 Winc 的请求 id 是两个独立的序列。

### 消息一览

| 方法 | 方向 | 种类 | 作用 |
| --- | --- | --- | --- |
| `winc/viewLayout` | Winc 到插件 | 请求 | 打开快照，应答每页的尺寸 |
| `winc/viewTile` | Winc 到插件 | 请求 | 渲染一个图块，或一整页 SVG |
| `winc/viewLayer` | Winc 到插件 | 请求 | 读取一页的文字层或批注对象 |
| `winc/viewEdit` | Winc 到插件 | 请求 | 执行一次批注编辑 |
| `winc/viewMap` | Winc 到插件 | 请求 | 在源文档位置与页面位置之间映射 |
| `winc/releaseView` | Winc 到插件 | 通知 | 释放一个快照或整个视图 |
| `$/cancelRequest` | Winc 到插件 | 通知 | 取消尚未应答的请求 |
| `winc/save` | Winc 到插件 | 请求 | 写出暂存的保存结果 |
| `winc/saveFinished` | Winc 到插件 | 通知 | 报告暂存保存是否已发布 |
| `winc/revert` | Winc 到插件 | 请求 | 用磁盘上的新内容替换视图 |
| `winc/readFile` | 插件到 Winc | 请求 | 带 `staged` 时取得本页文件的暂存副本 |
| `winc/setDirty` | 插件到 Winc | 通知 | 报告编辑造成的修改状态 |
| `winc/click` | Winc 到插件 | 通知 | 文字层中标识链接被点击 |

### 能力的修订

| `capabilities.revision` | 加入的内容 |
| --- | --- |
| 17 | `documentView` 节点，`winc/viewLayout`、`winc/viewTile`、`winc/viewLayer`、`$/cancelRequest`、`winc/releaseView` |
| 18 | 批注，`winc/viewEdit`，文件页面的暂存读取，暂存的 `winc/save` 和 `winc/saveFinished` |
| 19 | 预览位置，文档输入，排版诊断，`winc/viewMap`，受限的 SVG 页面 |
| 20 | 可编辑的批注布局必须属于文件页面 |
| 22 | 文件页面不受清单的文件范围限制，可读取自己的文件并保存到自己的文件或另存为的目标 |
| 24 | 每个窗格独立保存视口和命中测试，窗格共享快照、批注历史和图块请求 |
| 45 | 节点的 `layoutRevision` |

`winc/initialize` 中的 `capabilities.revision` 由当前的 Winc 决定，插件以 `capabilities.documentView` 中的协商结果为准，不以修订号判断。较新的修订见[能力修订](/docs/code-plugins/protocol.md#能力修订)。

## 能力协商

`winc/initialize` 的 `capabilities.documentView` 告知插件文档视图的版本、可用的位置、传输格式、功能和限制。Winc 当前发送的内容如下。

```json
{
  "version": 1,
  "placements": ["tab", "sidebar", "section", "panel", "dock", "preview"],
  "features": ["text", "links", "annotations", "sourceMap"],
  "formats": ["rgbaFile", "rgbaBase64", "svg"],
  "limits": {
    "mounts": 32,
    "layoutSeconds": 60,
    "editSeconds": 30,
    "readSeconds": 5,
    "cancelGraceSeconds": 120,
    "hiddenSeconds": 300,
    "pages": 4096,
    "pageSide": 1000000,
    "pixelSide": 131072,
    "tileSide": 512,
    "inlineTileSide": 256,
    "tileRequests": 4,
    "layerBytes": 524288,
    "pageTextBytes": 262144,
    "pageClusters": 65536,
    "pageLinks": 4096,
    "pageObjects": 2048,
    "strokePoints": 4096,
    "textBoxCharacters": 10000,
    "fileBytes": 268435456
  }
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `version` | 整数 | 文档视图的版本，当前为 1。节点的 `version` 必须与它相同 |
| `placements` | 字符串数组 | 可以放置 `documentView` 的页面位置。`tab`、`sidebar`、`section`、`panel`、`dock` 对应[页面](/docs/code-plugins/pages.md) 的五种位置，`preview` 对应预览页面 |
| `formats` | 字符串数组 | 可用的传输格式，`rgbaFile`、`rgbaBase64`、`svg` |
| `features` | 字符串数组 | 可用的功能，`text`、`links`、`annotations`、`sourceMap` |
| `limits` | 对象 | 各项限制，见下文的[限制](#限制) |

插件应在 `winc/initialize` 时取协商结果，再决定节点中声明的 `formats` 和 `features`。官方插件使用的共享库先检查 `protocol` 为 1 且 `documentView.version` 为 1，再与自己支持的格式取交集，交集为空或没有所需的位置时不渲染文档视图。例如官方插件 typst 在协商失败时改为渲染一个错误色的文字节点，提示升级 Winc。

插件只应声明协商结果中存在的格式和功能。没有任何可用格式（`rgbaFile`、`rgbaBase64`、`svg`）的节点无效，Winc 会拒绝整个 `winc/render` 或 `winc/update`。

## documentView 节点

`documentView` 是叶子节点，不能有 `children`。下面的节点取自官方插件 pdfium。

```json
{
  "type": "documentView",
  "id": "output",
  "version": 1,
  "formats": ["rgbaFile", "rgbaBase64"],
  "features": ["text", "links", "annotations"],
  "maxTileRequests": 1,
  "tools": [
    {"kind": "select"},
    {"kind": "pen", "color": "#2563eb", "width": 2},
    {"kind": "highlighter", "color": "#facc15", "width": 14, "opacity": 0.4},
    {"kind": "text", "color": "#111827", "fontSize": 14},
    {"kind": "eraser"}
  ]
}
```

### 字段

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `type` | `"documentView"` | 是 | 节点类型 |
| `id` | 字符串 | 是 | 节点标识，在页面内唯一，不得与其他节点的标识相同。规则同其他带标识的节点，见[页面节点](/docs/code-plugins/nodes.md) |
| `version` | 整数 | 是 | 必须为 `1` |
| `formats` | 字符串数组 | 是 | 插件可以提供的传输格式，须至少包含 `rgbaFile`、`rgbaBase64`、`svg` 中的一项，其中的每个元素都必须是字符串，Winc 忽略其他名称 |
| `features` | 字符串数组 | 否 | 请求的功能，默认为空。`text`、`links`、`annotations`、`sourceMap` 之外的名称被忽略 |
| `maxTileRequests` | 正整数 | 否 | 同一个插件进程的图块并发请求数上限。默认并最大为 4，更大的值按 4 处理，不能提高协商的上限 |
| `height` | 整数 | 否 | 嵌入高度，单位为逻辑像素，范围 96 到 4096。省略表示占满页面 |
| `layoutRevision` | 整数 | 否 | 排版编号，范围 0 到 9007199254740991，默认为 0。换一个编号会让 Winc 对同一个源文档版本重新请求排版。只在预览中有效，见[源文档不变时刷新](#源文档不变时刷新)。能力修订 45 起支持 |
| `tools` | 对象数组 | 否 | 批注工具，最多 32 项。只在 `features` 含 `annotations` 时有效，格式见[批注工具](/docs/code-plugins/document-views-protocol.md) |

`formats` 的含义如下。

| 格式 | 含义 |
| --- | --- |
| `rgbaFile` | 图块写入 Winc 提供的空文件，在应答中回送令牌和字节数。图块边长最大 512 |
| `rgbaBase64` | 图块以标准 base64 放在应答中，不使用文件。图块边长最大 256 |
| `svg` | 插件可以为整页提供一份受限的 SVG，Winc 在工作线程中按需栅格化 |

Winc 在栅格格式中优先使用 `rgbaFile`，与 `formats` 中的顺序无关。只有 `svg` 排在列表第一位，或者没有列出任何栅格格式时，Winc 才优先使用矢量页。矢量页无法显示时，Winc 改用已列出的栅格格式。只列出 `svg` 时，矢量页无法显示的页面显示失败。

`features` 的含义如下。

| 功能 | 含义 |
| --- | --- |
| `text` | 插件提供文字层。Winc 据此支持选择、复制和查找 |
| `links` | 插件在文字层中提供链接 |
| `annotations` | 视图可以编辑批注，需要同时给出 `tools`，并在布局中给出可编辑的历史 |
| `sourceMap` | 预览可以在源文档与页面之间映射位置，见[文档视图的消息](/docs/code-plugins/document-views-protocol.md) |

布局应答中的 `features` 只能缩小节点声明的集合，不能增加。

### 位置与数量

- 一棵页面树中最多有 8 个 `documentView`。
- 没有 `height` 的视图占满页面，必须是页面树中唯一的根节点，不能放入容器。带 `height` 的视图可以放在容器中，与其他节点一起滚动。
- 嵌入视图在用户点击它之后才接收键盘操作，占满页面的视图随页面获得焦点。
- 同一个文件页面只能有一个可编辑的视图。预览页面和没有文件的页面只能返回只读布局。

### 重新渲染时的会话

`winc/render` 和 `winc/update` 重复给出同一个 `id` 的节点时，下列字段相同则视图的会话得以保留，包括滚动位置、缩放、批注历史和未完成的编辑。

- 节点的 `id`。
- 由 `formats` 推出的三个条件，即是否可用 `rgbaFile`，是否可用栅格格式，是否使用矢量页。
- `features` 中是否含 `text`、`links`、`sourceMap`。
- 是否声明了有效的 `tools`。

`height`、`maxTileRequests`、`layoutRevision`，以及工具的标题、图标、颜色、线宽和字号等外观可以变化，不会重新挂载。已选中的工具在新工具表中仍存在时保持选中。上述条件之一变化，或者节点从页面中消失时，旧视图被释放，新的节点按新视图挂载。

## 视图的生命周期

1. 页面第一次绘制出节点时，Winc 挂载视图，分配 `view` 和初始的 `snapshot`。插件进程须正在运行。
2. 视图在下一帧仍然可见后，Winc 发出 `winc/viewLayout`。文件输入的内容先复制为本机的暂存快照，复制完成才发送请求。
3. 布局应答有效后，Winc 按可见页发出图块、文字层和批注层的请求。
4. 预览页面有新版本或新的 `layoutRevision`、文件页面还原成功时，Winc 换用新的快照，并对旧快照发出 `winc/releaseView {view, snapshot}`。旧快照在新快照就绪之前保持可用。
5. 视图连续 300 秒（`hiddenSeconds`）没有被绘制，并且可以被释放时，Winc 发出 `winc/releaseView {view}` 释放整个视图。之后视图再次可见时，Winc 挂载一个新的 `view`，重新发出 `winc/viewLayout`，并恢复滚动位置、缩放和已选的工具。
6. 一个窗口最多同时挂载 32 个视图（`mounts`）。第 33 个视图需要挂载时，Winc 先释放一个可以释放的隐藏视图，没有可释放者时新视图无法打开，显示「无法打开文档视图。」。
7. 页面关闭、节点消失、重新渲染使会话失效或者插件进程重启时，Winc 取消该视图的全部请求，并在进程仍是同一次启动时发出 `winc/releaseView {view}`。

下列视图不会被自动释放，包括有撤销或重做历史、有未保存的修改、有未完成的编辑或还原、正在保存、页面的输入框有未提交的修改、页面已与插件进程脱离，或者仍有页面请求和消息在途。

插件须按 `(view, snapshot)` 记录状态，在收到 `winc/releaseView` 时立即释放。只含 `view` 时释放该视图的全部快照，含 `snapshot` 时只释放那一个，过时的快照不影响它的后继者。对已释放或未知的快照收到请求时，插件应返回错误。两个通知都不需要应答。

## 打开文档的流程

文件页面从打开到显示第一页的消息顺序如下。`->` 表示 Winc 发给插件，`<-` 表示插件发给 Winc，`#` 后是 JSON-RPC 请求的 id。下面的内容取自官方插件 pdfium 的协议示例，省略了无关的字段。

```text
-> winc/pageOpened {"page":"pdf","tab":42,"path":"/work/report.pdf","remote":null}
<- winc/render {"page":"pdf","tab":42,"nodes":[{"type":"documentView","id":"output","version":1,"formats":["rgbaFile","rgbaBase64"],"features":["text","links"]}]}
-> winc/viewLayout #11 {"view":9,"snapshot":23,"page":"pdf","tab":42,"id":"output","input":{"kind":"file","path":"/work/report.pdf","remote":null,"content":{"token":61,"path":"/stage/input","remote":null,"bytes":8412}}}
<- #11 {"pages":[{"width":612,"height":792}],"features":["text","links"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
-> winc/viewTile #12 {"view":9,"snapshot":23,"index":0,"size":[1224,1584],"rect":[0,0,512,512],"scale":2,"devicePixelRatio":2,"format":"rgbaFile","target":{"token":78,"path":"/stage/tile","remote":null}}
<- #12 {"token":78,"bytes":1048576}
-> winc/viewLayer #13 {"view":9,"snapshot":23,"index":0,"kind":"text","start":0,"geometry":true}
<- #13 {"start":0,"text":"","runs":[],"next":null}
```

预览页面的流程在[预览页面](#预览页面) 一节给出。

## 请求的调度

Winc 只为可见的内容发出请求，并且在内容不再需要时取消请求。插件应当把每个请求当作可以被取消、可以被重复发送、也可以永远不会到来的请求。

### 图块

- 页面纵向排列，宽度按最宽的页面适应窗格宽度（两侧各留 32 逻辑像素，适应宽度不超过 860 逻辑像素），再乘缩放比例。在图片（位图或 SVG 文件）的文件页面中，适应宽度不超过页面自身的宽度，因此小图不会被放大，宽图可以用满窗格。页面之间留 16 逻辑像素的间隙。
- 每页的光栅大小是页面尺寸乘 `scale`，`scale` 是每个页面单位对应的物理像素数。`size` 是整页光栅的宽和高，`rect` 是 `[x, y, 宽, 高]`，`x` 和 `y` 总是图块边长的整数倍，边缘的图块可以更小。
- **Winc 先请求一个低分辨率的图块。** 长边不超过图块边长，一个图块覆盖整页。它用来在精细图块到达之前显示页面。随后请求目标分辨率的图块。缩放进行中，Winc 等待缩放稳定 80 毫秒后才请求精细图块，期间重用已有的图块。
- 目标分辨率由窗格的 `devicePixelRatio` 和缓存预算共同决定。当可见的图块总量超过缓存预算时，Winc 降低 `scale`，因此 `scale` 可能小于显示器的实际分辨率。整页光栅的每边最大 131072 像素，页面的每边最大 1000000 个页面单位。
- 先请求可见的图块，再请求视口外的预取图块。预取范围是视口高度的一半，方向跟随滚动方向。每个窗格最多保留 64 个待请求的图块，距离视口中心近者优先。第一个可见页的图块先于其他页发出。
- 已完成的图块进入窗口共用的缓存，只要仍在缓存中就不会重复请求。缓存约 56 MiB、最多 512 个图块，两帧之内没有使用的图块先被淘汰。插件不应假定同一个图块只被请求一次。
- 图块被拒绝（返回错误，或应答不合格）时，Winc 把它记为失败，5 秒内不再请求同一个图块，之后可以再次请求。
- 视图被隐藏时，它的图块、文字层和待发请求全部丢弃。
- **矢量页。** Winc 先发出 `format` 为 `svg` 的 `winc/viewTile`，请求中没有 `size`、`rect` 等字段，得到整页的 SVG 后在本地渲染各个区域。Winc 在本地最多保留 8 页已解析的 SVG。目标光栅的长边超过 8192 像素时不使用矢量页。SVG 被拒绝时，该页在当前快照中改用栅格格式，没有栅格格式时提示「无法显示此矢量页。」。

### 文字层与批注层

- 复制和查找需要的页面先请求，只含文字（`geometry` 为 `false`）。可见页再请求带几何的文字层，用于选择、高亮和链接。可见集合改变时，Winc 重新分配几何的缓存，一部分页面可以只保留文字而没有几何和链接。
- 文字层缓存最多 16 MiB 和 128 页，其中几何最多 13 MiB。超出的页面保留文字，直到可见集合变化。
- 可编辑视图在每个可见页上请求批注对象，每次一块。文字层和批注层的请求合计，每个插件进程同时最多 2 个，同一个视图的文字层请求同时最多 1 个。
- 文字层和批注层应答的 JSON 超过 524288 字节时无效，插件应分块返回。

### 并发与超时

| 项目 | 数值 |
| --- | --- |
| 每个窗口同时在途的请求 | 12 个。准备文件和已取消的请求不占用 |
| 每个插件进程同时的请求 | 8 个有效请求，另有 8 个已取消但尚未应答的请求。达到后该插件暂停发出新请求 |
| 每个窗口同时的图块请求 | 8 个，每个插件进程不超过 `tileRequests` 与 `maxTileRequests` 中较小者，最多 4 个 |
| 每个视图同时的排版请求 | 1 个，每个插件进程同时最多 2 个 |
| 每个视图同时的映射请求 | 1 个，每个插件进程同时最多 2 个 |
| 每个视图同时的编辑请求 | 1 个，按顺序逐个发送 |

| 请求 | 超时 |
| --- | --- |
| `winc/viewLayout`、`winc/revert` | 60 秒（`layoutSeconds`） |
| `winc/viewEdit` | 30 秒（`editSeconds`） |
| `winc/viewTile`、`winc/viewLayer`、`winc/viewMap` | 5 秒（`readSeconds`） |

插件可以串行处理请求。Winc 在发送时把该插件此前尚未应答的请求的超时一并加到新请求的期限上，因此排在后面的请求不会因为前面的耗时而过早超时。有保存在等待时，期限不早于保存的期限加上本请求的超时。SSH 文件复制到本机的阶段按每 MiB 加 2 秒另计时限，复制完成后才开始请求的超时计时。

请求超时后，Winc 在输出记录中写入「文档视图请求 N 已超时。」，向插件发出 `$/cancelRequest`，并让该视图退避重试。

### 重试与取消

- 插件应答错误码 `-32005`（繁忙）时，Winc 在 250 毫秒后重试，之后每次加倍，最长 8 秒。排版请求繁忙时，Winc 还会提前释放同一个插件上可以释放的隐藏视图。
- 排版请求应答 `-32001`（超出限制）时，Winc 释放同一个插件上另一个可以释放的隐藏视图并重试。没有可释放的视图时不再自动重试，错误信息显示在视图中，直到该插件的某个视图被释放。预览有新版本或新的 `layoutRevision` 时也会再次请求排版。
- 编辑请求超时或繁忙时，Winc 重试，重试沿用原来的 `version` 和 `sequence`。插件须拒绝过时的版本，不得把同一个编辑应用两次。
- Winc 取消一个请求时，发出 `$/cancelRequest {id}`，并在同一时刻让后续请求不再等待它。已取消的请求仍占用插件的额度，直到应答到达、宽限期（`cancelGraceSeconds`，120 秒）结束或进程退出。迟到的应答被丢弃，并在输出记录中写入「Winc 已丢弃文档视图请求 N 的迟到应答。」。
- 取消只是建议，插件可以照常应答，也可以返回错误码 `-32800`。取消预览的排版请求时，Winc 同时对该请求的快照发出 `winc/releaseView`，插件应释放排版到一半的状态。

## 窗格与缓存

- 同一个文档可以显示在多个窗格中，也可以同时显示在占满页面的视图和预览中。各窗格共享快照、批注历史、图块请求和已缓存的图块，每个窗格有自己的滚动位置、横向位移和缩放。
- 窗格的显示分辨率由可见窗格中最高的 `devicePixelRatio` 和缓存预算决定，各窗格共用同一个分辨率。
- 绘制批注时，Winc 使用被指针接触的窗格的坐标。
- 在窗格之间切换时，Winc 恢复该窗格的滚动位置和缩放。窗格关闭后，它保存的位置随之丢弃。
- 分栏预览在任意一个显示源文档的可见窗格能容纳分栏时保持打开。

## 用户操作

下列操作由 Winc 处理，插件不会收到对应的消息，除非另有说明。

| 操作 | 行为 |
| --- | --- |
| 滚轮、触控板、拖动滚动条 | 滚动页面，横向的滚动平移页面 |
| 放大、缩小、还原的字号快捷键，或工具栏的缩放按钮 | 缩放，按 50%、67%、80%、100%、125%、150%、200% 逐级变化，还原为 100%。图片使用内置图片预览的档位，从 50% 到 3200%。锚点是视口中央，状态栏显示新的比例 |
| 按住 Ctrl 或 Command 滚动滚轮，双指捏合 | 按比例缩放，范围 50% 到 200%，图片为 50% 到 3200%，锚点是指针位置 |
| 在文字上按下并拖动 | 选择文字，到达视口边缘时自动滚动 |
| 双击、三击 | 选择一个词、一行，Shift 加单击把选区延伸到点击处 |
| 复制 | 复制选区文字，选区可以跨页。复制总量不超过 64 MiB，超过或某页的文字不可用时提示「无法复制完整选区。」 |
| 全选 | 选择整份文档的文字 |
| 查找 | 在整份文档的文字中查找，从第一个可见页开始，按逻辑页序逐页进行，最多保留 10000 个匹配。需要协商 `text`，且以当前焦点所在的视图为准 |
| 点击链接 | 按下和松开命中同一个链接才算点击。页内链接滚动到目标，网址链接弹出提示「是否在浏览器中打开 { url }？」，确认后才打开，标识链接向插件发出 `winc/click` |
| Tab、Shift+Tab、Enter | 在占满页面的视图中依次聚焦可见的链接，Enter 跟随。键盘激活使用链接的中心点 |
| 方向键、Page Up、Page Down、Home、End、空格 | 方向键上下滚动 48 个逻辑像素，左右平移 48 个逻辑像素，Page Up、Page Down 和空格按视口高度减 96 个逻辑像素滚动，Shift 加空格向上，Home 和 End 回到顶部和底部 |
| Shift 加左右方向键 | 按字素延伸选区 |
| Esc | 清除选区，查找栏打开时先关闭查找栏 |
| 在预览中单击（没有拖动，不在链接上，视图声明了 `sourceMap`） | 跳到源文档对应的位置 |

标识链接是文字层中 `target.kind` 为 `id` 的链接。点击时 Winc 向插件发出 `winc/click`，参数含 `page`、`tab`、`id`、`view`、`snapshot` 和 `position`。

```json
{
  "page": "pdf",
  "tab": 42,
  "id": "chart",
  "view": 9,
  "snapshot": 23,
  "position": {"index": 0, "x": 10, "y": 20}
}
```

`position` 是点击点所在的页号（从 0 开始）和页内坐标，单位是页面单位。这条通知的其余字段见[页面事件与焦点](/docs/code-plugins/events.md)。页内链接和 `winc/viewMap` 的锚点也使用同样的 `position` 形式，Winc 在收到的消息中也接受把 `index`、`x`、`y` 直接放在外层。

批注的指针操作见[文档视图的消息](/docs/code-plugins/document-views-protocol.md)。

## 预览页面

预览页面在编辑器旁边显示源文档的排版结果。插件用 `documentView` 渲染，随源文档的修改更新。官方插件 typst 是一个例子。

### 声明与匹配

预览页面在清单的 `contributes.pages` 中声明，`where` 为 `"preview"`，并带有 `preview` 对象。声明字段的完整说明见[代码插件的清单](/docs/code-plugins/manifest.md)，下面是官方插件 typst 的声明。

```json
{
  "id": "typeset",
  "title": "%page.title%",
  "icon": "icons/preview.svg",
  "where": "preview",
  "preview": {
    "languages": ["typst"],
    "patterns": ["*.typ"]
  }
}
```

| 字段 | 说明 |
| --- | --- |
| `preview.languages` | 语言标识数组，与文档的语言精确匹配。不得为空数组，不得重复，最多 32 项 |
| `preview.patterns` | 文件名模式数组，只匹配文件名，`*` 匹配任意多个字符，`?` 匹配一个字符，不含路径分隔符。不得为空数组，最多 32 项 |

两者至少给出一个，满足任意一个条件的文档就可以使用这个预览。`where` 为 `"preview"` 的页面不能同时声明 `opens`，`preview` 也不能用在其他位置上。

预览的源文档须同时满足以下条件。不是带标题的只读标签，文本已经读入，不是十六进制视图，不是大文件，文本不超过 16 MiB。未命名的文档只能按语言匹配。

### 显示方式与选择

- 预览有三种显示方式，即「仅显示源代码」「分栏显示源代码与预览」「仅显示预览」。命令「选择预览方式…」打开提供者菜单，菜单中的项目是「Winc 内置预览」（文档有内置预览时）和各个匹配的插件，当前使用的一项带勾。
- 文档没有内置预览时，默认选中第一个匹配的插件，初始显示源代码。提供者和显示方式按文件扩展名记住，没有扩展名时按语言记住。它们与「打开方式」的选择互相独立。
- 预览页面有自己的标签编号。源文档仍使用它原有的文档编号。预览页面在窗格中可见并且空间足够时才创建，此时才启动已批准的插件进程。选择源代码、预览不可见或者窗格太窄时，预览页面关闭，插件会收到 `winc/pageClosed`，并且释放视图。
- 预览可以渲染普通节点，不限于 `documentView`。
- 命令「在预览中显示」把源文档中光标所在的位置映射到预览，「转到源代码」把预览中最近一次点击的位置映射回源文档。它们和单击预览一样使用 `winc/viewMap` 的 `jump` 目的。

### 文档输入

预览页面的 `winc/pageOpened` 带有 `preview` 对象，路径信息来自源文档。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `preview.document` | 整数 | 源文档的编号，即 `winc/documentOpened` 等通知中的 `document` |
| `preview.revision` | 整数 | 打开页面时源文档的版本 |
| `preview.language` | 字符串 | 匹配时文档的语言标识 |
| `path` | 字符串或 `null` | 源文件的本机路径。未命名文档为 `null` |
| `remote` | 对象或 `null` | SSH 文件为 `{host, path}`，此时 `path` 为 `null`。未命名文档为 `null` |

预览不读取磁盘。Winc 为这个插件和源文档开一个文档订阅，把源文档的内容以 `winc/documentOpened` 和 `winc/documentChanged` 发给插件，规则与清单的 `main.documents` 订阅相同，两者同时存在时共用一个订阅，`main.documents` 本身可以省略。普通的文件权限、16 MiB 的文本限制和文档事件仍然适用，大文件不会被预览。事件的字段见[文本文档](/docs/code-plugins/documents.md)。

源文档的某个版本入队之后，Winc 才对这个版本发出排版请求，请求中的输入为文档输入。

```json
{
  "view": 10,
  "snapshot": 24,
  "page": "typeset",
  "tab": 43,
  "id": "output",
  "input": {"kind": "document", "document": 17, "revision": 109}
}
```

一个典型的预览序列如下，内容取自官方插件 typst。

```text
-> winc/pageOpened {"page":"typeset","tab":43,"preview":{"document":17,"revision":108,"language":"typst"},"path":"/work/report.typ","remote":null}
<- winc/render {"page":"typeset","tab":43,"nodes":[{"type":"documentView","id":"output","version":1,"formats":["svg","rgbaFile","rgbaBase64"],"features":["text","links","sourceMap"]}]}
-> winc/documentOpened {"document":17,"revision":108,"name":"report.typ","path":"/work/report.typ","remote":null,"language":"typst","readOnly":false,"modified":false,"text":"..."}
-> winc/viewLayout #21 {"view":10,"snapshot":24,"page":"typeset","tab":43,"id":"output","input":{"kind":"document","document":17,"revision":108}}
<- #21 {"pages":[{"width":595.3,"height":841.9}],"features":["text","links","sourceMap"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
-> winc/documentChanged {"document":17,"revision":109,"modified":true,"baseRevision":108,"changes":[...]}
-> winc/viewLayout #22 {"view":10,"snapshot":25,"page":"typeset","tab":43,"id":"output","input":{"kind":"document","document":17,"revision":109}}
-> $/cancelRequest {"id":22}
```

要点如下。

- 每次排版请求使用一个新的 `snapshot`。新版本到来时，Winc 取消尚未应答的排版请求和映射请求，对被取消的请求的快照发出 `winc/releaseView`，再对新版本发出新的排版请求。Winc 不做防抖，插件可以自己延迟编译。迟到的应答被忽略。
- 同一个视图同时只有一个有效的排版请求。排版成功后，新的快照替换旧快照，旧快照被释放。新快照到达之前，视图保留一份上一个预览图像，避免闪烁。
- 预览视图的布局必须是只读的，不得返回可编辑的历史。
- 页面带有 `stamp` 时，Winc 可以在新旧快照之间重用相同的图块和文字层，条件见[文档视图的消息](/docs/code-plugins/document-views-protocol.md) 中布局应答的说明。
- 插件无权读取源文档时，预览显示「预览插件无法读取本文档，请检查插件的文件权限。」。权限见[代码插件的权限](/docs/code-plugins/permissions.md)。

### 源文档不变时刷新

预览的结果可能不只取决于源文档，还取决于被包含的文件、图片或插件的设置等。这些输入变化时，源文档的版本不变，Winc 不会自行发出排版请求。插件用 `winc/render` 或 `winc/update` 给节点换一个 `layoutRevision`，即可请求重新排版。

典型的情形是被包含的文件有变化。插件用 [`winc/watchFiles`](/docs/code-plugins/capabilities.md#wincwatchfiles) 监视文件，收到 `winc/filesChanged` 时丢弃自己保留的该文件的内容，再用下一个编号重新渲染页面。下例中，预览原先显示的是版本 109 的快照 26。

```text
-> winc/filesChanged {"files":[{"path":"/work/chapter.typ","remote":null}],"rescan":false}
<- winc/render {"page":"typeset","tab":43,"nodes":[{"type":"documentView","id":"output","version":1,"formats":["svg","rgbaFile","rgbaBase64"],"features":["text","links","sourceMap"],"layoutRevision":1}]}
-> winc/viewLayout #24 {"view":10,"snapshot":27,"page":"typeset","tab":43,"id":"output","input":{"kind":"document","document":17,"revision":109}}
<- #24 {"pages":[{"width":595.3,"height":841.9}],"features":["text","links","sourceMap"],"version":0,"readOnly":true,"canUndo":false,"canRedo":false}
-> winc/releaseView {"view":10,"snapshot":26}
```

- 值是 0 到 9007199254740991 的整数，省略表示 0，其他值使节点无效。Winc 只看编号是否与上一次排版的不同，因此编号不必递增。因其他原因重新渲染页面时要继续给出当前的编号，因为省略它等于把编号改为 0。
- 新的 `winc/viewLayout` 的 `document` 和 `revision` 与之前相同，`snapshot` 是新的。请求中不含 `layoutRevision`。视图和缩放保持不变，新快照就绪之前，屏幕上保留之前的预览图像。
- 同一版本已在进行的排版请求不会被取消。Winc 在它得到应答之后再发出下一个，其间到来的多个编号合并为这一个请求。
- 源文档的版本同时变化时，一个排版请求同时覆盖两者。
- 不可见的视图在重新显示时才请求排版。
- 排版失败之后，新的编号会再次请求排版，不需要源文档有新版本。错误条保留到应答到达。Winc 因插件繁忙（`-32005`）而等待重试时，仍须等到重试的时刻。
- 只有预览使用这个编号。文件页面和没有文件的页面中的视图忽略它。

可以用 `nodeProperties["documentView"]` 是否含有 `layoutRevision` 检测这一功能。不支持它的 Winc 忽略这个字段。

### 诊断与错误条

排版失败时，插件对 `winc/viewLayout` 返回错误，并可以在 `error.data.diagnostics` 中给出诊断。

```json
{
  "code": -32007,
  "message": "Compilation failed",
  "data": {
    "diagnostics": [
      {
        "path": "/work/report.typ",
        "remote": null,
        "line": 18,
        "column": 12,
        "endLine": 18,
        "endColumn": 18,
        "severity": "error",
        "message": "Unknown variable"
      }
    ]
  }
}
```

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `path`、`remote` | 字符串或对象 | 否 | 诊断所在的文件，规则同文件位置。都省略或都为 `null` 时表示源文档本身 |
| `line` | 整数 | 是 | 起始行，从 1 开始 |
| `column` | 整数 | 是 | 起始列，按 Unicode 字符数，从 1 开始 |
| `endLine`、`endColumn` | 整数 | 否 | 结束位置，不含，默认等于起始位置 |
| `severity` | 字符串 | 否 | `error`、`warning`、`information`（也接受 `info`）或 `hint`，默认 `error` |
| `message` | 字符串 | 是 | 诊断文字，最多 1024 个字符，控制字符以空格代替 |

- `diagnostics` 最多取前 100 项，缺少必需字段的项被丢弃。
- 属于源文档的诊断同时显示在编辑器中，来源是插件的标识，不属于源文档的诊断只出现在错误条的列表中。
- 排版失败时，最近一次成功的快照仍然保持显示。预览顶部出现一条错误条，文字为 `error.message`。已有成功的快照时改为「预览版本 { revision }　{ message }　查看诊断（{ count }）」，其中版本是仍在显示的那一份。没有成功的快照时，错误条自动展开。
- 点击错误条展开或折叠诊断列表，滚轮滚动列表，点击一项跳转到对应位置。属于其他文件的项按 `winc/openFile` 的检查规则打开。列表每行高 26 个逻辑像素，最多显示 100 行。
- 新版本到来时，旧的错误和诊断被清除。排版请求返回错误码 `-32005` 或 `-32001` 的处理见上文的[重试与取消](#重试与取消)，其他错误码不会自动重试，等待下一个版本或新的 `layoutRevision`。

### 位置映射

声明了 `sourceMap` 并在布局中保留该功能的预览，可以在预览滚动、编辑器滚动、点击和跳转命令之间同步位置。消息 `winc/viewMap` 的字段见[文档视图的消息](/docs/code-plugins/document-views-protocol.md)。滚动同步只在分栏显示、并且预览显示的就是源文档最新已投递的版本时进行。源文档只占一部分页面时，布局应答在 `sourceRange` 中给出它的开头和结尾，使编辑器的两端对应正确的页面。

只是换用新的快照不会让预览滚动，无论它来自新版本还是新的 `layoutRevision`。从两侧上次对齐或用户上次滚动预览起，编辑器没有滚动过时，预览保持自己的滚动位置，否则预览重新与编辑器对齐。

## 限制

下表的数值来自 `capabilities.documentView.limits` 和 Winc 的实现。

| 名称 | 数值 | 含义 |
| --- | --- | --- |
| `mounts` | 32 | 每个窗口同时挂载的视图数 |
| `hiddenSeconds` | 300 | 隐藏的可释放视图被释放前的时间 |
| `layoutSeconds` | 60 | 排版和还原请求的超时 |
| `editSeconds` | 30 | 编辑请求的超时 |
| `readSeconds` | 5 | 图块、文字层、批注层和映射请求的超时 |
| `cancelGraceSeconds` | 120 | 已取消的请求占用额度的最长时间 |
| `pages` | 4096 | 一份文档的页数，至少 1 页 |
| `pageSide` | 1000000 | 页面宽和高的上限，单位为页面单位，须为正数 |
| `pixelSide` | 131072 | 整页光栅每边的像素上限 |
| `tileSide` | 512 | `rgbaFile` 图块的边长上限 |
| `inlineTileSide` | 256 | `rgbaBase64` 图块的边长上限 |
| `tileRequests` | 4 | 每个插件进程的图块并发请求数 |
| `layerBytes` | 524288 | 一条文字层、批注层或编辑应答的 JSON 字节上限 |
| `pageTextBytes` | 262144 | 一页文字层的 UTF-8 字节上限 |
| `pageClusters` | 65536 | 一页的字簇数上限 |
| `pageLinks` | 4096 | 一页的链接数上限 |
| `pageObjects` | 2048 | 一页的批注对象数上限 |
| `strokePoints` | 4096 | 一条笔画的点数上限 |
| `textBoxCharacters` | 10000 | 一个文本批注的字符数上限 |
| `fileBytes` | 268435456 | 文件输入和暂存保存的上限，256 MiB |

另有与视图相关的窗口预算。暂存的输入文件和图块合计最多占用 512 MiB，保存时发布的文件另有 512 MiB。文件输入在复制之前先预留已知的文件大小，不知道大小时预留 256 MiB。额度不足时，请求等待。

## 错误与提示

插件对不同请求返回错误时，Winc 的反应不同。`error.message` 在可显示时会显示给用户。

| 请求 | 错误或不合格的应答 | Winc 的反应 |
| --- | --- | --- |
| `winc/viewLayout` | 任意错误码，繁忙与超出限制的情形见上文 | 显示 `error.message`，并弹出同样内容的错误通知。预览改为显示错误条 |
| `winc/viewLayout` | 应答格式无效，页数或尺寸超出限制，输入文件超过 256 MiB | 显示「无法打开文档视图。」，并在输出记录中写入拒绝记录「Winc 已拒绝文档视图请求 N 或其应答。 应答格式无效或超出视图限制。」 |
| `winc/viewTile` | 错误或应答的字节数不符 | 5 秒内不再请求同一个图块 |
| `winc/viewTile`（`svg`） | 错误或 SVG 被拒绝 | 该页改用栅格格式，只能使用矢量页时提示「无法显示此矢量页。」 |
| `winc/viewLayer`（文字） | 错误或应答不合格 | 该页不再请求文字层，首次时提示「此页的文字不可用。」 |
| `winc/viewLayer`（批注） | 错误或应答不合格 | 该页不再请求批注层，提示「无法打开文档视图。」 |
| `winc/viewEdit` | 错误 | 丢弃本次编辑，把 `error.message` 作为错误通知显示。文本框的草稿恢复为可继续编辑 |
| `winc/viewEdit` | 应答格式无效，或版本、序号不符 | 批注状态不可核实，提示「无法核实批注状态。请关闭并重新打开文件以重新载入。」，之后不再发出编辑 |
| `winc/revert` | 错误 | 保留原快照，把 `error.message` 作为错误通知显示 |
| `winc/revert` | 应答不合格 | 保留原快照，提示「文件已更改或无法确认原有内容。请使用「另存为」保存新副本。」 |
| `winc/viewMap` | 错误，`null`，或应答不合格 | 忽略，不滚动也不跳转，并在输出记录中写入拒绝记录 |

页面本身的排版超出窗口的内存预算时，页面顶部显示「此页面超出了窗口的排版内存上限。」，这是所有页面共同的限制，见[页面节点](/docs/code-plugins/nodes.md)。

用户操作触发的提示如下。

| 提示 | 出现的时机 |
| --- | --- |
| 批注队列已满，请等待当前编辑完成。 | 待发送的编辑超过 32 个或 2 MiB |
| 再次选择恢复即可放弃未保存的批注。 | 第一次选择「恢复为磁盘上的文件」 |
| 此页面已无法保存。最近的恢复副本可能不包含最新修改。 | 插件进程已停止，页面保留了未保存的内容 |

插件进程以外的所有视图请求、应答和被拒绝的原因，都可以在插件的输出记录中查看，记录的写法如下。

| 记录 | 含义 |
| --- | --- |
| Winc 已拒绝文档视图请求 N 或其应答。 原因 | 应答被拒绝，原因是插件的 `error.message` 或「应答格式无效或超出视图限制。」 |
| 文档视图请求 N 已超时。 | 请求超时 |
| Winc 已丢弃文档视图请求 N 的迟到应答。 | 应答到达前请求已被取消 |

## 实现清单

编写使用文档视图的代码插件时，可以对照下面的清单。

- 在 `winc/initialize` 中读取 `capabilities.documentView`，取格式和功能的交集，不满足时渲染一个提示节点。
- 在清单中声明启动进程所需的权限。读取 Winc 提供的输入文件、填写暂存的图块和输出文件不需要 `file` 权限，官方插件 image-annotator 的清单只有 `process` 权限。预览或插件自己读取其他文件时才需要，见[代码插件的权限](/docs/code-plugins/permissions.md)。
- 对每个 `winc/viewLayout` 在应答之前读完输入文件，之后不再访问它。
- 页面尺寸为正有限数，按旋转和裁剪后的视觉顺序给出，单位自选，但整个视图须一致。
- 图块的字节数严格等于宽乘高乘 4。
- 记录每个 `(view, snapshot)` 的状态，收到 `winc/releaseView` 立即释放。
- 对被取消的请求尽早停止工作，对繁忙的情形返回 `-32005`。
- 编辑请求须校验 `snapshot`、`version` 和 `sequence`，过时的请求返回错误而不修改文档。
- 保存时只写 `output.path`，应答精确的字节数，不要自己发布文件。
- 在 `winc/viewEdit` 应答之后发出 `winc/setDirty`，参数中的 `version` 与应答相同。

另见[进程的生命周期](/docs/code-plugins/lifecycle.md) 对进程退出和重启时视图的处理，以及[协议](/docs/code-plugins/protocol.md) 中的传输、错误码和限制。
