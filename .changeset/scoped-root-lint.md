---
'clarusjs': minor
---

A lint rule, `scoped-root`: in `<style scoped>`, a rule for a class only the component's top-level element has (`.card {}` with `card` on the root) matches nothing, because scoped styles are native `@scope` and `.card` there matches only elements inside the root. It says to write `:scope.card`, and `--fix` (and the editor's quick fix) does.
