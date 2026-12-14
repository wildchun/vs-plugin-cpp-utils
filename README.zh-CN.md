# C++ Utils

[English](README.md) | 简体中文

通过可配置的文件模板（File Templates）快速创建 C/C++ 源文件、头文件和类文件。

C++ Utils 为 VS Code 带来了类似 CLion 的文件创建体验。在资源管理器（Explorer）中右键点击文件夹，或在命令面板（Command Palette）中运行命令，扩展即可自动推导文件名、将文件写入你选择的文件夹，并打开待编辑的目标文件。已存在的文件绝不会被覆盖。

## 命令

以下三个命令会同时添加到资源管理器文件夹右键菜单的 **C++ Utils** 子菜单以及命令面板中。

| 命令 | 命令面板标题 | 创建内容 |
| --- | --- | --- |
| `cppUtils.newSourceFile` | `C++ Utils: New C/C++ Source File...` | 创建一个普通源文件（Plain Source File），并可选择同时创建关联头文件（Associated Header）。若直接输入头文件扩展名，则仅创建普通头文件（Plain Header File）。 |
| `cppUtils.newHeader` | `C++ Utils: New Header...` | 创建一个普通头文件（Plain Header File）。 |
| `cppUtils.newClass` | `C++ Utils: New C++ Class...` | 创建共用同一文件基名（File Base Name）的类头文件（Class Header）和类源文件（Class Source）。 |

**C++ Utils** 子菜单仅在资源管理器的文件夹上显示，不会出现在文件上，也不会遮挡或影响 VS Code 原生的 New File、New Folder 和 Paste 菜单项。

## 选择目标文件夹

生成的文件将写入**目标文件夹（Target Folder）**。

- **从资源管理器触发：** 右键点击文件夹，打开 **C++ Utils** 并选择命令。被右键点击的文件夹即为目标文件夹。即使同时选中了多个文件夹，也只会使用你右键点击的那一个，不会批量创建。
- **从命令面板触发：** 命令会先弹出一个快速选择框（QuickPick），列出当前工作区文件夹以及 **Browse...** 选项。选择 **Browse...** 会打开系统文件夹选择对话框，供你选择任意子目录或其他文件夹。取消 QuickPick 或文件夹对话框会直接中止命令。

在多根工作区（multi-root workspace）中，QuickPick 会列出所有根目录，方便你明确指定目标文件夹。在未打开工作区时，QuickPick 仅包含 **Browse...**。扩展设置会针对目标文件夹进行解析，因此某个工作区文件夹的专属设置会应用到在该文件夹中创建的文件上。

## 命名与扩展名路由

文件扩展名匹配不区分大小写。已知的头文件扩展名为 `.h`、`.hpp` 和 `.hxx`；已知的源文件扩展名为 `.cpp`、`.cc`、`.cxx` 和 `.c`。

普通文件名仅校验文件系统合法性：不能为空，且不能包含 `/` 或 `\`。在 Windows 上，`<`、`>`、`:`、`"`、`|`、`?`、`*`、控制字符、末尾的句点或空格，以及保留设备名（如 `CON`、`NUL`、`COM1`，无论是否带扩展名）均会被拒绝。仅包含扩展名的输入（例如 `.h`）也会被拒绝，并提示在扩展名前输入文件名。

### New C/C++ Source File

| 输入内容 | 实际行为 |
| --- | --- |
| `Widget` | 自动追加 `cppUtils.defaultSourceExtension`（默认 `.cpp`），并询问 **Add an associated header?** |
| `Widget.cpp`、`Widget.cc`、`Widget.cxx`、`Widget.c` 或其他非头文件扩展名（如 `Widget.txt`） | 保留输入的完整文件名，并询问 **Add an associated header?** |
| `Widget.hpp`、`Widget.h`、`Widget.hxx` | 仅创建普通头文件，不再弹出额外询问。 |

**Add an associated header?** 选择框默认选中 **Yes**。选择 **Yes** 会在源文件同级目录下创建关联头文件，其文件基名与源文件相同，扩展名由 `cppUtils.defaultHeaderExtension` 决定。源文件使用 `cppUtils.templates.source` 模板渲染，头文件使用 `cppUtils.templates.header` 模板渲染；源文件模板中的 `${HEADER_INCLUDE}` 会展开为对应关联头文件的 `#include` 语句。选择 **No** 则仅写入源文件。

### New Header

当输入不含扩展名时，`New Header` 会追加 `cppUtils.defaultHeaderExtension`；当输入 `.h`、`.hpp`、`.hxx`（或其他非源文件扩展名，如 `.hh`）时会保留原扩展名。如果输入了已知的源文件扩展名，命令会报错并提示改用 **New C/C++ Source File**，而不会静默重命名文件。该命令永远不会询问是否创建源文件。

