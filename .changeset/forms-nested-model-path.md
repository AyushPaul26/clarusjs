---
'clarusjs': patch
---

Forms: a field inside a component that wraps another field component (its `@model` passed on with `[(value)]`) takes the outer binding's path. It came out as `@value`, so every such field shared one path: errors, messages and focus went to the wrong field.
