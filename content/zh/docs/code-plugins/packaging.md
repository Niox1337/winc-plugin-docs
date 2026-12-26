---
title: "本地化、图标与打包"
weight: 240
---

本页说明代码插件在发布之前要处理的三件事，包括界面文字的本地化、图标，以及插件进程的预编译程序如何构建、校验、发布和安装。
声明式插件已有的做法，例如 `locales/` 语言文件、`OVERVIEW.md`、`winc plugin check` 与 `winc plugin pack`、Git 与压缩包的发布方式，
见[多语言](/docs/manifest/localization.md)、[发布](/docs/usage/publish.md)和[安装、更新与移除](/docs/usage/install.md)，本页只写代码插件多出来的部分。

## 本地化

代码插件的文字出自两个地方，本地化的方法不同。

| 文字 | 由谁绘制 | 如何本地化 |
| ---- | -------- | ---------- |
| 清单中的文字，包括 `name`、`description`、`contributes.pages[].title`，以及按钮、菜单、设置、对话框的标题等 | Winc | 清单中写 `"%<键>%"`，Winc 按界面语言从 `locales/<语言标记>.json` 查找，规则见[多语言](/docs/manifest/localization.md) |
| 页面节点中的文字、通知 `winc/notify` 的文字、应答中的错误说明、状态栏文字、`winc/showPick` 与 `winc/showInput` 的标题和选项 | 插件进程 | 进程按 `winc/initialize` 给出的界面语言自行选择文字，Winc 不翻译 |

页面标题 `contributes.pages[].title` 与其他标题一样可以写成 `%<键>%`，它在[多语言](/docs/manifest/localization.md)的可翻译字段表中没有列出，但同样适用。
设置、命令、菜单和按钮等声明式用法的文字与声明式插件完全相同。

### `winc/initialize` 中的 `locale`

进程启动时收到的 `winc/initialize` 带有字符串字段 `locale`，值是 Winc 当时的界面语言标记，取以下三者之一。

| 取值 | 界面语言 |
| ---- | -------- |
| `zh-CN` | 简体中文 |
| `zh-Hant` | 繁体中文 |
| `en-US` | 英文 |

`winc/initialize` 的其他字段见[协议](/docs/code-plugins/protocol.md)。使用时注意以下几点。

- 界面语言之后改变时，Winc 不会再通知运行中的进程，协议中也没有这样的消息。清单中的文字立即更新，进程绘制的文字保持启动时的语言，
  直到进程重新启动并再次收到 `winc/initialize`。
- 进程应有一个兜底语言。收到插件不支持的标记时使用兜底语言，不要因此失败。
- 标记是精确的字符串。`zh-Hant` 与 `zh-CN` 是两个不同的值，只提供简体翻译的插件需要自己决定繁体界面显示哪一种。

### 在进程中使用同一批语言文件

