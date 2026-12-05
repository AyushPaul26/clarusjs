---
'@clarusjs/ui-primitives': patch
---

`<ui-toast-region>` no longer logs "the success template needs one root element; using the default" for every toast in the default design. An unfilled slot leaves only its markers in the template, which now count as empty. Its doc comment, and `toast.ts`'s, name the tag as it resolves from `components.libraries`: `<ui-toast-region />`, not `<toast-region />`.
