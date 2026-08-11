---
'archwalk': minor
'@archwalk/react': minor
---

First release.

archwalk: the `ArchitectureSpec` format; `layoutDiagram` (tiers as columns when wide, rows when narrow);
`validateSpec` and `parseSpec` (for untrusted JSON); `FlowPlayer`, a framework-free autoplay timer that holds
on hover, focus, off-screen and hidden tabs; `drawLayout`, `renderSvg` and `themeCss` with the `paper` and
`blueprint` themes. No runtime dependencies.

@archwalk/react: `ArchitectureFigure`, `FlowWalkthrough`, `FlowStepper`, `useFlowWalk`,
`useDiagramSelection` and `useFlowPlayer`, labelled for screen readers and respecting reduced motion; and
`@archwalk/react/three`, an optional 3D model built from the spec or from a hand-made scene, which loads
three.js only when it renders.
