---
'clarusjs': patch
---

In `clarusjs check` and the editor, `$event` in an event handler is typed as the event itself, `PointerEvent & { target: any; currentTarget: HTMLButtonElement }` for a button's click, so hovers and type errors name it instead of an internal `__cl_Event<…>` type.
