---
'clarusjs': patch
---

Large Markdown sites build faster again. Each page is converted once per `vite build`, though Vite loads the config again for each environment (a new plugin and a new page source each time): one site converted every page three times. A page without a `<script>` is no longer compiled just to learn whether it's an island; its parse says so (only a `@model` input makes one).
