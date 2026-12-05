---
'clarusjs': patch
---

`clarusjs check` decides what is an island as the compiler does. A component whose `<script>` only declares (imports, types, `props()`) ships no JavaScript and isn't one, so a `<script server>` component it renders, such as a footer in a layout, no longer fails `check` with "<script server> runs on the server only, and this component renders in the browser" while `vite build` succeeds. Under a real island the error stays.
