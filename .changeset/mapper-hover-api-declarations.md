---
'clarusjs': patch
---

In the editor (TypeScript 7.1's content mapper), a component's API hovers where the script declares it: the variable of `const props = props<T>()`, each name of `const { label, size } = props<T>()`, `emit` in `const emit = events<T>()`, and each event in `events<{ change: T }>()` (with its doc). Only their uses hovered before (`props.title`, `{{ label }}`), and `props<T>`'s members.
