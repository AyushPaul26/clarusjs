---
'clarusjs': minor
---

`links.ignore` in the Vite plugin's options: path prefixes another build serves on the same site (archived docs versions under `/v1/`), left out of the build's link check. Other plugins add theirs with `api.clarusLinksIgnore()`, as the docs theme does for its archived versions.
