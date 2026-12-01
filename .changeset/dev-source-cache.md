---
'clarusjs': patch
---

Dev server: a big Markdown site's first request no longer times out. Each page source file is converted once (again only when it or a file it includes changes), instead of four times per request, and the stylesheet compiles only files with a `<style>`. On a 137-page site the first request went from a 60 s timeout to about 10 s.
