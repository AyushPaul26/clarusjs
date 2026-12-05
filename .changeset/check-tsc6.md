---
'clarusjs': patch
---

`clarusjs check` works with a TypeScript package whose compiler command isn't named `tsc`, such as TypeScript 6 installed as `typescript: npm:@typescript/typescript6` (its command is `tsc6`). It crashed with `TypeError: The "paths[1]" argument must be of type string`; a package with no compiler command at all now gets an error saying so.
