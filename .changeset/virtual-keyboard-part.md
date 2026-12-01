---
'@clarusjs/ui-primitives': minor
---

Virtual keyboard (`@clarusjs/ui-primitives/virtual-keyboard.js`, outside the index): `keyboardInset()` follows the on-screen keyboard through the visual viewport, setting `--ui-keyboard-inset` and `data-keyboard` on `<html>` and scrolling a covered focused field into view; pinch zoom isn't taken for a keyboard.
