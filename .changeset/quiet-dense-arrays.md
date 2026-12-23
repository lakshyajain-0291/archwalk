---
'archwalk': patch
---

Reject sparse JavaScript arrays in `parseSpec`, including flow steps and their node and edge references, instead of returning a spec that may fail during layout.
