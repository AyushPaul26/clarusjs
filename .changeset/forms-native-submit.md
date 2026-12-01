---
'clarusjs': minor
---

Forms: without a `submit` option, a valid form connected to the engine is submitted natively (its `action`, `method` and the button that sent it), where before nothing was sent. Moving to a step focuses its `<legend>` or heading, so a screen reader names the step; a step without one focuses its first control, as before.
