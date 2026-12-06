---
'clarusjs': patch
---

An inline `type` in a data `@import { type User, schema } from '…'` is left out of the compiled module, as TypeScript leaves it out (#801). It was kept, and Vite failed to parse the page (500) while `clarusjs check` said "No errors.". An import of types only is left out entirely, as `@import type` is.
