---
title: "Development and Troubleshooting"
weight: 250
---

This page describes the development workflow for code plugins, how to test a plugin process outside Winc, and the causes and fixes of common
problems. The message texts in each entry come from Winc's English interface. Interface text in other languages differs.

## Development loop

1. Create the plugin folder. `winc plugin new --code <plugin id>` generates a runnable script plugin, including `plugin.json`, `locales/en-US.json`,
   `locales/zh-CN.json`, `main.py`, `OVERVIEW.md` and `CHANGELOG.md`. Its page, tab bar button, one string setting and one keyboard action are already
   wired up. You can also choose "New Code Plugin" in the "Add Plugin" menu under "Settings → Plugins". For the rest of the command-line usage, see
   [Command-Line Tool](/docs/usage/cli.md).
2. Register the folder as a development plugin, then turn it on and approve it, see [Development Plugins](/docs/usage/dev-plugins.md). A development
   plugin goes through the same approval flow as an installed plugin, and approval is recorded per folder.
3. After you change `plugin.json` or a locale file and save, Winc rereads it within about 0.2 seconds, and problems appear in the "Problems" group of the
   plugin under "Settings → Plugins". You can also check manifest problems on the command line with `winc plugin check`, whose output looks like
   `plugin.json:8:23: error: ...`, see [Validation and errors](/docs/code-plugins/manifest.md#validation-and-errors).
4. After you change the process's program or script, **restart the process manually**. Winc compares only the launch command and the granted
   permissions, and does not watch the program files. There are three ways to restart: the "Restart" button on the stopped page, "\<plugin name>: Restart Process"
   in the command palette, and "Restart process" in the "⋯" menu on the plugin's settings page. The last two are rejected while there are unsaved file pages,
   while text is being composed with an input method, or while a page request is unfinished, with the message "Save or close the edited file pages first. Wait for any saves to finish."
   See [Process Lifecycle](/docs/code-plugins/lifecycle.md).
5. Watch the process through the output log. Whatever the process writes to standard error, the messages Winc ignores and why, rejected requests and dropped
   nodes are all written to the output log. There are five ways to open it: "Show" on the "Output Log" row of the plugin's settings page, "Show Output" in the plugin's "⋯" menu,
   "\<plugin name>: Show Output" in the command palette, the "Show Output" button on the stopped page, and "Show Output" on a failure notification. The log is limited
   to 256 KiB, and each launch starts with a line `[time] Started <command>`.
6. After you change the permission declarations, newly declared permissions are not granted automatically, and you must allow them in the prompt, see
   [Code Plugin Permissions](/docs/code-plugins/permissions.md). A change in the permission set stops the process and restarts it.
7. Before publishing, switch to precompiled programs and write `binaries`, then run `winc plugin check`, see
   [Localization, Icons and Packaging](/docs/code-plugins/packaging.md).

While debugging, write logs to standard error, not to standard output. Standard output must carry only protocol frames. Extra bytes break frame parsing, and Winc treats
that as a transport failure and stops the process, see [Protocol](/docs/code-plugins/protocol.md).

## Testing the process outside Winc

A plugin process is just a program that reads and writes standard input and output, so you can drive it without starting Winc. The Python script below starts the process,
sends `winc/initialize` and `winc/pageOpened`, prints every message the process sends back, and answers each request from the process with an error. Change it to the
message sequence you need to repeat a test.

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

Run it as `python3 drive.py python3 main.py` or `python3 drive.py target/release/<program>`. This verifies only the content and order of messages, not Winc's validation of
them. Node fields and limits are still determined by Winc's output log.

## Common problems

### The plugin is on but has no page or action

- If the manifest has no `winc` lower bound, or the lower bound is below the first version that supports code plugins, an older Winc ignores `main` and `pages` as unknown fields, so the plugin
  appears to load but has no pages. If a lower bound is set, an older Winc marks the plugin "Incompatible". See [Code Plugin Overview](/docs/code-plugins/overview.md).
- A page declaration without a valid `main` reports "the plugin has no valid top-level "main", so it is ignored", see [Code Plugin Manifest](/docs/code-plugins/manifest.md).
- When the `command` of a button, menu or keybinding points to a page or action that does not belong to this plugin, it reports "The value "…" of command is not a page of this plugin" or "… is not an action of this plugin". Declarative `commands`
  and dialog buttons cannot point to `page:` or `main:` targets.
- The plugin module or the plugin itself is not turned on, or its permissions are not approved yet.

### The program run by "main.command" is not covered by permissions

The program started by `main.command` must be covered by `permissions`. Use `{"kind": "process", "command": "<program name>"}` to cover a program looked up by name, and
`{"kind": "process", "command": "${plugin:dir}/<relative path>"}` to cover a program inside the plugin folder. When you give different commands per platform, the program for every platform must be covered,
and on Windows you often need to cover the path with `.exe` as well. See [Code Plugin Permissions](/docs/code-plugins/permissions.md).

### The message "Couldn't start "name": program not found"

The program path does not exist, or the program name is not in `PATH`. The interpreter of a script plugin (such as `python3`) is looked up in the `PATH` of the user's login shell, and on Windows the interpreter name is often different,
so specify them separately with the per-platform form of `main.command`. When the program is built elsewhere, check the path after `${plugin:dir}`.

### The page keeps showing "Starting"

The process has started but has not sent `winc/render` for this page. Check in order whether the process renders after `winc/pageOpened`, whether the render carries the correct `tab`, whether notification handling is blocked
waiting for a response that never arrives, and whether the output log has "Ignored a message: …". A multi-tab page that omits `tab` applies to all tabs of that page, see [Rendering and Partial Updates](/docs/code-plugins/rendering.md#rendering-model).

### The page shows that the process has stopped

The process exited. The page shows the reason and two buttons, "Restart" and "Show Output". For the wording of the messages, see [Process Lifecycle](/docs/code-plugins/lifecycle.md).

| Message                                            | Meaning                                            |
| -------------------------------------------------- | -------------------------------------------------- |
| "\<name>" stopped unexpectedly (exit code N).       | The process ended with an exit code, followed by the last non-empty line of standard error |
| "\<name>" stopped unexpectedly.                     | The process was terminated by a signal, or ended without an exit code |
| "\<name>" sent too many invalid messages and was stopped. | More than 1000 invalid messages in total     |
| Winc stopped \<name> because it could no longer deliver messages in order. | Transport failure, for example a bad frame header, or a full write queue because the process does not read standard input |
| "\<name>" stopped several times in a row and was not restarted automatically. Click "Restart" to try again. | 3 crashes within 60 seconds |

"Restart" clears the crash record and is the only way to start that is not subject to the crash limit.

### The output log shows "Ignored a message: …"

A message from the process was invalid, and Winc ignored it and wrote the reason. Such messages count as invalid messages, and the process is stopped after more than 1000 of them. Common causes are a body that is not JSON, a missing `method`, a missing `params` or a field of the wrong type,
an invalid request identifier, an unknown notification, and a `winc/openUrl` address whose scheme is not `http`, `https` or `mailto`. An unknown **request** method gets a `-32601` response and does not count as an invalid message.
For the parameters of each method, see the respective pages, and for the general rules, see [Protocol](/docs/code-plugins/protocol.md).

### Nodes are not displayed and the output log says "… nodes or tree items … were dropped because they are invalid or over the limit"

Invalid nodes in `winc/render` are dropped and counted, and the remaining nodes are displayed as usual. Check the field types and value ranges of each node. Winc silently ignores unknown fields, so a misspelled field name does not cause an error and simply has no effect.
You can use `nodeProperties` and `changeProperties` in `capabilities` of `winc/initialize` to check whether the current Winc recognizes a field. For limits, see [Page Nodes](/docs/code-plugins/nodes.md).

### After a re-render, the value of a select, checkbox or slider returns to its initial value

A full-page `winc/render` resets these controls to the values given in the render, while input boxes and editable code boxes keep the text the user entered by `id`, and `value` in the render is only the initial value. The process should keep the user's choices in its own state
and send them with every render. To change a single node, use `winc/update`. See [Local state](/docs/code-plugins/rendering.md#local-state).

### A request returned an error code

| Code   | Meaning                    | Common causes and fixes                                                                                                |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| -32601 | Method not found           | The method name is misspelled, or the current Winc does not recognize it. Check it against the request list in `capabilities` |
| -32602 | Invalid parameters         | A required field is missing or has the wrong type. Non-contiguous offsets in chunked reads and writes also return this code |
| -32001 | Content too large          | A file or document exceeds 16 MiB, or a response exceeds Winc's limit. Use chunking instead                            |
| -32002 | Document changed           | The document was closed or changed after it was read. Read it again and retry                                          |
| -32003 | Read-only                  | The target document is read-only                                                                                       |
| -32004 | No user action available   | `winc/applyEdit` must be called within 30 seconds after a user action on the plugin, and only once                     |
| -32005 | Busy                       | 8 requests of the same kind are already in progress, or too many responses are waiting to be sent. Retry later         |
| -32006 | Target unavailable or session changed | The path is not an absolute path on this machine, the host is not the connected host of this window's folder, or the workspace or SSH connection changed |
| -32007 | Failed                     | Reading, writing or starting a program failed. The message text gives the reason                                       |
| -32008 | No user action available   | `winc/showPick`, `winc/showInput` and `winc/chooseFile` must be called within 5 seconds after a user action, and only once, and only one prompt can be shown at a time |
| -32009 | No user action available   | Opening `winc/showDiff` in a new tab must happen within 5 seconds after a user action                                  |
| -32010 | No permission              | The manifest does not declare the required permission, or the path is outside the granted scope. The message reads "The plugin does not have permission for this request." |
| -32011 | Conflict                   | The file changed or its original contents cannot be confirmed, so the write conflicts with a file page or a change to the destination file |
| -32800 | Cancelled                  | The request was cancelled by `$/cancelRequest`, or the caller no longer needs it                                       |

For the complete error code table and the errors each method can return, see [Protocol](/docs/code-plugins/protocol.md), and for the time windows of user actions, see [Code Plugin Permissions](/docs/code-plugins/permissions.md).

### Clicks or input have no effect

Only rendered pages accept control events. Events do not arrive when the process has stopped, the page is starting, the control is `disabled`, or the page tab has been closed. Keyboard and input method input is left to the focused document.
Events identify their source by the node's `id`. For the rules and uniqueness requirements of `id`, see [Page Nodes](/docs/code-plugins/nodes.md).

### Notifications do not appear

`winc/notify` shows at most 5 notifications per plugin within 10 seconds, and the excess are dropped. Notification text is limited to 500 characters.

### Saving a file page shows "The file page could not confirm the current changes. The tab remains open."

The process did not confirm the save in time, or the confirmed version does not match the current version. A file page must first read its own file with `winc/readFile` carrying `tab` so that Winc knows the on-disk version. A save writes with the `saveToken` given by `winc/save`,
and after writing, reports the new version with `winc/setDirty`. For the detailed flow, see [File Pages](/docs/code-plugins/file-pages.md) and [Document Views and Previews](/docs/code-plugins/document-views.md).

### The behavior changed after the process changed its permissions

Revoking or adding permissions stops the process, and it restarts right away when it has pages. Newly declared permissions are not granted until the user allows them, and requests that need them return `-32010`.

## Before asking for help

Providing the following information helps locate the problem faster: the Winc version, the operating system and architecture, the output of `winc plugin check`, the most recent content of the plugin's output log, and the smallest message sequence that reproduces the problem.
