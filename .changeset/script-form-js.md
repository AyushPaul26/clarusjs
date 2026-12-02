---
'clarusjs': minor
---

The script form in JavaScript (#734): `props()`, `model()` and `events()` work in a plain `<script>`, typed with JSDoc. The type is the `@type` above the statement, written inline or naming a `@typedef` in the script: `{{ … }}`, or `{object}` with `@property` lines, whose descriptions become each prop's doc. Types from a `.ts` file work through `import()` types or a JSDoc `@import` tag. Destructured props need no type. `clarusjs check` types them for the component and its parents, and `clarusjs migrate` keeps a JavaScript component JavaScript, writing this form.
