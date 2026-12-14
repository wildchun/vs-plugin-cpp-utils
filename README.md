# C++ Utils

English | [简体中文](README.zh-CN.md)

Create C/C++ source files, headers, and classes from configurable File Templates.

C++ Utils adds CLion-style file creation to VS Code. Right-click a folder in the
Explorer, or run a command from the Command Palette, and the extension derives
the file names, writes the files into the folder you chose, and opens the file
you are about to edit. Existing files are never overwritten.

## Commands

All three commands are contributed to a **C++ Utils** submenu of the Explorer
folder context menu and to the Command Palette.

| Command | Command Palette title | Creates |
| --- | --- | --- |
| `cppUtils.newSourceFile` | `C++ Utils: New C/C++ Source File...` | A Plain Source File, optionally paired with an Associated Header. Typing a header extension creates only a Plain Header File. |
| `cppUtils.newHeader` | `C++ Utils: New Header...` | One Plain Header File. |
| `cppUtils.newClass` | `C++ Utils: New C++ Class...` | A Class Header and a Class Source that share one File Base Name. |

The **C++ Utils** submenu appears only on folders in the Explorer, not on files,
and keeps VS Code's own New File, New Folder, and Paste items unobstructed.

## Choosing the Target Folder

Generated files are written into the **Target Folder**.

- **From the Explorer:** right-click a folder, open **C++ Utils**, and choose a
  command. The clicked folder is the Target Folder. If several folders are
  selected, only the folder you clicked is used; no batch creation happens.
- **From the Command Palette:** the command first shows a QuickPick listing the
  workspace folders plus a **Browse...** entry. **Browse...** opens a folder
  dialog so you can select a subfolder (or any other folder). Cancelling the
  QuickPick or the folder dialog cancels the command.

In a multi-root workspace the QuickPick lists every root, so you choose the
folder explicitly. Outside a workspace the QuickPick contains only
**Browse...**. Settings are resolved for the Target Folder, so a workspace
folder's own settings apply to files created in it.

## Name and Extension Routing

File extensions are matched case-insensitively. The known header extensions are
`.h`, `.hpp`, and `.hxx`; the known source extensions are `.cpp`, `.cc`, `.cxx`,
and `.c`.

Plain-file names are checked for filesystem legality only. A name must not be
empty and must not contain `/` or `\`. On Windows, characters such as `<`, `>`,
`:`, `"`, `|`, `?`, and `*` are also rejected, as are control characters, a
trailing period or space, and reserved device names such as `CON`, `NUL`, or
`COM1` (with or without an extension). A name that is only an extension, such as
`.h`, is rejected with an error asking for a name before the extension.

### New C/C++ Source File

| What you type | What happens |
| --- | --- |
| `Widget` | Appends `cppUtils.defaultSourceExtension` (default `.cpp`) and asks **Add an associated header?** |
| `Widget.cpp`, `Widget.cc`, `Widget.cxx`, `Widget.c`, or any other non-header extension such as `Widget.txt` | Keeps the name as typed and asks **Add an associated header?** |
| `Widget.hpp`, `Widget.h`, `Widget.hxx` | Creates a Plain Header File only, with no further prompt. |

The **Add an associated header?** picker defaults to **Yes**. Answering yes
creates the Associated Header beside the source file; its File Base Name is the
source's File Base Name and its extension is
`cppUtils.defaultHeaderExtension`. The source is rendered with the
`cppUtils.templates.source` File Template, the header with
`cppUtils.templates.header`; `${HEADER_INCLUDE}` in the source template expands
to the include line for the Associated Header. Answering no writes the source
alone.

### New Header

New Header appends `cppUtils.defaultHeaderExtension` when you type no extension,
and keeps a typed `.h`, `.hpp`, or `.hxx` (or any other non-source extension,
such as `.hh`). It rejects a known source extension with an error that points
you to **New C/C++ Source File** instead of silently renaming the file. It never
asks about a source file.

### New C++ Class

New C++ Class always creates a pair: a Class Header and a Class Source with the
same File Base Name, using `cppUtils.defaultHeaderExtension` and
`cppUtils.defaultSourceExtension`. There is no header-only mode. Files are
written directly into the Target Folder; Namespace levels never become
subdirectories.

