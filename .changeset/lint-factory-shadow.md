---
'clarusjs': minor
---

New lint rule `factory-shadow` (an error by default): a script that declares its own `props`, `model`, `events` or `context` (`import { model } from './store.ts'`, `function events()`) and also calls that name as a factory. The compiler reads `model(…)` as the factory by name, so the script's own `model` was silently never what the call used. `const props = props<T>()` is unaffected.
