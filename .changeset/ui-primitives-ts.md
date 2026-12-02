---
'@clarusjs/ui-primitives': minor
---

Shipped as TypeScript source (#724): the behaviours and the parts' helper modules are `.ts`, with no generated `.d.ts` (every module has its types, including three that had none). The documented paths keep working: `@clarusjs/ui-primitives/drag-drop.js` resolves to `src/drag-drop.ts`. Vite compiles the package as it does its `.tscl` parts. **Breaking for one use:** importing it from a file Node loads without Vite, such as `vite.config.ts`, fails. Put `SIDEBAR_SCRIPT` in your head from `transformHead` in `src/head.ts` instead.
