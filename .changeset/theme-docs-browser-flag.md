---
'@clarusjs/theme-docs': patch
---

The theme's components declare their API in `<script lang="ts">` (`props()`, `model()`, `events()`), and their browser-only work runs under `if (browser)` from `clarusjs/runtime` instead of `typeof document` checks.
