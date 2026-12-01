---
'@clarusjs/ui-primitives': minor
---

Drag and drop (`@clarusjs/ui-primitives/drag-drop.js`, outside the index; 1.5 KB gzip): items (`data-drag`) between zones (`data-drop`) with the pointer, touch and the keyboard (Space to pick up, arrows to move, Space to drop, Escape to cancel), each step announced; `onDrop` says where an item went and the app's state moves it. Pointer Events, not HTML drag and drop.
