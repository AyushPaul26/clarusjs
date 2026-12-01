---
'@clarusjs/theme-docs': minor
---

Versioned docs: each released line's docs kept at `/v<version>/`, built from its release tag. `themeDocs({ versions })` and the theme config's `versions` add a version menu to the sidebar; the `clarusjs-docs-versions` command archives releases (`snapshot`) and adds them to the built site (`fetch`), with each version's 404 page and redirects for retired ones (`_redirects`, or Vercel's config). See https://clarusjs.com/guide/versioned-docs.
