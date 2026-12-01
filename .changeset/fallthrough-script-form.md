---
'clarusjs': patch
---

A component whose root is an `@if` / `@else` with one element per branch passes the attributes its parent writes on it to the shown branch's element also when it declares its inputs with `props()`. A script that only declares (imports, types, `props()`) isn't an island, but any script used to turn this off.
