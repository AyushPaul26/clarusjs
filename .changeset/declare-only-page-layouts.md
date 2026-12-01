---
'clarusjs': patch
---

A page whose `<script>` only declares (imports, types, `props()`) is static, as any component is: in a client route its layouts no longer refuse it as an island.
