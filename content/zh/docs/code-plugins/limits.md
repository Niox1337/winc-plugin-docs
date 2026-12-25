---
title: "协议限额"
weight: 70
aliases:
  - "/docs/code-plugins/protocol-reference/"
---

`winc/initialize` 的 `capabilities.limits` 把这个版本的 Winc 使用的各项限额告知插件进程，见[协议](/docs/code-plugins/protocol.md)。本页逐项列出每个键的值、单位和含义。数值取自 Winc 中各读取器和运行时的实际常量，没有写进 `limits` 的限制不在本页。

- 插件应当在运行时读取 `limits`，而不是把这些数字写死在代码里。新版本的 Winc 可以调整其中的值。
- 单位按键名或下表的「值」一列标明。以 `Seconds` 结尾的键是秒，以 `Ms` 结尾的键是毫秒，以 `Bytes` 结尾的键是字节。文字长度没有特别说明时按字符计，不按字节计。
- **达到限额时的处理因项目而异。** 多数页面和节点的限制把超出的部分丢弃并写入输出记录，请求的限制返回错误码，见[Winc 返回的错误码](/docs/code-plugins/protocol.md#winc-返回的错误码)。
- 以 MiB 表示的值是 1048576 字节的倍数，KiB 是 1024 字节的倍数。

## 消息与标识

| 键                | 值                           | 含义                                                                                         |
| ----------------- | ---------------------------- | -------------------------------------------------------------------------------------------- |
| `message`         | 4194304 字节（4 MiB）        | `winc/render`、`winc/update`、`winc/putImage` 的正文上限，也是读取任何一帧的上限             |
| `messageOther`    | 1048576 字节（1 MiB）        | 其他通知、请求和应答的正文上限                                                               |
| `requestIdBytes`  | 1024 字节                    | 字符串形式的请求标识的上限，按 JSON 解码后的 UTF-8 字节数计                                   |
| `oversizedIdBytes`| 1024 字节                    | 超过 `message` 的帧中，Winc 扫描顶层标识时接受的标识上限                                     |
| `integer`         | 9007199254740991             | 请求标识、文档号、版本号等整数的最大值，即 JSON 能精确表示的最大整数                         |
| `position`        | 4294967295                   | 文本中行号和列号的最大值，从 1 起                                                            |
| `methodLog`       | 100 个字符                   | 写入输出记录的方法名保留的字符数                                                             |
| `retryMs`         | 20 毫秒                      | 写入队列暂时放不下时，Winc 重试投递的间隔                                                    |

## 页面与标签页

| 键                 | 值                         | 含义                                                                                                  |
| ------------------ | -------------------------- | ----------------------------------------------------------------------------------------------------- |
| `pages`            | 32 个                      | 清单中一个插件最多声明的页面数                                                                         |
| `pageOpens`        | 32 个                      | 清单中一个页面的 `opens` 最多列出的文件名模式数                                                        |
| `documentLanguages`| 64 个                      | 清单中 `main.documents` 最多列出的语言数                                                               |
| `pageTabs`         | 1024 个                    | 一个窗口同时持有的插件页面标签数，含侧栏页面、收缩栏页面、面板页面和停靠页面                                       |
| `pageRequests`     | 8 个                       | 同一个窗口同时等待应答的 `winc/save` 与 `winc/revert` 请求数                                           |
| `pageSeconds`      | 60 秒                      | `winc/save` 等待应答的时限                                                                              |
| `checkpointBytes`  | 65536 字节（64 KiB）       | `winc/setDirty` 的 `checkpoint` 的 UTF-8 字节数上限                                                    |
| `pageMetadata`     | 8388608 字节（8 MiB）      | 一个页面的节点存储、文字、子容器、索引、富文本段、链接目标、树的项、排版数据和图片元数据合计的上限             |
| `pageBlocks`       | 4096 个                    | 一个页面中 Markdown、数学公式和表格的排版块合计，含嵌套和生成的块                                      |
| `pageText`         | 1000000 个字符             | 一个页面中全部节点的文字合计，输入框和可编辑代码框按当前值计                                           |
| `windowFieldText`  | 16000000 个字符            | 一个窗口内各标签的输入框和可编辑代码框文字的合计，含已脱离进程的页面                                    |
| `nodes`            | 4096 个                    | 一个页面保留的节点数                                                                                   |
| `scannedNodes`     | 16384 个                   | 一条消息中最多检查的节点数，无效节点和嵌套的节点也计入                                                 |
| `depth`            | 8 层                       | 节点的嵌套层数                                                                                         |
| `controls`         | 4096 个                    | 一个页面的控件数，包括按钮、输入框、可编辑代码框、复选框、选择、滑块、播放控件、带 `id` 的链接、标签组、树、动画和可点击的容器 |
| `inputs`           | 64 个                      | 一个页面的普通输入框数                                                                                 |
| `codeInputs`       | 1024 个                    | 一个页面的可编辑代码框数                                                                               |
| `declaredKeys`     | 16 个                      | 一个输入框的 `keys` 最多声明的按键数                                                                   |
| `playTimers`       | 4096 个                    | 一个窗口同时播放的播放控件数，含隐藏的标签                                                             |

节点各字段的详细规则见[页面节点](/docs/code-plugins/nodes.md)。

## 节点与文字

| 键              | 值                       | 含义                                                                           |
| --------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `id`            | 128 个字符               | 节点标识的长度，更长的标识被忽略                                                |
| `title`         | 80 个字符                | 页面标签标题的长度                                                              |
| `text`          | 2000 个字符              | 标题、按钮文字和列表项的长度                                                    |
| `richText`      | 100000 个字符            | 一个文字段落（`text` 节点）的长度                                               |
| `spans`         | 10000 个                 | 一个段落的文字段数                                                              |
| `spanLinks`     | 64 个                    | 一个页面中富文本和 Markdown 的链接合计                                          |
| `tooltip`       | 500 个字符               | 悬停提示的长度                                                                  |
| `fieldText`     | 10000 个字符             | 普通输入框的文字长度，`winc/setInput` 的值超过时被拒绝                          |
| `codeText`      | 100000 个字符            | 可编辑代码框的文字长度                                                          |
| `codeHighlight` | 50000 个字符             | 代码框语法着色的字符数，更长的代码画成纯文字                                    |
| `codeLines`     | 30 行                    | 代码框显示的行数，更长的内容在框内滚动                                          |
| `language`      | 32 个字符                | 代码块的语言标识的长度                                                          |
| `listItems`     | 100 项                   | 一个列表的项数                                                                  |
| `tabs`          | 64 个                    | 一个标签组保留的子节点数                                                        |
| `treeItems`     | 10000 项                 | 一个页面全部树的项数合计                                                        |
| `treeDepth`     | 32 层                    | 一棵树的各项的嵌套层数                                                          |
| `treeItemId`    | 1024 个字符              | 树的项的 `id` 的长度，更长的项被丢弃                                            |
| `treeItemText`  | 2000 个字符              | 树的项的 `text`、`detail` 和 `file` 各自的长度                                  |
| `gap`           | 64                       | 容器子节点间距的最大值，单位为逻辑像素                                          |
| `options`       | 100 项                   | 非下拉的选择控件的选项数                                                        |
| `dropdown`      | 1000 项                  | 下拉菜单的选项数                                                                |
| `playMs`        | 30 毫秒                  | 播放控件 `interval` 的最小值                                                    |
| `markdown`      | 262144 字节（256 KiB）   | `markdown` 节点的 `source` 长度                                                 |
| `math`          | 10000 个字符             | `math` 节点的 `latex` 长度                                                      |
| `tableCells`    | 10000 个                 | 一个表格的单元格数，按最宽的一行乘以行数计                                      |
| `tableColumns`  | 256 列                   | 一个表格的列数                                                                  |
| `pageTableCells`| 50000 个                 | 一个页面全部表格的单元格合计，含嵌套的 Markdown 和 HTML 表格                    |
| `cellText`      | 2000 个字符              | 一个表格单元格的文字长度                                                        |

## 图片

| 键                | 值                          | 含义                                                                                             |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------------ |
| `image`           | 3000000 字节                | 一张位图解码 base64 之后的字节数                                                                 |
| `svg`             | 2097152 字节（2 MiB）       | SVG 源文本的字节数                                                                               |
| `images`          | 67108864 字节（64 MiB）     | 一个进程的图片存储和页面内联图片合计的字节数，超出时先清除没有页面引用的图片，仍放不下则拒绝     |
| `imageEntries`    | 4096 个                     | 一个进程的图片存储的条目数                                                                       |
| `imageKey`        | 128 个字符                  | 图片的 `key` 的长度                                                                              |
| `imagePixels`     | 16000000 个                 | 位图的像素数，超过时在解码之前被拒绝                                                             |
| `imageSide`       | 2560 像素                   | 位图较长一边保留的像素数                                                                         |
| `imageBox`        | 4096                        | 图片显示时宽和高的上限，单位为逻辑像素                                                           |
| `imageSizes`      | 4 种                        | 每张图片保留的不同显示尺寸数                                                                     |
| `imageJobs`       | 4 个                        | 同时进行的图片解码和绘制任务数                                                                   |
| `displayBytes`    | 134217728 字节（128 MiB）   | 一帧登记的各尺寸像素合计的上限                                                                   |
| `hotspots`        | 1000 个                     | 一张图片读取的热区数                                                                             |
| `hotspotCoordinate`| 100000                     | 热区坐标的绝对值上限，单位为逻辑像素，超出时取这个值                                             |
| `frames`          | 500 帧                      | 一个动画的帧数                                                                                   |
| `frameMs`         | 16 毫秒                     | 动画每帧停留时间的最小值                                                                         |
| `maxFrameMs`      | 4294967295 毫秒             | 动画每帧停留时间的最大值                                                                         |
| `frameLabel`      | 200 个字符                  | 动画每帧标签的长度                                                                               |

## 文档

| 键                     | 值                          | 含义                                                                                              |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------------------------------- |
| `documentBytes`        | 16777216 字节（16 MiB）     | `winc/getEditor` 读取和 `winc/applyEdit` 插入的文字、`winc/setSelection` 的文档，以及跟踪的文本缓冲区的上限                   |
| `edits`                | 1000 处                     | 一条 `winc/applyEdit` 或一个 `winc/format` 应答的修改数                                           |
| `editTabs`             | 1024 个                     | 核对编辑权限时检查的页面数和文档数各自的上限                                                      |
| `editSeconds`          | 30 秒                       | 用户操作插件之后，`winc/applyEdit` 可以使用的时限                                                 |
| `interactionSeconds`   | 5 秒                        | 用户操作插件之后，`winc/openUrl`、`winc/openFile` 等可以使用的时限                                |
| `revisions`            | 64 个                       | `winc/setColors`、`winc/setLineMarks` 的 `revision` 必须是 Winc 最近发给进程的多少个版本之一      |
| `changes`              | 256 处                      | 给插件的增量同步允许积压的修改数，超过时改发整份文本                                              |
| `changeBytes`          | 65536 字节（64 KiB）        | 给插件的增量同步允许积压的插入文字的字节数，超过时改发整份文本                                    |
| `subscriptionsPerTurn` | 32 个                       | Winc 每一轮核对的文档订阅数                                                                       |
| `documentBytesPerTurn` | 16777216 字节（16 MiB）     | Winc 每一轮提交给进程的文档文字的字节数                                                           |
| `readBytesPerSecond`   | 33554432 字节（32 MiB）     | `winc/getEditor` 与 `winc/getSymbols` 合计每个插件每秒读取的字节数。每次读取按请求的文字和保留的存储中较大者加开销计      |
| `selections`           | 1000 个                     | 一条 `winc/selectionChanged` 的选区数                                                     |
| `setSelections`        | 10000 个                    | 一条 `winc/setSelection` 的选区数                                                         |
| `selectionMs`          | 50 毫秒                     | 两条 `winc/selectionChanged` 之间的最短间隔                                               |

## 颜色与标记

| 键                | 值                          | 含义                                                                                       |
| ----------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `colors`          | 100000 段                   | 一条 `winc/setColors` 的颜色段数                                                           |
| `colorKinds`      | 64 种                       | 一条 `winc/setColors` 的 `kinds` 个数                                                      |
| `storedColors`    | 500000 段                   | 一个插件对一个文档保留的颜色段数                                                           |
| `decorationBytes` | 67108864 字节（64 MiB）     | 一个窗口内颜色、行标记和行标注共用的字节限额，先回收不可见的文档                                   |
| `marks`           | 10000 个                    | 一条 `winc/setFileMarks` 或 `winc/setLineMarks` 的标记数                                   |
| `fileMarks`       | 100000 个                   | 一个插件保留的文件标记数                                                                   |
| `markPathBytes`   | 4096 字节                   | 文件标记的路径解析之后的字节数                                                             |
| `markDepth`       | 128 段                      | 文件标记的路径的组成部分数                                                                 |
| `markPrefixes`    | 200000 个                   | 一个插件的文件标记共用的路径前缀数                                                         |
| `markStorageBytes`| 16777216 字节（16 MiB）     | 一个插件的文件标记存放路径各段名称的字节数                                                 |
| `decorations`     | 10000 项                    | 一条 `winc/setDecorations` 的项数                                                          |
| `decorationText`  | 200 个字符                  | 行标注的文字的长度                                                                         |
| `decorationTooltip` | 1000 个字符               | 行标注的悬停提示的长度                                                                     |
| `decorationMenu`  | 32 项                       | 一个行标注的菜单的项数                                                                     |
| `decorationIcons` | 64 个                       | 一条 `winc/setDecorations` 使用的不同 SVG 文件数                                           |
| `diagnosticFiles` | 100 个                      | 一条 `winc/setDiagnostics` 的文件数                                                        |
| `diagnostics`     | 10000 个                    | 一个插件保留的问题数                                                                       |

## 文件

| 键                     | 值                        | 含义                                                                                               |
| ---------------------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| `inlineFileBytes`      | 16777216 字节（16 MiB）   | 一次内联读写的普通文件的字节数，也是比较文件时每一侧的上限                                         |
| `chunkBytes`           | 524288 字节（512 KiB）    | 分块读写时每一块解码后的字节数                                                                     |
| `transfersPerDirection`| 1 个                      | 一个进程同时进行的分块读和分块写各一个                                                             |
| `fileSeconds`          | 60 秒                     | 一次文件读写的时限                                                                                 |
| `fileJobs`             | 8 个                      | 一个插件同时进行的文件请求数                                                                       |
| `diffId`               | 256 个字符                | `winc/showDiff` 的 `id` 的长度                                                                     |
| `diffJobs`             | 8 个                      | 一个插件同时进行的 `winc/showDiff` 请求数                                                          |
| `filePatterns`         | 64 个                     | `winc/watchFiles` 的模式数                                                                         |
| `filePatternBytes`     | 256 字节                  | 一个模式的长度                                                                                     |
| `changedFiles`         | 1000 个                   | 一条 `winc/filesChanged` 的位置数，更多时以 `rescan` 告知                                          |

## 运行

| 键                 | 值                          | 含义                                                                   |
| ------------------ | --------------------------- | ---------------------------------------------------------------------- |
| `runJobs`          | 8 个                        | 一个插件同时进行的 `winc/run` 请求数                                   |
| `argv`             | 1024 个                     | `winc/run` 的参数个数，含程序名                                        |
| `stdin`            | 524288 字节（512 KiB）      | `winc/run` 的标准输入文字的字节数                                      |
| `output`           | 4194304 字节（4 MiB）       | `winc/run` 每路输出保留的字节数，超过的部分被丢弃                      |
| `runSeconds`       | 600 秒                      | `winc/run` 的 `timeout` 的最大值                                       |
| `defaultRunSeconds`| 60 秒                       | `winc/run` 省略 `timeout` 时的时限                                     |
| `terminals`        | 32 个                       | 一个插件用 `winc/openTerminal` 持有的终端数，含已结束的                |
| `terminalReads`    | 8 个                        | 一个插件同时进行的 `winc/terminalOutput` 请求数                        |
| `terminalEnv`      | 128 项                      | `winc/openTerminal` 的 `env` 的项数                                    |
| `terminalOutput`   | 1048576 字节（1 MiB）       | `winc/terminalOutput` 的 `limit` 的最大值和默认值                      |

## 语言服务器与补全

| 键                          | 值                       | 含义                                                                                         |
| --------------------------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| `lspRequests`               | 8 个                     | 一个插件同时进行的 `winc/lspRequest` 请求数                                                  |
| `lspRequestMs`              | 30000 毫秒               | `winc/lspRequest` 的时限                                                                     |
| `lspResultBytes`            | 4194304 字节（4 MiB）    | 语言服务器返回的结果的字节数上限，超过时不交给插件，应答 -32001                              |
| `completionItems`           | 500 个                   | `winc/completion` 应答中保留的候选数，超出的被略去                                           |
| `completionTransformItems`  | 2000 个                  | `transform` 为 `true` 时 Winc 发给插件的服务器候选数                                         |
| `completionReplyBytes`      | 262144 字节（256 KiB）   | `winc/completion` 应答正文的上限                                                             |
| `completionItemEdits`       | 16 处                    | 一个候选的 `additionalEdits` 的条数                                                          |
| `completionMs`              | 1000 毫秒                | `winc/completion` 的时限                                                                     |
| `completionTransformMs`     | 300 毫秒                 | `transform` 为 `true` 时的时限                                                               |
| `completionTriggerCharacters`| 16 个                   | 清单中 `main.completion.triggerCharacters` 最多列出的字符数                                  |

## 格式化与编辑器命令

| 键               | 值             | 含义                                                                                     |
| ---------------- | -------------- | ---------------------------------------------------------------------------------------- |
| `formatMs`       | 30000 毫秒     | 「格式化文档」和「格式化所选内容」时 `winc/format` 的时限，含启动进程的时间              |
| `formatOnSaveMs` | 3000 毫秒      | 保存时 `winc/format` 的时限，含启动进程的时间                                            |
| `sendKeysBytes`  | 256 字节       | `winc/sendKeys` 的 `keys` 的字节数                                                       |

## 提示与状态栏

| 键              | 值         | 含义                                                                  |
| --------------- | ---------- | --------------------------------------------------------------------- |
| `pickItems`     | 1000 项    | `winc/showPick` 的项数                                                |
| `promptTitle`   | 100 个字符 | `winc/showPick` 和 `winc/showInput` 的标题长度                        |
| `promptLabel`   | 200 个字符 | 每项的文字和说明、输入框的提示的长度                                  |
| `prompts`       | 1 个       | 一个插件同时打开的选择、输入或选择文件提示数                          |
| `chooseExtensions` | 16 项   | `winc/chooseFile` 的 `extensions` 项数                                |
| `dropFiles`     | 32 个      | 一次放下或一次 `winc/chooseFile` 交给插件的文件数                     |
| `grantedFiles`  | 256 个     | 一个进程同时保留读取授权的文件数，超出时放弃最早的                    |
| `pastedImages`  | 8 个       | 一次粘贴发给插件的图片文件数                                          |
| `statusItems`   | 4 个       | 一个插件同时显示的状态栏文字项数                                      |
| `statusId`      | 64 个字符  | 状态栏文字项的 `id` 的长度                                            |
| `statusText`    | 48 个字符  | 状态栏文字项显示的字符数，更长的截短并以省略号结尾                    |
| `statusTooltip` | 500 个字符 | 状态栏文字项的悬停提示的长度                                          |
| `badgeTooltip`  | 200 个字符 | `winc/setBadge` 的 `tooltip` 的长度                                   |
| `secretReads`   | 8 个       | 一个插件同时等待的 `winc/getSecret` 请求数                            |

## 通知与地址

| 键              | 值           | 含义                                                      |
| --------------- | ------------ | --------------------------------------------------------- |
| `notice`        | 500 个字符   | `winc/notify` 的 `message` 保留的长度                     |
| `notices`       | 5 条         | 一个插件在 `noticeSeconds` 内最多显示的提示数             |
| `noticeSeconds` | 10 秒        | 统计提示数的时间范围                                      |
| `url`           | 2048 个字符  | `winc/openUrl` 的地址长度                                 |

## 进程、队列与时间

| 键                 | 值                          | 含义                                                                                       |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------------ |
| `idleSeconds`      | 300 秒                      | 没有页面、跟踪的文档、状态栏文字项和未完成请求的进程，经过这段时间后被请求退出             |
| `exitSeconds`      | 2 秒                        | 发出 `winc/exit` 之后等待进程自行退出的时间，超时后 Winc 终止进程                          |
| `crashes`          | 3 次                        | 非预期退出达到这个次数后，Winc 不再自动启动进程                                            |
| `crashSeconds`     | 60 秒                       | 统计 `crashes` 的时间范围                                                                  |
| `crashHistory`     | 256 条                      | 一个窗口保留的最近退出记录数                                                               |
| `invalidMessages`  | 1000 条                     | 一个进程累计发来的无效消息超过这个数时被停止                                               |
| `startupMessages`  | 256 条                      | 进程启动之前最多排队的消息数，指向自己页面的动作与它们共用这个限额                         |
| `startupBytes`     | 16777216 字节（16 MiB）     | 启动队列的字节上限                                                                         |
| `batch`            | 64                          | Winc 每一轮处理的插件消息条数，也是启动后恢复页面和广播页面内容的一批所含的页面数         |
| `replyBytes`       | 33554432 字节（32 MiB）     | 等待交给写入线程的应答的预留空间，按编码前计                                               |
| `incomingMessages` | 1024 条                     | 接收队列的条目数                                                                           |
| `incomingBytes`    | 16777216 字节（16 MiB）     | 接收队列的字节数，含正文、解码后的页面结构、负载、索引和内嵌图片字节                       |
| `outgoingMessages` | 1024 条                     | 写入队列的消息数                                                                           |
| `outgoingBytes`    | 33554432 字节（32 MiB）     | 写入队列编码前的字节数，含正在写入的一条                                                   |
| `logLineBytes`     | 16384 字节（16 KiB）        | 标准错误一行保留的字节数，超出部分以省略号取代                                             |
| `drainMs`          | 200 毫秒                    | 进程退出之后等待剩余输出被读完的最长时间                                                   |
