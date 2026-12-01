---
'clarusjs': minor
---

`props()`, `model()` and `events()`: a component's API declared in its `<script lang="ts">`, one factory per concern:
- `const props = props<Props>(() => ({ age: 0 }))` makes one input per member of `Props`, with its type and JSDoc. Defaults come from a callback, and only optional members take one. Props are read as `props.name`, which stays reactive.
- `let open = model<boolean>(() => false)` makes a two-way input named like the variable.
- `const emit = events<{ pick: string }>()` makes one event per member.

They make the same declarations as `@input`, `@model` and `@event`, which keep working. The type must be written inline or declared in the script; mistakes are located errors.

Context:
- **Typed keys:** from `contextKey<T>('name')` (in `clarusjs/runtime`), they give the providing and the reading components one name and one type, with `provide(themeKey, value)` and `context(themeKey, () => fallback)`.
- **Islands can read context, through a public key only:** `contextKey<T>('theme', { public: true })`. An island's context is written into the page, so the key says it may be. Reading by name in an island is a build error. A key that isn't public is a type error in `clarusjs check`, and the island refuses to render. Components without a script read any context, as before.
- **The value is a snapshot at render,** sent with the island's props.

A script that only declares (types, `props()`, `context()` and imports) leaves a component static: like one written with `@input`, it ships no JavaScript. `model()`, `events()` or any other code make it an island.

A `<script server>` can call `provide()`, so a session or any other server-only value is provided where it stays: the component remains static and the value never reaches the browser's code. A script with only imports is still an island when its template has event or two-way bindings, `[use]`, `[engine]` or a transition, and comments don't count as code.
