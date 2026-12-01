---
'@clarusjs/ui-primitives': minor
---

Right to left (#689), by the nearest `dir` attribute: ← and → swap in date and time fields, the menubar's open menus, drag and drop and the virtual grid (which also scrolls leftward); `position()` lines `align: 'start'` up with the anchor's right edge; `<popover>` and `<menu-list>` use `position-area: … span-x-end`/`span-x-start`, which follow the writing direction. The virtual grid gets its own size budget, 1.25 KB.
