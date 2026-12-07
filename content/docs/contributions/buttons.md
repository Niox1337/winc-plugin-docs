---
title: "5.11 按钮"
weight: 110
---

`buttons` 的每个条目在插件栏、标签栏或状态栏上加入一个按钮，点击时运行一个命令。

运行、构建、测试、检查等最常用的操作适合做成插件栏（`"toolbar"`）的按钮，并用 `when` 限定在适用的
文件和项目中，使插件栏只显示当前用得上的按钮。

| 字段      | 类型   | 必需 | 说明                                                   |
| --------- | ------ | ---- | ------------------------------------------------------ |
| `command` | 字符串 | 是   | 写法与菜单相同，代码片段插入当前编辑器，对话框引用打开对话框 |
| `where`   | 字符串 | 是   | `"toolbar"`（插件栏）、`"tabBar"`（标签栏右端）或 `"statusBar"`（状态栏） |
| `title`   | 字符串 | 是   | 悬停提示。没有图标时作为按钮上的文字                   |
| `icon`    | 字符串 | 否   | 图标文件的相对路径，扩展名须为 `.svg`，不区分大小写    |
| `when`    | 对象   | 否   | 显示条件，字段与菜单相同，以当前文档和当前项目为对象   |

## 行为

- 按钮作用于当前文档，`${file:...}` 等变量与命令面板中相同。
- 插件栏位于标签栏与编辑区之间，按钮靠右排列。当前文档没有可显示的插件栏按钮时，插件栏不出现，
  不占用编辑区的高度。
- `when` 不满足或命令不可用时，按钮不显示。按钮集合在切换文档、语言变化、项目变化或插件变化时
  重新计算，绘制时只读取缓存。
- 每个插件在同一栏上最多提供 4 个按钮，多出的按钮被忽略，并在该插件的页面中报告「每个插件在同一栏上
  最多提供 4 个按钮，已忽略 …。」。
- 每一栏同时最多显示 4 个插件按钮：按插件标识和清单中的顺序，取前 4 个 `when` 对当前文档成立的按钮。
  因此多个语言插件各自为本语言提供按钮时，打开任一语言的文档都能看到对应的按钮。条件同时成立的按钮
  超过 4 个时，其余按钮暂不显示，不作报告。
- 按钮的悬停、按下和提示与同一栏的内置按钮相同。

## 图标

- 图标与清单一同在后台读取，路径规则见 [2.3 节](/docs/organization.md#23-路径规则)，不能经过符号链接，大小上限为 16 KiB。
- 图标按 16 像素的边长和屏幕缩放栅格化，每种尺寸只栅格化一次。
- 图标只使用形状的不透明度，以同一栏内置图标的颜色绘制，随主题变化。图标中的颜色不起作用。
- 图标中的文字不会绘制，须先转换为路径。外部图片不加载。
- 图标缺失、过大或无法解析时，插件页面中注明「无法加载插件图标 …。」，按钮改为显示 `title`。

一个三角形的运行图标：

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
  <path d="M4 2.5v11l9-5.5z"/>
</svg>
```

## 示例：运行当前 Python 文件

以下插件在 Python 文档的插件栏中加入运行按钮，在终端中运行当前文件。Windows 上通常以 `py`
启动 Python，因此按系统分别提供命令，两者使用同一个命令标识：

```jsonc
{
  "id": "acme.python-run",
  "name": "Python run",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [
    { "kind": "process", "command": "python3" },
    { "kind": "process", "command": "py" }
  ],
  "contributes": {
    "commands": [
      {
        "id": "run",
        "title": "Run Python File",
        "command": "python3",
        "args": ["${file:path}"],
        "cwd": "${file:dir}",
        "in": "terminal",
        "save": "file",
        "platforms": ["macos", "linux"]
      },
      {
        "id": "run",
        "title": "Run Python File",
        "command": "py",
        "args": ["${file:path}"],
        "cwd": "${file:dir}",
        "in": "terminal",
        "save": "file",
        "platforms": ["windows"]
      }
    ],
    "buttons": [
      {
        "command": "acme.python-run.run",
        "where": "toolbar",
        "title": "Run Python File",
        "icon": "icons/run.svg",
        "when": { "languages": ["python"] }
      }
    ],
    "menus": [
      { "command": "acme.python-run.run", "where": ["file"], "when": { "extensions": ["py"] } }
    ]
  }
}
```

- 命令运行的是磁盘上的文件，`"save": "file"` 使当前文档在运行前先保存。
- 再次点击按钮时复用原来的终端标签页。
- 远程项目中命令在远程主机上运行，`platforms` 按远程主机的系统判定。

## 示例：Maven 项目

以下插件在含有 `pom.xml` 的项目中于状态栏加入「打包」按钮，并在 `pom.xml` 的右键菜单中加入
「运行测试」。Windows 上的 Maven 以 `mvn.cmd` 提供，须写明扩展名并单独声明权限，见 [4.2 节](/docs/permissions.md#42-覆盖规则)：

```jsonc
{
  "id": "acme.maven",
  "name": "Maven",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [
    { "kind": "process", "command": "mvn" },
    { "kind": "process", "command": "mvn.cmd" }
  ],
  "contributes": {
    "commands": [
      { "id": "package", "title": "Maven: Package", "command": "mvn", "args": ["package"], "in": "terminal", "platforms": ["macos", "linux"] },
      { "id": "package", "title": "Maven: Package", "command": "mvn.cmd", "args": ["package"], "in": "terminal", "platforms": ["windows"] },
      { "id": "test", "title": "Maven: Test", "command": "mvn", "args": ["-f", "${file:path}", "test"], "in": "terminal", "platforms": ["macos", "linux"] },
      { "id": "test", "title": "Maven: Test", "command": "mvn.cmd", "args": ["-f", "${file:path}", "test"], "in": "terminal", "platforms": ["windows"] }
    ],
    "buttons": [
      {
        "command": "acme.maven.package",
        "where": "statusBar",
        "title": "Maven: Package",
        "when": { "projectFiles": ["pom.xml"] }
      }
    ],
    "menus": [
      { "command": "acme.maven.test", "where": ["file"], "title": "Maven: Test", "when": { "fileNames": ["pom.xml"] } }
    ]
  }
}
```

- `package` 不引用当前文件，在项目目录中运行，因此打开任何文档时按钮都可用。
- `test` 以 `-f` 指定所点击的 `pom.xml`，在多模块项目中可以只测试一个子模块。
- Gradle 项目的写法相同：`projectFiles` 写 `build.gradle` 和 `build.gradle.kts`，程序为 `gradle`，
  Windows 上为 `gradle.bat`。
- 按钮和菜单只提供固定的任务。按项目内容列出全部任务需要运行时生成菜单，目前不支持，见 [1.3 节](/docs/overview.md#13-目前不支持的内容)。
