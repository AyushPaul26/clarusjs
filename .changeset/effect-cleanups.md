---
'clarusjs': minor
---

`effect()`: a function the callback returns is its cleanup. It runs before the next run and when the effect stops (an island leaving the page too), untracked. The type allowed returning one since the automatic `effect` declaration; the runtime ignored it until now.
