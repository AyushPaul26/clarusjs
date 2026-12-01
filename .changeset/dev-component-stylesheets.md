---
'clarusjs': minor
---

Dev: each component's `<style>` is its own stylesheet (`note.tscl.css`), served by Vite and linked by the pages that use it, in place of one stylesheet for every component. Editing a component's styles updates just that stylesheet: no reload, and an island keeps its state. Builds are unchanged (one bundled stylesheet).
