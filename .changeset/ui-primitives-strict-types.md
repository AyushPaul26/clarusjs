---
'@clarusjs/ui-primitives': patch
---

Every part type-checks in a strict app with TypeScript 7.1's content mapper (`tsc --runExternalCode`, and the editor): 65 untyped parameters and variables in chip-input, combobox, menu, radio-group, select, sidebar-trigger, tabs, toast-region, toggle-group and tooltip-trigger (`Parameter 'type' implicitly has an 'any' type`) were errors in every app that used them.
