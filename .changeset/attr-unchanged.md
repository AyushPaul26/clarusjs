---
'clarusjs': patch
---

An island no longer writes an attribute again (one binding or a spread), at attach or on an update, when its value is unchanged. Writing an `<iframe>`'s `src` (or an image's) to the same value made the browser load it again, so a frame from data loaded twice on every page.