### New C++ Class

`New C++ Class` 始终成对创建文件：一个类头文件和一个共用相同文件基名的类源文件，扩展名分别使用 `cppUtils.defaultHeaderExtension` 和 `cppUtils.defaultSourceExtension`。不支持仅创建头文件（header-only）的模式。文件会直接写入目标文件夹中，命名空间层级不会转换为子目录。

输入内容应为**限定类名（Qualified Class Name）**，例如 `xx::ClassA`。按 `::` 分割后，最后一段为类名（Class Name），前面的每一段均为一级命名空间（Namespace）。各段前后的空白字符会被自动去除，且每段都必须是合法的 C++ 标识符（以字母或下划线开头，后续可包含字母、数字或下划线）。输入框会实时校验并拒绝非法输入；类名和命名空间的大小写不会被自动改写。

文件基名根据类名和 `cppUtils.classFileNameStyle` 设置推导：

- `PascalCase`（默认）：原样使用输入的类名（如 `ClassA`）。
- `lowercase`：将字母全部转为小写，并保留原有分隔符（如 `ClassA` → `classa`，`My_Class` → `my_class`）。

类源文件使用 `cppUtils.templates.classSource` 渲染，且 `${HEADER_INCLUDE}` 始终对应生成的类头文件；类头文件使用 `cppUtils.templates.classHeader` 渲染。

### 扩展名配对

协同使用的头文件与源文件扩展名共同构成**扩展名配对（Extension Pair）**。默认为 `.h` 和 `.cpp`，随 `cppUtils.defaultHeaderExtension` 与 `cppUtils.defaultSourceExtension` 变化。扩展名配对仅决定文件扩展名：类头文件与类源文件共用由类名推导出的文件基名，而关联头文件始终采用源文件的基名。

## 完整示例：`xx::ClassA`

在默认设置下（头文件 `.h`、源文件 `.cpp`、`PascalCase`），运行 **New C++ Class** 并输入 `xx::ClassA`，会在目标文件夹中生成以下两个文件：

`ClassA.h`：

```cpp
#pragma once

namespace xx {

class ClassA {
};
} // namespace xx
```

`ClassA.cpp`：

```cpp
#include "ClassA.h"
```

此处类名为 `ClassA`，命名空间为 `xx`，共用的文件基名为 `ClassA`。头文件末尾没有多余空行；源文件末尾有一个换行符，因为 `#include "ClassA.h"` 在输出时自带换行。若将命名风格设为 `lowercase`，生成的文件名将为 `classa.h` 和 `classa.cpp`，而文件中的类定义和命名空间依然保持为 `namespace xx` 内的 `class ClassA`。

## 设置

