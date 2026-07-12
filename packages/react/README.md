# @archwalk/react

React components for [archwalk](../core) diagrams.

- `<ArchitectureFigure spec theme="paper" | "blueprint">`: the drawing at its container's width (tiers as
  columns when there is room, rows on a phone), with optional highlighting, selection and an overlay slot. It
  draws the same elements as `renderSvg` from archwalk.
- `<FlowWalkthrough spec autoplay?>`: the figure plus a stepper. Each step lights the parts it uses and numbers
  their connections. The step list is the keyboard surface (arrow keys), a live region announces each step,
  and autoplay holds on hover or focus, pauses off screen and never starts under reduced motion.
- `useFlowWalk`, `FlowStepper`, `useDiagramSelection` and `useFlowPlayer` for building your own layout.
- `@archwalk/react/three` (optional; peers `three`, `@react-three/fiber` 8, `@react-three/drei` 9):
  `<Model3D spec theme>` shows a 3D model of the system. Without a `scene` it builds one from the spec
  (tiers along x, lanes along z, a shape per node kind, edges on the floor, pulses on the current step).
  three.js loads only when the model renders; WebGL-less or data-saving devices get your `fallback`.
  Hand-made scenes use the primitives in `@archwalk/react/three/kit` and load with `React.lazy`.

```tsx
import { FlowWalkthrough } from '@archwalk/react';
import { themeCss } from 'archwalk';

<style>{themeCss('paper')}</style>
<FlowWalkthrough spec={spec} figureClassName="aw-paper" />
```

Peer dependency: `react >= 18`. Status: 0.x, not yet published.

## License

MIT
