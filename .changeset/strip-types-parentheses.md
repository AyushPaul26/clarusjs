---
'clarusjs': patch
---

In `<script lang="ts">`, a cast or check of a parenthesized expression compiles: `(a ?? []) as T[]`, `(a) satisfies T` and `<T>(a)` lost a parenthesis when their types were stripped, and the script failed with "script: Unexpected token" on the next line.
