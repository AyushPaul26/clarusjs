---
'@clarusjs/prettier-plugin': patch
'@clarusjs/eslint-plugin': patch
---

`props()`, `model()`, `events()` and `context()` in a `<script lang="ts">`:
- **Prettier** leaves them in the script. It used to move pieces of them to the top as if they were `@input` lines.
- **ESLint** knows `props`, the model, `emit` and context names (no `no-undef`). A prop read as `props.name` counts as used.
- **Prettier** keeps a directive's `/** … */` doc with it when it moves directives to the top.
- **ESLint:** an import used only by `context(key)` or a factory's defaults counts as used. `let x = state<T>(…)` assigned in the template isn't reported by `prefer-const`.
