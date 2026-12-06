---
'clarusjs': minor
---

`navigate()` and `setSearch()` take `focus` (#802). After a navigation, focus moves to the page's heading and the title is announced, unless `focus: false`, which is now the default with `scroll: false`: `setSearch()` from a search field keeps the field focused while the results change, and the title isn't announced on each keystroke. When the swap replaced the focused field, its counterpart in the new page (same `id`, else same tag and `name`) gets focus back, caret included.
