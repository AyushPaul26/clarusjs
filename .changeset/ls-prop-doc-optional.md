---
'@clarusjs/language-server': patch
---

Hover on a component's prop shows its doc comment (`/** … */` before it), and a prop declared optional without a default (`props<{ note?: string }>()`) shows as optional.
