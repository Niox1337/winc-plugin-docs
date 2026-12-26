---
title: "Localization, Icons and Packaging"
weight: 240
---

This page covers three things a code plugin has to handle before release: the localization of interface text, icons, and how the prebuilt programs for the plugin process are built, verified, published and installed.
For what declarative plugins already do, such as `locales/` language files, `OVERVIEW.md`, `winc plugin check` and `winc plugin pack`, and publishing through Git and archives,
see [Localization](/docs/manifest/localization.md), [Publishing](/docs/usage/publish.md) and [Installing, Updating and Removing](/docs/usage/install.md). This page covers only what code plugins add.

## Localization

The text of a code plugin comes from two places, and they are localized in different ways.

| Text | Drawn by | How to localize |
| ---- | -------- | ---------- |
| Text in the manifest, including `name`, `description`, `contributes.pages[].title`, and the titles of buttons, menus, settings and dialogs | Winc | Write `"%<key>%"` in the manifest, and Winc looks it up in `locales/<language tag>.json` by interface language. For the rules, see [Localization](/docs/manifest/localization.md) |
| Text in page nodes, text of the `winc/notify` notification, error messages in responses, status bar text, and the titles and options of `winc/showPick` and `winc/showInput` | The plugin process | The process chooses the text itself according to the interface language given in `winc/initialize`, and Winc does not translate it |

The page title `contributes.pages[].title` can be written as `%<key>%` like other titles. It is not listed in the table of translatable fields in [Localization](/docs/manifest/localization.md), but the same rule applies.
The text of declarative contributions such as settings, commands, menus and buttons is exactly the same as in declarative plugins.

### `locale` in `winc/initialize`

The `winc/initialize` that the process receives at startup carries a string field `locale`. Its value is the interface language tag of Winc at that moment, and it is one of the following three.

| Value | Interface language |
| ---- | -------- |
| `zh-CN` | Simplified Chinese |
| `zh-Hant` | Traditional Chinese |
| `en-US` | English |

For the other fields of `winc/initialize`, see [Protocol](/docs/code-plugins/protocol.md). Note the following when using it.

- When the interface language changes later, Winc does not notify the running process again, and the protocol has no such message. Text in the manifest updates immediately, and text drawn by the process stays in the language it had at startup
  until the process restarts and receives `winc/initialize` again.
- The process should have a fallback language. When it receives a tag the plugin does not support, it uses the fallback language and does not fail because of it.
- The tag is an exact string. `zh-Hant` and `zh-CN` are two different values, and a plugin that provides only Simplified translations has to decide for itself which one to show in a Traditional Chinese interface.

### Using the same language files in the process

