---
'@clarusjs/content': minor
---

Markdown pages pass their frontmatter to the layout as one prop, `frontmatter` (spread, so `clarusjs check` accepts layouts that don't declare it), for layouts that read their own keys (theme-docs' `lessonLayout`). Layouts that don't declare it are unaffected.
