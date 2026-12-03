---
'@clarusjs/content': minor
---

Highlighted code is a third smaller. Text in the block's own colour has no span of its own (the `<pre>` sets the same `--shiki-light`/`--shiki-dark`, and they inherit), and neighbouring tokens of one colour share a span. On a site of lessons with their projects' code, pages went from 4.5 to 2.9 MB, and they build faster.

`@clarusjs/theme-docs` needs no change. If your own CSS colours code with `.shiki span { color: var(--shiki-light) }`, it already works: `.line` is a span too, and the text inherits its colour. A rule that colours only token spans (`.shiki .line span`) should colour the lines as well: `.shiki .line, .shiki .line span { color: var(--shiki-light) }`.
