# File templates live in settings, not template files

Users coming from CLion expect configurable file templates. We chose four VS Code settings (`cppUtils.templates.classHeader`, `classSource`, `header`, `source`) holding `${PLACEHOLDER}`-substituted strings, instead of external `.tpl` files or a template directory. Settings get Settings Sync, per-workspace overrides and the Settings UI for free, while external files would need their own discovery, reload and path-resolution rules. Consequences: a user cannot ship a whole template pack as files, and the setting keys become public API.