The input is a Qualified Class Name such as `xx::ClassA`. Split on `::`, the
last segment is the Class Name and every preceding segment is one Namespace
level. Whitespace around segments is trimmed, and each segment must be a valid
C++ identifier (a letter or underscore first, then letters, digits, or
underscores). Invalid input is rejected live in the input box; the Class Name
and Namespace are never re-cased or otherwise rewritten.

The File Base Name comes from the Class Name through
`cppUtils.classFileNameStyle`:

- `PascalCase` (default): the Class Name exactly as typed (`ClassA`).
- `lowercase`: letters lowercased, existing separators kept (`ClassA` →
  `classa`, `My_Class` → `my_class`).

The Class Source is rendered with `cppUtils.templates.classSource` and always
receives the Class Header as `${HEADER_INCLUDE}`; the Class Header is rendered
with `cppUtils.templates.classHeader`.

### Extension Pair

The header and source extensions used together form the Extension Pair. It is
`.h` and `.cpp` by default and follows
`cppUtils.defaultHeaderExtension` / `cppUtils.defaultSourceExtension`. The pair
only decides extensions: both files share the File Base Name derived from the
Class Name, and an Associated Header always takes the source's File Base Name.

## Worked Example: `xx::ClassA`

With the default settings (header `.h`, source `.cpp`, `PascalCase`), running
**New C++ Class** and typing `xx::ClassA` writes two files into the Target
Folder.

`ClassA.h`:

```cpp
#pragma once

namespace xx {

class ClassA {
};
} // namespace xx
```

`ClassA.cpp`:

```cpp
#include "ClassA.h"
```

The Class Name is `ClassA`, the Namespace is `xx`, and the shared File Base Name
is `ClassA`. The header has no trailing newline; the source ends with one
because `#include "ClassA.h"` is emitted with a newline. Under the `lowercase`
Naming Style the files would be `classa.h` and `classa.cpp`, while the generated
class and namespace would still read `class ClassA` inside `namespace xx`.

## Settings

