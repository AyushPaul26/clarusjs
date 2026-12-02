---
'@clarusjs/content': patch
'@clarusjs/theme-docs': patch
---

Mermaid diagrams draw reliably: a diagram's island comes before its source, so it draws as the diagram's top scrolls into view (it used to wait until the whole source had scrolled past, so a tall diagram, or one already half on screen, showed its code). In dev, `themeDocs()` pre-bundles `mermaid` when the site has it, and the diagram retries its import once, so a first diagram no longer shows its source after Vite re-optimizes. Dark-mode edge labels meet WCAG AA contrast.
