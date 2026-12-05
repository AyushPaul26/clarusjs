---
'clarusjs': patch
---

`data-cl-persist` written on a component's tag is kept, so fragment navigation keeps it across swaps: `<ui-toast-region data-cl-persist="toasts" />` keeps its toasts. On an island it goes on the `<cl-island>`, so the island moves whole, with its wiring; on a component without JavaScript, on its root element. It was dropped with the reserved `data-cl-` names, silently; those still are.
