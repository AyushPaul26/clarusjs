---
'clarusjs': minor
---

`<script lang="ts">`: TypeScript in a component's script (and in `<script server>`). Annotations, interfaces and type aliases, generics, `as`/`satisfies` and type-only imports all work. The build turns the types into spaces, so every error keeps its place. `clarusjs check` and editors read the script as written, so hovers, completion and type errors behave as in a `.ts` file. Interfaces and type aliases at the top of the script can be used by `@input`.

TypeScript that needs generated code isn't supported, and is an error at its place: `enum`, `namespace`, constructor parameter properties, class modifiers and decorators.

New dependency: `@sveltejs/acorn-typescript`, the acorn plugin Svelte parses TypeScript scripts with. It's used by the compiler only and never reaches a browser bundle.
