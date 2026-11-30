---
'clarusjs': minor
---

Types and docs in your editor and in `clarusjs check`:
- **Documented inputs:** a `/** … */` on the line before `@input`, `@model`, `@context`, `@type` or `@interface` documents it. Hovers and completion show it, in the component and wherever it's used. It no longer reaches the page as text.
- **JSDoc types in scripts:** `@param`, `@returns`, `@type`, `@typedef` (with `@property`) and `@import` now type what they annotate. Before, a script's function parameters were all `any`, and so was everything that used them.