| Setting | Type | Default | Meaning |
| --- | --- | --- | --- |
| `cppUtils.defaultHeaderExtension` | `.h` \| `.hpp` \| `.hxx` | `.h` | Extension appended when a header file is created without one, and the header part of the Extension Pair. |
| `cppUtils.defaultSourceExtension` | `.cpp` \| `.cc` \| `.cxx` \| `.c` | `.cpp` | Extension appended when a source file is created without one, and the source part of the Extension Pair. |
| `cppUtils.classFileNameStyle` | `PascalCase` \| `lowercase` | `PascalCase` | How the Class Name becomes the File Base Name. `PascalCase` uses the Class Name as typed; `lowercase` lowercases letters and keeps separators. |
| `cppUtils.author` | string | `""` (empty) | Value substituted for `${AUTHOR}` in File Templates. |
| `cppUtils.templates.classHeader` | multiline string | See [File Templates](#file-templates) | File Template for a Class Header. |
| `cppUtils.templates.classSource` | multiline string | See [File Templates](#file-templates) | File Template for a Class Source. |
| `cppUtils.templates.header` | multiline string | See [File Templates](#file-templates) | File Template for a Plain Header File. |
| `cppUtils.templates.source` | multiline string | See [File Templates](#file-templates) | File Template for a Plain Source File. |

File Templates live in settings, so they can be overridden per workspace and
sync through Settings Sync. Generated files are written as UTF-8 without a BOM.
Line endings follow VS Code's `files.eol`: `\r\n` when that setting is `\r\n`,
and `\n` otherwise. Rendered content is written verbatim and is not re-indented.

## File Templates

These are the four default File Template values, verbatim:

`cppUtils.templates.classHeader`:

```text
#pragma once

${NAMESPACE_OPEN}class ${CLASS_NAME} {
};${NAMESPACE_CLOSE}
```

`cppUtils.templates.classSource`:

```text
${HEADER_INCLUDE}
```

`cppUtils.templates.header`:

```text
#pragma once
```

`cppUtils.templates.source`:

```text
${HEADER_INCLUDE}
```

## Template Placeholders

A Template Placeholder is a `${NAME}` token inside a File Template. Rendering is
a single pass; tokens are case-sensitive. Known tokens are substituted and
unknown `${...}` tokens are left literal, so a typo remains visible in the
generated file instead of silently disappearing.

| Placeholder | Meaning | Example |
| --- | --- | --- |
| `${CLASS_NAME}` | The Class Name exactly as typed. Empty in a Plain Source File or Plain Header File. | `ClassA` |
| `${NAMESPACE}` | The Namespace levels joined with `::`. Empty when there is no Namespace. | `a::b` |
| `${NAMESPACE_OPEN}` | One `namespace x {` line per Namespace level, followed by a blank line. Empty when there is no Namespace. | `namespace a {\nnamespace b {\n\n` |
| `${NAMESPACE_CLOSE}` | The reversed closing comments, preceded by a newline. Empty when there is no Namespace. | `\n} // namespace b\n} // namespace a` |
| `${FILE_NAME}` | The full name of the file being rendered, including its extension. | `ClassA.h` |
| `${FILE_BASE_NAME}` | `${FILE_NAME}` without its extension. | `ClassA` |
| `${HEADER_INCLUDE}` | `#include "Name.h"` followed by a newline when a header is part of the operation, and an empty string otherwise. | `#include "ClassA.h"\n` |
| `${HEADER_GUARD}` | The File Name uppercased, with every non-alphanumeric character replaced by `_`. | `CLASSA_H` for `ClassA.h`; `MY_WIDGET_HPP` for `My-Widget.hpp` |
| `${YEAR}` | The four-digit year. | `2026` |
| `${DATE}` | The local date as `YYYY-MM-DD`. | `2026-11-03` |
| `${AUTHOR}` | The `cppUtils.author` setting. Empty when unset. | `Ada` |
| `${PROJECT_NAME}` | The name of the workspace folder containing the Target Folder. Empty outside a workspace. | `cpp-utils` |

`${CLASS_NAME}`, `${NAMESPACE}`, `${NAMESPACE_OPEN}`, and `${NAMESPACE_CLOSE}`
are empty outside New C++ Class. `${HEADER_INCLUDE}` is non-empty in the Class
Source and in a Plain Source File when an Associated Header is written; it is
empty in a Plain Header File and in a Class Header.

## Duplicate, Cancellation, and Open Behaviour

- **Duplicates:** every planned file is checked before anything is written. If
  any target already exists, the command shows an error naming the conflicting
  file (or both class files) and writes nothing. There is no overwrite or merge
  path.
- **Cancellation:** cancelling the name prompt, the **Add an associated
  header?** prompt, or the folder QuickPick / Browse dialog stops the command
  with no writes and no error message.
- **Opening:** after a successful write the primary file opens focused with
  preview disabled: the Class Source for New C++ Class, the Plain Source File
  for New C/C++ Source File (or the Plain Header File when a typed header
  extension routed to the header-only path), and the created file for New
  Header.

## Limitations

The following are intentionally out of scope:

- Modifying `CMakeLists.txt` or selecting a build-system target.
- A header-only class variant; New C++ Class always creates a pair.
- Batch creation over multiple selected folders.
- UI translation; the interface is English only.
- Mapping Namespace levels onto subdirectories.
- Overwriting or merging with existing files.
- Following `editor.insertSpaces` or `tabSize` for generated indentation.
- Snippet-style `${1:placeholder}` expansion inside templates.

The Template Placeholder vocabulary is specific to this extension and is not
compatible with CLion file templates.

## Requirements

VS Code 1.144.0 or newer. There are no other runtime dependencies.

## Building from Source

```sh
npm install
npx tsc -p ./
npx --yes @vscode/vsce package
```

This produces `cpp-utils-0.0.1.vsix`, which can be installed with **Extensions:
Install from VSIX...**.

The manifest currently carries placeholder `publisher` and `repository`
values; replace them before publishing. The repository's
`docs/manual-verification.md` holds the manual release checklist (it is not
included in the package).
