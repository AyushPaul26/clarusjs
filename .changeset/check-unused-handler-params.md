---
'clarusjs': patch
---

`clarusjs check` and the TypeScript content mapper no longer report `TS6133: '$event' is declared but its value is never read` (or `$values`, `$info`) on every event handler that doesn't read them, when the project's tsconfig sets `noUnusedParameters`, as Vite's TypeScript templates do.
