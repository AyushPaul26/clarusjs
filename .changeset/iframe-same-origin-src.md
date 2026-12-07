---
'clarusjs': minor
---

An `<iframe>` or `<frame>` may show a page of your own site whose path depends on data (#800): `src="/stores/{{ slug }}?preview={{ mode }}"`, a path written in the template with values after it. Each value is URL-encoded, and the path has a plain path character written after its first `/`, so a value can't point the frame at another site or a scheme. `[src]` and a src that doesn't start with a written `/path` stay build errors, and the error now names this form.
