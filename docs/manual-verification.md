# Manual verification: cpp-utils 0.0.1

Date: 2026-11-03. Build under test: `cpp-utils-0.0.1.vsix` built from the
integration branch `feat/new-cpp-files` at `bb15734`, after the code review
fixes.

Every checklist line below is marked `Executed`, `Partial`, or
`Not executed`, with the evidence that supports the mark. A line is `Executed`
only when the agent ran it end to end against the packaged build.

## Packaging record

Command, run from the worktree:

```sh
cd E:/code/cpp-utils
npx --yes @vscode/vsce package
```

Result: exit status `0`.

```
DONE  Packaged: E:\code\cpp-utils\cpp-utils-0.0.1.vsix (15 files, 20.23 KB)
```

The file on disk is 20,716 bytes. `vscode:prepublish` ran `npm run compile`
(`tsc -p ./`) before packing.

Warnings, in full:

```
 WARNING  LICENSE, LICENSE.md, or LICENSE.txt not found
```

This is the only warning. It is non-blocking: the package contains no license
file and the repair is a maintainer decision (choose and add a license), so no
license text was invented here.

VSIX contents (15 files):

```
extension.vsixmanifest
[Content_Types].xml
extension/changelog.md
extension/package.json
extension/readme.md
extension/out/extension.js
extension/out/filePlan.js
extension/out/naming.js
extension/out/ports.js
extension/out/settings.js
extension/out/templates.js
extension/out/vscodeAdapter.js
extension/out/commands/newClass.js
extension/out/commands/newHeader.js
extension/out/commands/newSourceFile.js
```

No source, test, source-map, documentation, workspace, or repository files are
present. The packaged `out/` files are byte-identical to the worktree build
output (`diff -r --exclude=test --exclude='*.map' out <extracted>/extension/out`
exited 0), so the compiled files are current.

## Build checks (executed)

| Check | Command | Result |
| --- | --- | --- |
| Compile | `npx tsc -p ./` | exit 0 |
| Lint | `npx eslint src` | exit 0 |
| Handler tests | `npx mocha out/test/newClass.test.js out/test/newHeader.test.js out/test/newSourceFile.test.js out/test/naming.test.js out/test/manifest.test.js` | 65 passing |
| Extension-host suite | `npm test` | 66 passing (65 handler + 1 smoke) |
| Packaged manifest | Inspect `extension/package.json` in the VSIX | See below |

Packaged manifest values:

- `name` `cpp-utils`, `displayName` `C++ Utils`, `version` `0.0.1`.
- `description` "Create C/C++ source files, headers, and classes from
  configurable File Templates."
- `publisher` `your-publisher-id` (placeholder), `repository`
  `https://github.com/your-org/cpp-utils.git` (placeholder).
- `categories` `["Programming Languages", "Other"]`, `engines.vscode`
  `^1.144.0`, `main` `./out/extension.js`.
- Commands `cppUtils.newSourceFile`, `cppUtils.newHeader`, `cppUtils.newClass`.
- Submenu `cppUtils.new` labelled `C++ Utils`.
- `explorer/context` entry: `submenu: cppUtils.new`, `when:
  "explorerResourceIsFolder && resourceScheme == file"`, `group: navigation@10`.
- Submenu child order: source file, header, class.
- All eight `cppUtils.*` settings are present.

## Isolated install (executed)

VS Code 1.144.1 from the cached test installation
(`E:/code/cpp-utils/.vscode-test/vscode-win32-x64-archive-1.144.1/Code.exe`).

```sh
PROFILE=E:/code/cpp-utils/.release/verify-profile
mkdir -p "$PROFILE/extensions" "$PROFILE/user-data"
E:/code/cpp-utils/.vscode-test/vscode-win32-x64-archive-1.144.1/bin/code.cmd \
  --install-extension E:/code/cpp-utils/cpp-utils-0.0.1.vsix \
  --extensions-dir "$PROFILE/extensions" \
  --user-data-dir "$PROFILE/user-data" --force
E:/code/cpp-utils/.vscode-test/vscode-win32-x64-archive-1.144.1/bin/code.cmd \
  --list-extensions --show-versions \
  --extensions-dir "$PROFILE/extensions" \
  --user-data-dir "$PROFILE/user-data"
```

Output:

```
Installing extensions...
Extension 'cpp-utils-0.0.1.vsix' was successfully installed.
```

```
your-publisher-id.cpp-utils@0.0.1
```

The install was into a temporary extensions directory and a temporary user-data
directory; the machine's own profile was not touched.

## Extension-host assertion (executed)

`@vscode/test-electron` 3.1.0 `runTests` launched the isolated profile with
`--extensions-dir` and `--user-data-dir` pointing at the installed VSIX. The
harness lives at `.release/verify/run.js` and `.release/verify/extensionTests.js`
(gitignored). The test module asserted, inside the extension host:

- `vscode.extensions.getExtension('your-publisher-id.cpp-utils')` resolves, and
  its `extensionPath` is inside the isolated profile.
