---
title: "画布"
weight: 195
---

画布显示插件绘制的一幅图片，并把它收到的鼠标、滚轮、捏合和按键输入交给插件。它适合既不是一组控件、也不是分页文档的内容，例如 3D 模型、关系图、地图、波形和时间线。插件可以用任何库在处理器或显卡上绘制，只需交出画好的像素。

PDF 这类由页组成的文档应使用[文档视图](/docs/code-plugins/document-views.md)，滚动、缩放、文字选择和查找都由 Winc 处理。不响应输入的图片用 `image` 和 `svg` 节点更简单，见[内容节点](/docs/code-plugins/nodes-content.md)。

画布属于能力修订 45，插件通过 `capabilities.canvas` 检测，见下文的[能力协商](#能力协商)。

## 工作方式

1. 插件在 `winc/render` 中放一个 `canvas` 节点。
2. 画布可见时，Winc 发出请求 `winc/canvasFrame`，说明图片的尺寸。
3. 插件绘制图片，把像素写入请求指定的文件，然后应答。
4. 尺寸变化、收到输入或插件发送 `winc/redrawCanvas` 时，Winc 再请求一幅图片。

每个画布同时最多有一个请求。插件绘制期间收到的输入合并到下一次请求。因此绘制较慢的插件只会收到较少的请求，不会积压过时的请求。

## canvas 节点

```json
{"type": "canvas", "id": "model", "version": 1, "formats": ["rgbaFile", "rgbaBase64"], "height": 320, "label": "齿轮"}
```

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `type` | 字符串 | 是 | `"canvas"` |
| `id` | 字符串 | 是 | 节点的标识，在页面中唯一。重新渲染时标识不变，画布就保留图片和等待发送的输入 |
| `version` | 整数 | 是 | 协议版本，目前为 1 |
| `formats` | 字符串数组 | 是 | 插件支持的传输格式，可以是 `"rgbaFile"` 和 `"rgbaBase64"`。列出 `rgbaFile` 时 Winc 使用它。未知的名称被忽略，但至少要有一种已知的格式 |
| `height` | 整数 | 否 | 高度，96 到 4096 逻辑像素。省略时画布铺满页面 |
| `hover` | 布尔值 | 否 | 为 `true` 时，没有按下按键的指针移动也发给插件。默认为 `false` |
| `label` | 字符串 | 否 | 供辅助功能使用的名称，至多 500 个字符 |

不符合这些规则的节点被丢弃。画布没有 `children`。

### 位置

- 没有 `height` 时，画布必须是页面顶层唯一的节点。
- 有 `height` 时，可以放在顶层或容器中，宽度为那里可用的宽度。
- 一个页面中的画布和文档视图合计最多 8 个。
- 画布可以用在标签页页面、侧栏页面、收缩栏页面、面板页面、停靠页面和预览页面中。

## winc/canvasFrame

Winc 发给插件进程的请求。

```json
{
  "jsonrpc": "2.0",
  "id": 12,
  "method": "winc/canvasFrame",
  "params": {
    "page": "viewer",
    "tab": 42,
    "id": "model",
    "width": 1360,
    "height": 640,
    "scale": 2,
    "initial": false,
    "format": "rgbaFile",
    "target": {"token": 81, "path": "/stage/frame", "remote": null},
    "events": [
      {"type": "wheel", "dx": 0, "dy": 38, "x": 140, "y": 92.25, "modifiers": []}
    ]
  }
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `page`、`tab`、`id` | 字符串、整数、字符串 | 页面标识、标签的编号和画布的标识 |
| `width`、`height` | 整数 | 所需图片的像素尺寸 |
| `scale` | 数字 | 每个逻辑像素对应的图片像素数。输入的位置乘以它得到图片中的位置 |
| `initial` | 布尔值 | Winc 没有这个画布的图片时为 `true`，此时插件必须给出图片 |
| `format` | 字符串 | 应答的格式，`"rgbaFile"` 或 `"rgbaBase64"` |
| `target` | 对象 | 只用于 `rgbaFile`。写入像素的本机文件及其编号 `token` |
| `events` | 对象数组 | 上一次请求之后的输入，按发生的顺序排列，见[输入](#输入)。常常为空 |

### 应答

图片由上到下逐行排列，每个像素四个字节，依次为红、绿、蓝和不透明度，颜色不预乘不透明度。透明的部分显示页面的背景。

使用 `rgbaFile` 时，从头覆盖 `target.path` 处的文件，关闭文件后再应答。

```json
{"jsonrpc": "2.0", "id": 12, "result": {"token": 81, "bytes": 3481600, "width": 1360, "height": 640}}
```

使用 `rgbaBase64` 时，像素放在应答中。

```json
{"jsonrpc": "2.0", "id": 12, "result": {"data": "AAAA/w==", "width": 1, "height": 1}}
```

内容没有变化时可以沿用上一幅图片。`initial` 为 `true` 时不能这样应答。

```json
{"jsonrpc": "2.0", "id": 12, "result": {"unchanged": true}}
```

应答中的 `width` 和 `height` 可以小于请求的尺寸，最小为 1，Winc 把图片拉伸到画布的大小。插件可以借此在拖动期间绘制较粗的图片，之后再给出完整的分辨率。

除了很小的画布，都应使用 `rgbaFile`。应答中的图片最多 778240 字节，约为 440 × 440 像素。画布更大时，Winc 请求相应缩小的图片再拉伸。

### 错误

| 应答 | Winc 的处理 |
| --- | --- |
| 错误 `-32005`（繁忙） | 250 毫秒后重新请求，之后每次加倍，最长 8 秒。请求中的输入重新发送 |
| 其他错误 | 在画布上显示 `error.message`。下一次尺寸变化、输入或 `winc/redrawCanvas` 触发新的请求。输入不再发送 |
| 与请求不符的结果 | 显示「无法绘制此视图。」，其余同上 |
| 没有按时应答 | 取消请求，稍后重新请求。输入不再发送 |

第一幅图片的时限为 60 秒，之后为 5 秒。与文档视图相同，同一插件此前尚未应答的请求的时限会加到期限上。

画布被隐藏或移除时，Winc 用 `$/cancelRequest` 取消未完成的请求。插件可以照常应答，也可以返回错误码 `-32800`。已取消的请求在应答之前仍计入插件的请求数，因此始终应当应答。

## winc/redrawCanvas

插件进程发给 Winc 的通知，要求一幅新的图片，例如在计算完成之后，或用于动画的下一步。

```json
{"jsonrpc": "2.0", "method": "winc/redrawCanvas", "params": {"page": "viewer", "tab": 42, "id": "model"}}
```

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `page` | 字符串 | 是 | 页面标识 |
| `tab` | 整数 | 否 | 标签的编号。省略时针对这个页面的每个标签 |
| `id` | 字符串 | 是 | 画布的标识 |

- 下一次请求之前的多次通知只算一次。
- 上一幅图片显示之后才发出请求。因此，每次应答后都发送 `winc/redrawCanvas` 的插件按屏幕的刷新率播放动画，绘制较慢时按自己的速度播放。
- 画布隐藏期间不发出请求，重新显示时再请求，因此动画在后台不占用资源。
- 动画的状态应按经过的时间计算，不要按图片的数量计算。

## 输入

| `type` | 字段 | 时机 |
| --- | --- | --- |
| `down` | `button`、`clicks`、`x`、`y`、`buttons`、`modifiers` | 按下鼠标按键。双击时 `clicks` 为 2，三击时为 3 |
| `move` | `x`、`y`、`buttons`、`modifiers` | 按住按键时指针移动，声明 `hover` 时也包括没有按键的移动 |
| `up` | `button`、`x`、`y`、`buttons`、`modifiers` | 松开鼠标按键 |
| `wheel` | `dx`、`dy`、`x`、`y`、`modifiers` | 滚轮或触控板滚动，单位为逻辑像素，向右和向下为正 |
| `pinch` | `factor`、`x`、`y`、`modifiers` | 触控板捏合，或按住 Ctrl 或 Cmd 转动滚轮。大于 1 时放大 |
| `key` | `key`、`modifiers` | 画布有键盘焦点时按下按键 |
| `cancel` | 无 | 拖动没有松开就结束了，例如页面被隐藏 |

- `x` 和 `y` 是相对画布左上角的逻辑像素。拖动期间可以在画布之外。
- `button` 为 `"left"`、`"middle"` 或 `"right"`。`buttons` 列出这次输入之后仍按住的按键。
- `modifiers` 列出按住的修饰键，可以是 `"ctrl"`、`"alt"`、`"shift"` 和 `"meta"`。
- 按键和修饰键相同的连续移动合并为一次，取最后的位置。滚动的距离相加，捏合的比例相乘。
- 等待下一次请求的输入最多 256 个，达到后只再加入 `up` 和 `cancel`。
- 缩放应以 `pinch` 或 `wheel` 的位置为中心，使指针下的点保持不动。

### 鼠标

按下按键后，画布获得键盘焦点并开始拖动。拖动可以离开画布，直到所有按键松开。右键与其他按键一样发给插件，不显示右键菜单。收到 `up` 和 `cancel` 时都应清除拖动的状态。

### 滚动

铺满页面的画布始终接收滚轮。有 `height` 的画布只在有键盘焦点时接收，否则滚动页面。按住 Ctrl 或 Cmd 的滚轮和捏合在两种情况下都交给画布。

### 键盘

画布与其他控件一样可以用 Tab 到达，获得焦点时由 `winc/focused` 报告。有焦点时它接收下列按键，`key` 为按键的名称。

| 按键 | `key` |
| --- | --- |
| 方向键 | `ArrowLeft`、`ArrowRight`、`ArrowUp`、`ArrowDown` |
| Home、End、PageUp、PageDown | `Home`、`End`、`PageUp`、`PageDown` |
| 空格、回车 | `Space`、`Enter` |
| 字符 | 字符本身，例如 `a`、`A` 或 `+` |

Tab 和 Esc 在页面中的作用不变。带 Ctrl、Alt 或 Cmd 的按键不发送，Winc 和用户设置的快捷键优先。需要带修饰键的快捷键时，在清单中声明命令，见[快捷键](/docs/contributions/keybindings.md)。

画布的每个操作都应能用键盘或旁边的按钮完成，并且应设置 `label`。

## 能力协商

Winc 支持画布时，`winc/initialize` 中有 `capabilities.canvas`。

```json
{
  "version": 1,
  "placements": ["tab", "sidebar", "section", "panel", "dock", "preview"],
  "formats": ["rgbaFile", "rgbaBase64"],
  "limits": {
    "canvases": 8,
    "minHeight": 96,
    "maxHeight": 4096,
    "label": 500,
    "pixelSide": 8192,
    "frameBytes": 67108864,
    "inlineFrameBytes": 778240,
    "events": 256,
    "firstFrameSeconds": 60,
    "frameSeconds": 5,
    "cancelGraceSeconds": 120,
    "hiddenSeconds": 300
  }
}
```

| 限额 | 含义 |
| --- | --- |
| `canvases` | 一个页面中画布和文档视图的合计数 |
| `minHeight`、`maxHeight` | `height` 的范围 |
| `label` | `label` 的字符数 |
| `pixelSide`、`frameBytes` | 图片最长的边和字节数。画布更大时，Winc 减小 `width`、`height` 和 `scale` |
| `inlineFrameBytes` | 使用 `rgbaBase64` 时图片编码之前的字节数 |
| `events` | 等待下一次请求的输入数 |
| `firstFrameSeconds`、`frameSeconds` | 第一幅图片和之后各幅图片的时限 |
| `cancelGraceSeconds` | 已取消的请求没有应答时计入请求数的时间 |
| `hiddenSeconds` | Winc 保留隐藏画布的图片的时间，之后的下一次请求中 `initial` 为 `true` |

## 示例

这个插件绘制一个跟随拖动的圆，只需要 Python 3。

`plugin.json`

```json
{
  "id": "example.dot",
  "name": "圆点",
  "version": "0.1.0",
  "winc": ">=0.4.0",
  "permissions": [{"kind": "process", "command": "python3"}],
  "main": {"command": "python3 ${plugin:dir}/main.py"},
  "contributes": {
    "pages": [{"id": "dot", "title": "圆点"}],
    "buttons": [{"command": "page:example.dot.dot", "where": "tabBar", "title": "打开圆点", "icon": "winc:layers"}]
  }
}
```

`main.py`

```python
import json
import sys

dots = {}


def read():
    length = 0
    while line := sys.stdin.buffer.readline().strip():
        name, _, value = line.partition(b":")
        if name.lower() == b"content-length":
            length = int(value)
    return json.loads(sys.stdin.buffer.read(length)) if length else None


def write(message):
    body = json.dumps({"jsonrpc": "2.0", **message}).encode()
    sys.stdout.buffer.write(b"Content-Length: %d\r\n\r\n" % len(body) + body)
    sys.stdout.buffer.flush()


def frame(params):
    dot = dots[params["tab"]]
    for event in params["events"]:
        if event["type"] in ("down", "move"):
            dot[:] = event["x"], event["y"]
    width, height, scale = params["width"], params["height"], params["scale"]
    x, y, radius = dot[0] * scale, dot[1] * scale, 40 * scale
    pixels = bytearray(width * height * 4)
    for row in range(max(0, int(y - radius)), min(height, int(y + radius) + 1)):
        half = (radius**2 - (row - y) ** 2)
        if half <= 0:
            continue
        left, right = max(0, int(x - half**0.5)), min(width, int(x + half**0.5))
        if left < right:
            start = (row * width + left) * 4
            pixels[start : start + (right - left) * 4] = bytes((66, 133, 244, 255)) * (right - left)
    with open(params["target"]["path"], "r+b") as file:
        file.write(pixels)
    return {"token": params["target"]["token"], "bytes": len(pixels), "width": width, "height": height}


while message := read():
    method, params = message.get("method"), message.get("params")
    if method == "winc/pageOpened":
        dots[params["tab"]] = [120, 120]
        node = {"type": "canvas", "id": "dot", "version": 1, "formats": ["rgbaFile"], "label": "圆点，拖动可以移动"}
        write({"method": "winc/render", "params": {"page": params["page"], "tab": params["tab"], "nodes": [node]}})
    elif method == "winc/pageClosed":
        dots.pop(params["tab"], None)
    elif method == "winc/canvasFrame":
        write({"id": message["id"], "result": frame(params)})
    elif method == "winc/exit":
        break
    elif method and "id" in message:
        write({"id": message["id"], "error": {"code": -32601, "message": "Unknown method"}})
```
