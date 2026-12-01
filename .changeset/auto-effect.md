---
'clarusjs': minor
---

`effect()` in a component's `<script>` needs no import, like `state()`, `derived()` and `shared()`: the compiler imports the runtime's on both sides (it still runs once on the server, as documented), and `clarusjs check` knows it. An explicit import, or a function of the script's own named `effect`, still wins.