- After activation, `vscode.commands.getCommands(true)` contains
  `cppUtils.newSourceFile`, `cppUtils.newHeader`, and `cppUtils.newClass`.
- The packaged `contributes` metadata has submenu `cppUtils.new` labelled
  `C++ Utils`, the folder-only `when` clause above, and the three child
  commands in the documented order.

Result:

```
INSTALLED_PATH=E:\code\cpp-utils\.release\verify-profile\extensions\your-publisher-id.cpp-utils-0.0.1
REGISTERED=cppUtils.newSourceFile,cppUtils.newHeader,cppUtils.newClass
SMOKE_OK
RUN_TESTS_EXIT=0
```

## Why the interactive checklist was not automated

Driving the commands from the extension-host test module with scripted
`vscode.window` stubs was attempted and abandoned. VS Code gives each extension
its own `vscode` API object, so stubs installed by the test module do not
intercept the packaged extension's `showInputBox` / `showQuickPick` /
`showTextDocument` calls. A timed probe against the installed VSIX showed the
command waiting on the real native input box:

```
PROBE_START listing=[]
PROBE_AFTER_10S_IDLE listing=[]
PROBE_COMMAND outcome=pending elapsedMs=5005 listing=[]
PROBE_AFTER_COMMAND_10S listing=[]
```

That is why no checklist line below is marked `Executed` on the basis of a
GUI flow. The file-level behaviour behind these steps is covered by the 65
passing handler tests above, which run the same compiled `out/` files that are
in the VSIX.

## Checklist

| # | Checklist item | Status | Evidence |
| --- | --- | --- | --- |
| 1 | The `C++ Utils` submenu appears on folders and not on files | Partial | Packaged manifest and extension host confirm submenu `cppUtils.new` labelled `C++ Utils` on `explorer/context` with `when: explorerResourceIsFolder && resourceScheme == file`. The rendered Explorer context menu was NOT inspected; that requires a visible window. |
| 2 | All three commands work from folder right-click | Partial | The extension host confirmed all three command IDs are registered, and the packaged submenu lists them in Source File, Header, Class order. Right-clicking a folder and choosing each item was NOT executed (GUI). |
| 3 | The palette flow picks workspace folders and browses to a subfolder | Not executed | Requires the native QuickPick and folder dialog. Code path reviewed: QuickPick of workspace folders plus `Browse...`, then `showOpenDialog` with folder selection. The probe showed scripted UI cannot drive the packaged extension. |
| 4 | A multi-root workspace targets the right folder | Not executed | Requires the palette QuickPick in a multi-root window. Code review: `resolveTargetFolder` uses the first argument when it is a directory; otherwise the folder picker result; settings are read with the Target Folder as the configuration scope. |
| 5 | Multi-selection uses only the clicked folder | Not executed | Requires an Explorer multi-selection and right-click. Code review: the command callback reads only the first argument; the Explorer selection array is ignored, so no batch creation exists. |
| 6 | A duplicate file produces an error with no writes | Partial | Handler tests cover duplicate source/header/class targets and assert one error naming the file(s), zero writes, and no file opened. The real-window error toast was NOT observed (GUI). |
| 7 | The expected file opens focused | Partial | Handler tests assert the opened path: Class Source, Plain Source File, or the created header. The packaged adapter calls `showTextDocument(document, { preview: false })`, which is the focus-and-disable-preview API. Visible focus in a real window was NOT observed. |

## Steps for a human verifier

Use the packaged VSIX in a disposable profile as above, then:

1. Open a multi-root workspace with two folders. Right-click a folder: confirm a
   `C++ Utils` submenu with the three items; right-click a file: confirm the
   submenu is absent.
2. From a folder's submenu run New C/C++ Source File with `Widget`, answer Yes:
   confirm `Widget.cpp` and `Widget.h` appear in that folder and `Widget.cpp`
   is focused. Repeat for New Header (`Notes` → `Notes.h`) and New C++ Class
   (`xx::ClassA` → `ClassA.h`/`ClassA.cpp`, source focused).
3. Run New Header from the Command Palette: confirm the QuickPick lists both
   workspace roots and `Browse...`; pick one and confirm the file lands there.
   Repeat choosing `Browse...` and pick a subfolder.
4. In the multi-root window, pick the second root in the palette QuickPick and
   confirm nothing is written to the first.
5. Select several folders, right-click one, run a command, and confirm only the
   clicked folder receives files.
6. Run New C++ Class for `xx::ClassA` twice: confirm the second run shows an
   error naming `ClassA.h` and `ClassA.cpp`, and no timestamps or contents
   change.
7. Confirm the expected file is open, focused, and not in preview mode.

## Placeholders the maintainer must replace

- `publisher` in `package.json`: `your-publisher-id`.
- `repository.url` in `package.json`: `https://github.com/your-org/cpp-utils.git`.
- Optional: add a `LICENSE` file (and a `license` field) to clear the packaging
  warning recorded above.
