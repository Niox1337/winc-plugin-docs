---
title: "Publishing"
weight: 60
aliases:
  - "/docs/publish/"
---

A plugin can be published as a Git repository or as a `.zip` archive, and both can be used at the same time. A declarative
plugin in a public GitHub repository can also be listed in Winc.

## Checks before publishing

- Do not change the `id` after publishing. A user's approval record, plugin setting values and Git source record are
  all tied to the id, and after the id changes Winc treats the plugin as a different plugin.
- `version` is a three-part semantic version and should increase with every release.
- `winc` states the lowest Winc version the plugin needs. When you use a field that is supported only by a newer
  version, raise this version accordingly.
- `permissions` declares only the permissions that are actually needed. Do not use `"process"` when a single program
  can cover the need. See [Permissions](/docs/manifest/permissions.md#declaration-principles).
- `name` and `description` should let users recognize the plugin in the plugins page and the confirmation dialog.
- Prepare the [documentation files](#documentation-files), which list the programs the plugin starts, the software users must
  install beforehand and the supported platforms. See
  [Diagnosing Problems](/docs/usage/diagnostics.md#cross-platform-requirements).
- Run `winc plugin check` in the plugin folder and confirm there are no errors. See
  [Command-Line Tool](/docs/usage/cli.md#check).
- Register the plugin folder as a development plugin and turn it on, and confirm that the plugins page shows no
  problems. See [Diagnosing Problems](/docs/usage/diagnostics.md#messages-in-the-plugins-page). Check the effect of each
  contribution one by one.
- The plugin folder must not contain symbolic links or special files, and paths must follow the
  [path rules](/docs/start/layout.md#path-rules). Snippet files and grammar rule files must not exceed 64 KiB.

## Documentation files

The top level of the plugin folder can hold three kinds of documentation files, with case-insensitive file names.

| File | Name in the interface | Purpose |
| ---- | ------------ | ---- |
| `OVERVIEW.md` or `OVERVIEW.<language tag>.md` | "Overview" | A few paragraphs on what the plugin is for, the software it needs and the platforms it supports |
| `README.md` or `README` | "README" | The full description |
| `CHANGELOG.md` | "Release Notes" | The changes in each version, which users can read first when updating a plugin |

When a file exists, "Overview", "README" and "Release Notes" appear in turn in the plugin's "⋯" menu, and the same
buttons are at the top of the plugin details and the plugin settings page.

- The file is shown as Markdown in a read-only reading tab, titled "\<plugin name> Overview", "\<plugin name> README" or
  "\<plugin name> Changelog". Opening it again switches to the existing tab.
- Only regular files are shown. Each overview is at most 64 KiB and the others at most 1 MiB. Symbolic links are not
  shown.
- Relative links and images with relative paths are resolved only inside the plugin folder. Paths that leave the
  plugin folder or go through a symbolic link are not loaded. Remote images follow the Markdown preview settings.
- When a repository contains several plugins, each plugin folder holds its own copy.

### Overviews in several languages

An overview can be provided in several languages. Besides `OVERVIEW.md`, each language can have one
`OVERVIEW.<language tag>.md`, for example `OVERVIEW.zh-CN.md` and `OVERVIEW.en.md`.

- The language tag is validated and normalized as BCP 47, so for example `OVERVIEW.zh-cn.md` is handled as `zh-CN`.
  A file with an invalid tag is not an overview. Among files whose normalized tags are the same, only the one whose
  file name sorts first is used.
- When the overview is opened, one file is chosen according to the interface language, in this order.

1. A tagged file of the same language as the interface language. Within it, the identical tag comes first, then a tag
   with only the language part, then other tags of the same language, where the same script comes first, then the
   same region, and the rest in tag order.
2. The untagged `OVERVIEW.md`.
3. `en-US` and `en`.
4. Tagged files of other languages, in tag order.

For example, when the interface is Simplified Chinese, the order is `zh-CN`, `zh`, other Chinese tags,
`OVERVIEW.md`, `en-US`, `en`, and only last other languages such as `fr`.

## Publishing as a Git repository

- Push the plugin to any repository that supports HTTPS cloning. Put `plugin.json` at the repository root or in one
  first-level subfolder. See [Installing, Updating and Removing](/docs/usage/install.md#installing-from-a-git-repository).
- A user's installation and "Update Plugin" always take the latest commit of the default branch, so the default
  branch should always be in a releasable state. Work in progress should be done on other branches.
- Winc does not download submodules or Git LFS files, so the files a plugin needs must be committed directly to the
  repository.
- Give the HTTPS clone address of the repository in the documentation, for example
  `https://github.com/acme/winc-zig.git`. Users can install by pasting this address into
  "Add Plugin → Install from Git URL".

## Publishing as an archive

- For the structure of the archive, see [Installing, Updating and Removing](/docs/usage/install.md#archive-format). The
  recommended file name is `<name>-<version>.zip`.
- Packaging with `winc plugin pack` is recommended. It checks the plugin first and packages only the files the plugin
  uses. See [Command-Line Tool](/docs/usage/cli.md#pack).
- You can also package with other tools. When the plugin is managed with Git, you can package only committed files,
  which avoids bringing in the `.git` folder and temporary files from your machine.

```sh
git archive --format=zip --prefix=acme-zig/ -o acme-zig-1.2.0.zip HEAD
```

- The archive can be attached to a Release of the repository or placed on any download site. Users install it
  through "Add Plugin → Choose ZIP Archive".

## Listing in the marketplace

The "Browse" tab of "Settings → Plugins" shows the plugins registered in
[Winc Registry](https://github.com/DEEIX-AI/winc-registry). See
[Installing, Updating and Removing](/docs/usage/install.md#marketplace). Only declarative plugins can be registered for now.

1. Put the plugin in `plugins/<name>/` of a public GitHub repository, with `plugin.json`, `README.md`, `LICENSE` and all
   files it refers to. The README is shown in the details of the plugin.
2. Merge it into the default branch.
3. Open a pull request in Winc Registry with one file, `plugins/<plugin id>.toml`, which names the repository, folder,
   version and full commit id. The
   [registration guide](https://github.com/DEEIX-AI/winc-registry/blob/main/.github/CONTRIBUTING.md) describes the fields.

The command-line tool [wp](https://github.com/Niox1337/wp) checks the plugin and prepares the pull request. It needs a
signed-in GitHub CLI and asks before it opens the pull request.

```sh
npm install -g winc-wp
wp publish plugins/zig
```

The plugin appears in Winc after the maintainers have reviewed and merged the pull request. Ids that start with `winc.`
are reserved for official plugins.

## Publishing an update

1. Change `version`. When a newer Winc is needed, change `winc` as well.
2. Describe the changes in `CHANGELOG.md`, listing new or changed permissions separately.
3. Push the changes to the default branch, or publish a new archive.
4. For a listed plugin, open another pull request in Winc Registry with the new `version` and `commit`. Users of the
   plugin list get the new version only after it is merged. `wp release` and `wp publish` cover these steps.

Users get the new version through "Update", "Update Plugin" or by reinstalling. See
[Installing, Updating and Removing](/docs/usage/install.md#updating). After the version changes the plugin returns to the
off state, and the user must confirm turning it on again. See
[Enabling and Approving](/docs/usage/enable-approve.md#approval). Do not change the `key` of a setting casually, because
after it changes the user's existing setting values no longer take effect.

## What users see

When a user turns on a plugin, they see the community plugin confirmation dialog, which shows in order the plugin
name, the risk statement, the Git source (when installed from Git), the permissions the plugin declares and what the
plugin provides. The user can turn the plugin on only after checking the confirmation.

![The confirmation dialog users see when turning on a community plugin](/images/settings-plugins-consent-checked.png)

Authors should therefore use a clear plugin name, declare only necessary permissions, and make sure the repository
address given in the documentation matches the address users install from, so users can verify the source.
