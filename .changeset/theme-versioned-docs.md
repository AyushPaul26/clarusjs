---
'@clarusjs/theme-docs': minor
---

Versioned docs: each released line's docs kept at `/v<version>/`, built from its release tag. `themeDocs({ versions })` and the theme config's `versions` add a version menu to the sidebar; the `clarusjs-docs-versions` command archives releases (`snapshot`) and adds them to the built site (`fetch`), with each version's 404 page and redirects for retired ones (`_redirects`, or Vercel's config). `versions.json` decides which versions exist and how many stay online: `lines` (by major, minor, or auto), `minors` (a major's recent minors as versions of their own), `keep` (at most N served); a menu cap (`menu`) with an "All versions" page (`version-list.tscl`), and `clarusjs-docs-versions list`. See https://clarusjs.com/docs-sites/versioned-docs.
