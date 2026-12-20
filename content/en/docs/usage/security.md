---
title: "Security Model"
weight: 80
aliases:
  - "/docs/security/"
---

This page explains the restrictions Winc places on plugins, what it means once permissions are approved, and the
requirements plugin authors must follow.

## Guarantees Winc provides

- The plugin module and new plugins are both off by default.
- Starting a program must be covered by a declared permission and must be confirmed by the user before the plugin is
  enabled. Approval is tied to the plugin version and the declared permissions, and after either changes the plugin
  must be enabled again.
- The confirmation dialog of a community plugin lists everything the plugin provides and the programs it can start.
  Only plugins that declare permissions require the risk confirmation to be checked. A plugin that declares no
  permissions cannot start programs, and confirming is enough to turn it on. See
  [Enabling and Approving](/docs/usage/enable-approve.md#approval).
- Users can revoke a single permission.
- Project configuration can only turn plugins off. When a project requests turning on a plugin the user has turned
  off, the user must allow it. Project configuration cannot approve permissions, cannot install plugins and cannot set
  the values of plugin settings.
- Paths inside a plugin cannot go beyond the plugin folder. Every path in an archive is validated during
  installation.
- User settings and project settings that are filled in explicitly take precedence over plugins.
- Plugins cannot run code inside the Winc process. The process of a code plugin is a separate external program that
  makes requests to Winc through the protocol. See [Code Plugins](/docs/code-plugins/_index.md). A code plugin that
  declares the `file` or `edit` permission can also read and write files through the protocol. The permission
  constrains only these requests and is not a sandbox. See
  [Code Plugin Permissions](/docs/code-plugins/permissions.md).

## What permissions mean

Once a process permission is approved, the programs the plugin starts run as the user and can access every resource
the user can access. In a remote project, the programs run on the remote host as the connecting user. Winc does not
isolate these programs. A single-program permission limits which program can be started and does not limit what that
program does. A permission with arguments allows only starting a program directly with the given leading arguments,
for example allowing only `sh` to run a certain script in the plugin folder, and the behavior of that script is
likewise unrestricted.

A single-program permission covers only the program of that name found in `PATH`, and does not cover a program written
as a path, so a file with the same name in a project or plugin folder cannot be used to start another program. When a
plugin command sets environment variables that change how programs are found or loaded, such as `PATH`, `LD_PRELOAD`
and `NODE_OPTIONS`, it must declare `"process"`. See [Permissions](/docs/manifest/permissions.md#override-rules). The value of
a variable is written as a single argument according to the rules of the shell in use, and a value that cannot be
written safely as a single argument prevents the command from running. Command lines on WSL and remote POSIX hosts are
run by `/bin/sh`, so the syntax of the user's login shell does not affect variable values.

Programs that formatters, fixers and language servers find in the project folder (`node_modules/.bin`, `.venv/bin` or
the folders listed in `localBin`) come from the project itself. Formatting and fixing ask the user to confirm before
the first run of such a program, and a language server starts only after the user enables it for that project.
"Start Language Servers for All Projects" does not apply to such programs. A debug adapter of a plugin has no such
confirmation and starts directly when the user starts debugging.

## Requirements for plugin authors

- Declare only the permissions you need, and prefer single-program permissions.
- List the programs the plugin starts and the external software it needs in the documentation.
- Do not ship executables of unknown origin in a plugin.
- Do not download and run remote scripts in commands.
