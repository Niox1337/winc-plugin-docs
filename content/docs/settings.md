---
title: "6. 插件设置"
weight: 60
---

## 6.1 声明

| 字段          | 类型       | 必需            | 说明                                                                                                   |
| ------------- | ---------- | --------------- | ------------------------------------------------------------------------------------------------------ |
| `key`         | 字符串     | 是              | 插件内的设置标识，插件内唯一。以 ASCII 字母开头，由 ASCII 字母、数字、`.`、`-` 和 `_` 组成，区分大小写 |
| `title`       | 字符串     | 是              | 设置页面中显示的标题                                                                                   |
| `description` | 字符串     | 否              | 说明                                                                                                   |
| `type`        | 字符串     | 是              | `"string"`、`"boolean"`、`"number"` 或 `"choice"`                                                      |
| `default`     | 与类型一致 | 是              | 默认值                                                                                                 |
| `options`     | 字符串数组 | `choice` 时必需 | 可选值，不得重复。其他类型不得填写                                                                     |

| `type`    | 值                 | 设置页面中的控件 |
| --------- | ------------------ | ---------------- |
| `string`  | 字符串             | 文本框           |
| `boolean` | `true` 或 `false`  | 开关             |
| `number`  | 有限数值           | 数值输入框       |
| `choice`  | `options` 中的一项 | 菜单             |

`default` 与类型不符、`options` 有误或 `key` 重复的条目无效。

## 6.2 存储

用户修改的值保存在用户 `config.json` 的 `plugins.settings` 中，按插件标识和设置标识组织：

```jsonc
{
  "plugins": {
    "settings": {
      "acme.zig": { "optimize": "ReleaseSafe" }
    }
  }
}
```

- 未修改的设置项使用默认值。
- 保存的值与声明的类型不符，或不在 `options` 之中时，使用默认值。
- 项目配置 `.winc/config.json` 不能设置插件设置的值。

## 6.3 显示

插件设置显示在设置的「插件」页面中，归属于声明它的插件。设置搜索可以按标题找到插件设置项。

## 6.4 在命令中引用设置

以下位置可以用 `${setting:<key>}` 引用本插件声明的设置项的当前值：

- 插件命令的 `command`、`args`、`cwd` 和 `env` 的值。
- 语言服务器、格式化和修复的 `command`。

替换规则：

| 位置                                 | 规则                                             |
| ------------------------------------ | ------------------------------------------------ |
| 插件命令的 `command`                 | 按所用 shell 的规则加引号，值作为一个完整参数    |
| 语言服务器、格式化、修复的 `command` | 按 Winc 的命令拆分规则加引号，值作为一个完整参数 |
| `args`、`cwd`、`env` 的值            | 原样替换                                         |

字符串和 `choice` 的值按文字替换，布尔值替换为 `true` 或 `false`，数值替换为其十进制写法。

当前文件与项目的变量（[5.8 节](/docs/contributions/commands.md)）使用同一套替换规则。引用未声明的设置项时，该条目被丢弃并报告。程序名中含有引用时，条目须由 `"process"` 覆盖，见 [4.2 节](/docs/permissions.md#42-覆盖规则)。

## 6.5 最小示例

```jsonc
{
  "id": "acme.zigbuild",
  "name": "Zig build",
  "version": "1.0.0",
  "winc": ">=0.2.441",
  "permissions": [{ "kind": "process", "command": "zig" }],
  "contributes": {
    "settings": [
      {
        "key": "optimize",
        "title": "Optimize mode",
        "type": "choice",
        "options": ["Debug", "ReleaseSafe", "ReleaseFast", "ReleaseSmall"],
        "default": "Debug"
      }
    ],
    "commands": [
      {
        "id": "build",
        "title": "Zig: Build",
        "command": "zig build",
        "args": ["-Doptimize=${setting:optimize}"],
        "in": "terminal"
      }
    ]
  }
}
```

插件页面中展开该插件后显示「Optimize mode」，命令 `Zig: Build` 运行时代入所选的值：

![插件设置](/images/g65-plugin-setting.png)
