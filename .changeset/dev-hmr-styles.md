---
'clarusjs': patch
---

Dev: style edits always reach the open page. With fragment navigation on, a dev reload (Vite's) became a fragment swap that re-added a page's stylesheet beside Vite's hot-updated copy (`?t=…`), and the stale copy won from the next edit on; a stateless component a stylesheet depends on (Tailwind scanning it) only updated the CSS, not the markup; an app with no `<style>` at startup never linked the stylesheet until a restart. Style edits also recompile only the component that changed.
