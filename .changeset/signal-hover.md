---
'clarusjs': patch
---

`Signal` and `ReadSignal` are interfaces, so editors show a store's signals by name (`Signal<string[]>`) instead of spelling out `{ get(): …; set(…): void; … }`. `ContextKey` is an interface too, and a public key is a `PublicContextKey<T>` (also exported) rather than `ContextKey<T> & { readonly public: true }`.
