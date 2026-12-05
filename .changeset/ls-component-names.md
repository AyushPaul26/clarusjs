---
'@clarusjs/language-server': patch
---

The editor's template diagnostics know the components used by name without an `@import`: the app's own in `src/components/` and `src/layouts/`, and libraries' from `.clarusjs/components.json`. Without them, `<ui-field [(value)]="…">` was checked as an HTML element and showed "[(value)] on <ui-field>: an element binds two ways only with [(value)] (input, select, textarea) or [(checked)]", an error `clarusjs check` and the build don't give.
