---
title: "Language Definitions"
weight: 30
---

An entry in `languages` that has an `id` field defines a new language.

| Field            | Type         | Required | Description                                                      |
| ---------------- | ------------ | -------- | ---------------------------------------------------------------- |
| `id`             | string       | Yes      | Language identifier, containing only lowercase letters, digits, `.`, `-` and `_`, not ending in `.`, and not the same as a built-in language |
| `name`           | string       | Yes      | Name shown in the status bar and the language picker. Can be omitted when `grammar` is specified |
| `extensions`     | string array | No       | Extensions, written the same way as in [File Types](/docs/contributions/file-types.md), and can have multiple segments |
| `fileNames`      | string array | No       | Complete file names                                              |
| `lineComments`   | string array | No       | Line comment markers. The first item is used to toggle comments  |
| `blockComments`  | array        | No       | Start and end of block comments, each item an array of two strings |
| `nestedComments` | boolean      | No       | Whether block comments can be nested                             |
| `indentUnit`     | string       | No       | The text of one indentation level, for example four spaces or one tab |
| `indentAfter`    | string array | No       | If the nearest non-whitespace character before the cursor on Enter is one of these, indent one more level |
| `singleQuotes`   | boolean      | No       | Whether single quotes delimit strings, which determines whether they are paired automatically |
| `backticks`      | boolean      | No       | Whether backticks delimit strings, which determines whether they are paired automatically |
| `tripleQuotes`   | boolean      | No       | Whether triple-quoted strings are supported                      |
| `surround`       | string array | No       | Characters that surround the selection when typed over selected text, one character per item |
| `nameChars`      | string array | No       | Extra characters that can appear inside a name, one character per item, used for go to definition and find usages |
| `grammar`        | path         | No       | Syntax highlighting rule file, see [Syntax highlighting](#syntax-highlighting). Cannot be written together with `extends` |
| `extends`        | string       | No       | Identifier of the built-in language whose coloring rules and editing settings are reused, see [Extending a built-in language](#extending-a-built-in-language). Cannot be written together with `grammar` |
| `editor`         | object       | No       | Editor defaults for the language, see [Editor defaults](#editor-defaults) |
| `folding`        | object       | No       | Folding rules for the language, see [Import folding](#import-folding) |

## Behavior

- A language with `grammar` is colored by those rules, a language with `extends` reuses the coloring of the built-in language, and a language with neither is shown as plain text.
- Other features that work by language apply to plugin-defined languages, including the language display and picker in the status bar, comment toggling, indentation,
  file recognition, language servers, formatting, fixing, and file types that other plugins add for the language.
- A plugin cannot redefine a built-in language. When two plugins define the same language identifier, it is handled as a conflict, see [Priority and Conflicts](/docs/usage/priority.md).
- After a plugin is disabled or removed, the languages it defined are no longer available, and open documents that used the language have their language recognized again.
- A plugin-defined language is available only in windows where the plugin is enabled.
- During one run, Winc reserves a total of 1 MiB of metadata for plugin-defined languages. Definitions with identical content that are loaded again do not take up more
  capacity. After the capacity is used up, new definitions are not registered and the plugin page shows a message. The capacity is restored after Winc restarts.

## Editor defaults

Any entry of `languages`, whether it defines a language or only adds file types to an existing language, can have an `editor` object that gives editor defaults for documents of that
language.

| Field          | Type          | Description                                                                |
| -------------- | ------------- | -------------------------------------------------------------------------- |
| `tabWidth`     | integer       | Display width of a tab, 1 to 16                                            |
| `insertSpaces` | boolean       | When `false`, indentation uses tabs. Has no effect when the language specifies an indent unit, in which case the indent unit applies |
| `wordWrap`     | boolean       | Whether to wrap lines automatically                                        |
| `rulers`       | integer array | Columns of the long-line reference lines, at most 4 items, each 1 to 400, strictly increasing |
| `formatOnSave` | boolean       | Whether to format on save                                                  |

- Each item takes effect only when the user's `config.json` does not set the corresponding setting. An empty `editor.rulers` array is the same as not setting it.
- `format.onSave` in the project configuration, and the indentation and tab width in `.editorconfig`, also take precedence over plugin defaults.
  A choice made in the status bar and indentation detected from the file contents also take precedence over plugin defaults.
- `formatOnSave` respects `format.onSaveExclude` in the user configuration and the project configuration, and excluded languages are not formatted.
  `formatOnSave` in a formatter entry takes effect only when that entry is the formatting command actually in use, see
  [Formatters and Fixers](/docs/contributions/formatters.md). When both are written, the value here applies.
- Defaults are looked up when the language of a document is determined or changes, and when plugins or settings change, and are not computed again during drawing.
- The default for word wrap is determined by the language of the current document. Diff views follow the user setting.
- When the user has not set word wrap and a plugin gives word wrap defaults for some languages, toggling word wrap starts from the value currently in effect,
  applies only to the language of the current document, replaces the value the plugin gave for that language, is kept in this window, and is not written to user settings. Other languages still use the
  plugin defaults. Toggling in a diff view, or when no plugin gives a word wrap default, writes the toggled value to user settings.
- When two plugins give defaults for the same item of the same language, it is handled as a conflict, see [Conflicts between plugins](/docs/usage/priority.md#conflicts-between-plugins). When the same plugin writes several entries for the same
  language, the value in the entry that appears first takes effect, and the rest are reported as "This plugin provides … more than once in …".
- When `editor` is not an object or a value is wrong, the whole entry is invalid. Unknown fields in it are ignored and reported as problems.
- The "Editor Defaults" row in the "Provides" group of the plugin settings page lists the languages for which the plugin gives editor defaults, see [Enabling and Approving](/docs/usage/enable-approve.md#plugin-states).

```jsonc
"languages": [
  { "language": "yaml", "editor": { "tabWidth": 2, "rulers": [80] } }
]
```

## Import folding

Any entry of `languages` can have a `folding` object so that adjacent import declarations in files of that language fold as one group.

| Field     | Type   | Description                                                                                  |
| --------- | ------ | -------------------------------------------------------------------------------------------- |
| `imports` | string | Regular expression matched against each whole line. A matching line starts an import declaration. At most 1024 bytes |

- A matching line starts a group. Following matching lines and continuation lines (indented, or starting with `)`, `]` or `}`) join the group, with blank lines and
  comments of the language allowed between them. The group ends at the first other line, and blank lines and comments at its end are not included.
- A group of one line does not fold. A file can have several groups that fold separately, with the fold arrow on the first line of each.
- Multi-line import declarations (such as `import { … } from "x"` or `from x import ( … )`) stay in the group as continuation lines, and blocks found by indentation
  inside them nest in the group.
- Winc ships rules for JavaScript, TypeScript, TSX, Python, Rust, Go, Java, Kotlin, C, C++ and C#. A rule a plugin gives for the same language replaces the built-in rule.
- When a language server provides folding ranges, its ranges are used.
- When two plugins give a rule for the same language, it is handled as a conflict, as for editor defaults.
- When `folding` is not an object, or `imports` is not a string, is too long or is not a valid regular expression, only `folding` is ignored and reported as a problem.
  The other fields of the entry still take effect. Unknown fields in it are ignored and reported as problems.

```jsonc
"languages": [
  { "language": "python", "folding": { "imports": "^(import|from)\\s" } },
  { "language": "zig", "folding": { "imports": "^const \\w+ = @import\\(" } }
]
```

## Minimal example

```jsonc
{
  "id": "acme.mylang",
  "name": "MyLang",
  "version": "1.0.0",
  "winc": ">=0.3.601",
  "contributes": {
    "languages": [
      {
        "id": "mylang",
        "name": "MyLang",
        "extensions": ["my"],
        "lineComments": ["//"],
        "blockComments": [["/*", "*/"]],
        "indentUnit": "    ",
        "indentAfter": ["{"]
      }
    ]
  }
}
```

A `.my` file opens as MyLang, the status bar shows MyLang, and "Toggle Line Comment" inserts `//`.

![A MyLang file](/images/g53-mylang.png)

## Extending a built-in language

`extends` lets a new language reuse the coloring rules and editing settings of a built-in language, which suits dialects or languages with different extensions but similar syntax.

```jsonc
"languages": [
  { "id": "processing", "name": "Processing", "extends": "java", "extensions": ["pde"] }
]
```

- The value of `extends` must be the identifier of a built-in language. When it is not a built-in language, including a language defined by another plugin, the entry is invalid and reported.
- `extends` and `grammar` cannot be written together, and an entry that writes both is invalid and reported. `name` is still required.
- The language reuses the coloring rules of the built-in language, as well as `lineComments`, `blockComments`, `nestedComments`, `indentUnit`,
  `indentAfter`, `singleQuotes`, `backticks`, `tripleQuotes`, `surround` and `nameChars`. Fields written in the manifest
  take precedence, including empty arrays and `false`.
- `extensions`, `fileNames` and `editor` are not reused and must be written in the entry itself.
- The language keeps its own identifier. The settings, language servers, formatting and snippets of the built-in language do not apply to it, and the plugin provides them itself when needed,
  for example by using `languageServers` of [Language Servers](/docs/contributions/language-servers.md) to specify a server for this identifier.
- The `extends <id>` directive in a rule file is a different thing. It inherits another plugin's rules, see [Syntax highlighting](#syntax-highlighting).

## Syntax highlighting

A new language can use `grammar` to specify a rule file, and `contributes.grammarFragments` lists fragment files shared by several rule files.
Both are paths inside the plugin and follow the [path rules](/docs/start/layout.md#path-rules). An entry that only adds file types to an existing language (one with a `language` field)
cannot specify `grammar`.

```jsonc
{
  "id": "demo.brew",
  "name": "Brew",
  "version": "0.1.0",
  "winc": ">=0.3.601",
  "contributes": {
    "languages": [{ "id": "brew", "grammar": "syntax/brew.syntax" }],
    "grammarFragments": ["syntax/common.syntax"]
  }
}
```

### Where metadata comes from

A rule file can also write the name, extensions, comment markers and editing metadata. Fields written in the manifest take precedence, including
empty arrays and `false`. Fields the manifest does not write are taken from the rule file, so you can maintain only the rule file. When neither the manifest nor the rule file writes a name,
the name is the language identifier.

### Rule file format

Each line is one directive, and `#` starts a comment. Lines at the left margin are directives, and indented lines belong to the preceding `mode`,
`fragment` or `keywords`. A regular expression is written in `/…/`, and a slash inside it is written as `\/`.

```text
language brew                 # must match the id in the manifest
name Brew
extensions brew
comment line "#"
comment block /* */
indent-after "{"
indent-unit "  "

keywords keyword              # keyword table, names matched by the word rule are classified by the table
  recipe let if else then for every repeat until run
keywords builtin
  true false none
role word before ( -> function           # a name whose next token starts with (
role word after let -> variable          # a name whose previous token is let
role word capitalized -> type            # a name that starts with a capital letter and contains lowercase letters

mode code                     # the first mode is the start mode
  /#.*/                comment
  /\/\*/               comment push block
  /"/                  string push text
  /```sh/              tag embed bash delim "" "```"
  @numbers                    # expand a fragment
  @spaces
  /[A-Za-z_][A-Za-z0-9_]*/   word

mode block kind comment       # kind is the category of characters that no rule matches
  /\*\//               comment pop

mode text kind string eol-pop # exit at the end of the line
  /\\./                escape
  /\$\{/               interpolation push hole
  /"/                  string pop

mode hole
  /\}/                 interpolation pop
  /[A-Za-z_][A-Za-z0-9_]*/   variable
```

A fragment file contains only `fragment` definitions.

```text
fragment spaces
  /[ \t]+/   skip
fragment numbers
  /[0-9]+(?:\.[0-9]+)?(?:ml|min|g)?/   number
```

The coloring these rules give `morning.brew`, where the shell and JSON fragments are embedded from built-in syntaxes by `embed`.

![Brew syntax highlighting](/images/g53-brew-highlighting.png)

### Categories

Rules can use the following categories.

`text skip word keyword builtin type string escape number comment function decorator
property variable tag attribute heading emphasis strong link inserted deleted warning separator
interpolation`

Colors are determined by the current theme, and a theme needs no changes for plugin languages.

### Actions and options

The actions of a rule are as follows, with at most one per rule.

| Action                              | Meaning                                               |
| ----------------------------------- | ----------------------------------------------------- |
| `push mode` / `pop` / `switch mode` | Enter, leave or replace a mode                        |
| `open` / `close`                    | Add one to or subtract one from the bracket count of the current mode, and `close` leaves the mode when the count is zero |
| `embed language`                    | Embed another language until the delimiter            |
| `embed-info`                        | Embed the language named by the info string (the fence of a code block) |

The options of a rule are as follows.

| Option                     | Meaning                                                |
| -------------------------- | ------------------------------------------------------ |
| `delim "strip" "template"` | Dynamic delimiter: the matched text with the given characters stripped from both ends is substituted for `$` in the template |
| `delim-run`                | The delimiter is the run of the same character at the start (a fence) |
| `delim-line`               | The delimiter ends only when it is alone on a line     |
| `next-line`                | The entered mode starts from the next line (here document) |
| `ahead N` / `ahead /regex/` | The following part is used only for judging and does not belong to this token |
| `lead N` / `lead /regex/`  | The leading part is colored as plain text              |
| `lead-space`               | Leading whitespace is not colored                      |
| `else category`            | The category of names in a `word` rule that are not keywords |
| `if-not-value`             | Enabled when the previous token is not a value (to tell a regular expression from a division sign) |
| `value` / `not-value`      | Whether this token counts as a value                   |

The options of a mode are as follows.

| Option            | Meaning                                                                   |
| ----------------- | ------------------------------------------------------------------------- |
| `kind category`   | The category of characters that no rule matches                           |
| `eol-pop`         | Leave at the end of the line                                              |
| `fallthrough`     | When no rule matches, consume no character and fall back to the previous level |
| `base mode`       | After the rules of this mode, try the rules of another mode               |
| `until-delim`     | Continue until the dynamic delimiter. `line` means the delimiter is alone on a line, `indent` means it can be indented, and `prefix` means text can follow it |
| `close category`  | The category of the delimiter                                             |

### Matching

The rules of the same mode are matched anchored at the current position, and the rule with the longest match is taken, with definition order breaking ties. Matching proceeds line by line.
Regular expressions do not support lookaround or backreferences.

### Embedding and inheritance

`embed` and `embed-info` can embed any built-in language (for example `bash`, `json` or `javascript`),
and can also embed any language defined by a plugin in the same window. The `extends <id>` directive in a rule file inherits another plugin's rules in the same window. For modes with the same name, the rules of this language
come before those of the parent language, and fragments can be overridden. Shared fragments are shared among all plugins in the same window. Built-in languages cannot be inherited.

### Loading and coloring

- Rule files are read in the background along with the manifest. When a file is opened, only the rules are parsed, and they are compiled in the background the first time coloring is needed. The file is shown as plain text until
  that completes, and is recolored automatically afterward.
- After a development plugin's rule file is saved, open documents are recolored with the new rules. After a plugin is disabled or removed, documents of its languages become
  plain text or have their language recognized again.
- Coloring starts no programs and needs no permissions.
- Rules take effect only in windows where the plugin is enabled.

### Limits

The following limits are counted per window and shared by all plugins enabled in that window.

- Each rule file or fragment file is at most 64 KiB.
- Each window has at most 64 languages with rules and 64 shared fragment files.
- After expansion, each language has at most 128 modes and 512 rules.
- Modes nest at most 16 levels, embedding at most 8 levels, and a dynamic delimiter is at most 128 bytes.

### Errors

A rule file that does not exist, cannot be parsed, has a `language` different from the manifest `id`, inherits a language that does not exist or forms a cycle, or
exceeds the limits is shown on the plugin page as "Syntax highlighting: \<file>:\<line>: \<reason>". Errors found during compilation are also shown on the plugin page.
A language with errors can still be used and is shown as plain text.
