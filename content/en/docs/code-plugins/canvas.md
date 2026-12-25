---
title: "Canvas"
weight: 195
---

A canvas shows one picture that the plugin draws, and sends the plugin the mouse, wheel, pinch and key input it receives. It suits content that is neither a list of controls nor a document made of pages, for example a 3D model, a graph, a map, a waveform or a timeline. The plugin renders with any library it likes, on the processor or on a graphics card, and hands over the finished pixels.

For documents that consist of pages, such as PDFs, use a [document view](/docs/code-plugins/document-views.md) instead. Winc then handles scrolling, zooming, text selection and search. For a picture that does not react to input, the `image` and `svg` nodes are simpler, see [Content Nodes](/docs/code-plugins/nodes-content.md).

The canvas belongs to capability revision 45. Check for it through `capabilities.canvas`, see [Capability negotiation](#capability-negotiation) below.

## How it works

1. The plugin places a `canvas` node in `winc/render`.
2. When the canvas becomes visible, Winc sends the request `winc/canvasFrame` with the size of the picture.
3. The plugin draws, writes the pixels to the file named in the request and responds.
4. Winc asks for another picture when the size changes, when input has arrived, or when the plugin sends `winc/redrawCanvas`.

At most one request per canvas is open at a time. Input that arrives while the plugin is drawing is collected and sent with the next request. A plugin that draws slowly therefore gets fewer requests, and never a growing queue of outdated ones.

## The canvas node

```json
{"type": "canvas", "id": "model", "version": 1, "formats": ["rgbaFile", "rgbaBase64"], "height": 320, "label": "Gear wheel"}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `type` | string | Yes | `"canvas"` |
| `id` | string | Yes | The identifier of the node, unique in the page. While it stays the same across renders, the canvas keeps its picture and its waiting input |
| `version` | integer | Yes | The protocol version, currently 1 |
| `formats` | array of strings | Yes | The transfer formats the plugin supports, `"rgbaFile"` and `"rgbaBase64"`. Winc uses `rgbaFile` when it is listed. Unknown names are ignored, but at least one known format is required |
| `height` | integer | No | The height in logical pixels, from 96 to 4096. Without it the canvas fills the page |
| `hover` | boolean | No | When `true`, the plugin also receives pointer moves while no button is pressed. The default is `false` |
| `label` | string | No | A name for assistive technology, at most 500 characters |

A node that breaks these rules is discarded. A canvas has no `children`.

### Placement

- Without `height`, the canvas must be the only node at the top level of the page.
- With `height`, it can stand at the top level or in a container, and takes the width available there.
- A page holds at most 8 canvases and document views together.
- A canvas works on tab pages, sidebar pages, section pages, panel pages, dock pages and preview pages.

## winc/canvasFrame

A request from Winc to the plugin process.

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

| Field | Type | Description |
| --- | --- | --- |
| `page`, `tab`, `id` | string, integer, string | The page identifier, the tab number and the identifier of the canvas |
| `width`, `height` | integer | The size of the requested picture in pixels |
| `scale` | number | The number of picture pixels per logical pixel. Multiply event positions by it to get positions in the picture |
| `initial` | boolean | `true` when Winc holds no picture of this canvas, so the plugin has to send one |
| `format` | string | The format of the response, `"rgbaFile"` or `"rgbaBase64"` |
| `target` | object | Only with `rgbaFile`. The local file for the pixels, with its number `token` |
| `events` | array of objects | The input since the last request in the order it happened, see [Input](#input). Often empty |

### Response

The picture consists of rows from top to bottom. Each pixel takes four bytes, red, green, blue and alpha. The color is not multiplied by the alpha value. Transparent parts show the background of the page.

With `rgbaFile`, overwrite the file at `target.path` from the start, close it, and then respond.

```json
{"jsonrpc": "2.0", "id": 12, "result": {"token": 81, "bytes": 3481600, "width": 1360, "height": 640}}
```

With `rgbaBase64`, put the pixels in the response.

```json
{"jsonrpc": "2.0", "id": 12, "result": {"data": "AAAA/w==", "width": 1, "height": 1}}
```

When nothing has changed, the last picture can stay. This response is not allowed while `initial` is `true`.

```json
{"jsonrpc": "2.0", "id": 12, "result": {"unchanged": true}}
```

`width` and `height` in the response can be smaller than requested, down to 1. Winc stretches the picture to the size of the canvas. A plugin can use this to draw coarsely during a drag and send the full resolution afterwards.

`rgbaFile` is the better choice for anything but small canvases. An inline picture holds at most 778240 bytes, about 440 by 440 pixels. For a larger canvas Winc requests a correspondingly smaller picture and stretches it.

### Errors

| Response | What Winc does |
| --- | --- |
| Error `-32005` (busy) | Asks again after 250 milliseconds and doubles the wait each time, up to 8 seconds. The events of the request are sent again |
| Any other error | Shows `error.message` over the canvas. The next size change, input or `winc/redrawCanvas` triggers a new request. The events are not sent again |
| A result that does not match the request | Shows "Could not draw this view." and continues as with an error |
| No response in time | Cancels the request and asks again after a pause. The events are not sent again |

The time limit is 60 seconds for the first picture and 5 seconds for later ones. As with document views, the time limits of earlier unanswered requests to the same plugin are added.

When the canvas is hidden or removed, Winc cancels an open request with `$/cancelRequest`. The plugin can still respond, or return error code `-32800`. A cancelled request counts toward the number of requests of the plugin until it is answered, so answer it in any case.

## winc/redrawCanvas

A notification from the plugin process to Winc. It asks for a new picture, for example after a calculation has finished or for the next step of an animation.

```json
{"jsonrpc": "2.0", "method": "winc/redrawCanvas", "params": {"page": "viewer", "tab": 42, "id": "model"}}
```

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `page` | string | Yes | The page identifier |
| `tab` | integer | No | The tab number. Without it, every tab of the page is addressed |
| `id` | string | Yes | The identifier of the canvas |

- Several notifications before the next request count as one.
- The request follows once the last picture is on the screen. A plugin that sends `winc/redrawCanvas` after each response therefore runs an animation at the refresh rate of the screen, or at its own speed when it is slower.
- While the canvas is hidden no request is sent. The request follows when the canvas is shown again, so an animation does not use any resources in the background.
- Compute the state of an animation from the time that has passed, not from the number of pictures.

## Input

| `type` | Fields | When |
| --- | --- | --- |
| `down` | `button`, `clicks`, `x`, `y`, `buttons`, `modifiers` | A mouse button is pressed. `clicks` is 2 for a double click and 3 for a triple click |
| `move` | `x`, `y`, `buttons`, `modifiers` | The pointer moves while a button is pressed, with `hover` also without one |
| `up` | `button`, `x`, `y`, `buttons`, `modifiers` | A mouse button is released |
| `wheel` | `dx`, `dy`, `x`, `y`, `modifiers` | The wheel or trackpad scrolls, in logical pixels. Positive values mean right and down |
| `pinch` | `factor`, `x`, `y`, `modifiers` | A pinch on the trackpad, or the wheel with Ctrl or Cmd. A factor above 1 enlarges |
| `key` | `key`, `modifiers` | A key is pressed while the canvas has keyboard focus |
| `cancel` | None | A drag ended without a release, for example because the page was hidden |

- `x` and `y` are logical pixels from the top left corner of the canvas. During a drag they can lie outside the canvas.
- `button` is `"left"`, `"middle"` or `"right"`. `buttons` lists the buttons that are held down after the event.
- `modifiers` lists the held modifier keys, `"ctrl"`, `"alt"`, `"shift"` and `"meta"`.
- Consecutive moves with the same buttons and modifier keys are combined into one event with the last position. Wheel distances are added up and pinch factors multiplied.
- At most 256 events wait for the next request. After that only `up` and `cancel` are added.
- Zoom around the position of a `pinch` or `wheel` event so that the point under the pointer stays in place.

### Mouse

A press gives the canvas keyboard focus and starts a drag, which continues outside the canvas until all buttons are released. The right button is reported like the others and opens no context menu. Clear the state of a drag on `cancel` as well as on `up`.

### Scrolling

A canvas that fills its page always receives the wheel. A canvas with `height` receives it only while it has keyboard focus, otherwise the page scrolls. The wheel with Ctrl or Cmd held and a pinch reach the canvas in both cases.

### Keyboard

The canvas is a stop for Tab like other controls, and `winc/focused` reports when it gains focus. While focused it receives these keys. `key` holds the name.

| Key | `key` |
| --- | --- |
| Arrow keys | `ArrowLeft`, `ArrowRight`, `ArrowUp`, `ArrowDown` |
| Home, End, PageUp, PageDown | `Home`, `End`, `PageUp`, `PageDown` |
| Space, Enter | `Space`, `Enter` |
| Characters | The character itself, for example `a`, `A` or `+` |

Tab and Esc keep their meaning in the page. Keys with Ctrl, Alt or Cmd are not sent, and keyboard shortcuts of Winc and of the user take precedence. For shortcuts with modifier keys, declare a command in the manifest, see [Keybindings](/docs/contributions/keybindings.md).

Make every action of the canvas reachable by keyboard or through a button beside it, and set `label`.

## Capability negotiation

`capabilities.canvas` in `winc/initialize` is present when Winc supports the canvas.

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

| Limit | Meaning |
| --- | --- |
| `canvases` | Canvases and document views together in a page |
| `minHeight`, `maxHeight` | The range of `height` |
| `label` | Characters of `label` |
| `pixelSide`, `frameBytes` | The longest side and the size of a picture. For a larger canvas Winc lowers `width`, `height` and `scale` |
| `inlineFrameBytes` | The size of a picture with `rgbaBase64`, before encoding |
| `events` | Events that wait for the next request |
| `firstFrameSeconds`, `frameSeconds` | The time for the first picture and for later ones |
| `cancelGraceSeconds` | How long a cancelled request counts without a response |
| `hiddenSeconds` | How long Winc keeps the picture of a hidden canvas. After that the next request has `initial` set to `true` |

## Example

This plugin draws a circle that follows a drag. It needs Python 3 and nothing else.

`plugin.json`

```json
{
  "id": "example.dot",
  "name": "Dot",
  "version": "0.1.0",
  "winc": ">=0.4.0",
  "permissions": [{"kind": "process", "command": "python3"}],
  "main": {"command": "python3 ${plugin:dir}/main.py"},
  "contributes": {
    "pages": [{"id": "dot", "title": "Dot"}],
    "buttons": [{"command": "page:example.dot.dot", "where": "tabBar", "title": "Open the dot", "icon": "winc:layers"}]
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
        node = {"type": "canvas", "id": "dot", "version": 1, "formats": ["rgbaFile"], "label": "Dot, drag to move it"}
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
