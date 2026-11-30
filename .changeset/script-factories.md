---
'clarusjs': minor
---

`props()`, `model()` and `events()`: a component's API declared in its `<script lang="ts">`, one factory per concern:
- `const props = props<Props>(() => ({ age: 0 }))` makes one input per member of `Props`, with its type and JSDoc. Defaults come from a callback, and only optional members take one. Props are read as `props.name`, which stays reactive.
- `let open = model<boolean>(() => false)` makes a two-way input named like the variable.
- `const emit = events<{ pick: string }>()` makes one event per member.

They make the same declarations as `@input`, `@model` and `@event`, which keep working. The type must be written inline or declared in the script; mistakes are located errors.
