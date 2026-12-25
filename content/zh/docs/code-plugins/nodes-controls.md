---
title: "控件节点"
weight: 130
---

本页讲可以交互的节点，包括 `button`、`input`、`checkbox`、`select`、`slider` 和 `play`，并在最后给出几个把各类节点
组合起来的例子。`id` 的规则、单位、颜色、图标、上限和事件字段，以及布局节点 `box`、`tabs`、`tree` 和 `separator` 见
[页面节点](/docs/code-plugins/nodes.md)，显示内容的节点见[内容节点](/docs/code-plugins/nodes-content.md)，
控件产生的通知见[页面事件与焦点](/docs/code-plugins/events.md)。

每个字段表中的「必需」指缺少该字段时节点无效。带有 `id` 的节点，其 `id` 须满足[节点标识 id](/docs/code-plugins/nodes.md#节点标识-id)的规则。

## 按钮和输入

### button

按钮，点击时向插件发出 `winc/click`。

| 字段       | 类型   | 必需             | 默认    | 说明                                                                                          |
| ---------- | ------ | ---------------- | ------- | --------------------------------------------------------------------------------------------- |
| `id`       | 字符串 | 是               | 无      | 节点标识，也是点击事件和键盘焦点的标识                                                        |
| `text`     | 字符串 | 有 `icon` 或 `compact` 时是 | `id` | 按钮文字，最多 2000 个字符                                                              |
| `primary`  | 布尔值 | 否               | `false` | 用强调色绘制，用于页面上最主要的操作                                                          |
| `disabled` | 布尔值 | 否               | `false` | 变暗并忽略点击                                                                                |
| `tooltip`  | 字符串 | 否               | 无      | 悬停提示，最多 500 个字符                                                                     |
| `icon`     | 字符串 | 否               | 无      | 图标，`winc:<名称>` 或插件目录内的 SVG 路径，写法见[图标](/docs/code-plugins/nodes.md#图标)                             |
| `compact`  | 布尔值 | 否               | `false` | 只显示图标的方形按钮，需要图标可用                                                            |

- 按钮的宽度等于文字宽度加两侧的留白，有图标时再加图标的位置，最小有一个固定宽度。竖排中相邻的按钮排在同一排，
  放不下的换行。横排容器中按钮保持自己的宽度。
- `compact` 只有在 `icon` 可用时才生效，此时按钮是边长等于按钮高度（28 逻辑像素）的方形，只画图标。悬停提示用
  `tooltip`，没有时用 `text`，它们也作为无障碍名称。
- 图标无效、文件缺失、过大或尚未栅格化完成时，按钮显示 `text` 的普通文字按钮，`compact` 不生效，因此带 `icon`
  时必须给出 `text`。
- 有图标时图标画在文字左侧，最长边 16 逻辑像素，以按钮的文字色绘制。
- `disabled` 的按钮不发出事件。
- 点击发出 `winc/click`，`id` 是按钮的 `id`。

```json
{"type": "button", "id": "export", "text": "导出", "primary": true}
```

```json
{"type": "button", "id": "send", "text": "发送", "icon": "winc:send", "compact": true, "primary": true, "tooltip": "发送"}
```

后一个例子与官方插件 agent 的发送和停止按钮相同，图标是内置图标，`text` 同时给出，供图标不可用时显示。

### input

输入框。输入框的文字由 Winc 保管，插件只在需要时读取变化。

| 字段          | 类型   | 必需 | 默认     | 说明                                                                                         |
| ------------- | ------ | ---- | -------- | -------------------------------------------------------------------------------------------- |
| `id`          | 字符串 | 是   | 无        | 节点标识。`winc/input`、`winc/submit` 和 `winc/setInput` 用它识别输入框                        |
| `kind`        | 字符串 | 否   | `"text"` | `"text"`、`"password"`、`"int"` 或 `"float"`，其他值使节点无效                               |
| `value`       | 字符串 | 否   | 空       | 初始文字，最多 10000 个字符，保留制表符                                                      |
| `placeholder` | 字符串 | 否   | 空       | 文字为空时显示的提示，单行，最多 2000 个字符                                                 |
| `label`       | 字符串 | 否   | 空       | 显示在输入框左侧的说明，最多 2000 个字符                                                     |
| `tooltip`     | 字符串 | 否   | 无       | 悬停提示，最多 500 个字符                                                                    |
| `disabled`    | 布尔值 | 否   | `false`  | 变暗，忽略输入，`Tab` 跳过它。文字和撤销记录保留                                             |
| `multiline`   | 布尔值 | 否   | `false`  | 多行输入框，只对 `kind` 为 `"text"` 有效                                                     |
| `submit`      | 字符串 | 否   | `"modifier"` | 多行输入框的提交键。`"enter"` 表示回车提交，`Shift+Enter` 换行。单行输入框忽略它      |
| `images`      | 布尔值 | 否   | `false`  | 为 `true` 时输入框接收粘贴的图片和拖来的文件，见下文的[图片与文件](#图片与文件)                           |
| `keys`        | 字符串数组或 `null` | 否 | 无 | 由插件自己处理的按键，最多 16 项，名称取自 `up`、`down`、`tab`、`shift+tab`、`enter`、`escape`，见下文的[声明按键](#声明按键)。含未知名称、不是字符串、不是数组或超过 16 项时节点无效 |

- `value` 只是初始文字。同一个 `id` 的输入框存在期间，再次渲染不会改写已有的文字，用户的编辑也保留。需要替换文字时用
  `winc/setInput`。输入框从树中消失时它的文字随之丢弃，再次出现时从 `value` 重新开始。改变 `kind` 或 `multiline`
  时保留文字，转为单行时换行变成空格。
- 一个页面最多 64 个普通输入框，多出的节点被丢弃。每个窗口的输入框文字合计另有 16000000 个字符的上限，
  渲染、更新或 `winc/setInput` 会使标签超出上限时被跳过并写入输出记录。
- 类型如下。
  - **`"text"`。** 普通文字。
  - **`"password"`。** 文字被遮蔽，发给插件的 `value` 仍是明文。
  - **`"int"`。** 只接受数字、`-` 和 `+`，`Up` 和 `Down` 键按 1 递增和递减。
  - **`"float"`。** 只接受数字、`-`、`+`、`.`、`e` 和 `E`，`Up` 和 `Down` 键按 1 递增和递减。
  `int` 和 `float` 发给插件的 `value` 仍是字符串，由插件自己解析和校验。
- 单行输入框按 `Enter` 发出 `winc/submit`。多行输入框默认按 `Enter` 换行，`Cmd+Enter`（macOS 以外是 `Ctrl+Enter`）
  提交。`submit` 为 `"enter"` 时按 `Enter` 提交，`Shift+Enter` 换行，`Cmd+Enter` 仍然提交。
- 输入法正在组字时，确认组字的 `Enter` 不会提交。
- 文字每次变化后，Winc 每帧最多发出一条 `winc/input`，`value` 是当前全文。提交时，尚未发出的变化先作为
  `winc/input` 发出，再发出 `winc/submit`，其 `value` 也是全文。
- `Escape` 离开编辑，焦点留在输入框上，作为 `Tab` 和 `Shift+Tab` 的起点。声明了 `keys` 的按键例外，见下文。
- 输入框在页面关闭或进程退出时的处理见[渲染与局部更新](/docs/code-plugins/rendering.md#本地状态)。
- 页面输入框共享一个 32 MiB 的撤销和重做预算，超出时清除受影响的历史，不会出现撤销时跳过某次编辑的情况。

#### 声明按键

`keys` 列出输入框要自己处理的按键，例如在输入框下方显示建议列表时用方向键选择、用回车采纳。`capabilities.inputKeys` 列出当前 Winc 接受的名称。

- 输入框有焦点时，声明过的按键不执行默认动作，例如移动光标、递增数字、插入制表符、移动焦点、离开输入框或提交。Winc 改为发出 `winc/key`，
  参数是 `page`、`tab`、`id` 和 `key`，`key` 是声明的名称，发出之前先发出该输入框尚未发出的 `winc/input`。事件细节见[页面事件与焦点](/docs/code-plugins/events.md)。
- 名称精确匹配没有修饰键的按键。`Shift+Enter`、`Shift+Up` 和带 `Ctrl`、`Alt`、`Cmd` 的按键保持默认动作，`shift+tab` 只匹配 `Shift+Tab`。
- 声明了 `enter` 时，它优先于 `submit` 为 `"enter"` 的设置和单行输入框默认的提交，这时不发 `winc/submit`。
- 输入法正在组字时按下的键不会发出。没有声明的按键保持默认动作。
- 缺少 `keys` 或为 `null` 表示没有。列表可以随时用 `winc/update` 替换这个输入框来改变，例如只在建议列表显示时才声明方向键和回车。
  这样的更新保留输入框已有的文字、光标、选区、撤销记录、焦点和组字状态。`value` 只是初始文字，所以更新不会改写文字。
  更新恰好替换了有焦点的输入框时，即使正在组字也会应用。
- 可编辑的代码框忽略 `keys`。

#### 图片与文件

`images: true` 的输入框可以把图片和文件交给插件，例如聊天输入区的粘贴截图和拖入附件。

- 输入框有焦点而剪贴板里有图片或图片文件时，粘贴不再向输入框插入文字，而是对每张图片各发一条 `winc/paste`，参数是 `page`、`tab`、`id`、
  `mime`（`image/png` 或 `image/jpeg`）和 `data`（图片内容的 base64 编码）。每条都在该输入框尚未发出的 `winc/input` 之后发出。
- 剪贴板中的位图以 PNG 发送。剪贴板中的文件只有内容是 PNG 或 JPEG 的才算，一次粘贴至多发送 8 个（限额名 `pastedImages`）。
- 图片超过 3000000 字节（限额名 `image`），或位图超过 8000000 像素时不发送，Winc 显示提示。剪贴板里没有可用的图片时，粘贴照常插入文字。
- 从系统文件管理器、本窗口的文件树或其他窗口的文件树拖到这个输入框上的文件，每次放下发一条 `winc/drop`，参数是 `page`、`tab`、`id` 和 `paths`。
  来自系统或其他窗口的文件拖到输入框上方时，Winc 高亮输入框。`paths` 至多 32 个（限额名 `dropFiles`）本机普通文件的绝对路径，目录、远端文件和路径不是有效文字的项被略去，
  没有剩下的路径时不发送。`disabled` 的输入框不接收放下的文件。
- 放下的文件算用户交给插件的，插件可以用 `winc/readFile` 读取恰好这些路径，不受清单中 `file` 权限范围的限制，见[读写文件](/docs/code-plugins/files.md#用户交给插件的文件)。
- `winc/paste` 和 `winc/drop` 都算用户操作，见[页面事件与焦点](/docs/code-plugins/events.md)。

```json
{"type": "input", "id": "message", "multiline": true, "images": true, "placeholder": "输入消息，可以粘贴图片"}
```

```json
{"type": "input", "id": "command", "placeholder": "命令", "keys": ["up", "down", "tab", "enter", "escape"]}
```

```json
{"type": "input", "id": "filter", "placeholder": "筛选", "value": ""}
```

```json
{"type": "input", "id": "token", "label": "令牌", "kind": "password"}
```

```json
{"type": "input", "id": "port", "label": "端口", "kind": "int", "value": "8080"}
```

下面的多行输入框是官方插件 agent 的输入区，回车发送，`Shift+Enter` 换行。

```json
{
  "type": "input",
  "id": "input",
  "multiline": true,
  "placeholder": "输入消息",
  "value": "",
  "submit": "enter"
}
```

## 选择和数值控件

`checkbox`、`select`、`slider` 和 `play` 与 `input` 一样需要合法且唯一的 `id`，并接受三个相同的字段。

| 字段       | 类型   | 说明                                                      |
| ---------- | ------ | --------------------------------------------------------- |
| `label`    | 字符串 | 显示在控件左侧的说明，最多 2000 个字符                    |
| `tooltip`  | 字符串 | 悬停提示，最多 500 个字符                                 |
| `disabled` | 布尔值 | 变暗，忽略输入，`Tab` 跳过它                              |

控件的说明占的宽度最多是所在宽度的 40%。用户改变控件后，改动先保存在页面本地，直到插件再次渲染这个控件。多个改动按
标签、`id` 和属性合并，每帧发出一条最新的 `winc/change`。

### checkbox

复选框。

| 字段     | 类型   | 必需 | 默认    | 说明                                                       |
| -------- | ------ | ---- | ------- | ---------------------------------------------------------- |
| `value`  | 布尔值 | 否   | `false` | 是否勾选                                                   |
| `toggle` | 布尔值 | 否   | `false` | 画成按下后保持的切换按钮，勾选时按钮保持按下的样子         |

用户点击时发出 `winc/change`，`property` 为 `value`，`value` 是新的布尔值。

```json
{"type": "checkbox", "id": "open", "label": "导出后打开", "value": true}
```

### select

选择框。

| 字段      | 类型       | 必需 | 默认       | 说明                                                                                      |
| --------- | ---------- | ---- | ---------- | ----------------------------------------------------------------------------------------- |
| `kind`    | 字符串     | 否   | `"dropdown"` | 排列方式，见下表。其他值使节点无效                                                      |
| `options` | 字符串数组 | 是   | 无         | 选项文字。不能为空，每项是字符串且最多 2000 个字符。下拉菜单最多保留 1000 项，其他方式最多 100 项 |
| `value`   | 整数、`null` 或数组 | 否 | 无       | 选中项的序号（从 0 起）。`multi` 是序号数组。越界、非整数的序号按没有选中处理                |
| `compact` | 布尔值     | 否   | `false`    | 仅下拉菜单有效，画成没有边框和底色的紧凑样式                                              |
| `icon`    | 字符串     | 否   | 无         | 仅紧凑下拉菜单有效，画在当前值之前的图标，写法同 `button` 的 `icon`                       |
| `opens`   | 字符串     | 否   | `"down"`   | 仅下拉菜单有效，`"up"` 使箭头朝上、菜单在控件上方展开。其他字符串使节点无效              |

`kind` 的取值如下。

| `kind`       | 外观                                         | 选择方式 |
| ------------ | -------------------------------------------- | -------- |
| `"dropdown"` | 下拉菜单，一行显示当前值                     | 单选     |
| `"radio"`    | 单选钮，每项一行                             | 单选     |
| `"list"`     | 列表，每项一行                               | 单选     |
| `"multi"`    | 列表，每项一行，可勾选多项                   | 多选     |
| `"buttons"`  | 分段按钮，一排放不下时分成几行               | 单选     |

- `multi` 的 `value` 必须是数组，否则节点无效。数组中的序号去重并排序。其他方式的 `value` 是一个序号或 `null`。
- 选项超过上限时，多出的选项在渲染中被略去，在 `winc/update` 中使替换被拒绝。
- 紧凑下拉菜单的宽度等于当前值加一个小箭头，随值变化，文字在指针悬停或菜单打开之前用次要颜色。菜单本身与
  普通下拉菜单相同，列出全部选项。
- 当 `opens` 为 `"up"` 时，菜单的下沿距控件的距离与向下展开时的上沿相同。上方放不下时仍向下展开。
- 用户选择后发出 `winc/change`，`property` 为 `value`。单选方式的 `value` 是序号，`multi` 是升序的序号数组。

```json
{"type": "select", "id": "format", "label": "格式", "options": ["PDF", "PNG", "SVG"], "value": 0}
```

```json
{"type": "select", "id": "tags", "kind": "multi", "options": ["红", "绿", "蓝"], "value": [0, 2]}
```

下面是官方插件 agent 的模型选择，紧凑下拉菜单，向上展开，悬停提示给出名称和当前值。

```json
{
  "type": "select",
  "id": "cfg:0",
  "compact": true,
  "opens": "up",
  "tooltip": "模型: sonnet",
  "options": ["sonnet", "opus"],
  "value": 0
}
```

### slider

滑块，可以是单个滑钮或一个范围。

| 字段       | 类型          | 必需 | 默认    | 说明                                                                         |
| ---------- | ------------- | ---- | ------- | ---------------------------------------------------------------------------- |
| `min`      | 数            | 否   | 0       | 最小值                                                                       |
| `max`      | 数            | 否   | 100     | 最大值，必须大于 `min`                                                       |
| `step`     | 数            | 否   | 1       | 刻度间距，必须大于 0                                                         |
| `value`    | 数或 `[下限, 上限]` | 否 | `min` | 当前值。数组表示范围滑块，必须恰好两项，下限大于上限时自动互换。其他类型使节点无效 |
| `integer`  | 布尔值        | 否   | `false` | 为 `true` 时 `min`、`max` 和 `step` 必须都是整数，否则节点无效               |
| `vertical` | 布尔值        | 否   | `false` | 画成竖直的滑块                                                               |
| `readout`  | 布尔值        | 否   | `true`  | 是否显示当前值。只有 `false` 才隐藏                                          |

- `min`、`max`、`step` 和 `value` 存在但不是数字时节点无效。`max` 不大于 `min`、`step` 不大于 0，或者
  `(max - min) / step` 不是有限数时节点无效。
- `value` 按刻度吸附到离 `min` 整数个 `step` 的位置，并限制在 `min` 与 `max` 之间。
- 读数保留起点、终点和步长中最多的小数位。范围滑块的读数写作「下限 … 上限」。
- 只有 `Left` 和 `Right` 键调整滑块，`Home`、`End`、`PageUp` 和 `PageDown` 仍用来滚动页面。范围滑块的两个滑钮
  之间用 `Tab` 移动。
- 拖动时 Winc 合并变化，松开时发出最终的值。拖动期间忽略插件重新渲染带来的这个滑块的取值。窗口失去焦点会结束拖动。
- 变化发出 `winc/change`，`property` 为 `value`，`value` 是数字，范围滑块是 `[下限, 上限]`。

```json
{"type": "slider", "id": "quality", "label": "质量", "min": 10, "max": 100, "step": 5, "value": 80, "integer": true}
```

```json
{"type": "slider", "id": "range", "label": "区间", "min": 0, "max": 1, "step": 0.1, "value": [0.2, 0.7]}
```

### play

播放控件。播放期间每隔固定时间把数值增加一个步长，用来驱动逐帧或定时变化的内容。

| 字段         | 类型   | 必需 | 默认    | 说明                                                                    |
| ------------ | ------ | ---- | ------- | ----------------------------------------------------------------------- |
| `min`        | 数     | 否   | 0       | 起点                                                                    |
| `max`        | 数     | 否   | 100     | 终点，必须大于 `min`                                                    |
| `step`       | 数     | 否   | 1       | 每次递增的量，必须大于 0                                                |
| `value`      | 数     | 否   | `min`   | 当前值，限制在 `min` 和 `max` 之间                                      |
| `interval`   | 数     | 否   | 100     | 递增的间隔，毫秒，取整，最小 30                                         |
| `playing`    | 布尔值 | 否   | `false` | 是否正在播放                                                            |
| `repeat`     | 布尔值 | 否   | `false` | 到达终点后是否回到起点继续播放                                          |
| `showRepeat` | 布尔值 | 否   | `true`  | 是否显示重复按钮，只有 `false` 才隐藏                                   |

- 控件由播放或暂停按钮、可选的重复按钮和当前值的读数组成。悬停提示是「播放」「暂停」和「重复播放」。
- `min`、`max`、`step`、`value` 和 `interval` 存在但不是数字，或者 `max` 不大于 `min`、`step` 不大于 0 时节点无效。
  `interval` 小于 30 时按 30 计。
- 播放时，页面打开期间每隔 `interval` 毫秒把值加 `step`，每次发出一条 `winc/change`（`property` 为 `value`）。
  到达 `max` 时，`repeat` 为真则下一次回到 `min`，否则停止播放并发出 `winc/change`（`property` 为 `playing`，
  `value` 为 `false`）。
- 用户点击播放或暂停发出 `playing` 的变化，点击重复按钮发出 `repeat` 的变化，值都是布尔值。
- 间隔相同的播放控件共用一个时钟，所以加入一个已在运行的时钟时，第一个间隔可能比 `interval` 短。后台标签页中的
  控件也照常播放。每次唤醒最多推进 512 个控件。
- 每个窗口最多同时播放 4096 个控件（含没有显示的标签页）。再启动一个时它保持暂停，并提示「此窗口中正在播放的
  控件数已达上限。」。
- 进程停止或出错时播放停止。

```json
{"type": "play", "id": "frame", "label": "帧", "min": 0, "max": 59, "step": 1, "value": 0, "interval": 40, "playing": true, "repeat": true}
```

## 组合示例

下面的例子把容器、内容节点和控件组合在一起，每个字段都按[页面节点](/docs/code-plugins/nodes.md)、[内容节点](/docs/code-plugins/nodes-content.md)和本页各节的规则书写。

### 设置表单

一个标题、一张带多种控件的卡片和一排按钮。按钮在竖排中相邻，排在同一排。

```json
[
  {"type": "heading", "text": "导出设置"},
  {"type": "box", "id": "form", "style": "card", "gap": 10, "children": [
    {"type": "input", "id": "name", "label": "文件名", "placeholder": "不含扩展名", "value": "report", "tooltip": "导出文件的名称"},
    {"type": "select", "id": "format", "label": "格式", "options": ["PDF", "PNG", "SVG"], "value": 0},
    {"type": "select", "id": "scope", "label": "范围", "kind": "radio", "options": ["当前页", "全部页"], "value": 0},
    {"type": "slider", "id": "quality", "label": "质量", "min": 10, "max": 100, "step": 5, "value": 80, "integer": true},
    {"type": "checkbox", "id": "open", "label": "导出后打开", "value": true},
    {"type": "checkbox", "id": "dark", "label": "深色背景", "toggle": true, "value": false},
    {"type": "input", "id": "note", "label": "备注", "multiline": true, "submit": "enter", "placeholder": "回车提交，Shift+回车换行"},
    {"type": "progress", "id": "state", "value": 0, "text": "尚未导出"}
  ]},
  {"type": "button", "id": "export", "text": "导出", "primary": true},
  {"type": "button", "id": "reset", "text": "重置"}
]
```

用户改动控件时，Winc 发出 `winc/change`（`format`、`scope`、`quality`、`open` 和 `dark`）和 `winc/input`
（`name` 和 `note`）。点击按钮发出 `winc/click`。导出进行时，插件用 `winc/update` 只替换 `state` 这个节点。

```json
{"page": "main", "id": "state", "node": {"type": "progress", "value": 0.6, "text": "正在导出 60%", "tone": "info"}}
```

### 带卡片的列表

页面顶部是固定的筛选框，下面是一个占满剩余高度的可滚动列表，每项是可激活的卡片。双击卡片或聚焦后按回车，插件收到
`winc/activate`。

```json
[
  {"type": "input", "id": "filter", "placeholder": "筛选", "value": ""},
  {"type": "box", "id": "results", "grow": true, "gap": 8, "children": [
    {"type": "box", "id": "item:1", "style": "card", "selected": true, "activate": true, "gap": 4, "children": [
      {"type": "text", "spans": [{"text": "main.rs", "bold": true}, {"text": "  src/app", "dim": true}]},
      {"type": "text", "muted": true, "text": "第 12 行 fn main()"},
      {"type": "box", "direction": "row", "gap": 8, "children": [
        {"type": "button", "id": "open:1", "text": "打开"},
        {"type": "link", "id": "copy:1", "text": "复制路径"}
      ]}
    ]},
    {"type": "box", "id": "item:2", "style": "card", "activate": true, "gap": 4, "children": [
      {"type": "text", "spans": [{"text": "lib.rs", "bold": true}, {"text": "  src", "dim": true}]},
      {"type": "text", "muted": true, "text": "第 3 行 pub mod app"},
      {"type": "box", "direction": "row", "gap": 8, "children": [
        {"type": "button", "id": "open:2", "text": "打开"},
        {"type": "link", "id": "copy:2", "text": "复制路径"}
      ]}
    ]}
  ]}
]
```

`results` 是页面顶层的竖排 `box`，`grow` 生效，页面不再整体滚动，列表在容器内滚动，筛选框始终可见。卡片的
`selected` 画出强调色边框，表示当前项。卡片里的按钮和链接保持自己的行为，不触发 `activate`。

### 工具栏

一排紧凑的图标按钮加一个紧凑的下拉菜单和一个进度条，用一个横排的 `box`。

```json
{
  "type": "box",
  "id": "toolbar",
  "direction": "row",
  "gap": 4,
  "children": [
    {"type": "button", "id": "run", "text": "运行", "icon": "winc:run", "compact": true, "primary": true, "tooltip": "运行"},
    {"type": "button", "id": "stop", "text": "停止", "icon": "winc:stop", "compact": true, "disabled": true, "tooltip": "停止"},
    {"type": "button", "id": "refresh", "text": "刷新", "icon": "winc:refresh", "compact": true, "tooltip": "刷新"},
    {"type": "select", "id": "mode", "compact": true, "icon": "winc:settings", "tooltip": "模式", "options": ["调试", "发布"], "value": 0},
    {"type": "progress", "id": "build", "value": 0.4}
  ]
}
```

横排中按钮和选择框保持自己的宽度，进度条分得剩下的宽度，至少 160 逻辑像素。一排放不下时，多出的节点换到下一排。

### 图表、表格和说明

先用 `winc/putImage` 送来图表，再引用它。

```json
{"jsonrpc": "2.0", "method": "winc/putImage", "params": {"key": "chart-1", "mime": "image/svg+xml", "data": "PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0ODAgMjQwIj48cmVjdCB4PSIyMCIgeT0iNDAiIHdpZHRoPSI2MCIgaGVpZ2h0PSIxODAiIGZpbGw9ImN1cnJlbnRDb2xvciIvPjwvc3ZnPg=="}}
```

```json
[
  {"type": "heading", "text": "月度统计"},
  {"type": "svg", "key": "chart-1", "width": 480, "height": 240, "alt": "柱状图", "hotspots": [
    {"x": 20, "y": 40, "w": 60, "h": 180, "tooltip": "一月 120", "id": "bar:1"},
    {"x": 100, "y": 80, "w": 60, "h": 140, "tooltip": "二月 90"}
  ]},
  {"type": "table", "caption": "明细", "head": [["月份", {"text": "数量", "align": "right"}]], "body": [
    ["一月", {"text": "120", "align": "right"}],
    ["二月", {"text": "90", "align": "right"}]
  ]},
  {"type": "markdown", "source": "## 说明\n\n- 数据来自[统计页](https://example.com/stats)\n- 点击柱子查看当月明细\n"}
]
```

图表的第一个热点带 `id`，点击时发出 `winc/click` 和 `id: "bar:1"`，第二个只有悬停提示。第二个例子的整页用
`"width": "wide"` 渲染时，表格和图表有更多的横向空间，见[页面宽度](/docs/code-plugins/nodes.md#页面宽度)。
