---
'clarusjs': patch
---

Fragment navigation and client routes leave reloads to the browser: `location.reload()` (and the dev server's reload after an edit) loads the page again, running its scripts, instead of swapping the content in. In dev, a changed store or `.ts` module now takes effect on the reload.