The official plugins put the text for the manifest and for the process in the same set of `locales/en-US.json` and `locales/zh-CN.json`. The manifest refers to them with `%key%`, and the process compiles the same files into the program with `include_str!`
and selects by `locale` after it receives `winc/initialize`. The official plugin ipynb uses Chinese only for `zh-CN` and `en-US` for all other languages, so when the interface is `zh-Hant`,
names in the manifest fall back to `zh-CN.json` by the rules in [Localization](/docs/manifest/localization.md#lookup-order), while text in pages is English. This difference is the official plugin's own choice, and a plugin can be more precise in the process.

A few notes on practice follow.

- When the process parses the language files as JSON, they must be strict JSON and cannot contain the comments that language files for the manifest allow.
- Text in the process can contain placeholders of the form `{name}`, which the process substitutes itself. A `%key%` in the manifest must be the whole value and cannot contain placeholders.
- Every language file should have all the keys. The check in the official repository requires all language files to have the same keys and every key to be referenced by the manifest or the process source, see [Official repository layout](#official-repository-layout) below.

The `Messages` type of the shared Rust library `winc-plugin` (see below) already implements this flow.

```rust
let messages = Messages::new(
    &[
        ("en-US", include_str!("../locales/en-US.json")),
        ("zh-CN", include_str!("../locales/zh-CN.json")),
    ],
    fault_key,
);
```

The first table is the fallback. When `Host` receives `winc/initialize`, it selects the table that exactly matches `locale`, and uses the first table when there is none. `Messages::text(key)` returns the text,
`Messages::format(key, &[("name", value)])` substitutes placeholders, and when the key does not exist it returns the key itself. `fault_key` assigns a key to each kind of protocol error, and it is used to produce the error messages in responses.

### Overview files `OVERVIEW.<language>.md`

Besides `OVERVIEW.md`, the top level of the plugin folder can contain one `OVERVIEW.<language tag>.md` per language, for example `OVERVIEW.zh-CN.md` and `OVERVIEW.en-US.md`.
The "Overview" in "Settings → Plugins" picks one of them by interface language.

- The `OVERVIEW` and `.md` in the file name are case-insensitive, and the language tag is validated as BCP 47 and normalized, so `OVERVIEW.zh-cn.md` is treated as `zh-CN`. Among files whose tags are the same after normalization, only the one whose file name sorts first is used.
- The selection order is: a tagged file in the same language as the interface language (first an identical tag, then other tags of the same language), the untagged `OVERVIEW.md`, `en-US`, `en`, and finally other tagged files.
- Like `OVERVIEW.md`, each one is at most 64 KiB and must be a regular file with valid UTF-8. `winc plugin check` checks them, and `winc plugin pack` puts them into the archive.

The official plugins currently have only one untagged English `OVERVIEW.md`.

## Icons

A code plugin uses icons in three places, and the rules are the same.

| Location | How to write it |
| ---- | ---- |
| `icon` of a page in the manifest (`contributes.pages[]`) | The icon that sidebar pages and panel pages show where they are switched, see [Code Plugin Manifest](/docs/code-plugins/manifest.md) |
| `icon` of buttons and menus in the manifest | The same as in declarative plugins, see [Buttons](/docs/contributions/buttons.md#icons) |
| `icon` in page nodes (`button`, `select` and other nodes) | Given by the process in `winc/render` or `winc/update`. For the fields, see [Page Nodes](/docs/code-plugins/nodes.md) |

An icon value is one of two kinds.

- A built-in icon, written as `winc:<name>`, for example `winc:run` and `winc:generate`. The names come from Winc's built-in icon set, and all names are listed in [Buttons](/docs/contributions/buttons.md#icons).
  Winc also lists the names that the current version supports (without the `winc:` prefix) in `capabilities.builtinIcons` of `winc/initialize`. Built-in icons follow the theme and need no file.
- An SVG file in the plugin folder, written as a path relative to the plugin folder, for example `icons/up.svg`. The extension must be `.svg`, case-insensitive.

The rules for SVG icon files are the same as for button icons.

- The path follows [Directory Layout and Paths](/docs/start/layout.md#path-rules), the path cannot contain symbolic links, and the target must be a regular file.
- The file is at most 16 KiB and must be valid UTF-8 and parseable SVG.
- The icon is rasterized at about 16 pixels on a side. Only the opacity of the shapes is used, and the icon is drawn in the current text color of the interface, so colors written in the icon have no effect. Text is not drawn and must first be converted to paths, and external images are not loaded.
- When the requirements are not met, an icon in the manifest is reported in the plugin's "Problems" as "Couldn’t load plugin icon …: \<reason>.", where the reason is that the file is missing, too large, cannot be parsed or is not a regular file, and the button shows its title instead.
  When an icon on a node given by the process cannot be used, it is treated as if `icon` were not written.

Icons given by the process are cached by string. Each process keeps the two most recent generations, with at most 128 entries per generation. Icon paths are decided only when the process runs, so `winc plugin check` and `winc plugin pack` do not know about them.
`winc plugin pack` packs only the icons that the manifest references, so SVG files used only by the process do not go into the archive, see [Using `winc plugin check` and `winc plugin pack`](#using-winc-plugin-check-and-winc-plugin-pack) below.

The official repository keeps the SVGs used by the plugins together in the top-level `shared-icons/`, and each plugin copies the files it needs unchanged into its own `icons/`. The files in both places must be byte-for-byte identical.

## Official repository layout

The official plugins are published in the repository [DEEIX-AI/winc-plugins](https://github.com/DEEIX-AI/winc-plugins). Users choose "Install…" under "Official Plugins" in "Settings → Plugins",
or use "Install from Git URL" and enter this address. Each top-level folder in the repository is an independent plugin with its own identifier, version and changelog.
When installing from this repository, Winc lists all plugins and none is checked by default.

The folder of a code plugin, using the official plugin ipynb as an example.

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

The repository top level also has `Cargo.toml` (the Rust workspace, whose members include all code plugins and `crates/winc-plugin`), `crates/winc-plugin/`, `shared-icons/`, `scripts/` and `.github/workflows/`.
`.winc-bin/` and `target/` are in `.gitignore` and are not committed.

| File | Description |
| ---- | ---- |
| `plugin.json` | The manifest. `$schema` must be `https://winc.si/schema/plugin.schema.json`. Official code plugins write `"winc": ">=0.3.602"`, and write the name and description as `%plugin.name%` and `%plugin.description%` |
| `OVERVIEW.md` | The overview, listing the programs the plugin needs and the platforms it supports |
| `CHANGELOG.md` | The changelog, which must mention the `version` in the manifest |
| `Cargo.toml` | The Rust project of the plugin process. The package name is `winc-<name>`, the version matches the manifest, and `publish = false` |
| `locales/` | The language files shared by the manifest and the process |
| `icons/` | The SVG icons the plugin uses |

The repository's check script `scripts/validate.py` runs on every push and pull request and checks the following.

- Every plugin folder has `plugin.json`, `OVERVIEW.md` and `CHANGELOG.md`, `$schema` is correct, identifiers are not duplicated, and the identifier appears in the repository `README.md`.
- The manifest `version` appears in `CHANGELOG.md`.
- Every file in `icons/` is referenced by the manifest (`"icons/…"`) or by the Rust source of the code plugin (`icons/….svg`), every referenced file exists, every SVG is byte-for-byte identical to the file with the same name in `shared-icons/`, and `shared-icons/` has no unused files.
- `locales/` exists, every language file is a JSON object with the same keys, the `%key%` references in the manifest and the keys that appear in the source exist in every language file, and there are no unused keys.

Another workflow runs `cargo fmt --check` (Linux only), `cargo clippy -D warnings` and `cargo test` on three platforms, see below.

### Versions

- The manifest `version`, the `version` in `Cargo.toml` and the heading in `CHANGELOG.md` stay consistent and increase with every release. The script in the official repository only checks that the changelog mentions the manifest version.
- The `winc` field of the manifest gives the minimum Winc version the plugin needs. A code plugin needs a Winc that supports the code plugin protocol. Official plugins write `>=0.3.602`, see [Code Plugin Overview](/docs/code-plugins/overview.md).
- **The program version and the manifest version are independent.** Prebuilt programs are placed under release tags that start with `native-v`. The tag name does not have to equal the plugin version, and the manifest points to specific files through `main.binaries`.

## Prebuilt programs

The process of a code plugin is an executable file. So that users do not have to compile it themselves, `main.binaries` in the manifest can declare prebuilt archives per platform and architecture, and Winc downloads them during installation and updates.
For the complete definition of the field, see [Code Plugin Manifest](/docs/code-plugins/manifest.md). Only the key points are listed here.

- The keys are `macos-arm64`, `macos-x64`, `linux-arm64`, `linux-x64`, `windows-arm64` and `windows-x64`, and the corresponding platform must be in `platforms`.
- Each entry has `url` (starting with `https://`, at most 2048 bytes, with no whitespace or control characters, and redirects are followed), `sha256` (64 lowercase hexadecimal digits of the archive) and `size` (the number of bytes of the archive, 1 to 268435456).
- `binaries` has at least one entry. When `binaries` is declared and has no entry that applies to this machine, the plugin cannot be installed.

The downloaded archive is extracted into `.winc-bin/` under the plugin folder. `main.command` in the manifest refers to it as `${plugin:dir}/.winc-bin/<program>` and declares the `process` permission in the same form.
The official plugin is written as follows (the official plugin ipynb, with fields other than `description` omitted).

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

After release, the official repository uses a script to write `binaries` into the manifest of every code plugin.

```json
{
  "main": {
    "binaries": {
      "macos-arm64": {
        "url": "https://github.com/DEEIX-AI/winc-plugins/releases/download/native-v1.0.0/ipynb-macos-arm64.zip",
        "sha256": "(64 lowercase hexadecimal digits)",
        "size": 1234567
      }
    }
  }
}
```

The example shows only one entry, and `sha256` and `size` are placeholders. The actual manifest lists six platforms.

### Building and publishing

The workflow `native.yml` in the official repository does the building and publishing.

1. **Trigger.** Push a tag that starts with `native-v`, or run the workflow manually and give a tag name. The tag name can contain only letters, digits, `.`, `_` and `-`. Pushes to the main branch and pull requests only run the checks and do not publish.
2. **Build.** In six environments, run `cargo build --release --workspace --target <triple>`: macOS (arm64 and x64, both built on `macos-latest`), Linux (`ubuntu-22.04` and `ubuntu-22.04-arm`) and Windows (`windows-latest` and `windows-11-arm`).
   The release profile is `opt-level = 3`, `lto = true`, `codegen-units = 1` and `strip = true`.
3. **Staging.** `PLUGINS` at the top of the workflow lists the folder and the program name (without extension) of every code plugin, for example `ipynb winc-ipynb`. A new code plugin must add a line here. The program is copied to `stage/<folder>/`,
   and other files the plugin needs are placed in the same location. For example, `pdfium` also includes the PDFium dynamic library (the downloaded archive is first verified against a fixed SHA-256) and its license.
4. **Self-test.** The programs of typst, image-annotator and pdfium are self-tested on the build machine with `--selftest`, and the macOS x64 program does not run the self-test. ipynb, sqlite-viewer and agent have no self-test.
5. **Packaging.** One archive is produced for each plugin and platform, named `<folder>-<platform>-<architecture>.zip`, for example `ipynb-macos-arm64.zip` and `image-annotator-windows-x64.zip`.
   The program is at the root of the archive and not in a subfolder. Non-Windows archives must also keep the executable bit of the program. The workflow checks this with `unzip -Z` and fails if it is missing.
6. **Release.** All archives are uploaded as assets to the GitHub Release named after the tag.

### Writing the checksums into the manifest

After the release, run the following in the repository root.

```sh
python3 -I scripts/binaries.py native-v1.0.0
```

The script reads the release assets of that tag with `gh` and requires every code plugin (a top-level folder with `Cargo.toml` and `plugin.json`) to have archives for all six platforms. If any is missing, nothing is written.
The SHA-256 of an asset is taken from the `digest` of the release asset, or computed after downloading when there is none. The script changes only `main.binaries` in the manifest and nothing else, and `url` has the form
`https://github.com/DEEIX-AI/winc-plugins/releases/download/<tag>/<file name>`. After writing, commit the manifests and push, and users will get these programs when they later install or update.

Once an archive is published, it should not be replaced. Replacing it makes `sha256` and `size` in the manifest no longer match, and installation fails. When you need to update a program, publish a new tag and run the script again.

### How Winc installs and updates

- **Prompt.** The dialog for choosing plugins and the replacement confirmation state "Downloads \<size> from \<host>".
- **Download.** Before installing, Winc downloads the one entry that matches this machine and waits at most 600 seconds. The number of bytes and the SHA-256 of the download must match the manifest, otherwise it reports "The program downloaded for \<name> doesn’t match the size or SHA-256 that the plugin declares, so nothing was changed.",
  a failed download reports "Couldn’t download the program for \<name>: \<reason>", and when no entry applies to this machine it reports ""\<name>" has no program for \<platform> \<architecture>." In all of these cases the installed version stays unchanged.
- **Extraction.** The archive is extracted into `.winc-bin/` under the plugin folder and replaces everything that was there, including a `.winc-bin/` that came with a repository source, and a file `.sha256` that records the SHA-256 of the archive is written into it.
  Paths in the archive must follow [Directory Layout and Paths](/docs/start/layout.md#path-rules), and there cannot be entries whose names differ only in case. Files in the archive that have the executable bit are made executable on macOS and Linux after extraction.
- **Updating.** When the version number and the folder content of the new version are both the same as the installed ones, and `.winc-bin/.sha256` matches the `sha256` in the manifest, the folder is not replaced. Otherwise it is downloaded again and replaced as a whole.
- **Only the program for this machine is downloaded.** The process always starts on the machine that runs Winc and does not change with the host where the project is, so only the entry for the local platform and architecture is needed.
- **Development plugins.** A development plugin loaded in "Settings → Plugins" is used in place, and Winc does not download `binaries`. During development, put the program you built where `command` in the manifest points, for example by copying it into `.winc-bin/`.

For the overall flow of installing, updating and user confirmation, see [Installing, Updating and Removing](/docs/usage/install.md). For approval and permissions, see [Code Plugin Permissions](/docs/code-plugins/permissions.md).

## Using `winc plugin check` and `winc plugin pack`

`winc plugin check` reads the manifest, the language files and the icons that the manifest references, and checks them in the same way as for declarative plugins, see [Command-Line Tool](/docs/usage/cli.md). It does not check whether the download addresses that `binaries` points to are available,
and it does not check the icons and language keys written in the process source. Scripts such as `scripts/validate.py` in the official repository make up for that.

`winc plugin pack` produces an installable archive, and a few points matter for code plugins.

- The archive contains only `plugin.json`, the language files in `locales/`, files that the manifest references (icons, themes and so on), files that commands and process permissions reference as `${plugin:dir}/` (keeping the executable bit, for the rules see [Command-Line Tool](/docs/usage/cli.md). A path with a segment that starts with a dot does not count as a reference, so a process permission that points to a program in `.winc-bin/` is not packed and is not reported by `check` as missing), top-level files that start with `README`, `CHANGELOG` or `LICENSE`, and the top-level `OVERVIEW.md` and `OVERVIEW.<language>.md`.
- Files and folders that start with a dot are not packed, so `.winc-bin/` does not go into the archive. When you install from this archive, the program is still downloaded through `main.binaries` in the manifest, so a plugin to be distributed must have `binaries` written first.
- SVG icons that are referenced only in nodes by the process are not in the manifest and are not packed. When you need them, publish with a folder or a Git repository, or have the manifest reference these icons.
- The entries in the archive are sorted by path and have fixed modification times, so the same folder produces the same archive.

For the structure of the archive and installation, see [Installing, Updating and Removing](/docs/usage/install.md#archive-format).

## Third-party publishing

A third-party plugin can follow the official repository's approach or use its own. Winc has only these requirements for prebuilt programs.

1. Build one program for each platform and architecture you want to support, put it at the root of a ZIP archive, and keep the executable bit in archives for macOS and Linux. Dynamic libraries and other files the program depends on go in the same archive.
2. Put the archive anywhere that supports HTTPS. A GitHub Release asset is the most common choice. The address must start with `https://`, redirects are allowed, and the archive is at most 256 MiB.
3. Compute the SHA-256 and the byte count of the archive, write them into `main.binaries` in the manifest, and make `platforms` cover these platforms.
4. **Publish the plugin itself.** Use the default branch of a Git repository, or an archive produced by `winc plugin pack`, see [Publishing](/docs/usage/publish.md). Put `OVERVIEW.md` at the top level of the repository and state the programs the plugin needs and the platforms it supports.
   When publishing with Git, put `.winc-bin/` in `.gitignore`.
5. Publish the archive first, then commit the manifest that contains the checksums. Do not replace archives that have been published.

When a repository holds several plugins, each plugin takes its own top-level folder. For the rules, see [Multiple plugins in one source](/docs/usage/install.md#multiple-plugins-in-one-source).

## The shared library `winc-plugin`

The official plugins are written in Rust and share the library `crates/winc-plugin` in the repository. The library covers only the low-level part of the protocol, including reading and writing `Content-Length` frames, matching JSON-RPC requests and responses, cancellation,
error codes, the language table, and the requests used by document views and staged saving. It does not deal with page nodes, which are written directly with `json!` from `serde_json`. Winc does not require using this library.
The protocol is just JSON-RPC over standard input and output, and any language can implement it.

The library declares `publish = false` in `Cargo.toml`, is not published to crates.io, and depends only on `serde_json`. The plugins in the official repository reference it as a path dependency.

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

The above is taken from the official plugin agent. A third-party plugin can copy this folder, or reference it in its own workspace as a path or Git dependency.

### Modules and public items

| Module | Public items | Purpose |
| ---- | ------ | ---- |
| `wire` | `MAX_FRAME`, `read`, `read_limited`, `write`, `encode`, `decode` | Reading and writing `Content-Length` frames (a single frame body is at most 100 MiB, and `read_limited` accepts a custom limit), and standard base64 encoding and strict decoding |
| `error` | `Fault`, `Reply`, `RpcError` | `Fault` is a failure with a protocol error code, including `Method` (`-32601`), `Invalid` (`-32602`), `Limit` (`-32001`), `Stale` (`-32002`), `Readonly` (`-32003`), `Busy` (`-32005`), `Target` (`-32006`), `Failed` (`-32007`) and `Cancelled` (`-32800`). The message of an `RpcError` is looked up in the current language when it is sent. `Reply` is `Result<Value, RpcError>` |
| `host` | `Host`, `Id`, `Cancel`, `Init`, `Request`, `Incoming`, `MAX_SAFE_INTEGER` | The connection to Winc. `Host` serializes output, sends notifications and requests (`notify`, `request`, `request_then`, `cancel_request`), responds to requests (`respond`, which turns into a `Limit` error when the response limit is exceeded), and reads messages on a separate thread (`spawn_stdin_reader`). `Id` validates request identifiers. `Cancel` is the cancellation flag of a request. `Init` holds the parameters of `winc/initialize` and provides `protocol`, `locale`, `capabilities` and `reply_limit`. `Incoming` is a message that was read, including requests, notifications, cancellation or exit |
| `messages` | `Messages` | The language table, see [Localization](#localization) above |
| `serve` | `serve`, `Handler`, `Call`, `Plan`, `Lane` | The dispatch loop. `serve(messages, handler)` serves Winc over standard input and output until `winc/exit` or the end of input. `Handler` has two required methods, `notify` and `request`, and the optional `plan` (decides whether a request runs on the main thread or a background thread, and limits the queue length per group, answering `Busy` when exceeded) and `close`. `Call` carries the request identifier, method, parameters and cancellation flag, and `then_notify` can queue a notification to be sent after the response. A panic in a handler fails only that one request |
| `lease` | `Lease`, `Content`, `Location`, `Output`, `io_fault` | The staged files and document locations that Winc lends out. `Lease` is `{token, path}`, `Content` carries the byte count, `Location` is a local path or a path on an SSH host, and `Output` is a staged file being written, which fails when the write exceeds the limit or is canceled. Reads and writes check that the path contains no `..`, is a regular file that is not linked, and is not the same as a protected file |
| `stage` | `FileMount`, `Revert`, `SaveRequest`, `SaveFinished` | The staging requests of document views, including `winc/viewLayout` (file input), `winc/revert`, `winc/save` and `winc/saveFinished`, see [Document Views and Previews](/docs/code-plugins/document-views.md) |
| `view` | `ViewKey`, `ViewCaps`, `ReleaseView`, `TileFormat`, `TileRequest`, `Tiles` | The requests of document views, view and snapshot identifiers, negotiating formats and features with Winc, `winc/releaseView`, and the checking and pixel delivery of `winc/viewTile` |
| `value` | `number`, `has` | Small helpers for checking parameters: reading a non-negative integer of at most 9007199254740991, and checking whether an array contains a given string |

A minimal plugin process is shown below. After it receives the notification that a page has opened, it renders a heading, and it answers every other request with method not found.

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

`locales/en-US.json` and `locales/zh-CN.json` each have two keys, `hello` and `error`. For a step-by-step tutorial, see [Tutorial](/docs/code-plugins/tutorial.md).
