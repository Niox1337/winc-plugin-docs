---
title: "Process Lifecycle"
weight: 50
---

This page explains when Winc starts and stops plugin processes, how it handles a process that has problems, and where the
user sees the related notices. For the format of the messages themselves see [Protocol](/docs/code-plugins/protocol.md).
This page mentions them only where the order of startup and exit is involved.

## Basic rules

- **At most one process per plugin per window.** The same plugin has its own process in each of two windows, and they do
  not share one.
- **Started on demand.** Turning a plugin on does not start the process. It starts only when the window first needs it,
  see [When it starts](/docs/code-plugins/manifest.md#when-the-process-starts). A window that has not used a code plugin creates no
  threads and uses no extra memory.
- **The process always runs locally.** This is also true when the window's workspace is on an SSH host, see
  [Code Plugin Permissions](/docs/code-plugins/permissions.md).
- **Startup happens in the background.** Looking up the program and creating the process do not block the interface. If
  the previous startup of the same plugin in the same window has not been released yet, the new startup waits for it.

## The process environment

| Item                | Value                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------- |
| Program and arguments | From `main.command`, taken for this machine's platform, with `${plugin:dir}` substituted after the words are split, without a shell |
| Working directory   | The plugin folder                                                                              |
| Environment variables | The environment of the user's login shell, plus `NO_COLOR=1`. When Winc is started from the graphical interface, it queries the login shell once the first time it is needed |
| Standard input      | Receives messages sent by Winc                                                                 |
| Standard output     | Used only to send protocol messages to Winc. Do not write anything else to it                  |
| Standard error      | Read line by line by Winc and written to the output log, and not part of the protocol          |
| On termination      | On macOS and Linux the process forms its own process group, and `SIGKILL` is sent to the whole group when it is terminated. On Windows the process shows no window and does not receive the Ctrl+C sent to the application's console |
| Windows job         | The process is created suspended and starts running only after it has been added to a job object that terminates all its processes when closed. The process and its child processes end together with the job |

- After the process exits, the child processes it left behind are also terminated.
- Each line of standard error keeps at most 16 KiB, and the longer part is replaced by an ellipsis. Empty lines are not
  recorded. The last 64 KiB of standard error that is kept is used for the crash notice.
- Winc compares the launch command and the permissions only when the manifest is read, and does not watch the program
  file. After you modify the program of the plugin process, use "Restart process", see below.

## Startup

The startup steps are as follows.

1. On a background thread, wait for the user's shell environment and look up the program. If it cannot be found, the
   process does not start, see [Startup failures](#startup-failures) below.
2. Create the process and set up the pipes for standard input, output and error.
3. Send `winc/initialize` to the process. It carries the protocol version, the Winc version, the current interface
   language, the values of non-secret settings, the workspace and the limits, see [Protocol](/docs/code-plugins/protocol.md).
   When the connection to the SSH host of the workspace is not healthy, `winc/connectionChanged` is sent right after it.
4. **Tell the process again about the pages already in the window.** One `winc/pageOpened` per page, sent before the other
   messages queued during startup, with at most 64 handled per round. These pages do not use the startup queue below.
5. Send in order the messages that were queued during startup, such as document events and actions waiting for the first
   render of a page.

Until the process replies, the page shows "Starting "\<plugin name>"…". The process does not need to answer
`winc/initialize` at all, because it is a notification.

### Startup queue

When the process is not ready yet, the messages to be sent to it are first put in the startup queue.

- At most 256 messages, with a total of at most 16 MiB. Actions and pages share this allowance. When it is exceeded, the
  process ends with a transport failure, see below.
- The action that opens a page is not sent before the page is first rendered. When the page is closed or the file it is
  bound to changes, actions that have not been sent are cancelled.

### Startup failures

| Case                                   | Notice on the page or in the notification  |
| -------------------------------------- | ------------------------------------------ |
| The program is not in `PATH`           | "Could not start "\<name>": program \<program> not found" |
| The program exists but the platform refuses to start it | "Couldn’t start “\<name>”: \<reason given by the system>" |
| The plugin is no longer available (turned off, or turned off by the project) | "\<name>" is no longer available. |

The first two kinds of startup failure are counted as one crash, and all notices are written to the output log.

## Changes to settings and permissions

- When the value of a non-secret setting changes, Winc sends `winc/settingsChanged` to the running process without
  restarting it.
- When the launch command or the set of approved permissions changes, Winc stops the process. If the window still has
  pages of that plugin, the process is then restarted with the new command and permissions. This includes the manifest of
  a development plugin being modified and saved, and the user revoking or restoring a permission.

## Switching folders

When the user opens or switches to another folder, the project's plugin switches must be read again in the background, and
during the read all plugins are in the state "The project's plugin switches are still loading".

- The plugin processes are stopped, and the plugin pages are kept and shown as starting.
- After the read finishes, plugins that are still on and approved, if they still have pages, have their processes
  restarted and these pages sent again. Plugins without pages are started the next time they are needed.
- A plugin that is turned off in the project is no longer started, and its pages show that the plugin is unavailable.
- When the workspace folder or the connection changes, file reads and writes and program requests in progress are
  cancelled, the process receives `winc/workspaceChanged`, and requests on the old location do not continue, see
  [Code Plugin Permissions](/docs/code-plugins/permissions.md).

## Idle exit

If all the following conditions hold at the same time and the process has exchanged no message with Winc for five minutes
(300 seconds), Winc asks it to exit.

- The window has no pages of the plugin, regardless of location or state.
- There are no tracked documents, status bar text items, sidebar badges, reported problems, `winc/watchFiles`, `winc/watchSelection` or `watch` of `winc/getProjects` in effect, running terminals opened by the plugin, requests in progress (`winc/run` and file requests,
  `winc/openFile`, queued writes, picks or inputs waiting for the user, diff comparisons), line markers being merged, or
  page content, messages or responses that have not yet been sent.

The process of asking it to exit is as follows.

1. Winc sends the `winc/exit` notification to the process (`params` is an empty object) and closes the process's standard
   input.
2. The process has 2 seconds to exit by itself. If it exits in that time, the output log reads "\<status> after Winc asked
   it to exit" and it does not count as a crash.
3. If it has not exited after 2 seconds, Winc terminates the process, and the output log reads "Terminated by Winc because
   it did not exit in time", which likewise does not count as a crash.
4. If the window needs this plugin again during the exit, Winc stops waiting, terminates the old process immediately and
   starts a new one.

The process can exit when it receives `winc/exit` or when standard input is closed (end of file is read). After an idle
exit, the process is restarted when it is needed again, and the state in the process's memory is not kept. State that must
be kept should be written to a file by the plugin itself.

## Unexpected exit

### What counts as a crash

| Case                                                                 | Recorded status                      |
| -------------------------------------------------------------------- | ------------------------------------ |
| The process ends without having been asked to exit                   | Exited with code N, terminated by signal N, or ended with no exit code |
| Startup failure                                                      | See above                            |
| Transport failure, see below                                         | Winc stopped \<name> because it can no longer deliver messages in order |
| More than 1000 invalid messages accumulated                          | Stopped by Winc after too many invalid messages |

A user restarting the process, the plugin being turned off, the window closing, an exit requested by Winc, and being
terminated after an exit timeout do not count as crashes.

### After a crash

- **Pages.** Every page of the plugin changes to the stopped state and shows the reason. A tab page shows the reason and
  the two buttons "Restart" and "Show Output", and sidebar pages, section pages, panel pages, dock pages and preview pages show the reason and the
  "Restart" button. When there are no pages, an error notification is shown, and the action of the notification is "Show
  Output".
- **Notice text.** It depends on how the process exited.

  | How it exited                  | Notice                                                    |
  | ------------------------------ | --------------------------------------------------------- |
  | Ended with an exit code        | "\<name>" stopped unexpectedly (exit code N). The last non-empty line of standard error follows, at most 200 characters |
  | Terminated by a signal, or no exit code | "\<name>" stopped unexpectedly.                   |
  | Too many invalid messages      | "\<name>" sent too many invalid messages and was stopped.  |
  | Transport failure              | Winc stopped \<name> because it can no longer deliver messages in order. |

- **Crash limit.** After 3 crashes within 60 seconds, Winc no longer starts the plugin automatically and shows ""\<name>"
  stopped several times in a row and was not started automatically again. Click "Restart" to try again.". When the number
  of crashes within 60 seconds drops below 3, the limit lifts automatically, and the user can also restart it directly.
  The window keeps at most the most recent 256 exit records.
- **Startup triggered by documents.** A process that was started because of a `documents` or `documentPatterns` match is not started again
  because of documents within 60 seconds after the most recent crash. When the 60 seconds end, Winc checks the matching
  documents in the window again. Startups triggered by opening a page or running an action are not affected by this
  pause, and are subject only to the count limit above.
- **Unsaved content.** When the process stops, file pages with unsaved changes are not closed and can no longer be saved
  by a new process. Winc shows the error notification "The plugin stopped. Your unsaved pages remain open. Use Save to
  recover a supplied text snapshot or copy your changes before closing. A new process cannot save these pages.", see
  [File Pages](/docs/code-plugins/file-pages.md#restart-disabling-and-detaching) for details. The content of the other pages is released.

### Restarting

The user has three places to restart the process, and this is the only way of starting that is not bound by the crash
limit, and it clears the crash record of the plugin.

- The "Restart" button on a stopped page.
- "\<plugin name>: Restart Process" in the command palette.
- "Restart process" in the plugin's "⋯" menu in "Settings → Plugins".

A restart from the command palette and from the "⋯" menu waits until the messages already queued on the page have been
handled, stops the old process first and writes "Stopped" to the output log, and then starts a new process. When there are
file pages not yet saved, text being composed by an input method, or page requests not yet completed, a restart from these
two places is rejected, with the notice "Save or close the edited file pages first. Wait for any saves to finish.". The
button on a stopped page starts a new process directly.

## Transport failures and invalid messages

In the following cases Winc can no longer communicate reliably with the process, and it stops the process immediately and
records it as a crash.

- The frame header on standard output is invalid or a frame is incomplete.
- Standard output has been closed but the process is still running (a grace period of about 50 milliseconds).
- When Winc writes to the process, there is no progress at all for 60 consecutive seconds.
- Winc has more than 1024 messages or 16 MiB pending, and they are not standard error lines that can be dropped.
- More than 1024 messages or 32 MiB are waiting to be written to the process.
- The startup queue overflows, see above.

Invalid messages are handled separately. Each invalid message is only ignored and written to the output log, and Winc stops
the process only when more than 1000 accumulate within one run. Invalid messages include a body that is not JSON, a message
without `method`, an unknown method, wrong parameters, a message over the size limit, and a request that lacks the
required user action, see [Protocol](/docs/code-plugins/protocol.md).

## Other cases that stop the process

In the following cases Winc terminates the process directly, without sending `winc/exit` and without waiting for the
process.

| Case                                 | Description                                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------------------- |
| Closing the window, quitting Winc    | Terminates all plugin processes of this window, and cancels startup requests, document subscriptions and requests in progress. On quit, Winc also waits for processes that have begun to be created to release their handles |
| Turning the plugin off in plugin settings | Terminates the process of that plugin. When there are file pages with unsaved changes, turning off is rejected with the notice "Save or close the edited file pages first. Wait for any saves to finish." |
| Turning off the "Plugins" module     | Terminates all plugin processes and releases the page layout cache, image slots and playback timers. The approval records and settings of the plugins are kept |
| Launch command or permissions change, permission revoked | See above                                                    |
| Switching folders                    | See above                                                                                |
| Restart                              | See above                                                                                |

On termination, the programs the process was running (`winc/run` and `winc/openTerminal`) are ended together, and their responses are discarded.
A request that has already entered a file operation can complete, but its response is discarded.

## Messages around process exit

Winc detects process exit independently of the output pipe, and after detecting it waits at most another 200 milliseconds
to read the remaining output in the pipe. The behavior after exit is detected is as follows.

- The process's interaction and edit permissions are revoked immediately, and `winc/run` and file requests in progress are
  cancelled and no longer send responses.
- Pending requests and navigation are ignored, but page state that is already queued (`winc/render`, `winc/update`,
  `winc/setInput`, `winc/setTitle`, `winc/putImage`, `winc/setDirty`) and save and revert confirmations are still handled in
  their original order, so the last render sent before the process exited is not lost.
- During handling, Winc skips replacements that would delete or overwrite the user's local edits, including text just
  committed by an input method.
- A startup failure for a page opened during this time affects only the newly opened page.

## Output log and notices

Each plugin has an output log that holds what ran in this window. Its limit is 256 KiB, and when exceeded the earliest
content is removed and "(Earlier output was removed to keep the log under 256 KiB.)" is noted at the beginning. The log is
shared with the background run output of declarative commands, and each run begins with a line with a timestamp.

```text
[2026-12-08 09:30:05] Started python3 ${plugin:dir}/main.py
[2026-12-08 09:31:12] Exited with code 1 (unexpected exit)
```

What the log contains:

- The launch command, in which `${plugin:dir}` is kept as written.
- The standard error of the process, with consecutive lines written together.
- **How Winc handled the process.** Unexpected exits, requested exits, terminations, ignored messages and the reason
  ("Ignored a message: …"), rejected requests ("\<method> failed: …"), discarded nodes, content over the limits, and so on.

There are five ways to view the log, and it opens in a read-only tab titled ""\<plugin name>" Output".

- The "View" on the right of the "Output Log" row of the plugin settings page. It reads "Nothing has run in this window
  yet" if it has not run, and otherwise "Ran N times in this window".
- "Show Output" in the plugin's "⋯" menu.
- "\<plugin name>: Show Output" in the command palette.
- The "Show Output" button on a stopped tab page.
- "Show Output" on a failure notification.

A notification sent by `winc/notify` is shown as "\<plugin name>: \<text>", and an error notification uses the error style.
Each plugin shows at most 5 notifications within 10 seconds, and the rest are discarded. Notification text is at most 500
characters.

## Related limits

The following values are all told to the process in `capabilities.limits` of `winc/initialize`, and the names are in
[Protocol](/docs/code-plugins/protocol.md).

| Limit                         | Value                  | Name in `limits`                     |
| ----------------------------- | ---------------------- | ------------------------------------ |
| Idle exit                     | 300 seconds            | `idleSeconds`                        |
| Exit grace period             | 2 seconds              | `exitSeconds`                        |
| Crash count and window        | 3 within 60 seconds    | `crashes`, `crashSeconds`            |
| Exit records kept             | 256                    | `crashHistory`                       |
| Invalid message limit         | 1000                   | `invalidMessages`                    |
| Startup queue                 | 256 messages, 16 MiB   | `startupMessages`, `startupBytes`    |
| Messages handled per round    | 64                     | `batch`                              |
| Receive queue                 | 1024 messages, 16 MiB  | `incomingMessages`, `incomingBytes`  |
| Send queue                    | 1024 messages, 32 MiB  | `outgoingMessages`, `outgoingBytes`  |
| Standard error line length    | 16 KiB                 | `logLineBytes`                       |
| Reading remaining output after exit | 200 milliseconds | `drainMs`                            |
| Notification rate             | 5 within 10 seconds    | `notices`, `noticeSeconds`           |
| Pages open at once in a window | 1024                  | `pageTabs`                           |
