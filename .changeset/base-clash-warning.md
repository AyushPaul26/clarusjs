---
'clarusjs': patch
---

The warning about paths that start with the base itself also covers public files (`public/docs/logo.png` under base `/docs/`) and routes whose first segment is a parameter (`/[lang]/…` under `/en/`), names a redirect as a redirect, and shows in `vite dev` too, not only in builds.
