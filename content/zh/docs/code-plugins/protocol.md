---
title: "协议"
weight: 60
---

插件进程与 Winc 之间使用 JSON-RPC 2.0 通信。消息经标准输入和标准输出传递，每条消息带 `Content-Length` 报头，帧格式与语言服务器协议（LSP）相同。本页说明传输与帧格式、请求标识、初始化与退出、错误码、取消、顺序与排队，以及不属于其他页面的几条消息，末尾给出两个方向上全部消息的索引和一个完整的会话示例。各消息的参数和应答由索引中所列的页面说明。

本页的数值对应 `capabilities.revision` 为 45 的 Winc。限额的完整清单见[协议限额](/docs/code-plugins/limits.md)。进程何时启动、何时退出、崩溃后如何处理见[进程的生命周期](/docs/code-plugins/lifecycle.md)。每个窗口对每个插件至多运行一个插件进程，进程在第一次需要时启动，空闲五分钟后被请求退出。

## 传输

### 管道

Winc 直接运行 `main.command` 给出的程序（见[代码插件的清单](/docs/code-plugins/manifest.md)），不经过 shell。三条管道的用法如下。

| 管道     | 方向            | 用法                                                         |
| -------- | --------------- | ------------------------------------------------------------ |
| 标准输入 | Winc 到插件进程 | 接收帧                                                       |
| 标准输出 | 插件进程到 Winc | 只写帧。其他内容会被当作报头解析，可能使 Winc 无法继续读取   |
| 标准错误 | 插件进程到 Winc | 日志，每行写入插件的输出记录，见下文的[日志输出](#日志输出)             |

向标准输出写帧后要立即刷新缓冲区。调试文字一律写到标准错误。

### 帧格式

一条消息是一帧，由报头、空行和正文组成。

```text
Content-Length: 78\r\n
\r\n
{"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"hello","tab":7}}
```

正文是 UTF-8 编码的 JSON 文本，`Content-Length` 是正文的字节数而不是字符数。Winc 发出的帧只有 `Content-Length` 一个报头字段。插件进程读取时应忽略其他报头字段（例如 `Content-Type`），并按字节数读取正文，不要依赖一次读取就得到完整的一帧。Winc 发出的消息可以很大（应答的总量上限是 32 MiB，见 `replyBytes`），读取端不要把单帧上限设为 1 MiB。

Winc 读取插件进程发来的帧时接受的语法如下。

| 规则 | 内容 |
| ---- | ---- |
| 报头行 | 每行以 `\r\n` 结尾，只含 ASCII 字符，形如 `名称: 值`。报头以单独的空行 `\r\n` 结束 |
| `Content-Length` | 字段名不区分大小写。值去掉两端空白后只能由十进制数字组成，必须恰好出现一次。其他报头字段被忽略 |
| 报头长度 | 整个报头至多 8 KiB |
| 报头之前的内容 | 第一个报头字段之前，不是报头且以换行结尾的行被丢弃，例如插件启动的子程序写到标准输出的提示。已经读到报头字段之后，无效的行使读取失败 |
| 正文长度 | 至多 4 MiB。更大的帧被整帧读出并丢弃，读取可以继续，见下文的[消息大小](#消息大小) |
| 正文编码 | 必须是有效的 UTF-8，否则整帧被跳过 |

以下情况使 Winc 无法在流中重新定位下一帧，Winc 因而停止插件进程，并在输出记录和页面中报告传输失败。这些情况是 `Content-Length` 缺失、重复或不是数字，报头超过 8 KiB 仍没有空行，不符合报头形式的行出现在报头字段之后，帧在正文中途结束。这种停止按非预期退出计数，见[进程的生命周期](/docs/code-plugins/lifecycle.md)。标准输出被关闭而进程仍在运行时，Winc 稍后同样停止它。

官方 Rust 库 `winc-plugin` 的 `wire` 模块给出了插件一侧的读写实现。它读取的帧至多 100 MiB，遇到无效的报头时把输入当作已经结束，写出时一次写完报头和正文并刷新。

### 消息的形式

| 种类     | 字段                                 | 说明                                                      |
| -------- | ------------------------------------ | --------------------------------------------------------- |
| 请求     | `jsonrpc`、`id`、`method`、`params`  | 要求对方应答                                              |
| 通知     | `jsonrpc`、`method`、`params`        | 没有应答                                                  |
| 成功应答 | `jsonrpc`、`id`、`result`            | `id` 与请求相同                                           |
| 错误应答 | `jsonrpc`、`id`、`error`             | `error` 是 `{code, message}`，可带 `data`                 |

- 消息必须是 JSON 对象，数组（批量消息）不被支持，按无效消息处理。
- **Winc 以 `id` 区分请求和通知。** 有 `id`（数字或字符串）的是请求，没有 `id` 或 `id` 为 `null` 的是通知。同一个方法名按这个规则解释。把只能作为通知的方法（例如 `winc/notify`）加上 `id` 发送，得到 -32601。把只能作为请求的方法（例如 `winc/getEditor`）不带 `id` 发送，被当作未知的通知。
- 通知必须带 `params`，没有字段时写 `{}`。请求缺少 `params` 时按 `null` 处理，因此有必需字段的方法返回 -32602。Winc 发出的 `winc/workspaceChanged` 在没有打开文件夹时 `params` 为 `null`，读取时要允许这种情况。
- 插件进程发出的每条消息都应带 `"jsonrpc":"2.0"`。Winc 对多数消息不检查这个字段，但文档视图相关请求的应答缺少它时会被丢弃。

### 请求标识

两个方向的标识互相独立，插件的 `1` 与 Winc 的 `1` 是两个不同的请求。

| 发出方   | 允许的 `id`                                                                                     |
| -------- | ----------------------------------------------------------------------------------------------- |
| Winc     | 正整数，不超过 9007199254740991，在一次进程运行内不重复。应答时原样写回                        |
| 插件进程 | 绝对值不超过 9007199254740991 的整数，或解码后不超过 1024 个 UTF-8 字节的字符串。Winc 原样写回 |

标识的类型、范围或字符串长度无效时，Winc 忽略这条消息，不发出任何应答，并把它计为无效消息。因此过长的字符串标识得不到错误应答。插件应使自己未完成的请求标识互不相同，否则应答和 `$/cancelRequest` 无法区分它们。

插件对 Winc 请求的应答必须用 Winc 给出的数字标识，Winc 只识别正整数标识的应答。

### 消息大小

| 消息                                                      | 正文上限 | 说明                                        |
| --------------------------------------------------------- | -------- | ------------------------------------------- |
| `winc/render`、`winc/update`、`winc/putImage`             | 4 MiB   | 即 `capabilities.largeMessages` 列出的方法 |
| 其他通知、请求，以及插件对 Winc 请求的应答                | 1 MiB   | 即 `limits.messageOther`，含 JSON 编码      |

超限时的处理如下。

- **正文在 1 MiB 与 4 MiB 之间而方法不在 `largeMessages` 中。** Winc 不再解析。请求带有效的 `id` 时得到 -32001，错误说明为 `Message too large`。通知没有应答。两种情况都写入输出记录并计为无效消息。
- **帧超过 4 MiB。** Winc 整帧读出并丢弃，同样计为无效消息。Winc 只扫描顶层的 `id`、`method`、`result` 和 `error`，不保留参数。请求带有效的 `id` 时得到 -32001。是应答时，等待它的 Winc 请求以失败结束。
- **插件对 Winc 请求的应答超过 1 MiB。** 对应的请求失败，Winc 把原因写入输出记录。

### 无效消息

下表列出各种无效情形的处理。「计数」一列为「是」的情形都计入无效消息数。

| 情形                                                       | Winc 的处理                                    | 计数 |
| ---------------------------------------------------------- | ---------------------------------------------- | ---- |
| 正文不是 JSON，不是对象，或没有字符串类型的 `method`（也不是应答） | 忽略并写入输出记录                     | 是   |
| `id` 的类型、范围或长度无效                                | 忽略，不应答                                   | 是   |
| 通知没有 `params`                                          | 忽略                                           | 是   |
| 通知的方法不属于协议                                       | 忽略                                           | 是   |
| 通知的参数有误（缺字段或类型不对）                         | 忽略，输出记录写明哪个方法的哪个字段           | 是   |
| 请求的方法不属于协议                                       | 应答 -32601，输出记录写「已拒绝一个请求」      | 否   |
| 请求的参数有误                                             | 应答 -32602                                    | 是   |
| 正文不是 UTF-8，或超过 4 MiB                               | 整帧跳过，见上文                               | 是   |
| 方法不在 `largeMessages` 中而正文超过 1 MiB                | 见上文                                         | 是   |
| `winc/openUrl` 的地址不合规则，或没有可用的用户操作        | 忽略                                           | 是   |
| 应答的标识是正整数，但不对应任何未完成的 Winc 请求         | 丢弃                                           | 否   |

无效消息数是每次进程运行的累计值，不会衰减。超过 1000 条时 Winc 停止进程，输出记录写「因无效消息过多，已被 Winc 停止」，并显示通知「<插件名>」发来过多无效消息，已被停止。这次停止按非预期退出计数。

页面节点中个别无效的节点不属于无效消息，它们被丢弃并记入输出记录，见[页面节点](/docs/code-plugins/nodes.md)。

## 初始化

### winc/initialize

`winc/initialize` 是 Winc 发给插件进程的通知，插件进程不需要回复它。它是进程收到的第一条消息，每次启动只发一次。

| 字段           | 类型       | 说明                                                                                       |
| -------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `protocol`     | 数字       | 协议版本，目前为 `1`                                                                       |
| `version`      | 字符串     | Winc 的版本号                                                                              |
| `plugin`       | 字符串     | 插件标识                                                                                   |
| `locale`       | 字符串     | 界面语言的标签，取值为 `zh-CN`、`zh-Hant` 或 `en-US`。语言只在启动时告知，进程运行期间不会再发通知 |
| `settings`     | 对象       | 插件设置的当前值，键为设置的 `key`。类型为 `secret` 的设置不在其中，见[设置](/docs/contributions/settings.md#机密设置) |
| `workspace`    | 对象或空   | 窗口打开的文件夹 `{path, remote}`，没有打开文件夹时为 `null`                               |
| `folders`      | 数组       | 窗口中除 `workspace` 以外附加的文件夹，每项 `{path, remote}`，按添加的顺序排列。修订 42 起发送 |
| `window`       | 整数或 null | 这个进程所在窗口的编号，见[窗口之间的消息](/docs/code-plugins/capabilities.md#窗口之间的消息)。修订 43 起发送 |
| `capabilities` | 对象       | 这个版本的 Winc 支持的内容和限额，见下文                                                   |

文件位置在整个协议中都写成两个字段，`path` 是本机的绝对路径或 `null`，`remote` 是 `null` 或 `{host, path}`。`host` 是 Winc 中显示的连接目标，`path` 是主机上以 `/` 开头的路径（Windows 主机的盘符是第一段，例如 `/C:/Users/me`）。本机文件 `remote` 为 `null`，SSH 主机上的文件 `path` 为 `null`。无法表示为有效 UTF-8 的路径两个字段都是 `null`。只读取 `path` 的插件不会接触远端文件。

初始化之后的发送顺序如下。先是 `winc/initialize`，工作区所在主机的连接不正常时紧接着一条 `winc/connectionChanged`，然后是尚未交给这个进程的页面的 `winc/pageOpened`（每批至多 64 个），最后是进程启动期间排入队列的其他消息。进程启动后还会很快收到一条 `winc/activeEditorChanged`。

Winc 不期待对 `winc/initialize` 的任何回复，也没有为它设置时限。如果写入 `winc/initialize` 本身失败，Winc 把进程判定为传输失败并停止它。

### capabilities 对象

`capabilities` 的每个键如下。

| 键                | 类型     | 说明                                                                                                     |
| ----------------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `revision`        | 数字     | 能力修订号，目前为 45，每次协议内新增功能时增加，历史见下文的[能力修订](#能力修订)                                                          |
| `nodes`           | 字符串数组 | 页面节点的类型，包括 `documentView`、`canvas`、`heading`、`text`、`separator`、`button`、`code`、`link`、`list`、`progress`、`input`、`checkbox`、`select`、`slider`、`play`、`markdown`、`math`、`table`、`image`、`svg`、`animation`、`box`、`tabs`、`tree` |
| `nodeProperties`  | 对象     | 键为节点类型，值为该类型接受的字段名数组，带点号的名称表示树的项的字段，例如 `items.text`，字段含义见[页面节点](/docs/code-plugins/nodes.md)       |
| `inputKeys`       | 字符串数组 | 输入框的 `keys` 可以声明的按键名，包括 `up`、`down`、`tab`、`shift+tab`、`enter`、`escape`                 |
| `changeProperties`| 对象     | 键为控件类型，值为 `winc/change` 的 `property` 可取的值。`checkbox`、`select`、`slider` 为 `value`，`play` 为 `value`、`playing`、`repeat`，`tabs` 为 `selected`，`tree` 为 `selected`、`expanded` |
| `notifications`   | 字符串数组 | 插件进程可以发给 Winc 的通知，共 19 个                                                                 |
| `requests`        | 字符串数组 | 插件进程可以发给 Winc 并得到应答的请求，共 33 个                                                       |
| `events`          | 字符串数组 | Winc 发给插件进程的通知，共 41 个，含 `$/cancelRequest`                                                |
| `hostRequests`    | 字符串数组 | Winc 发给插件进程的请求，包括 `winc/save`、`winc/revert`、`winc/viewLayout`、`winc/viewTile`、`winc/viewLayer`、`winc/viewEdit`、`winc/viewMap`、`winc/canvasFrame`、`winc/completion`、`winc/format` |
| `largeMessages`   | 字符串数组 | 正文上限为 `limits.message` 的方法，包括 `winc/render`、`winc/update`、`winc/putImage`                      |
| `fields`          | 对象     | 键为方法名，值为这个方法支持的可选字段名数组，带点的名称表示嵌套字段，例如 `context.path`、`items.label` |
| `limits`          | 对象     | 各项限额，键、值和含义见[协议限额](/docs/code-plugins/limits.md)                     |
| `builtinIcons`    | 字符串数组 | 内置图标的名称，不含 `winc:` 前缀                                                                      |
| `documentView`    | 对象     | 文档视图的能力，包括 `version`、`placements`、`formats`、`features`、`limits`，见[文档视图与预览](/docs/code-plugins/document-views.md) |
| `canvas`          | 对象     | 画布的能力，包括 `version`、`placements`、`formats`、`limits`，见[画布](/docs/code-plugins/canvas.md) |
| `fileMarkRemoval` | 布尔值   | 为 `true` 时，`winc/setFileMarks` 的某一项把 `kind` 写成 `null` 可以只移除这个文件的标记                |

### 能力修订

`capabilities.revision` 随协议内新增的功能增加，旧版 Winc 没有较新的功能。插件应按名称检测所需的字段和方法，不应只比较修订号。近期的修订如下，文档视图相关的早期修订见[文档视图与预览](/docs/code-plugins/document-views.md)。

| 修订 | 加入的内容                                                                                                           |
| ---- | -------------------------------------------------------------------------------------------------------------------- |
| 28   | `edit` 权限，`winc/readFile` 的 `unsaved` 选项，以及 `winc/writeFile`、`winc/getBaseline`、`winc/listChanges`、`winc/keepChanges`、`winc/rejectChanges` 在 `edit` 权限下的行为 |
| 29   | `box` 的 `grow` 和 `align`                                                                                           |
| 30   | `input` 的 `submit`                                                                                                  |
| 31   | `select` 的 `compact` 和 `icon`                                                                                      |
| 32   | `select` 的 `opens`                                                                                                  |
| 33   | `box` 的 `backdrop`                                                                                                  |
| 34   | 滚动容器的滚动条画在右边缘之上，不再预留滚动条的宽度，竖排容器的子节点共用同样的左右边缘                              |
| 35   | `box` 的 `click` 和非卡片容器的 `selected`                                                                           |
| 36   | `input` 的 `keys`、`winc/key` 事件，以及对有焦点的输入框的 `winc/update` 在输入法组字期间也会应用                    |
| 37   | `input` 的 `images`、`box` 的 `drop`、`winc/paste` 和 `winc/drop` 事件、`winc/chooseFile` 请求，以及对放下和选中的文件的读取授权 |
| 38   | `winc/applyEdit` 修改的 `snippet`                                                                                    |
| 39   | `winc/openTerminal`、`winc/terminalOutput`、`winc/waitTerminal`、`winc/killTerminal`、`winc/releaseTerminal` 请求，以及 `winc/terminalExited` 事件 |
| 40   | `winc/format` 与 `main.formatting`，停靠页面，`winc/pageOpened` 和 `winc/pageMoved` 的 `width` 与 `height` 以及 `winc/pageResized` 事件，`winc/getEditor` 的 `vim` 以及 `winc/modeChanged` 事件，`keys` 与 `commands` 权限，`winc/editorKey` 与 `winc/keymapChanged` 事件，`winc/runCommand`、`winc/sendKeys` 与 `winc/getKeymap` 请求 |
| 41   | 收缩栏页面，`winc/openFolder` 与 `winc/getSymbols` 请求，`winc/worktreeCreated` 事件与 `main.worktrees` |
| 42   | `winc/initialize` 的 `folders`，`winc/foldersChanged`、`winc/filesChanged`、`winc/selectionChanged`、`winc/decorationClicked` 事件，`winc/watchFiles`、`winc/getSecret`、`winc/showTerminal`、`winc/closeTerminal` 请求，以及 `winc/watchSelection`、`winc/setBadge`、`winc/setDecorations`、`winc/setDiagnostics` 通知 |
| 43   | `projects` 权限，`winc/getProjects` 请求，`winc/projectsChanged` 与 `winc/message` 事件，`winc/postMessage` 通知，`main.messages`，`winc/initialize` 的 `window`，以及用 `winc/openFolder` 打开列表中的项目 |
| 44   | `tree` 节点，以及 `winc/click` 与 `winc/change` 事件的 `item` |
| 45   | [画布](/docs/code-plugins/canvas.md)，包括 `canvas` 节点、`winc/canvasFrame` 和 `winc/redrawCanvas`，`winc/setSelection` 请求，`documentView` 的 `layoutRevision`，`main.documentPatterns`，`winc/setDecorations` 的 SVG 文件、`color`、`tooltipIcon`、`tooltipIconColor` 与 `menu`，`winc/decorationClicked` 事件的 `item`，以及 `winc/openTerminal` 的 `save` 和可以省略的 `cwd` |

`fields` 用来检测可选字段。例如 `fields["winc/click"]` 目前是 `["tab", "id", "item", "url", "version", "view", "snapshot", "position"]`，旧版本的 Winc 没有其中的某些名称，插件就不应依赖它们。

### 按名称协商

新增的功能都按名称协商，不要用 `revision` 的大小判断功能。使用可选功能之前检查以下各项。

- 方法是否在 `notifications`、`requests`、`events` 或 `hostRequests` 中。
- 节点字段是否在 `nodeProperties[节点类型]` 中，控件的 `property` 是否在 `changeProperties[控件类型]` 中。
- 方法的可选字段是否在 `fields[方法名]` 中。
- 需要的限额使用 `limits` 中的值，不要写死数字。

下面的 Python 例子摘自 Winc 生成的新插件脚手架的写法，取出设置并在设置变化时重新绘制。

```python
if method in ("winc/initialize", "winc/settingsChanged"):
    state["settings"] = params.get("settings", {})
    for page in state["open"]:
        render(page)
```

## 退出

协议中没有 `shutdown` 请求，也没有 LSP 的 `initialized`。Winc 结束插件进程只有两种方式。

| 情形                                                                                           | Winc 的做法                                                                                                                  |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 进程空闲五分钟，即没有页面、跟踪的文档、状态栏文字项和未完成的请求                               | 发送通知 `winc/exit`，`params` 为 `{}`，随即关闭进程的标准输入。进程有 2 秒时间自行退出，超时后 Winc 终止它，输出记录写「未在时限内退出，已被 Winc 终止」。这不按崩溃计数 |
| 其他所有情形，包括关闭窗口、停用插件、权限或配置变化、重新启动、退出 Winc、传输失败、无效消息过多  | 不发送 `winc/exit`，立即终止进程及其派生的进程。Unix 上向整个进程组发 `SIGKILL`，Windows 上终止作业对象                      |

因此插件进程不能依赖 `winc/exit` 保存重要的状态。需要持久化的内容应在产生时写下，未保存的文件页面的处理见[文件页面](/docs/code-plugins/file-pages.md)。

插件进程读到 `winc/exit`，或标准输入到达末尾时，应立即退出，不需要应答，也不会再收到任何消息。输出记录写下进程的退出码，空闲退出的记录注明「Winc 已请求其退出」。进程自行退出而 Winc 没有要求时按非预期退出处理，页面显示已停止，退出码和标准错误的最后一行出现在通知中，60 秒内非预期退出三次后 Winc 不再自动启动它，用户可以用「重新启动」恢复。细节见[进程的生命周期](/docs/code-plugins/lifecycle.md)。

## 应答与错误码

### 应答格式

成功应答的 `result` 因方法而异。错误应答的 `error` 含整数 `code` 和字符串 `message`，Winc 返回的错误不带 `data`。`message` 按 Winc 当前的界面语言书写，只用于显示和日志，插件应当只根据 `code` 判断。

### Winc 返回的错误码

| 错误码  | 含义                                       | 可能返回它的请求和说明                                                                                                                                              |
| ------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| -32601  | 方法不存在                                 | 任何方法名不在 `capabilities.requests` 中的请求，错误说明为 `Method not found`。包括把通知的方法名当作请求发送                                                      |
| -32602  | 参数无效                                   | 所有请求。缺少必需字段、类型或范围不对，`winc/runCommand` 指定了不能执行的命令，`winc/applyEdit` 中无效或重叠的修改、多于一处代码片段修改或无效的代码片段语法，`winc/setSelection` 的选区在文本之外，分块读写的序列有误，`winc/focus` 和 `winc/reveal` 指定的节点标识在页面上不存在。同时计为无效消息 |
| -32001  | 超过大小限制                               | 任何超过 1 MiB 的请求。`winc/getEditor`、`winc/setSelection`、`winc/getSymbols`、`winc/readFile`、`winc/writeFile` 的文本或文件超过 16 MiB。`winc/lspRequest` 的结果超过 4 MiB                              |
| -32002  | 文档已关闭、已更改或暂时不可用             | `winc/getEditor`（无法复制文件句柄），`winc/applyEdit`（文档已关闭或版本号与读取时不符，或有代码片段修改时文档不是当前标签），`winc/setSelection`（文档已关闭或版本号与读取时不符），`winc/getSymbols`、`winc/lspServers`、`winc/lspRequest`（文档没有被跟踪或版本已变），编辑权限下的 `winc/writeFile`（文件在另一个窗口中打开） |
| -32003  | 文档只读                                   | `winc/applyEdit`，编辑权限下的 `winc/writeFile`                                                                                                                     |
| -32004  | 没有可用的用户操作                         | `winc/applyEdit` 在用户操作插件之后 30 秒之外或已用过。`winc/lspRequest` 发送 `workspace/executeCommand` 时同理，不消耗这次机会                                      |
| -32005  | 同类请求过多或空间不足                     | `winc/run`、`winc/readFile`、`winc/writeFile` 各自同时进行的请求已有 8 个。`winc/showDiff` 已有 8 个。`winc/lspRequest` 已有 8 个。插件已持有 32 个终端。`winc/getSecret` 已有 8 个在等待。待写出的应答占满了预留空间。编辑权限下尚未保留或撤销的基线达到 1024 个文件或 128 MiB |
| -32006  | 位置不可达，或工作区、连接已更改           | 文件位置既不在本机也不在窗口文件夹所在的已连接主机上。窗口文件夹变化、SSH 连接断开或被替换后，仍在等待的请求以它结束，错误说明为「工作区或 SSH 连接已更改，请求已取消。」 |
| -32007  | 执行、传输或比较失败                       | 程序无法启动，文件无法读写，连接中断，`winc/getSecret` 的凭据存储不可用，`winc/lspRequest` 超时或语言服务器已停止，已关闭或被替换的 `winc/showDiff`，编辑权限下保存失败。SSH 写入在 -32006 或 -32007 之后结果仍可能未知 |
| -32008  | 提示正忙                                   | `winc/showPick`、`winc/showInput`、`winc/chooseFile`。插件已有一个选择或输入在等待用户，Winc 正在显示别的列表或对话框，或没有可用的用户操作                                              |
| -32009  | 没有可用的用户操作                         | `winc/openFolder`、`winc/showTerminal`、要显示终端或保存文档的 `winc/openTerminal`，或 `winc/showDiff` 要打开新标签或改变文件关联，而用户操作插件之后已超过 5 秒或这次机会已用过                                                                           |
| -32010  | 没有权限                                   | 缺少已批准的进程、文件、编辑、命令或项目权限，路径超出权限范围，`winc/getSecret` 指定的设置没有在清单中声明为机密，`saveToken` 过期或不符，`winc/focus`、`winc/reveal` 的页面被遮挡、没有键盘焦点或不再是交互目标（`winc/reveal` 也接受正在显示的收缩栏页面），`winc/showDiff` 无法确认文件来源 |
| -32011  | 冲突                                       | `winc/writeFile` 与文件页面的状态冲突，页面保持未保存。`winc/focus`、`winc/reveal` 在输入法组字期间                                                                 |
| -32012  | 不是可编辑的文本文件                       | 编辑权限下的 `winc/writeFile`                                                                                                                                       |
| -32013  | 没有记录的基线                             | `winc/getBaseline`，插件没有写过这个文件                                                                                                                            |
| -32014  | 没有开启 Vim 模式的文本编辑区              | `winc/sendKeys`，当前标签不是文本文档，或 Vim 模式关闭或不适用于它                                                                                                  |
| -32800  | 请求已取消                                 | 被 `$/cancelRequest` 取消的请求，见下文的[取消](#取消)                                                                                                                     |

语言服务器对 `winc/lspRequest` 返回的错误按服务器自己的错误码和说明原样转交。每个方法具体返回哪些错误码，见索引中该方法所属的页面。

### 对 Winc 请求的应答

`hostRequests` 中的请求由 Winc 发给插件进程，插件进程必须各用一条应答回复，应答的 `id` 与请求相同。应答要么带 `result`，要么带 `error`。不认识的请求应答 -32601，参数有误应答 -32602，超过大小限制应答 -32001，请求所指的视图、快照或版本已过期应答 -32002，视图不可编辑应答 -32003，同时进行的请求过多应答 -32005，暂存文件或租约不可用应答 -32006，其他失败应答 -32007，被取消应答 -32800。官方库 `winc-plugin` 的 `Fault` 类型使用的就是这些错误码。

插件的应答带 `error` 或超时时，Winc 的处理如下，字段和时限见各页。

| 请求                                                               | 成功的应答                          | 失败与超时时 Winc 的处理                                                                                                          |
| ------------------------------------------------------------------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `winc/save`                                                        | `result` 为 `true`                  | 其他应答、错误或 60 秒内没有应答都算失败，改动保留为未保存。有输出的暂存保存会另收到 `winc/saveFinished`                          |
| `winc/revert`                                                      | `result` 为 `true`                  | 失败不阻止放弃。一批放弃修改的请求在两秒后无论是否应答都继续                                                                      |
| `winc/viewLayout`                                                  | 布局结果                            | 在页面上显示 `error.message`，保留上一次成功的快照。-32005 按递增的间隔重试，-32001 在释放可释放的隐藏视图后重试。时限 60 秒       |
| `winc/viewTile`、`winc/viewLayer`、`winc/viewEdit`、`winc/viewMap` | 各自的结果                          | 视为被拒绝，`error.message` 至多取前 256 个字符。-32005 稍后重试。时限分别为 5 秒（图块、图层、映射）和 30 秒（编辑）  |
| `winc/completion`                                                  | `{items, keep, isIncomplete}`       | 把 `error.message` 写入输出记录，显示语言服务器的候选，不做改动。时限 1 秒，带 `transform` 时 300 毫秒                            |
| `winc/format`                                                      | `null` 或 `{edits}`                 | 格式化失败，文档不变，`error.message` 写入输出记录。保存时时限 3 秒，其他情形 30 秒，见[格式化](/docs/code-plugins/formatting.md) |

晚到的应答被丢弃并记入输出记录。取消的请求在应答到达或宽限期（120 秒）结束之前，仍计入这个插件同时进行的请求数。每个插件同时进行的文档视图请求最多 8 个。

## 取消

插件进程发给 Winc 的请求，可以用通知 `$/cancelRequest` 取消，`params.id` 是要取消的请求的 `id`。

```json
{ "jsonrpc": "2.0", "method": "$/cancelRequest", "params": { "id": 12 } }
```

可以取消的请求是 `winc/run`、`winc/readFile`、`winc/showDiff`、`winc/showPick`、`winc/showInput`、`winc/chooseFile` 和 `winc/lspRequest`。`winc/showPick`、`winc/showInput` 和 `winc/chooseFile` 被取消时，Winc 关闭列表或对话框。被取消的请求收到错误应答，错误码为 -32800，说明为「请求已取消」（随界面语言变化）。

取消只是建议性的。请求已经完成，或者标识未知，取消没有任何作用，应答照常到达。取消不会撤销已经发生的副作用，例如已经开始的写入。`id` 的类型、范围或长度无效时，这条通知计为无效消息。停止插件进程会取消它的全部请求。

反过来，Winc 在补全和文档视图的请求被新请求取代时，`winc/canvasFrame` 请求超时或画布被隐藏时，以及 `winc/format` 请求超时或被取消时，向插件进程发送同样的 `$/cancelRequest`，`params.id` 是 Winc 的请求标识。插件进程可以放弃这个请求，也可以照常应答。回复可以是结果，也可以是错误码 -32800，Winc 忽略晚到的应答。官方库 `winc-plugin` 在收到 `$/cancelRequest` 时设置对应请求的取消标志，请求的处理函数检查这个标志并以 -32800 应答。

## 顺序与排队

### Winc 发给插件进程的消息

- Winc 向插件进程写入的所有通知和应答按产生的先后顺序排成一个队列，依次写出，不会重排。
- 对同一个页面，输入框的待发送改动先于 `winc/focused` 发出。关闭标签前，先发出它尚未发出的输入，再发出每个控件每个属性的最后一次 `winc/change`，最后才是 `winc/pageClosed`。只对已经通知过这个进程的标签发 `winc/pageClosed`。
- 被声明为会修改文档的事件（`winc/input`、`winc/change`、`winc/click`、`winc/submit`、`winc/activate`、`winc/action`）带递增的 `version`，按事件发生的顺序送达。插件进程通过 `winc/setDirty` 回送同一个 `version` 确认。较旧的版本被忽略。见[文件页面](/docs/code-plugins/file-pages.md)。
- **文档更新的顺序。** `winc/documentChanged` 的增量带 `baseRevision` 和 `revision`，同一个文档的更新按顺序到达。待发送的修改超过 256 处或 64 KiB 插入文字时改发整份文本。保存时，先发文本同步再发 `winc/documentSaved`。文档在送达之前被关闭时，仍先发出该保存版本的文本，再发 `winc/documentClosed`。保存通知按顺序送达，每个进程最多排队 1024 条。写入暂时放不下时，Winc 保留待发的更新并对每个进程独立重试。
- 补全请求之前，Winc 先发出 `winc/documentChanged`，请求只发给在这个版本上跟踪该文档的进程。
- 进程启动期间排入的消息，包括指向它自己页面的动作，最多 256 条和 16 MiB，在 `winc/initialize` 之后依次发出，动作要等页面首次渲染之后。超出这些数量时 Winc 停止进程。

### 插件进程发给 Winc 的消息

- Winc 按到达的顺序处理插件进程发来的消息。每一轮最多处理 64 条（`batch`），其余留给下一轮，界面不会被一个插件占满。
- `winc/render`、`winc/update`、`winc/setTitle`、`winc/setInput` 先校验，再分批写入标签，每批至多 64 个标签。这个进程之后的消息留在队列中，等最后一批写完再处理。输入法组字期间，只推迟受影响标签的投递，其他标签和保存应答继续处理。
- `winc/getEditor` 与 `winc/getSymbols` 的读取速率受限（`readBytesPerSecond`，每秒 32 MiB）。等待读取配额时，在它之后收到的消息依次排在它后面。`winc/getEditor` 与 `winc/applyEdit` 的应答按请求的先后写出。
- `winc/writeFile` 的普通写入，在同一个窗口内对同一路径按收到的顺序发布。编辑权限下的写入按收到的顺序一条接一条运行。
- `winc/run`、`winc/readFile`、`winc/writeFile`（不经过编辑权限的磁盘写入）在后台线程执行，它们的应答可能晚于之后发出的其他消息的应答。需要顺序时等待应答再发下一条。
- 分块读写时，等每一块的应答之后再发下一块。一个进程同时只能有一个分块读和一个分块写在进行（`transfersPerDirection`）。
- **几条消息只在用户刚刚操作过插件时才被接受。** `winc/openUrl`、`winc/openFile`、`winc/showPick`、`winc/showInput`、`winc/chooseFile`、`winc/openFolder`、`winc/showTerminal`、要显示终端或保存文档的 `winc/openTerminal` 和需要新开标签的 `winc/showDiff` 要求操作发生在 5 秒之内，`winc/applyEdit` 为 30 秒之内。每次操作只能用一次。Winc 只认在收到这条消息之前记录的操作，已排队的消息也是如此。

### 队列与背压

| 队列                     | 容量                                    | 超出时                                                                                         |
| ------------------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 写入（Winc 到插件）      | 1024 条消息，32 MiB（按编码前计，含正在写的一条） | 暂缓发送的消息另有 1024 条、32 MiB 的队列。再放不下时 Winc 停止进程，记为传输失败               |
| 进程启动期间的队列       | 256 条，16 MiB                          | Winc 停止进程                                                                                  |
| 接收（插件到 Winc）      | 1024 条，16 MiB（含正文、解码后的页面结构、索引和内嵌图片字节） | 先丢弃日志行。仍放不下协议消息时 Winc 停止进程，记为传输失败                                   |
| 待写出的应答的预留空间   | 32 MiB（编码前，按原始程序输出和文件数据的 base64 膨胀估算） | 请求得到 -32005，说明为「等待发送的应答过多，请稍后重试。」                                    |

另外，一次写入连续 60 秒没有任何进展（例如插件进程不读取标准输入），Winc 停止进程。这个时限覆盖初始化、编辑器读取、文档投递、通知和应答。

由此得到的约定如下。

- 插件进程要持续读取标准输入，最好用独立的线程，不要在写标准输出时阻塞读取。
- 不要在很短的时间内发出成千上万条消息。接收队列满时进程会被停止。合并频繁的更新，例如把多次 `winc/update` 合成一次 `winc/render`。
- Winc 一次只处理一部分消息，应答不是即时的，不要假设发出请求后马上得到应答。
- 插件进程可以假定 Winc 发来的消息按产生的顺序到达，不会重排。不要假定一个请求的应答与之后的通知之间有固定的先后，尤其是在后台线程上执行的请求。

## 日志输出

插件进程写到标准错误的每一行，除去行尾的回车，都写入这个插件的输出记录。命令面板中的「<插件名>：查看输出」可以打开它。

- 空行不被记录。单行超过 16 KiB（`logLineBytes`）的部分被省略号取代。
- 连续的多行合并成一次写入。
- 输出记录中每次运行以「已启动 <命令>」开头，Winc 自己的说明（无效消息、被拒绝的请求、退出状态）与进程的输出写在同一份记录里。记录超过 256 KiB 时删除较早的内容。
- 接收队列满时先丢弃日志行。进程崩溃的通知会附上标准错误中最后一行有内容的文字，最多 200 个字符。
- 标准输出不属于日志，不要在其中写调试文字。

## 工作区与设置

### winc/settingsChanged

插件的设置变化时，Winc 向正在运行的进程发送这条通知。`settings` 的内容和格式与 `winc/initialize` 中的相同，是全部设置的当前值，不是只含变化的部分。

| 字段       | 类型 | 必需 | 说明                                       |
| ---------- | ---- | ---- | ------------------------------------------ |
| `settings` | 对象 | 是   | 键为设置的 `key`，不含类型为 `secret` 的设置 |

```json
{ "jsonrpc": "2.0", "method": "winc/settingsChanged", "params": { "settings": { "greeting": "Hello" } } }
```

### winc/workspaceChanged

窗口打开的文件夹变化时，Winc 向启动中和运行中的进程发送这条通知。`params` 就是新的工作区，与 `winc/initialize` 的 `workspace` 形式相同，没有打开文件夹时 `params` 为 `null`。

| 字段     | 类型       | 说明                                         |
| -------- | ---------- | -------------------------------------------- |
| `path`   | 字符串或空 | 本机文件夹的绝对路径，远端文件夹时为 `null`  |
| `remote` | 对象或空   | 远端文件夹 `{host, path}`，本机文件夹时为 `null` |

文件夹变化时，Winc 同时取消这个进程正在进行的 `winc/run` 和文件请求，丢弃不完整的分块传输，其他仍在等待的请求以 -32006 结束。即使随后重新打开同一个文件夹，旧请求也不会恢复。

### winc/foldersChanged

用户在窗口中附加或移除文件夹时，Winc 向启动中和运行中的进程发送这条通知。`folders` 是完整的列表，形式与 `winc/initialize` 的 `folders` 相同。能力修订 42 起支持。

```json
{ "jsonrpc": "2.0", "method": "winc/foldersChanged", "params": { "folders": [{ "path": "/work-docs", "remote": null }] } }
```

### winc/connectionChanged

窗口文件夹所在的 SSH 主机的连接状况变化时，Winc 发送这条通知。进程启动时，如果这个连接不是正常状态，它紧跟在 `winc/initialize` 之后发出。主机的连接被替换也会触发它，此时 `state` 是 `connected`。

| 字段    | 类型   | 说明                                                                                   |
| ------- | ------ | -------------------------------------------------------------------------------------- |
| `host`  | 字符串 | 连接目标，即传给 `ssh` 的主机写法，可以带用户和端口，与 `remote.host` 相同             |
| `state` | 字符串 | `connected` 连接正常，`stalled` 有请求在等待而对端久无动静，`lost` 连接已中断或尚未重新建立 |

连接中断或被替换之后，仍在等待的请求以 -32006 结束，Winc 丢弃旧连接上的结果，包括比较结果。停滞的连接拒绝新请求。

```json
{ "jsonrpc": "2.0", "method": "winc/connectionChanged", "params": { "host": "dev@example.com", "state": "lost" } }
```

## 动作

### winc/action

用户通过按钮、菜单项、快捷键或命令面板运行了指向 `main:<插件标识>.<动作>` 的目标时，Winc 向进程发送 `winc/action`。进程没有运行时先启动它。按钮、菜单项、快捷键和命令如何指向 `main:` 目标，见[代码插件的清单](/docs/code-plugins/manifest.md)。

| 字段      | 类型   | 必需 | 说明                                                                                                             |
| --------- | ------ | ---- | ---------------------------------------------------------------------------------------------------------------- |
| `action`  | 字符串 | 是   | 动作名，即 `main:<插件标识>.<动作>` 中的 `<动作>`                                                                |
| `context` | 对象   | 是   | 触发动作的来源和对象，见下表                                                                                     |
| `version` | 数字   | 否   | 目标是这个插件的页面标签，且这个动作在 `winc/setDirty` 的 `edits` 中被列为会修改文档时才有，见[文件页面](/docs/code-plugins/file-pages.md) |

运行动作算作用户操作了插件，之后 5 秒内可以使用 `winc/openUrl`、`winc/openFile`，30 秒内可以使用 `winc/applyEdit`。

`context` 的字段如下。

| 字段         | 类型         | 何时出现                            | 说明                                                                                                          |
| ------------ | ------------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `source`     | 字符串       | 总是                                | 来源，取值为 `button`（工具栏或标题栏的按钮），`menu`（右键菜单项），`key`（快捷键），`palette`（命令面板）            |
| `target`     | 字符串       | 总是                                | 对象的种类，见下表                                                                                            |
| `path`       | 字符串或空   | 对象有单个文件或文件夹时            | 本机绝对路径，远端文件时为 `null`                                                                             |
| `remote`     | 对象或空     | 与 `path` 同时出现                  | 远端位置 `{host, path}`，本机文件时为 `null`。`target` 为 `files` 时它是数组，见下一行                         |
| `paths`      | 数组         | `target` 为 `files`                 | 选中的多个文件的 `path`，此时 `remote` 是与它等长的数组，第 i 项是第 i 个文件的 `remote` 或 `null`            |
| `plugin`、`page`、`tab` | 字符串、字符串、数字 | 对象是这个插件的页面标签时 | 插件标识、页面标识和标签编号                                                                                |
| `repository` | 对象         | 来自 Git 菜单时                     | 仓库根目录 `{path, remote}`                                                                                   |
| `commit`     | 字符串       | `target` 为 `commit`，或为 `change` 且文件属于某次提交 | 完整的提交号                                                                                  |
| `subject`    | 字符串       | `target` 为 `commit` 或 `stash`     | 提交或储藏的说明                                                                                              |
| `staged`     | 布尔值       | `target` 为 `change`，且文件来自提交视图中的改动列表 | 文件是否有暂存的改动，其他位置的文件不带这个字段                                                |
| `branch`     | 字符串       | `target` 为 `branch`                | 分支名，远程分支带着远程名                                                                                    |
| `remoteBranch` | 布尔值     | `target` 为 `branch`                | 是否为远程分支                                                                                                |
| `tag`        | 字符串       | `target` 为 `tag`                   | 标签名                                                                                                        |
| `stash`      | 字符串       | `target` 为 `stash`                 | 储藏的名称，例如 `stash@{0}`                                                                                  |

`target` 的取值如下。

| 取值                                                       | 对象                                                                                                      |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `editor`                                                   | 当前的编辑区。已保存的文件带 `path` 和 `remote`，未保存的新文件不带                                       |
| `file`、`folder`                                           | 文件树中的文件或文件夹，带 `path` 和 `remote`                                                             |
| `tab`                                                      | 标签栏中的一个标签，标签有对应的文件时带 `path` 和 `remote`                                               |
| `files`                                                    | 文件树中选中的多个文件，带 `paths` 和 `remote` 两个等长的列表                                             |
| `commit`、`change`、`branch`、`tag`、`stash`、`repository` | Git 视图菜单所指的对象。`change` 带该文件的 `path` 和 `remote`，其余对象不带                              |

对象不是本机的绝对路径，也不在远端时，`path` 和 `remote` 被略去。对象是这个插件自己的页面标签（`target` 为 `editor` 或 `tab`）时，`context` 带 `plugin`、`page`、`tab`，文件页面还带 `path` 和 `remote`，预览页面还带 `preview`，具体字段与 `winc/pageOpened` 相同，见[页面](/docs/code-plugins/pages.md)。

```json
{
  "jsonrpc": "2.0",
  "method": "winc/action",
  "params": {
    "action": "wave",
    "context": { "source": "key", "target": "editor", "path": "/work/src/main.rs", "remote": null }
  }
}
```

下面是来自 Git 菜单的 `change` 的上下文。

```json
{
  "action": "inspect",
  "context": {
    "source": "menu",
    "target": "change",
    "path": "/work/src/main.rs",
    "remote": null,
    "repository": { "path": "/work", "remote": null },
    "commit": "3f1c9a0e5b7d2a4c8e6f1b0a9d3c5e7f2a4b6c8d",
    "staged": false
  }
}
```

目标是这个插件自己的页面标签时，如果页面尚未首次渲染，动作先排队，渲染之后再发送。排队的动作与启动队列共用 256 条和 16 MiB 的限额。要让动作被当作修改文档，须在这次渲染之前用 `winc/setDirty` 声明。发送前 Winc 再次核对标签、文件和进程，标签关闭或换了文件时，尚未送达的动作被取消。

## 通知与打开地址

### winc/notify

插件进程发给 Winc 的通知，在 Winc 中显示一条提示。

| 字段      | 类型   | 必需 | 说明                                                                           |
| --------- | ------ | ---- | ------------------------------------------------------------------------------ |
| `message` | 字符串 | 是   | 提示的文字。去掉两端空白后不能为空，超过 500 个字符的部分被截去                 |
| `level`   | 字符串 | 否   | 为 `error` 时显示为错误提示，其他取值或省略时为普通提示                         |

提示的形式是「`<插件名>：<message>`」。一个插件在 10 秒内最多显示 5 条提示（`notices`、`noticeSeconds`），超出的提示被丢弃，没有任何记录和应答。使用 `winc/notify` 不需要用户先操作插件。它适合一次性的结果提示，需要持续显示的内容用页面或状态栏文字项。

```json
{ "jsonrpc": "2.0", "method": "winc/notify", "params": { "message": "已保存 3 个文件" } }
```

### winc/openUrl

插件进程发给 Winc 的通知，用系统的默认应用打开一个地址。

| 字段  | 类型   | 必需 | 说明                                                                                          |
| ----- | ------ | ---- | --------------------------------------------------------------------------------------------- |
| `url` | 字符串 | 是   | 地址。协议只能是 `http`、`https` 或 `mailto`（不区分大小写），不超过 2048 个字符，不含控制字符 |

地址不合规则时，这条通知计为无效消息，输出记录写「winc/openUrl 只接受不超过 2048 个字符的 http、https 和 mailto 地址」。

`winc/openUrl` 只在用户操作插件之后 5 秒内有效，且只能用一次。点击插件的页面、运行它的动作或打开它的页面都算用户操作。`winc/openFile` 使用同一次机会。其他情况下，这条通知被忽略，输出记录写「winc/openUrl 只在点击插件、运行动作或打开其页面之后的 5 秒内有效，且只能用一次」，并计为无效消息。系统无法打开地址时，错误写入输出记录，不告知插件。

```json
{ "jsonrpc": "2.0", "method": "winc/openUrl", "params": { "url": "https://example.com/docs" } }
```

## 限额

`capabilities.limits` 列出各项限额的实际数值，每一项的含义、单位和数值见[协议限额](/docs/code-plugins/limits.md)。要点如下。

- **消息。** 单帧正文 4 MiB（`winc/render`、`winc/update`、`winc/putImage`），其他 1 MiB。
- **无效消息。** 1000 条。
- **通知。** 10 秒内 5 条。
- **队列。** 写入 1024 条和 32 MiB，接收 1024 条和 16 MiB，启动队列 256 条和 16 MiB。
- **同时进行的请求。** `winc/run`、文件请求、`winc/showDiff`、`winc/lspRequest` 各 8 个，选择与输入提示 1 个。
- **时间。** 空闲 300 秒请求退出，退出宽限 2 秒，60 秒内崩溃 3 次后不再自动启动。

## 完整的消息索引

下面四张表列出协议中的每一条消息。`$/cancelRequest` 在两个方向都出现，在两张表中各列一次。「页面」一列是负责说明参数和应答的页面。

### Winc 发给插件进程的通知

| 方法                       | 含义                                                                | 页面                                                       |
| -------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------- |
| `winc/initialize`          | 启动后的第一条消息，带协议版本、能力、设置和工作区                  | [本页](#wincinitialize) |
| `winc/settingsChanged`     | 插件设置变化，带全部设置的当前值                                    | [本页](#wincsettingschanged) |
| `winc/workspaceChanged`    | 窗口打开的文件夹变化                                                | [本页](#wincworkspacechanged) |
| `winc/foldersChanged`      | 窗口中附加的文件夹变化                                              | [本页](#wincfolderschanged) |
| `winc/filesChanged`        | 与插件的模式匹配的文件变化                                          | [其他能力](/docs/code-plugins/capabilities.md#wincwatchfiles) |
| `winc/worktreeCreated`     | Winc 新建了 Git 工作树                                              | [其他能力](/docs/code-plugins/capabilities.md#wincworktreecreated) |
| `winc/projectsChanged`     | 最近的项目或各窗口打开的项目变化                                    | [其他能力](/docs/code-plugins/capabilities.md#wincgetprojects) |
| `winc/message`             | 同一插件在另一个窗口中发来消息                                      | [其他能力](/docs/code-plugins/capabilities.md#wincmessage) |
| `winc/connectionChanged`   | 工作区所在 SSH 主机的连接状况变化                                   | [本页](#wincconnectionchanged) |
| `winc/action`              | 用户运行了指向 `main:` 的动作                                       | [本页](#wincaction) |
| `winc/exit`                | 请求插件进程退出，随后关闭标准输入                                  | [本页](#退出) |
| `$/cancelRequest`          | 取消 Winc 发出的补全、格式化、文档视图或画布请求                    | 本页                                                       |
| `winc/pageOpened`          | 一个页面标签打开                                                    | [页面](/docs/code-plugins/pages.md#wincpageopened) |
| `winc/pageClosed`          | 一个页面标签关闭                                                    | [页面](/docs/code-plugins/pages.md#wincpageclosed) |
| `winc/pageMoved`           | 文件页面的文件被重命名或移动                                        | [页面](/docs/code-plugins/pages.md#wincpagemoved) |
| `winc/pageResized`         | 正在显示的页面的尺寸变化                                            | [页面](/docs/code-plugins/pages.md#wincpageresized) |
| `winc/click`               | 点击了按钮、链接、热区或文档视图                                    | [页面事件与焦点](/docs/code-plugins/events.md#wincclick) |
| `winc/activate`            | 双击或按回车激活了可激活的容器节点                                  | [页面事件与焦点](/docs/code-plugins/events.md#wincactivate) |
| `winc/focused`             | 页面上获得焦点的控件变化                                            | [页面事件与焦点](/docs/code-plugins/events.md#wincfocused) |
| `winc/scrolled`            | 页面滚动到接近末尾或离开末尾                                        | [页面事件与焦点](/docs/code-plugins/events.md#wincscrolled) |
| `winc/input`               | 输入框的文字变化                                                    | [页面事件与焦点](/docs/code-plugins/events.md#wincinput) |
| `winc/change`              | 复选框、选择、滑块、播放控件、标签组的值变化，或树的项被选中、展开、收起 | [页面事件与焦点](/docs/code-plugins/events.md#wincchange) |
| `winc/submit`              | 在输入框中提交                                                      | [页面事件与焦点](/docs/code-plugins/events.md#wincsubmit) |
| `winc/paste`               | 向 `images` 为 `true` 的输入框粘贴了图片                            | [页面事件与焦点](/docs/code-plugins/events.md#wincpaste) |
| `winc/drop`                | 把文件放到了输入框或容器上                                          | [页面事件与焦点](/docs/code-plugins/events.md#wincdrop) |
| `winc/key`                 | 输入框声明的按键被按下                                              | [页面事件与焦点](/docs/code-plugins/events.md#winckey) |
| `winc/documentOpened`      | 插件跟踪的文本文档打开                                              | [文本文档](/docs/code-plugins/documents.md#wincdocumentopened) |
| `winc/documentChanged`     | 跟踪的文档的增量或整份文本                                          | [文本文档](/docs/code-plugins/documents.md#wincdocumentchanged) |
| `winc/documentClosed`      | 跟踪的文档关闭                                                      | [文本文档](/docs/code-plugins/documents.md#wincdocumentclosed) |
| `winc/documentSaved`       | 文档已保存                                                          | [文本文档](/docs/code-plugins/documents.md#wincdocumentsaved) |
| `winc/activeEditorChanged` | 当前文本文档或当前插件页面变化                                      | [文本文档](/docs/code-plugins/documents.md#wincactiveeditorchanged) |
| `winc/selectionChanged`    | 光标、选区或可见的行变化                                            | [文本文档](/docs/code-plugins/documents.md#wincwatchselection) |
| `winc/modeChanged`         | 当前文本文档的 Vim 状态变化                                         | [文本文档](/docs/code-plugins/documents.md#wincmodechanged) |
| `winc/diffClosed`          | 插件打开的差异标签被关闭                                            | [编辑权限与差异](/docs/code-plugins/edit-permission.md#wincdiffclosed) |
| `winc/saveFinished`        | 带输出的暂存保存的结果                                              | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincsavefinished) |
| `winc/releaseView`         | 释放一个文档视图或其中的一个快照                                    | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincreleaseview) |
| `winc/statusClicked`       | 点击了状态栏上的文字项                                              | [其他能力](/docs/code-plugins/capabilities.md#状态栏) |
| `winc/decorationClicked`   | 点击了插件的行标注                                                  | [颜色与改动标记](/docs/code-plugins/decorations.md#wincdecorationclicked) |
| `winc/terminalExited`      | 插件打开的终端中的程序结束                                          | [其他能力](/docs/code-plugins/capabilities.md#wincterminalexited) |
| `winc/editorKey`           | 在文本编辑区中按下了一个键                                          | [其他能力](/docs/code-plugins/capabilities.md#winceditorkey) |
| `winc/keymapChanged`       | 快捷键或 Vim 映射变化                                               | [其他能力](/docs/code-plugins/capabilities.md#winckeymapchanged) |

### Winc 发给插件进程的请求

这些请求必须由插件进程应答，它们都在 `capabilities.hostRequests` 中。

| 方法                | 含义                                              | 页面                                                       |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| `winc/save`         | 保存、另存为或全部保存文件页面                    | [文件页面](/docs/code-plugins/file-pages.md#保存)，暂存保存见[文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincsave) |
| `winc/revert`       | 放弃文件页面的修改                                | [文件页面](/docs/code-plugins/file-pages.md#关闭与放弃)，暂存保存见[文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincrevert) |
| `winc/viewLayout`   | 为文档视图计算布局                                | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincviewlayout) |
| `winc/viewTile`     | 绘制文档视图的一块图像                            | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincviewtile) |
| `winc/viewLayer`    | 读取文档视图某一页的图层                          | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincviewlayer) |
| `winc/viewEdit`     | 对文档视图的批注执行一次编辑                      | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincviewedit) |
| `winc/viewMap`      | 在文档视图和源文本之间映射位置                    | [文档视图的消息](/docs/code-plugins/document-views-protocol.md#wincviewmap) |
| `winc/canvasFrame`  | 绘制画布的图片并接收输入                          | [画布](/docs/code-plugins/canvas.md#winccanvasframe) |
| `winc/completion`   | 向声明了补全的进程请求代码补全                    | [补全](/docs/code-plugins/completion.md#请求-winccompletion) |
| `winc/format`       | 向声明了格式化的进程请求格式化文档的修改          | [格式化](/docs/code-plugins/formatting.md#请求-wincformat) |

### 插件进程发给 Winc 的通知

这些通知都在 `capabilities.notifications` 中，没有应答。

| 方法                | 含义                                              | 页面                                                       |
| ------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| `$/cancelRequest`   | 取消自己发出的未完成的请求                        | 本页                                                       |
| `winc/notify`       | 显示一条提示                                      | [本页](#wincnotify) |
| `winc/openUrl`      | 用系统的默认应用打开地址                          | [本页](#wincopenurl) |
| `winc/render`       | 设置页面的全部内容                                | [渲染与局部更新](/docs/code-plugins/rendering.md#wincrender) |
| `winc/update`       | 替换页面上的一个节点                              | [渲染与局部更新](/docs/code-plugins/rendering.md#wincupdate) |
| `winc/setTitle`     | 设置页面标签的标题                                | [渲染与局部更新](/docs/code-plugins/rendering.md#wincsettitle) |
| `winc/setInput`     | 替换输入框的文字                                  | [渲染与局部更新](/docs/code-plugins/rendering.md#wincsetinput) |
| `winc/setDirty`     | 报告文件页面的修改状态并确认版本                  | [文件页面](/docs/code-plugins/file-pages.md#修改状态与版本) |
| `winc/openFile`     | 在编辑器中打开文件，可定位到行和列                | [文本文档](/docs/code-plugins/documents.md#wincopenfile) |
| `winc/putImage`     | 存入或删除一张供页面引用的图片                    | [其他能力](/docs/code-plugins/capabilities.md#图片) |
| `winc/setColors`    | 给跟踪的文档的文字范围着色                        | [颜色与改动标记](/docs/code-plugins/decorations.md#颜色) |
| `winc/setStatus`    | 设置或移除状态栏上的文字项                        | [其他能力](/docs/code-plugins/capabilities.md#状态栏) |
| `winc/setBadge`     | 显示或移除侧栏页面图标上的圆点                    | [其他能力](/docs/code-plugins/capabilities.md#wincsetbadge) |
| `winc/redrawCanvas` | 要求画布的一幅新图片                              | [画布](/docs/code-plugins/canvas.md#wincredrawcanvas) |
| `winc/watchSelection` | 开启或关闭 `winc/selectionChanged`              | [文本文档](/docs/code-plugins/documents.md#wincwatchselection) |
| `winc/setDiagnostics` | 报告文件中的问题                                | [其他能力](/docs/code-plugins/capabilities.md#问题) |
| `winc/postMessage`  | 向其他窗口中的同一插件发送消息                    | [其他能力](/docs/code-plugins/capabilities.md#wincpostmessage) |
| `winc/setFileMarks` | 给文件着上类似 Git 状态的标记                     | [颜色与改动标记](/docs/code-plugins/decorations.md#文件标记) |
| `winc/setLineMarks` | 给跟踪的文档的行加上改动标记                      | [颜色与改动标记](/docs/code-plugins/decorations.md#行标记) |
| `winc/setDecorations` | 在跟踪的文档的行旁显示文字和图标                | [颜色与改动标记](/docs/code-plugins/decorations.md#行标注) |

### 插件进程发给 Winc 的请求

这些请求都在 `capabilities.requests` 中，Winc 对每一个都发出应答。

| 方法                  | 含义                                                    | 页面                                                         |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------------------ |
| `winc/focus`          | 使页面上的控件获得焦点并滚动到可见                      | [页面事件与焦点](/docs/code-plugins/events.md#wincfocus-与-wincreveal) |
| `winc/reveal`         | 把页面滚动到某个节点，不移动焦点                        | [页面事件与焦点](/docs/code-plugins/events.md#wincfocus-与-wincreveal) |
| `winc/getEditor`      | 读取当前文本文档及其选区                                | [文本文档](/docs/code-plugins/documents.md#wincgeteditor) |
| `winc/getSymbols`     | 读取被跟踪文档的符号                                    | [文本文档](/docs/code-plugins/documents.md#wincgetsymbols) |
| `winc/applyEdit`      | 对文本文档应用一组修改                                  | [文本文档](/docs/code-plugins/documents.md#wincapplyedit) |
| `winc/setSelection`   | 设置文本文档的选区                                      | [文本文档](/docs/code-plugins/documents.md#wincsetselection) |
| `winc/readFile`       | 读取文件                                                | [读写文件](/docs/code-plugins/files.md#wincreadfile) |
| `winc/writeFile`      | 写入文件，有编辑权限时经编辑器写入                      | [读写文件](/docs/code-plugins/files.md#wincwritefile) |
| `winc/getBaseline`    | 读取文件首次被写入前的内容                              | [编辑权限与差异](/docs/code-plugins/edit-permission.md#wincgetbaseline) |
| `winc/listChanges`    | 列出尚未保留或撤销的写入                                | [编辑权限与差异](/docs/code-plugins/edit-permission.md#winclistchanges) |
| `winc/keepChanges`    | 保留写入，忘记基线                                      | [编辑权限与差异](/docs/code-plugins/edit-permission.md#winckeepchanges) |
| `winc/rejectChanges`  | 撤销写入，恢复基线                                      | [编辑权限与差异](/docs/code-plugins/edit-permission.md#wincrejectchanges) |
| `winc/showDiff`       | 在差异标签中比较两侧                                    | [编辑权限与差异](/docs/code-plugins/edit-permission.md#wincshowdiff) |
| `winc/run`            | 不经 shell 运行程序                                     | [其他能力](/docs/code-plugins/capabilities.md#运行程序) |
| `winc/openTerminal`   | 在新的终端标签中运行程序                                | [其他能力](/docs/code-plugins/capabilities.md#wincopenterminal) |
| `winc/terminalOutput` | 读取终端的文字                                          | [其他能力](/docs/code-plugins/capabilities.md#读取等待与结束) |
| `winc/waitTerminal`   | 等待终端中的程序结束                                    | [其他能力](/docs/code-plugins/capabilities.md#读取等待与结束) |
| `winc/killTerminal`   | 结束终端中的程序                                        | [其他能力](/docs/code-plugins/capabilities.md#读取等待与结束) |
| `winc/releaseTerminal` | 释放终端                                               | [其他能力](/docs/code-plugins/capabilities.md#读取等待与结束) |
| `winc/showTerminal`   | 显示终端并交给它焦点                                    | [其他能力](/docs/code-plugins/capabilities.md#读取等待与结束) |
| `winc/closeTerminal`  | 关闭终端的标签                                          | [其他能力](/docs/code-plugins/capabilities.md#读取等待与结束) |
| `winc/openFolder`     | 在本窗口或新窗口中打开文件夹                            | [其他能力](/docs/code-plugins/capabilities.md#wincopenfolder) |
| `winc/getProjects`    | 列出最近的项目和各窗口打开的项目                        | [其他能力](/docs/code-plugins/capabilities.md#wincgetprojects) |
| `winc/watchFiles`     | 请求在文件变化时收到 `winc/filesChanged`                | [其他能力](/docs/code-plugins/capabilities.md#wincwatchfiles) |
| `winc/getSecret`      | 读取插件的机密设置                                      | [其他能力](/docs/code-plugins/capabilities.md#机密设置) |
| `winc/showPick`       | 显示一个可筛选的选择列表                                | [其他能力](/docs/code-plugins/capabilities.md#wincshowpick) |
| `winc/showInput`      | 显示一个单行输入对话框                                  | [其他能力](/docs/code-plugins/capabilities.md#wincshowinput) |
| `winc/chooseFile`     | 打开系统的选择文件对话框，并授权读取选中的文件          | [其他能力](/docs/code-plugins/capabilities.md#wincchoosefile) |
| `winc/lspServers`     | 列出为跟踪的文档运行的语言服务器                        | [其他能力](/docs/code-plugins/capabilities.md#winclspservers) |
| `winc/lspRequest`     | 向其中一个语言服务器发送请求                            | [其他能力](/docs/code-plugins/capabilities.md#winclsprequest) |
| `winc/runCommand`     | 执行一个内置的编辑器命令                                | [其他能力](/docs/code-plugins/capabilities.md#wincruncommand) |
| `winc/sendKeys`       | 经 Vim 模式向当前的文本编辑区输入按键                   | [其他能力](/docs/code-plugins/capabilities.md#wincsendkeys) |
| `winc/getKeymap`      | 读取快捷键和 Vim 映射                                   | [其他能力](/docs/code-plugins/capabilities.md#wincgetkeymap) |

此外，插件进程对 `hostRequests` 的应答也是插件发给 Winc 的消息，没有方法名，只有 `id` 和 `result` 或 `error`。

## 会话示例

下面是一个名为 `hello` 的插件的会话。每个帧前一行说明发送方向。`winc/initialize` 的 `capabilities` 在这里缩写为 `{...}`，实际有数千字节，因此这一帧不写 `Content-Length`。其余的帧是完整的，长度已按字节核对。Winc 发出的消息键名按字母顺序排列，插件的消息可以用任意顺序。

进程启动后，Winc 首先发送。

```text
Winc 到插件进程
Content-Length: (因 capabilities 缩写而省略)

{"jsonrpc":"2.0","method":"winc/initialize","params":{"capabilities":{...},"locale":"zh-CN","plugin":"hello","protocol":1,"settings":{"greeting":"Hello"},"version":"0.3.601","workspace":{"path":"/work","remote":null}}}
```

用户打开页面 `hello`，Winc 通知插件进程。

```text
Winc 到插件进程
Content-Length: 78

{"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"hello","tab":7}}
```

插件进程绘制页面。

```text
插件进程到 Winc
Content-Length: 231

{"jsonrpc":"2.0","method":"winc/render","params":{"page":"hello","tab":7,"nodes":[{"type":"heading","text":"Hello"},{"type":"text","id":"count","text":"Clicked 0 times"},{"type":"button","id":"inc","text":"Count","primary":true}]}}
```

用户点击按钮。

```text
Winc 到插件进程
Content-Length: 84

{"jsonrpc":"2.0","method":"winc/click","params":{"id":"inc","page":"hello","tab":7}}
```

插件进程替换计数的节点，并显示一条提示。点击算作用户操作，所以这时 `winc/openUrl` 也会被接受。

```text
插件进程到 Winc
Content-Length: 148

{"jsonrpc":"2.0","method":"winc/update","params":{"page":"hello","tab":7,"id":"count","node":{"type":"text","id":"count","text":"Clicked 1 times"}}}
```

```text
插件进程到 Winc
Content-Length: 76

{"jsonrpc":"2.0","method":"winc/notify","params":{"message":"Counted once"}}
```

插件进程发出一个 Winc 不认识的请求，得到 -32601。

```text
插件进程到 Winc
Content-Length: 60

{"jsonrpc":"2.0","id":1,"method":"winc/unknown","params":{}}
```

```text
Winc 到插件进程
Content-Length: 77

{"error":{"code":-32601,"message":"Method not found"},"id":1,"jsonrpc":"2.0"}
```

用户关闭页面，之后进程空闲五分钟，Winc 请求它退出。

```text
Winc 到插件进程
Content-Length: 78

{"jsonrpc":"2.0","method":"winc/pageClosed","params":{"page":"hello","tab":7}}
```

```text
Winc 到插件进程
Content-Length: 50

{"jsonrpc":"2.0","method":"winc/exit","params":{}}
```

Winc 随后关闭标准输入，插件进程读到 `winc/exit` 或输入结束后退出。