官方插件把清单与进程用的文字放在同一组 `locales/en-US.json`、`locales/zh-CN.json` 中，清单用 `%键%` 引用，进程用 `include_str!` 把同一批文件编进程序，
并在收到 `winc/initialize` 后按 `locale` 选择。官方插件 ipynb 只对 `zh-CN` 选用中文，其他语言一律用 `en-US`，因此界面为 `zh-Hant` 时，
清单中的名称按[多语言](/docs/manifest/localization.md#查找顺序)的规则回退到 `zh-CN.json`，页面中的文字则是英文。这种分歧是官方插件自己的选择，插件可以在进程中做得更细。

做法上的几点如下。

- 语言文件被进程用 JSON 解析时必须是严格的 JSON，不能写清单的语言文件允许的注释。
- 进程的文字可以带 `{名称}` 形式的占位符，由进程自己替换。清单中的 `%键%` 必须是整个值，不能带占位符。
- 每个语言文件都应有全部的键。官方仓库的检查要求所有语言文件的键相同，且每个键都被清单或进程的源码引用，见下文的[官方仓库的布局](#官方仓库的布局)。

共享的 Rust 库 `winc-plugin`（见下文）的 `Messages` 已经实现了这个流程。

```rust
let messages = Messages::new(
    &[
        ("en-US", include_str!("../locales/en-US.json")),
        ("zh-CN", include_str!("../locales/zh-CN.json")),
    ],
    fault_key,
);
```

第一个表是兜底。`Host` 在收到 `winc/initialize` 时按 `locale` 选择与之完全相同的表，没有时使用第一个表。`Messages::text(键)` 返回文字，
`Messages::format(键, &[("名称", 值)])` 代入占位符，键不存在时返回键本身。`fault_key` 为协议的每一种错误指定一个键，用于生成应答中的错误说明。

### 介绍文件 `OVERVIEW.<语言>.md`

插件目录顶层除 `OVERVIEW.md` 外，还可以为每种语言放一份 `OVERVIEW.<语言标记>.md`，例如 `OVERVIEW.zh-CN.md`、`OVERVIEW.en-US.md`。
「设置 → 插件」中的「介绍」按界面语言选择其中一份。

- 文件名中的 `OVERVIEW` 与 `.md` 不区分大小写，语言标记按 BCP 47 校验并规范化，例如 `OVERVIEW.zh-cn.md` 视为 `zh-CN`。规范化后标记相同的文件只取文件名排在前面的一份。
- 选择顺序依次为与界面语言同一语言的带标记文件（先完全相同的标记，再同一语言的其他标记），不带标记的 `OVERVIEW.md`，`en-US`，`en`，最后是其他带标记的文件。
- 与 `OVERVIEW.md` 一样，每份不超过 64 KiB，必须是普通文件和有效的 UTF-8。`winc plugin check` 检查它们，`winc plugin pack` 把它们打进压缩包。

官方插件目前只有一份不带标记的英文 `OVERVIEW.md`。

## 图标

代码插件用到图标的地方有三处，规则一致。

| 位置 | 写法 |
| ---- | ---- |
| 清单中页面的 `icon`（`contributes.pages[]`） | 用于侧栏页面和面板页面在切换处显示的图标，见[代码插件的清单](/docs/code-plugins/manifest.md) |
| 清单中按钮、菜单的 `icon` | 与声明式插件相同，见[按钮](/docs/contributions/buttons.md#图标) |
| 页面节点中的 `icon`（`button`、`select` 等节点） | 由进程在 `winc/render` 或 `winc/update` 中给出，字段见[页面节点](/docs/code-plugins/nodes.md) |

图标的取值只有两种。

- 内置图标，写成 `winc:<名称>`，例如 `winc:run`、`winc:generate`。名称取自 Winc 的内置图标集，全部名称见[按钮](/docs/contributions/buttons.md#图标)，
  Winc 也在 `winc/initialize` 的 `capabilities.builtinIcons` 中列出当前版本支持的名称（不带 `winc:` 前缀）。内置图标随主题变化，不必附带文件。
- 插件目录中的 SVG 文件，写成相对于插件目录的路径，例如 `icons/up.svg`，扩展名须为 `.svg`，不区分大小写。

SVG 图标文件的规则与按钮图标相同。

- 路径符合[目录结构与路径](/docs/start/layout.md#路径规则)，路径上不能有符号链接，目标必须是普通文件。
- 文件不超过 16 KiB，必须是有效的 UTF-8 和可解析的 SVG。
- 图标按约 16 像素的边长栅格化，只使用形状的不透明度，以界面当前的文字色绘制，图标中写的颜色不起作用。文字不绘制，须先转成路径，外部图片不加载。
- 不符合要求时，清单中的图标在插件的「问题」中报告「无法加载插件图标 …：<原因>。」，原因为文件缺失、过大、无法解析或不是普通文件，按钮改为显示标题。
  进程给出的节点图标无法使用时，被当作没有写 `icon`。

进程给出的图标按字符串缓存，每个进程保留最近两代，每代至多 128 项。图标路径是进程运行时才决定的，`winc plugin check` 与 `winc plugin pack` 不知道它们，
`winc plugin pack` 只打包清单引用的图标，因此只被进程用到的 SVG 文件不会进入压缩包，见下文的[用 `winc plugin check` 与 `winc plugin pack`](#用-winc-plugin-check-与-winc-plugin-pack)。

官方仓库把各插件用到的 SVG 集中在顶层的 `shared-icons/`，各插件把需要的文件原样复制到自己的 `icons/`，两处文件必须逐字节相同。

## 官方仓库的布局

官方插件发布在仓库 [DEEIX-AI/winc-plugins](https://github.com/DEEIX-AI/winc-plugins)。用户在「设置 → 插件」的「官方插件」中选择「安装…」，
或用「从 Git 地址安装」输入这个地址。仓库中的每个顶层文件夹是一个独立的插件，有自己的标识、版本和更新日志。
从这个仓库安装时，Winc 列出全部插件且默认都不勾选。

代码插件的文件夹以官方插件 ipynb 为例。

```text
ipynb/
├── plugin.json
├── OVERVIEW.md
├── CHANGELOG.md
├── Cargo.toml
├── locales/
│   ├── en-US.json
│   └── zh-CN.json
├── icons/
│   ├── up.svg
│   └── down.svg
└── src/
```

仓库顶层还有 `Cargo.toml`（Rust 工作区，其成员含全部代码插件和 `crates/winc-plugin`）、`crates/winc-plugin/`、`shared-icons/`、`scripts/` 和 `.github/workflows/`。
`.winc-bin/` 与 `target/` 在 `.gitignore` 中，不提交。

| 文件 | 说明 |
| ---- | ---- |
| `plugin.json` | 清单。`$schema` 须为 `https://winc.si/schema/plugin.schema.json`。官方代码插件写 `"winc": ">=0.3.602"`，名称和描述写成 `%plugin.name%` 与 `%plugin.description%` |
| `OVERVIEW.md` | 介绍，列出插件需要的程序和支持的平台 |
| `CHANGELOG.md` | 更新日志，必须提到清单中的 `version` |
| `Cargo.toml` | 插件进程的 Rust 工程。包名为 `winc-<名称>`，版本与清单一致，`publish = false` |
| `locales/` | 清单和进程共用的语言文件 |
| `icons/` | 插件用到的 SVG 图标 |

仓库的检查脚本 `scripts/validate.py` 在每次推送和合并请求时运行，检查以下各项。

- 每个插件文件夹有 `plugin.json`、`OVERVIEW.md`、`CHANGELOG.md`，`$schema` 正确，标识不重复，且标识出现在仓库 `README.md` 中。
- `CHANGELOG.md` 中出现清单的 `version`。
- `icons/` 中的每个文件都被清单（`"icons/…"`）或代码插件的 Rust 源码（`icons/….svg`）引用，被引用的文件都存在，每个 SVG 与 `shared-icons/` 中的同名文件逐字节相同，`shared-icons/` 中没有无人使用的文件。
- `locales/` 存在，每个语言文件都是 JSON 对象且键相同，清单中的 `%键%` 和源码中出现的键在每个语言文件中都有，没有无人使用的键。

另一个工作流在三种系统上运行 `cargo fmt --check`（仅 Linux）、`cargo clippy -D warnings` 和 `cargo test`，见下文。

### 版本

- 清单的 `version`、`Cargo.toml` 的 `version` 和 `CHANGELOG.md` 的标题保持一致，每次发布递增。官方仓库的脚本只检查更新日志里提到了清单的版本。
- 清单的 `winc` 写插件所需的最低 Winc 版本。代码插件需要支持代码插件协议的 Winc，官方插件写的是 `>=0.3.602`，见[代码插件概述](/docs/code-plugins/overview.md)。
- **程序的版本与清单的版本相互独立。** 预编译程序放在以 `native-v` 开头的发布标签下，标签名不必等于插件版本，清单通过 `main.binaries` 指向具体的文件。

## 预编译程序

代码插件的进程是一个可执行文件。为了让用户不必自己编译，清单的 `main.binaries` 可以按系统和架构声明预编译的压缩包，Winc 在安装和更新时下载。
字段的完整定义见[代码插件的清单](/docs/code-plugins/manifest.md)，这里只列要点。

- 键是 `macos-arm64`、`macos-x64`、`linux-arm64`、`linux-x64`、`windows-arm64`、`windows-x64`，对应的系统须在 `platforms` 中。
- 每项有 `url`（以 `https://` 开头，至多 2048 字节，不含空白和控制字符，重定向会被跟随）、`sha256`（压缩包的 64 位小写十六进制）和 `size`（压缩包的字节数，1 至 268435456）。
- `binaries` 至少有一项。声明了 `binaries` 而没有适用于本机的一项时，插件无法安装。

下载的压缩包解压到插件目录下的 `.winc-bin/`，清单中的 `main.command` 用 `${plugin:dir}/.winc-bin/<程序>` 引用，并用与之相同的写法声明 `process` 权限。
官方插件的写法如下（官方插件 ipynb，已省略 `description` 以外的字段）如下。

```json
{
  "$schema": "https://winc.si/schema/plugin.schema.json",
  "id": "winc.ipynb",
  "name": "%plugin.name%",
  "version": "1.0.0",
  "winc": ">=0.3.602",
  "permissions": [
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/winc-ipynb" },
    { "kind": "process", "command": "${plugin:dir}/.winc-bin/winc-ipynb.exe" },
    "file"
  ],
  "main": {
    "command": {
      "macos": "${plugin:dir}/.winc-bin/winc-ipynb",
      "linux": "${plugin:dir}/.winc-bin/winc-ipynb",
      "windows": "${plugin:dir}/.winc-bin/winc-ipynb.exe"
    },
    "platforms": ["macos", "linux", "windows"]
  }
}
```

发布后，官方仓库用脚本把 `binaries` 写入每个代码插件的清单。

```json
{
  "main": {
    "binaries": {
      "macos-arm64": {
        "url": "https://github.com/DEEIX-AI/winc-plugins/releases/download/native-v1.0.0/ipynb-macos-arm64.zip",
        "sha256": "（64 位小写十六进制）",
        "size": 1234567
      }
    }
  }
}
```

示例中只写了一项，`sha256` 与 `size` 为占位，实际的清单列出六个平台。

### 构建与发布

官方仓库的工作流 `native.yml` 完成构建和发布。

1. **触发。** 推送以 `native-v` 开头的标签，或手动运行工作流并给出标签名。标签名只能含字母、数字、`.`、`_` 和 `-`。推送到主分支和合并请求时只运行检查，不发布。
2. **构建。** 在六个环境中分别执行 `cargo build --release --workspace --target <三元组>`，macOS（arm64 与 x64，都在 `macos-latest` 上构建）、Linux（`ubuntu-22.04` 与 `ubuntu-22.04-arm`）、Windows（`windows-latest` 与 `windows-11-arm`）。
   发布配置为 `opt-level = 3`、`lto = true`、`codegen-units = 1`、`strip = true`。
3. **整理。** 工作流顶部的 `PLUGINS` 列出每个代码插件的文件夹和程序名（不含扩展名），例如 `ipynb winc-ipynb`。新增代码插件须在这里加一行。程序被复制到 `stage/<文件夹>/`，
   插件还需要的其他文件放在同一处，例如 `pdfium` 一并放入 PDFium 动态库（先按固定的 SHA-256 校验下载的压缩包）和它的许可证。
4. **自检。** typst、image-annotator 和 pdfium 的程序在构建机上用 `--selftest` 做一次自检，macOS x64 的程序不运行自检。ipynb、sqlite-viewer 和 agent 不做自检。
5. **打包。** 每个插件、每个平台生成一个压缩包，文件名为 `<文件夹>-<系统>-<架构>.zip`，例如 `ipynb-macos-arm64.zip`、`image-annotator-windows-x64.zip`。
   程序在压缩包的根目录，不放在子目录中。非 Windows 的压缩包还要保留程序的可执行位，工作流用 `unzip -Z` 检查，缺失则失败。
6. **发布。** 所有压缩包作为资产上传到名为该标签的 GitHub Release。

### 把校验值写入清单

发布之后，在仓库根目录运行。

```sh
python3 -I scripts/binaries.py native-v1.0.0
```

脚本用 `gh` 读取该标签的发布资产，要求每个代码插件（有 `Cargo.toml` 和 `plugin.json` 的顶层文件夹）都有六个平台的压缩包，缺任何一个都不写入。
资产的 SHA-256 取自发布资产的 `digest`，没有时下载后计算。脚本只改清单中的 `main.binaries`，不改其他内容，`url` 形如
`https://github.com/DEEIX-AI/winc-plugins/releases/download/<标签>/<文件名>`。写入后提交清单并推送，用户之后安装或更新时就会取到这些程序。

一个压缩包发布之后不应再被替换。替换会使清单中的 `sha256` 与 `size` 对不上，安装会失败。需要更新程序时发布新的标签并重新运行脚本。

### Winc 如何安装和更新

- **提示。** 选择插件的对话框和替换确认中写明「将从 <主机> 下载 <大小>」。
- **下载。** 安装前下载本机对应的一项，最长等待 600 秒。下载的字节数和 SHA-256 须与清单一致，否则报错「为「<名称>」下载的程序与插件声明的大小或 SHA-256 不符，未做任何更改。」，
  下载失败报错「无法下载「<名称>」的程序：<原因>」，没有适用于本机的一项报错「「<名称>」没有适用于 <系统> <架构> 的程序。」，这些情况下已安装的版本保持不变。
- **解压。** 压缩包解压到插件目录下的 `.winc-bin/`，替换其中原有的全部内容，包括仓库来源自带的 `.winc-bin/`，并在其中写入记录压缩包 SHA-256 的文件 `.sha256`。
  压缩包中的路径须符合[目录结构与路径](/docs/start/layout.md#路径规则)，不能有仅大小写不同的同名条目。压缩包中带有可执行位的文件，解压后在 macOS 和 Linux 上被设为可执行。
- **更新。** 新版本的版本号和目录内容都与已安装的相同，且 `.winc-bin/.sha256` 与清单的 `sha256` 一致时，不替换目录。否则重新下载并整体替换。
- **只下载适合本机的程序。** 进程总是在运行 Winc 的这台机器上启动，不随项目所在的主机改变，所以只需要本机系统和架构的那一项。
- **开发插件。** 在「设置 → 插件」中加载的开发插件原位使用，Winc 不会下载 `binaries`。开发时自行把构建出的程序放到清单 `command` 指向的位置，例如复制到 `.winc-bin/`。

安装、更新和用户确认的整体流程见[安装、更新与移除](/docs/usage/install.md)，批准与权限见[代码插件的权限](/docs/code-plugins/permissions.md)。

## 用 `winc plugin check` 与 `winc plugin pack`

`winc plugin check` 读取清单、语言文件和清单引用的图标，检查方法同声明式插件，见[命令行工具](/docs/usage/cli.md)。它不检查 `binaries` 指向的下载地址是否可用，
也不检查进程源码中写的图标和语言键，这些由官方仓库的 `scripts/validate.py` 之类的脚本补上。

`winc plugin pack` 生成一个可安装的压缩包，对代码插件有几点要留意。

- 压缩包只含 `plugin.json`、`locales/` 中的语言文件、清单引用的文件（图标、主题等）、命令和进程权限以 `${plugin:dir}/` 引用的文件（保留可执行位，规则见[命令行工具](/docs/usage/cli.md)。路径中有以点号开头的段时不算引用，所以指向 `.winc-bin/` 中程序的进程权限不会被打包，也不会被 `check` 报告为缺失）、顶层以 `README`、`CHANGELOG`、`LICENSE` 开头的文件，以及顶层的 `OVERVIEW.md` 与 `OVERVIEW.<语言>.md`。
- 以点号开头的文件和目录不打包，因此 `.winc-bin/` 不会进入压缩包。用这个压缩包安装时，程序仍由清单的 `main.binaries` 下载，所以要分发的插件须先写好 `binaries`。
- 只被进程在节点中引用的 SVG 图标不在清单里，不会被打包。需要它们时，用目录或 Git 仓库发布，或让清单引用这些图标。
- 压缩包的条目按路径排序、修改时间固定，相同的目录得到相同的压缩包。

压缩包的结构与安装见[安装、更新与移除](/docs/usage/install.md#压缩包格式)。

## 第三方发布

第三方插件可以照官方仓库的做法，也可以用自己的方式。Winc 对预编译程序只有这些要求。

1. 为要支持的每个系统和架构各构建一个程序，放进一个 ZIP 压缩包的根目录，在 macOS 和 Linux 的压缩包中保留可执行位。程序依赖的动态库等文件放在同一个压缩包里。
2. 把压缩包放到任何支持 HTTPS 的地方，GitHub Release 的资产是最常见的。地址须以 `https://` 开头，可以重定向，压缩包不超过 256 MiB。
3. 计算压缩包的 SHA-256 和字节数，写入清单的 `main.binaries`，并让 `platforms` 覆盖这些系统。
4. **发布插件本身。** Git 仓库的默认分支，或 `winc plugin pack` 打出的压缩包，见[发布](/docs/usage/publish.md)。仓库顶层放 `OVERVIEW.md`，写明插件需要的程序和支持的平台。
   用 Git 发布时把 `.winc-bin/` 写入 `.gitignore`。
5. 先发布压缩包，再提交写有校验值的清单。不要替换已发布的压缩包。

同一仓库里放多个插件时，每个插件各占一个顶层文件夹，规则见[一个来源中的多个插件](/docs/usage/install.md#一个来源中的多个插件)。

## 共享库 `winc-plugin`

官方插件用 Rust 编写，它们共用仓库中的库 `crates/winc-plugin`。库只做协议的底层部分，包括 `Content-Length` 帧的读写、JSON-RPC 的请求与应答匹配、取消、
错误码、语言表，以及文档视图和暂存保存用到的请求。它不涉及页面节点，节点直接用 `serde_json` 的 `json!` 写出。Winc 并不要求使用这个库，
协议只是标准输入与输出上的 JSON-RPC，任何语言都可以实现。

库在 `Cargo.toml` 中写明 `publish = false`，没有发布到 crates.io，只依赖 `serde_json`。官方仓库的插件以路径依赖引用它。

```toml
[package]
name = "winc-agent"
version = "1.0.0"
edition = "2024"
publish = false

[[bin]]
name = "winc-agent"
path = "src/main.rs"

[dependencies]
serde_json = "1"
winc-plugin = { path = "../crates/winc-plugin" }
```

以上摘自官方插件 agent。第三方插件可以复制这个目录，或在自己的工作区中以路径或 Git 依赖引用。

### 模块与公开项

| 模块 | 公开项 | 作用 |
| ---- | ------ | ---- |
| `wire` | `MAX_FRAME`，`read`，`read_limited`，`write`，`encode`，`decode` | `Content-Length` 帧的读写（单帧正文至多 100 MiB，`read_limited` 可自定上限），以及标准 base64 的编码与严格解码 |
| `error` | `Fault`，`Reply`，`RpcError` | `Fault` 是带协议错误码的失败，包括 `Method`（`-32601`）、`Invalid`（`-32602`）、`Limit`（`-32001`）、`Stale`（`-32002`）、`Readonly`（`-32003`）、`Busy`（`-32005`）、`Target`（`-32006`）、`Failed`（`-32007`）、`Cancelled`（`-32800`）。`RpcError` 的说明在发送时按当前语言查找。`Reply` 是 `Result<Value, RpcError>` |
| `host` | `Host`，`Id`，`Cancel`，`Init`，`Request`，`Incoming`，`MAX_SAFE_INTEGER` | 与 Winc 的连接。`Host` 序列化输出，发送通知和请求（`notify`、`request`、`request_then`、`cancel_request`），应答请求（`respond`，超过应答上限时改为 `Limit` 错误），在独立线程中读取消息（`spawn_stdin_reader`）。`Id` 校验请求标识。`Cancel` 是请求的取消标志。`Init` 保存 `winc/initialize` 的参数，提供 `protocol`、`locale`、`capabilities` 和 `reply_limit`。`Incoming` 是读到的消息，包括请求、通知、取消或退出 |
| `messages` | `Messages` | 语言表，见上文的[本地化](#本地化) |
| `serve` | `serve`，`Handler`，`Call`，`Plan`，`Lane` | 分派循环。`serve(messages, handler)` 在标准输入输出上服务 Winc，直到 `winc/exit` 或输入结束。`Handler` 有 `notify` 与 `request` 两个必需方法，以及可选的 `plan`（决定请求在主线程还是后台线程执行，并按组限制排队数，超出时应答 `Busy`）和 `close`。`Call` 带有请求标识、方法、参数和取消标志，`then_notify` 可以排队在应答之后发送的通知。处理函数 panic 只使这一个请求失败 |
| `lease` | `Lease`，`Content`，`Location`，`Output`，`io_fault` | Winc 租借的暂存文件和文档位置。`Lease` 是 `{token, path}`，`Content` 带字节数，`Location` 是本机路径或 SSH 主机上的路径，`Output` 是正在写入的暂存文件，写超出上限或被取消时失败。读写时会检查路径不含 `..`、是未被链接的普通文件、不与受保护的文件相同 |
| `stage` | `FileMount`，`Revert`，`SaveRequest`，`SaveFinished` | 文档视图的暂存请求，包括 `winc/viewLayout`（文件输入）、`winc/revert`、`winc/save`、`winc/saveFinished`，见[文档视图与预览](/docs/code-plugins/document-views.md) |
| `view` | `ViewKey`，`ViewCaps`，`ReleaseView`，`TileFormat`，`TileRequest`，`Tiles` | 文档视图的请求，视图与快照标识，与 Winc 协商格式和功能，`winc/releaseView`，`winc/viewTile` 的检查与像素的交付 |
| `value` | `number`，`has` | 参数检查的小工具，读取不超过 9007199254740991 的非负整数，判断数组是否含某个字符串 |

一个最小的插件进程如下，收到页面打开的通知后渲染一个标题，其余请求一概回答方法不存在。

```rust
use serde_json::{Value, json};
use winc_plugin::{Call, Fault, Handler, Host, Messages, Reply, serve};

struct Hello;

impl Handler for Hello {
    fn notify(&self, host: &Host, method: &str, params: Value) {
        if method == "winc/pageOpened" {
            let nodes = json!([{"type": "heading", "id": "title", "text": host.tr("hello")}]);
            host.notify("winc/render", json!({"page": params["page"], "nodes": nodes}));
        }
    }

    fn request(&self, _host: &Host, _call: &mut Call) -> Reply {
        Err(Fault::Method.into())
    }
}

fn main() {
    let messages = Messages::new(
        &[
            ("en-US", include_str!("../locales/en-US.json")),
            ("zh-CN", include_str!("../locales/zh-CN.json")),
        ],
        |_| "error",
    );
    serve(messages, Hello);
}
```

`locales/en-US.json` 与 `locales/zh-CN.json` 各有 `hello` 和 `error` 两个键。逐步的教程见[教程](/docs/code-plugins/tutorial.md)。
