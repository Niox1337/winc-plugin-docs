---
title: "开发与排错"
weight: 250
---

本页说明开发代码插件时的工作流程、在 Winc 之外测试插件进程的办法，以及常见问题的原因与处理。各条目中的消息文字来自 Winc 的简体中文界面，
其他语言的界面文字不同。

## 开发循环

1. 创建插件目录。`winc plugin new --code <插件标识>` 生成一个可以运行的脚本插件，包括 `plugin.json`、`locales/en-US.json`、`locales/zh-CN.json`、
   `main.py`、`OVERVIEW.md` 和 `CHANGELOG.md`。其中的页面、标签栏按钮、一个字符串设置和一个键盘动作都已接好。也可以在「设置 → 插件」的「添加插件」菜单中选择「新建代码插件」。
   命令行的其余用法见[命令行工具](/docs/usage/cli.md)。
2. 把目录登记为开发插件，开启并批准，见[开发插件](/docs/usage/dev-plugins.md)。开发插件与已安装插件经过相同的批准流程，批准按目录记录。
3. 修改 `plugin.json` 或语言文件，保存后约 0.2 秒内 Winc 重新读取，问题显示在「设置 → 插件」中该插件的「问题」一组。清单本身的问题也可以用 `winc plugin check` 在命令行检查，
   输出形如 `plugin.json:8:23: 错误: ...`，见[校验与错误](/docs/code-plugins/manifest.md#校验与错误)。
4. 修改进程的程序或脚本后，**需要手动重新启动进程**。Winc 只比较启动命令和已授予的权限，不监视程序文件。重新启动有三个入口，即已停止页面上的
   「重新启动」按钮、命令面板中的「<插件名称>：重新启动进程」，以及插件设置页面「⋯」菜单中的「重新启动进程」。后两个入口在有尚未保存的文件页面、
   正在输入法组字或页面请求尚未完成时被拒绝，提示「请先保存或关闭已修改的文件页面，并等待保存完成。」，见[进程的生命周期](/docs/code-plugins/lifecycle.md)。
5. 通过输出记录观察进程。进程写到标准错误的内容、Winc 忽略的消息及原因、被拒绝的请求、被丢弃的节点都写入输出记录。打开方式有五种。
   插件设置页面「输出记录」一行的「查看」、插件「⋯」菜单中的「查看输出」、命令面板中的「<插件名称>：查看输出」、已停止页面上的「查看输出」按钮，
   以及失败通知上的「查看输出」。记录上限 256 KiB，每次启动以一行 `[时间] 已启动 <命令>` 开头。
6. 修改权限声明后，新声明的权限不会自动授予，需要在提示中允许，见[代码插件的权限](/docs/code-plugins/permissions.md)。权限集合变化会停止并重新启动进程。
7. 发布之前改为预编译程序并写好 `binaries`，运行 `winc plugin check`，见[本地化、图标与打包](/docs/code-plugins/packaging.md)。

调试时把日志写到标准错误，不要写到标准输出。标准输出只能有协议的帧，多余的字节会破坏帧的解析，Winc 会把它当作传输故障并停止进程，见[协议](/docs/code-plugins/protocol.md)。

## 在 Winc 之外测试进程

插件进程只是读写标准输入输出的程序，所以不启动 Winc 也可以驱动它。下面的 Python 脚本启动进程，发出 `winc/initialize` 和 `winc/pageOpened`，
打印进程发回的每条消息，并对进程发来的请求回答错误。把它改成需要的消息序列即可重复测试。

```python
import json
import subprocess
import sys

process = subprocess.Popen(sys.argv[1:], stdin=subprocess.PIPE, stdout=subprocess.PIPE)


def send(message):
    message["jsonrpc"] = "2.0"
    body = json.dumps(message).encode("utf-8")
    process.stdin.write(b"Content-Length: %d\r\n\r\n" % len(body) + body)
    process.stdin.flush()


def read():
    length = None
    while True:
        line = process.stdout.readline().strip()
        if not line:
            break
        name, _, value = line.partition(b":")
        if name.lower() == b"content-length":
            length = int(value)
    return json.loads(process.stdout.read(length))


send({"method": "winc/initialize", "params": {"protocol": 1, "locale": "zh-CN", "settings": {}, "workspace": None, "capabilities": {}}})
send({"method": "winc/pageOpened", "params": {"page": "hello", "tab": 1}})
for _ in range(3):
    message = read()
    print(json.dumps(message, ensure_ascii=False))
    if "id" in message and "method" in message:
        send({"id": message["id"], "error": {"code": -32007, "message": "test"}})
send({"method": "winc/exit", "params": {}})
process.wait(timeout=5)
```

用法是 `python3 drive.py python3 main.py` 或 `python3 drive.py target/release/<程序>`。这样只能验证消息的内容和顺序，不能验证 Winc 对消息的校验，
节点的字段和限额仍以 Winc 的输出记录为准。

## 常见问题

### 插件开启后没有页面或动作

- 清单没有写 `winc` 下限，或下限低于首个支持代码插件的版本时，旧版 Winc 把 `main` 和 `pages` 当作未知字段忽略，插件看起来加载了却没有任何页面。写了下限时，
  旧版 Winc 把插件标为「不兼容」。见[代码插件概述](/docs/code-plugins/overview.md)。
- 页面声明没有有效的 `main` 时报告「插件没有有效的顶层「main」，已忽略」，见[代码插件的清单](/docs/code-plugins/manifest.md)。
- 按钮、菜单或快捷键的 `command` 指向的页面或动作不属于本插件时，报告「command 的值 "…" 不是此插件的页面」或「…不是此插件的动作」。声明式 `commands`
  和对话框按钮不能指向 `page:` 或 `main:` 目标。
- 插件模块或插件本身没有开启，或权限尚未批准。

### 「main.command」运行的程序不在 permissions 的范围之内

`main.command` 启动的程序必须被 `permissions` 覆盖。用 `{"kind": "process", "command": "<程序名>"}` 覆盖按名称查找的程序，用
`{"kind": "process", "command": "${plugin:dir}/<相对路径>"}` 覆盖插件目录内的程序。按系统给出不同的命令时，每个系统的程序都要被覆盖，
Windows 上常需要同时覆盖带 `.exe` 的路径。见[代码插件的权限](/docs/code-plugins/permissions.md)。

### 提示「无法启动「名称」：找不到程序」

程序路径不存在，或程序名不在 `PATH` 中。脚本插件的解释器（如 `python3`）按用户登录 shell 的 `PATH` 查找，在 Windows 上解释器的名称常常不同，
这时用 `main.command` 的按系统写法分别指定。程序被构建到别处时，核对 `${plugin:dir}` 之后的路径。

### 页面一直显示「正在启动」

进程已经启动，但没有对这个页面发出 `winc/render`。依次检查进程是否在 `winc/pageOpened` 之后渲染、渲染是否带了正确的 `tab`、通知处理是否因为在等待一个
没有到达的应答而被阻塞，以及输出记录中有没有「已忽略一条消息：…」。多标签页面省略 `tab` 会作用于该页面的所有标签，见[渲染与局部更新](/docs/code-plugins/rendering.md#渲染模型)。

### 页面显示进程已停止

进程退出了。页面上显示原因和「重新启动」「查看输出」两个按钮，提示的写法见[进程的生命周期](/docs/code-plugins/lifecycle.md)。

| 提示                                               | 含义                                               |
| -------------------------------------------------- | -------------------------------------------------- |
| 「<名称>」意外停止（退出码 N）。                   | 进程以退出码结束，后面附上标准错误中最后一行有内容的文字 |
| 「<名称>」意外停止。                               | 进程被信号终止，或结束时没有退出码                 |
| 「<名称>」发来过多无效消息，已被停止。             | 无效消息累计超过 1000 条                           |
| 因无法继续按顺序传递消息，Winc 已停止 <名称>。     | 传输故障，例如帧头错误，或进程不读标准输入导致写入队列写满 |
| 「<名称>」连续多次停止，没有再自动启动。点击「重新启动」重试。 | 60 秒内崩溃达到 3 次                               |

「重新启动」会清除崩溃记录，是唯一不受崩溃限制约束的启动方式。

### 输出记录中出现「已忽略一条消息：…」

进程发来的消息不合格，Winc 忽略了它并写下原因。这类消息计入无效消息，累计超过 1000 条会停止进程。常见原因是正文不是 JSON、没有 `method`、`params` 缺失或字段类型不对、
请求标识不合法、未知的通知，以及 `winc/openUrl` 的地址协议不是 `http`、`https` 或 `mailto`。不认识的**请求**方法得到 `-32601` 的应答，不算无效消息。
各方法的参数见各页，通用规则见[协议](/docs/code-plugins/protocol.md)。

### 节点没有显示，输出记录中有「…个节点或树形列表的项因无效或超出上限而被丢弃」

`winc/render` 中无效的节点被丢弃并计数，其余节点照常显示。逐项核对节点的字段类型和取值范围，Winc 对未知字段静默忽略，所以拼错的字段名不会报错，只是不起作用。
可以用 `winc/initialize` 中 `capabilities` 的 `nodeProperties` 与 `changeProperties` 检查当前 Winc 是否认识某个字段。限额见[页面节点](/docs/code-plugins/nodes.md)。

### 重新渲染后选择框、勾选框、滑块的值回到了初始值

整页的 `winc/render` 会把这些控件恢复为渲染中给出的值，而输入框和可编辑的代码框按 `id` 保留用户已输入的文字，渲染中的 `value` 只是初始值。进程应把用户的选择记在自己的状态里，
每次渲染都带上。只想改一个节点时用 `winc/update`。见[本地状态](/docs/code-plugins/rendering.md#本地状态)。

### 请求返回了错误码

| 错误码 | 含义                       | 常见原因与处理                                                                                                         |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| -32601 | 方法不存在                 | 方法名写错，或当前 Winc 不认识它。用 `capabilities` 中的请求列表核对                                                   |
| -32602 | 参数有误                   | 缺少必需的字段或类型不对，分块读写的偏移不连续，也返回此码                                                             |
| -32001 | 内容过大                   | 文件或文档超过 16 MiB，或应答超过 Winc 的限额，改用分块                                                                |
| -32002 | 文档已变化                 | 读取之后文档已关闭或已更改，重新读取后再试                                                                             |
| -32003 | 只读                       | 目标文档是只读的                                                                                                       |
| -32004 | 没有可用的用户操作         | `winc/applyEdit` 须在用户操作插件之后的 30 秒内，且只能用一次                                                          |
| -32005 | 繁忙                       | 同类请求已有 8 个在进行，或等待发送的应答过多，稍后重试                                                                |
| -32006 | 目标不可用或会话已变化     | 路径不是本机的绝对路径，主机不是本窗口目录所在的主机，或工作区、SSH 连接已更改                                         |
| -32007 | 失败                       | 读写或启动程序失败，说明文字中有原因                                                                                   |
| -32008 | 没有可用的用户操作         | `winc/showPick`、`winc/showInput` 与 `winc/chooseFile` 须在用户操作之后的 5 秒内，且只能用一次，同时只能有一个提示在显示                  |
| -32009 | 没有可用的用户操作         | 在新标签中打开 `winc/showDiff` 须在用户操作之后的 5 秒内                                                               |
| -32010 | 没有权限                   | 清单没有声明所需的权限，或路径落在授权范围之外，说明为「插件没有执行此请求的权限。」                                   |
| -32011 | 冲突                       | 文件已更改或无法确认原有内容，写入与文件页面或目标文件的更改冲突                                                       |
| -32800 | 已取消                     | 请求已被 `$/cancelRequest` 取消，或调用方不再需要                                                                      |

完整的错误码表和各方法可能返回的错误见[协议](/docs/code-plugins/protocol.md)，用户操作的时间窗口见[代码插件的权限](/docs/code-plugins/permissions.md)。

### 点击或输入没有反应

只有已渲染的页面接受控件事件。进程已停止、页面处于启动中、控件被 `disabled`、或页面标签已经关闭时，事件不会到达。键盘和输入法的输入留给获得焦点的文档。
事件用节点的 `id` 标识来源，`id` 的规则和唯一性要求见[页面节点](/docs/code-plugins/nodes.md)。

### 通知没有出现

`winc/notify` 每个插件 10 秒内最多显示 5 条，超出的被丢弃，通知文字最多 500 个字符。

### 保存文件页面时提示「文件页面未能确认当前修改，标签已保留」

进程没有在期限内确认保存，或确认的版本与当前版本不符。文件页面须先用带 `tab` 的 `winc/readFile` 读取自己的文件，Winc 才知道磁盘版本，保存用 `winc/save` 给出的 `saveToken`
写入，写完后用 `winc/setDirty` 回报新版本。详细流程见[文件页面](/docs/code-plugins/file-pages.md) 和[文档视图与预览](/docs/code-plugins/document-views.md)。

### 进程修改了权限设置之后表现变了

撤销或新增权限会停止进程，有页面时随即重新启动。新声明的权限在用户允许之前不授予，需要这些权限的请求返回 `-32010`。

## 提问之前

提供下面这些信息可以更快地定位问题，包括 Winc 的版本、操作系统和架构、`winc plugin check` 的输出、插件的输出记录中最近的内容，以及能复现问题的最小消息序列。
