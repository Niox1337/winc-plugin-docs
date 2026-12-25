---
title: "File Pages"
weight: 160
---

A file page is a tab page that displays, and can edit, one file, such as the notebook page of the official ipynb plugin.
It differs from other pages in that the page is associated with a file. Saving, Save As, the close prompt and the unsaved
marker for the file are handled by Winc, and the plugin handles only the content. For how to declare and place a page see
[Pages](/docs/code-plugins/pages.md), for rendering and updates see
[Rendering and Partial Updates](/docs/code-plugins/rendering.md), for events see
[Page Events and Focus](/docs/code-plugins/events.md), and for nodes see [Page Nodes](/docs/code-plugins/nodes.md).

The messages on this page are as follows. A file page reads its own file with `winc/readFile`, and saves by writing with
`winc/writeFile` that carries a `saveToken`. For the parameters of these two requests, how to write file locations and
the file permission, see [Reading and Writing Files](/docs/code-plugins/files.md). The two tables at the end of that page,
[Error codes](/docs/code-plugins/files.md#error-codes) and [Limits](/docs/code-plugins/files.md#limits), also cover the messages
on this page.

| Message         | Direction     | Kind         | Purpose                                            |
| --------------- | ------------- | ------------ | -------------------------------------------------- |
| `winc/setDirty` | Plugin to Winc | Notification | Reports the modified state and version of a file page |
| `winc/save`     | Winc to plugin | Request      | Saves the file page, see [Saving](#saving) below       |
| `winc/revert`   | Winc to plugin | Request      | Discards the changes of the file page, see [Closing and discarding](#closing-and-discarding) below |

## Declaring and opening

A page declares the file names it opens with `opens` in `contributes.pages`, for example in the official ipynb plugin.

```json
{
  "id": "notebook",
  "title": "%page.notebook%",
  "opens": ["*.ipynb"]
}
```

`opens` is an array of file name patterns with at most 32 entries. It cannot be empty and cannot contain duplicates. A
pattern matches only the file name, not the directory. `*` matches any number of characters and `?` matches one
character, and a pattern cannot contain `/`, `\`, `:` or control characters. Comparison is case-insensitive on local
Windows and on Windows hosts. `opens` cannot be used together with `where` (sidebar, section, panel, dock and preview locations). For
the full field rules see [Code Plugin Manifest](/docs/code-plugins/manifest.md).

- When the user opens a matching file from the file tree, Quick Open or the command line, Winc opens the page in a tab
  instead of the text editor. The tab shows the file name. When several pages match the same file, the first is used,
  and the user can switch to another page or to the text editor in the "Open With" submenu, and can remember a default
  way of opening for a file name pattern. When the remembered page is unavailable, Winc shows "The preferred plugin is
  unavailable. Winc will open this file." and uses the default way instead.
- In the "Open File" group of the plugin settings page, the user can turn pages off one by one. A page that is turned
  off no longer opens files and is no longer listed in "Open With", and tabs that are already open do not change.
- The same page has only one tab for the same file. Opening it again switches to the existing tab. Different pages can
  each open a tab that shows the same file.
- When the file is already open in a text tab, opening it again does not switch to the page, and the text editor switches
  to that tab. Folders and files that do not exist are not opened with a page.
- When a session is restored, file pages return to their original panes. A restored file page appears as a text tab
  before the plugin has finished reading, and is then replaced with the page in the same position. A tab with unsaved
  changes stays a text tab.
- Each window can have at most 1024 plugin page tabs open. When this is exceeded Winc shows "This window has 1024 plugin
  pages open. Close one first.".

After the tab opens, Winc sends `winc/pageOpened`. For a file page it carries `path` or `remote`, which tell which file is
shown. For the fields see [Pages](/docs/code-plugins/pages.md).

## Reading its own file

A file page reading the file it displays, and writing to its own file or to the destination of a Save As that the user
chose at save time, are not bound by the `file` scope in the manifest. This applies to ordinary reads that carry `tab`,
writes that carry a matching `saveToken`, and staged transfers. Other files still need the `file` permission.

Key points:

- Include the `tab` given by `winc/pageOpened` when reading. Winc records the file version it reads the first time (size,
  modification time, file identifier) on this tab, and uses it as the basis for checking conflicts at save time later.
  Later reads do not replace this version.
- When one plugin has two or more tabs showing the same file, reads must carry `tab`, and a read without it gets error
  code -32010. A `tab` that does not match the plugin and the file is also -32010. When only one tab shows the file,
  `tab` can be omitted.
- A detached page (see below) can no longer read.
- If the plugin has not read its own file, Winc has not recorded a version. In that case a save can only create a new
  file, and writing to an existing file conflicts. Read before saving.

## Modified state and version

A file page cannot be saved by default. The page becomes editable when the plugin sends `winc/setDirty` as the page
opens.

| Field        | Type          | Required | Description                                                                                                         |
| ------------ | ------------- | -------- | ------------------------------------------------------------------------------------------------------------------- |
| `page`       | string        | Yes      | Page identifier                                                                                                     |
| `tab`        | integer       | Yes      | Tab number                                                                                                          |
| `dirty`      | boolean       | Yes      | Whether the page has unsaved changes                                                                                |
| `version`    | integer       | No       | A non-negative integer, the version number the plugin confirms, see below                                           |
| `edits`      | string array  | No       | Up to 4096 control or action identifiers, each non-empty and at most 128 characters. Declares which controls and actions modify the document, replaces the default selection, and stays in effect until replaced again |
| `checkpoint` | string        | No       | Recovery copy, at most 65536 UTF-8 bytes                                                                            |

The notification is valid only for tabs that show a file and are owned by the process that sent it, and is ignored
otherwise. A notification with wrong parameters (a missing field, a wrong type, too many `edits` or an invalid
identifier, or a `checkpoint` that is too large) is ignored as a whole and counted as an invalid message.

**Version.** Each tab has a version number, starting from 0. The version is a modification sequence number between Winc
and the plugin. When the user changes persistent content, Winc assigns a new version to it, immediately marks the tab as
unsaved, and puts the new version in the event that caused the change (`winc/input`, `winc/change`, `winc/click`,
`winc/submit`, `winc/activate`, and `winc/action`) sent to the plugin. After the plugin has processed the change, it
confirms with `winc/setDirty` using the same version, including the one that returns to a clean state after an undo.

- A report whose `version` is smaller than the version Winc recorded is ignored, so a stale report does not overwrite a
  newer change.
- After version 0, a clean report without `version` is ignored. A change that the plugin starts itself (for example an
  undo, or an edit inside the plugin) can omit `version`, and then the version is increased by 1.
- With `dirty: false` and a version that is not old, Winc marks the tab as saved and clears the unsaved marker and the
  recovery copy. A clean report while a save request is in progress does not change the state.
- Between the event being sent and the confirmation being sent, the page's version is ahead of the plugin's
  confirmation, and Winc keeps the tab unsaved.

**edits.** By default, changes to input boxes, checkboxes and select boxes are treated as modifying the document.
Sliders, playback controls, tab selection, changes of a tree and button clicks are temporary state and do not modify the document. With
`edits`, this default is replaced by the listed identifiers, and only the listed controls and actions count as
modifications. A control that is not in the list no longer counts, even if it is an input box. `edits` applies to
`winc/input`, `winc/change`, `winc/click`, `winc/submit`, `winc/activate` and link clicks. For `winc/action`, when the
`action` equals an identifier in the list and the target is a tab of this plugin, it is also treated as a modification and
carries `version`. Playback progress never modifies the document.

Declare the actions that modify the document with `winc/setDirty` before the page is first rendered. When an action
arrives before the page is rendered, Winc queues it, and once the page is ready it checks the tab, the file and the
process, then sends it, and assigns a version to each action declared as a modification. If the tab is closed or the file
changes while an action is waiting, the waiting action is cancelled.

**checkpoint.** A report with `dirty: true` can carry `checkpoint`, a text copy of the current state of the page. Winc
keeps the most recently supplied copy until the page becomes clean. After the process stops or loses permission, when the
user saves on the detached page, Winc puts this copy into an unnamed document. The copy may not contain the most recent
changes.

An excerpt of `winc/setDirty` from the official ipynb plugin.

```json
{"jsonrpc":"2.0","method":"winc/setDirty","params":{"page":"notebook","tab":12,"version":0,"dirty":false,"edits":["add","addMarkdown","clearAll"]}}
```

## Saving

When the user saves a tab (Save, Save As, Save All, or choosing to save when closing a tab), Winc first sends the input
that is waiting to be sent, and then sends the request `winc/save` to the plugin.

| Field       | Type           | Description                                                                                         |
| ----------- | -------------- | --------------------------------------------------------------------------------------------------- |
| `page`      | string         | Page identifier                                                                                     |
| `tab`       | integer        | Tab number                                                                                          |
| `path`      | string or null | The location to write. On save it is the current location of the file, and on Save As it is the new location the user chose |
| `remote`    | object or null | Location on an SSH host                                                                             |
| `version`   | integer        | The version number to save                                                                          |
| `saveToken` | string         | An opaque save credential, to be returned unchanged when writing                                    |

A staged save also carries `view`, `snapshot` and `output`, see [Document Views and Previews](/docs/code-plugins/document-views.md).

The plugin should write the content to save into `path` or `remote` with `winc/writeFile`, **and every write (including
every chunk) carries the `saveToken`**. After writing, it responds to `winc/save` with the same numeric `id`, with the
result `true`, and with a JSON-RPC error on failure. The `result` of the response must be exactly `true`, and any other
value is treated as a failure.

A save succeeds only when all of the following conditions are met.

- The plugin responded `true`, within 60 seconds (`pageSeconds`).
- Winc saw a successful `winc/writeFile` with a valid `saveToken`, and this write is later than the save request. The
  credential must belong to this plugin and the destination must match the location in the request. When the credential
  is expired, mismatched or missing, the error code is -32010. The only exception is when the plugin has the `file`
  permission with the `all` scope and Winc has not recorded a disk version read for this tab. In that case the plugin can
  do the file reading and writing itself and responding `true` is enough, and the plugin is responsible for conflict
  checking.
- At write time the file still matches the version the page read. Winc checks that version again before replacing, and
  when the file has been modified by another program the error code is -32011 with the message "The file has changed or its
  previous contents are unknown. Use Save As to save a new copy.", and this error notice is also shown and the
  page stays unsaved. When there is no known version, for example a new location for Save As, a save can only create a
  new file, and a destination that already exists is likewise a conflict. A new file is published with a hard link that
  does not replace anything, which needs file system support for hard links.
- There was no newer change during the save, the tab still shows the file at the time of the request, and the workspace
  and the SSH connection have not changed.

After success, Winc marks the tab as saved. If the save fails, times out or a new change was made in the meantime, the tab
stays unsaved and Winc shows "The file page could not confirm the current changes. The tab remains open.".

Other rules:

- A tab has only one save or discard request at a time, and each window can have at most 8 at the same time
  (`pageRequests`). For the same target, when a save is already in progress in the window, a new save is not sent and
  Winc shows the notice above.
- After a successful Save As, the tab shows the new location, the tab name becomes the new file name, the page reads and
  writes the new file from then on, and Winc records the new disk version on this tab.
- An SSH save binds every write, every chunk and the final confirmation to the connection that was current when the save
  request was sent, and reconnecting during a save leaves the page unsaved.
- **Write protection.** When a page has unsaved changes, a save is in progress, or a path is the destination of a pending
  Save As, other writes (without a valid `saveToken` for that page) are rejected with error code -32011 and the message
  "The write conflicts with a file page or a change to the destination.". This protection includes symbolic links, hard
  links and case aliases. A `saveToken` that is expired, does not belong to this plugin or does not match the destination
  gets error code -32010. Winc checks at most 1024 documents to determine which pages are clean, and file pages that were
  not checked are treated as protected. When more than 1024 protected paths need to be kept, or the path names total more
  than 256 KiB, writes are likewise rejected with error code -32011. When a page starts to be modified, or a save starts
  or ends, ordinary writes that were received earlier and have not completed become invalid, and the error code is also
  -32011.

There are two ways of saving. **Direct save** (the flow in this section) has the plugin write the content out through
`winc/writeFile` and respond `true`. **Staged save** is enabled when the plugin reads the file with `staged: true` or
when the page contains a document view. The plugin writes the output into a staging file leased by Winc, and Winc
publishes it and then sends a `winc/saveFinished` notification. For this flow see
[Document Views and Previews](/docs/code-plugins/document-views.md). Only a successful staged read makes the tab use
staged saving.

## Closing and discarding

When a file page tab with unsaved changes is closed, Winc shows the same prompt as for text tabs, "Do you want to save the
changes you made to "\<file name>"?" and "Your changes will be lost if you don't save them.", with the buttons "Save" and
"Don't Save".

- Choosing Save sends `winc/save`, and the tab is closed after it succeeds.
- Choosing Don't Save sends the request `winc/revert` to the plugin, with the fields `page`, `tab`, `version`, `path` and
  `remote`. A page with an editable document view does not receive this request, and Winc discards the changes directly,
  see [Document Views and Previews](/docs/code-plugins/document-views.md). The plugin should restore the content to the
  saved state and respond `true`. Discarding applies only to the version the user confirmed, a batch discard waits at
  most 2 seconds, and a failed discard still goes on to close. Discarding does not need the file permission.
- Before closing, Winc checks all the affected documents again, and asks again if there are new changes after the prompt.
  The same applies when closing a folder, closing a window and quitting the app. Before closing, Winc first handles the
  messages the process has already sent, and new output does not extend the wait.
- A page with an input method composing text cannot be saved or closed, and Winc shows "Finish composing text before
  saving or closing this page.". Only text committed from composition counts as input, so finish composing first.

## Restart, disabling and detaching

When the process needs to stop or restart (restarting the plugin, disabling the plugin, opening the first folder and so
on), if there are file pages that are unsaved or being saved, the operation is rejected and Winc shows "Save or close the
edited file pages first. Wait for any saves to finish.".

When the process exits unexpectedly, or permissions or configuration make the process stop, file pages with unsaved
changes are not closed. They are **detached** and keep their local content for copying and explicit discarding, and Winc
shows "The plugin stopped. Your unsaved pages remain open. Use Save to recover a supplied text snapshot or copy your
changes before closing. A new process cannot save these pages.". A detached page cannot be modified or saved by a new
process, and cannot be given interaction and edit rights for a new process, even if it is dragged to another pane. When a
page is detached, animation and playback stop, and the images the page already had are kept.

When you choose Save on a detached page, if there is a `checkpoint`, Winc shows "This page can no longer be saved. The
last recovery copy may lack recent edits." and offers the button "Open recovery copy", which puts the copy into a new
unnamed document when clicked. Without a `checkpoint`, the save fails. A clean page is not detached, and after the new
process starts it is initialized again by the new render.

## Moving and deleting

When a file is renamed or moved, Winc first delivers the local changes in the page before the path changes. An editable
page receives `winc/pageMoved` (`page`, `tab`, `path`, `remote`) instead of being closed and reopened, and the plugin
should keep its current model and update only the location. A file page that is not editable first receives
`winc/pageClosed`, and then receives `winc/pageOpened` with the new location. The tab title changes to the new file name
accordingly. When a file is deleted, page tabs without changes are closed, and pages with unsaved changes and pages that
are being saved are kept. For the fields of `winc/pageMoved` see [Pages](/docs/code-plugins/pages.md).

## Complete example

Below are the messages of a file page from opening through editing to saving. `Plugin -> Winc` means the plugin sends,
and `Winc -> Plugin` means Winc sends.

```text
Winc -> Plugin
{"jsonrpc":"2.0","method":"winc/pageOpened","params":{"page":"editor","tab":12,"path":"/work/notes.txt","remote":null}}

Plugin -> Winc  Read its own file, recording the disk version
{"jsonrpc":"2.0","id":1,"method":"winc/readFile","params":{"path":"/work/notes.txt","tab":12}}
Winc -> Plugin
{"jsonrpc":"2.0","id":1,"result":{"text":"hello\n"}}

Plugin -> Winc  Enter the editable state and declare which controls modify the document
{"jsonrpc":"2.0","method":"winc/setDirty","params":{"page":"editor","tab":12,"dirty":false,"version":0,"edits":["body"]}}

Winc -> Plugin  The user types, Winc assigns version 1 and the tab becomes unsaved
{"jsonrpc":"2.0","method":"winc/input","params":{"page":"editor","tab":12,"id":"body","value":"hello world\n","version":1}}

Plugin -> Winc  Confirm version 1 and supply a recovery copy
{"jsonrpc":"2.0","method":"winc/setDirty","params":{"page":"editor","tab":12,"dirty":true,"version":1,"checkpoint":"hello world\n"}}

Winc -> Plugin  The user chooses Save
{"jsonrpc":"2.0","id":7,"method":"winc/save","params":{"page":"editor","tab":12,"path":"/work/notes.txt","remote":null,"version":1,"saveToken":"2:7"}}

Plugin -> Winc  Write with the save credential
{"jsonrpc":"2.0","id":2,"method":"winc/writeFile","params":{"path":"/work/notes.txt","text":"hello world\n","saveToken":"2:7"}}
Winc -> Plugin
{"jsonrpc":"2.0","id":2,"result":{"written":true}}

Plugin -> Winc  Respond to the save request
{"jsonrpc":"2.0","id":7,"result":true}
```

When a save conflicts, the response to the write is an error, and the plugin should respond to `winc/save` with an error.

```json
{"jsonrpc":"2.0","id":2,"error":{"code":-32011,"message":"The file has changed or its previous contents are unknown. Use Save As to save a new copy."}}
```
