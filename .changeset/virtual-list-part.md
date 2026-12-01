---
'@clarusjs/ui-primitives': minor
---

Virtual list (`@clarusjs/ui-primitives/virtual-list.js`, outside the index): `virtualList(viewport, { count, onRange, size, overscan })` reports the rows in view and the space before and after them, for an `@for` to render; rows are measured as they render (any height), and ↑ ↓ PageUp PageDown Home End move focus through the whole list.
