---
'clarusjs': minor
---

`props<T>()` can be destructured: `const { name, size = 'sm' } = props<Props>()` declares the same inputs as `const props = props<Props>()` and reads them by name. They stay reactive, because the compiler binds the names as it does an `@input`'s. A default in the pattern counts like one from the callback. Renaming, `...rest` and a default given twice are located errors.
