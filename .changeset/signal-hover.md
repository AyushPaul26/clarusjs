---
'clarusjs': patch
---

`Signal` and `ReadSignal` are interfaces, so editors show a store's signals by name (`Signal<string[]>`) instead of spelling out `{ get(): …; set(…): void; … }`.
