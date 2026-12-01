---
'clarusjs': minor
---

`clarusjs migrate [paths…]` moves a component's `@input`, `@model` and `@event` lines (and `@type`, `@interface` and `@import type`) into its `<script lang="ts">`, as `props()`, `model()` and `events()`. Every read of an input in the template and the script becomes `props.name`; names shadowed by a loop item, slot parameter, function parameter or local are left alone. Without `--write` it only lists what would change. Directives keep working; this is the form the docs recommend.
