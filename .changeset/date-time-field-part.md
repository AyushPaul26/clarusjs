---
'@clarusjs/ui-primitives': minor
---

Date field and time field (`date-field.tscl`, `time-field.tscl`): a date or time typed in segments, each a spinbutton, in the locale's order (`Intl`): arrows step and wrap, digits fill a segment and move on, the day keeps within its month, AM/PM where the locale uses it. `[(value)]` is `'YYYY-MM-DD'` or 24-hour `'HH:MM'`/`'HH:MM:SS'` once complete; a hidden input sends it with a form. The segment arithmetic is `date-segments.js`. `checkbox-group-key.js` and `date-segments.js` now ship their types.
