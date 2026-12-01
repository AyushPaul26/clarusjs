---
'@clarusjs/prettier-plugin': patch
'@clarusjs/eslint-plugin': patch
---

`props()`, `model()`, `events()` and `context()` in a `<script lang="ts">`:
- **Prettier** leaves them in the script. It used to move pieces of them to the top as if they were `@input` lines.
- **ESLint** knows `props`, the model, `emit` and context names (no `no-undef`). A prop read as `props.name` counts as used.