| 设置项 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `cppUtils.defaultHeaderExtension` | `.h` \| `.hpp` \| `.hxx` | `.h` | 创建未指定扩展名的头文件时自动追加的扩展名，同时作为扩展名配对中的头文件扩展名。 |
| `cppUtils.defaultSourceExtension` | `.cpp` \| `.cc` \| `.cxx` \| `.c` | `.cpp` | 创建未指定扩展名的源文件时自动追加的扩展名，同时作为扩展名配对中的源文件扩展名。 |
| `cppUtils.classFileNameStyle` | `PascalCase` \| `lowercase` | `PascalCase` | 类名转换为文件基名的方式。`PascalCase` 原样保留类名；`lowercase` 将字母转为小写并保留原有分隔符。 |
| `cppUtils.author` | string | `""`（空字符串） | 文件模板中 `${AUTHOR}` 占位符的替换值。 |
| `cppUtils.templates.classHeader` | multiline string | 见[文件模板](#文件模板) | 类头文件的文件模板。 |
| `cppUtils.templates.classSource` | multiline string | 见[文件模板](#文件模板) | 类源文件的文件模板。 |
| `cppUtils.templates.header` | multiline string | 见[文件模板](#文件模板) | 普通头文件的文件模板。 |
| `cppUtils.templates.source` | multiline string | 见[文件模板](#文件模板) | 普通源文件的文件模板。 |

文件模板保存在 VS Code 设置中，因此支持按工作区覆盖，也可通过 Settings Sync 进行同步。生成的文件以无 BOM 的 UTF-8 编码写入。换行符遵循 VS Code 的 `files.eol` 设置：当该设置为 `\r\n` 时使用 `\r\n`，否则使用 `\n`。模板渲染结果会原样写入，不会进行额外的重新缩进。

## 文件模板

以下是四个默认文件模板的原始内容：

`cppUtils.templates.classHeader`：

```text
#pragma once

${NAMESPACE_OPEN}class ${CLASS_NAME} {
};${NAMESPACE_CLOSE}
```

`cppUtils.templates.classSource`：

```text
${HEADER_INCLUDE}
```

`cppUtils.templates.header`：

```text
#pragma once
```

`cppUtils.templates.source`：

```text
${HEADER_INCLUDE}
```

## 模板占位符

模板占位符（Template Placeholder）是文件模板中形如 `${NAME}` 的标记。渲染采用单遍扫描且区分大小写。已知占位符会被替换为对应值，未知的 `${...}` 标记则会原样保留，这样即使拼写错误也会直接显示在生成的文件中，而不会静默消失。

| 占位符 | 含义 | 示例 |
| --- | --- | --- |
| `${CLASS_NAME}` | 原样保留的类名。在普通源文件或普通头文件中为空。 | `ClassA` |
| `${NAMESPACE}` | 使用 `::` 连接的命名空间层级。无命名空间时为空。 | `a::b` |
| `${NAMESPACE_OPEN}` | 每级命名空间一行 `namespace x {`，末尾附带一个空行。无命名空间时为空。 | `namespace a {\nnamespace b {\n\n` |
| `${NAMESPACE_CLOSE}` | 逆序闭合注释，前置一个换行符。无命名空间时为空。 | `\n} // namespace b\n} // namespace a` |
| `${FILE_NAME}` | 当前正在渲染的完整文件名（包含扩展名）。 | `ClassA.h` |
| `${FILE_BASE_NAME}` | 去除扩展名后的 `${FILE_NAME}`。 | `ClassA` |
| `${HEADER_INCLUDE}` | 当本次操作包含头文件时为 `#include "Name.h"` 加一个换行符，否则为空字符串。 | `#include "ClassA.h"\n` |
| `${HEADER_GUARD}` | 转为大写的完整文件名，所有非字母数字字符替换为 `_`。 | `ClassA.h` → `CLASSA_H`；`My-Widget.hpp` → `MY_WIDGET_HPP` |
| `${YEAR}` | 四位数字年份。 | `2026` |
| `${DATE}` | `YYYY-MM-DD` 格式的本地日期。 | `2026-11-03` |
| `${AUTHOR}` | `cppUtils.author` 设置值。未设置时为空。 | `Ada` |
| `${PROJECT_NAME}` | 包含目标文件夹的工作区文件夹名称。未打开工作区时为空。 | `cpp-utils` |

`${CLASS_NAME}`、`${NAMESPACE}`、`${NAMESPACE_OPEN}` 和 `${NAMESPACE_CLOSE}` 在 `New C++ Class` 之外的场景均为空。`${HEADER_INCLUDE}` 仅在类源文件以及同时生成关联头文件的普通源文件中非空；在普通头文件和类头文件中为空。

## 重名、取消与打开行为

- **重名处理：** 在写入任何文件之前，扩展会先检查所有计划生成的文件。只要有任何目标文件已存在，命令就会弹出错误提示并指明冲突的文件（或同时指明冲突的两个类文件），且不会写入任何内容。不支持覆盖或合并现有文件。
- **取消操作：** 在名称输入框、**Add an associated header?** 选择框，或文件夹 QuickPick / 浏览对话框中取消操作，命令会立即中止，不写入任何文件，也不显示错误提示。
- **自动打开：** 写入成功后，扩展会以聚焦状态（且禁用预览模式）打开主文件：`New C++ Class` 打开类源文件；`New C/C++ Source File` 打开普通源文件（若因输入头文件扩展名而走纯头文件分支，则打开普通头文件）；`New Header` 打开新创建的头文件。

## 已知限制

以下功能明确不在本扩展的支持范围内：

- 修改 `CMakeLists.txt` 或选择构建系统目标（target）。
- 仅头文件的类（header-only class）模式；`New C++ Class` 始终成对创建文件。
- 对多选的多个文件夹进行批量创建。
- 界面本地化翻译；扩展界面目前仅支持英文。
- 将命名空间层级映射为子目录。
- 覆盖或合并已存在的文件。
- 根据 `editor.insertSpaces` 或 `tabSize` 自动调整生成代码的缩进。
- 在模板内展开类似代码片段（Snippet）的 `${1:placeholder}` 语法。

模板占位符体系为本扩展专用，不兼容 CLion 的文件模板语法。

## 运行要求

VS Code 1.144.0 或更高版本。无其他运行时依赖。

## 从源码构建

```sh
npm install
npx tsc -p ./
npx --yes @vscode/vsce package
```

执行后会生成 `cpp-utils-0.0.1.vsix`，可通过 VS Code 的 **Extensions: Install from VSIX...** 命令安装。

当前 `package.json` 中的 `publisher` 和 `repository` 为占位值，发布前请先替换。仓库中的 `docs/manual-verification.md` 包含手动发布检查清单（该文件不会被打包进 `.vsix`）。
