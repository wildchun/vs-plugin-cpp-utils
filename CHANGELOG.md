# Changelog

All notable changes to the C++ Utils extension are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.0.1] - 2026-11-03

### Added

- **New C/C++ Source File** command: appends the configured source extension to
  an extensionless name, routes a typed header extension to a Plain Header File
  without prompting, and otherwise offers an Associated Header.
- **New Header** command: appends the configured header extension, keeps
  `.h`/`.hpp`/`.hxx`, and rejects a source extension with a pointer to the
  source-file command.
- **New C++ Class** command: accepts a Qualified Class Name such as
  `xx::ClassA`, renders one Class Header and one Class Source with a shared File
  Base Name, and opens the Class Source.
- A **C++ Utils** Explorer submenu on folders, plus all three commands in the
  Command Palette. Palette invocations pick a Target Folder through a QuickPick
  of workspace folders or a **Browse...** folder dialog.
- Settings `cppUtils.defaultHeaderExtension`, `cppUtils.defaultSourceExtension`,
  `cppUtils.classFileNameStyle`, `cppUtils.author`, and the four
  `cppUtils.templates.*` File Templates.
- Template Placeholders for class, namespace, and file names, header includes
  and guards, and file banners (`${YEAR}`, `${DATE}`, `${AUTHOR}`,
  `${PROJECT_NAME}`).
- Duplicate-target detection that aborts with an error before writing anything,
  and cancellation at any prompt that leaves the filesystem untouched.
- UTF-8 output without a BOM and line endings that follow `files.eol`.
- Packaged `.vsix` documentation: README, changelog, and a runtime-only ignore
  list. The manifest carries placeholder `publisher` and `repository` values
  that must be replaced before publishing.
