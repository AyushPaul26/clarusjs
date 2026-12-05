---
'clarusjs': patch
---

With `fragments: true`, a fragment request (`/vendor/index.frag.html`) reaches page code as the page: `load()`, component loaders and guards get a request whose URL is `/vendor` (the query, method, headers and cookies kept), and layouts and the page get `/vendor` as their path. A header marking the current link from `path` kept the mark only on full loads, and a guard's `redirect('/sign-in?next=' + url.pathname)` named the fragment.
