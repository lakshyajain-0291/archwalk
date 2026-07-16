# archwalk

Architecture diagrams from a typed spec, with no runtime dependencies (about 7 kB gzipped).

- **Spec:** nodes on a grid of tiers and lanes, edges between them, and narrated flows whose steps name
  the nodes and edges they use (`ArchitectureSpec`).
- **Layout:** `layoutDiagram(spec, width)` returns node boxes, orthogonal edge routes, numbered edge
  markers and group boxes. Wide drawings put tiers in columns; below 640 px (or when columns would be
  narrower than 150 px) tiers become rows.
- **Validation:** `validateSpec(spec)` reports duplicate ids, references to unknown nodes, edges or
  groups, and two nodes on the same tier and lane.
- **Flow player:** `FlowPlayer` steps through a flow on a timer and holds while the pointer or focus is
  inside, off screen or in a hidden tab. It has no framework dependency.
- **Static SVG:** `renderSvg(spec, { width, theme })` returns a standalone SVG string (themes `paper` and
  `blueprint`) with a `<title>` and `<desc>`, an embedded stylesheet on `--aw-*` custom properties with a dark
  variant, and optionally a flow step lit. It needs no JavaScript to display, so it works as a file, an `<img>`
  in a README, or server-rendered HTML. `drawLayout` gives the same drawing as data, which is what
  `@archwalk/react` renders.

```ts
import { layoutDiagram, renderSvg, validateSpec, type ArchitectureSpec } from 'archwalk';

const spec: ArchitectureSpec = {
  id: 'shortener', title: 'URL shortener', caption: 'Reads hit the cache first.',
  groups: [],
  nodes: [
    { id: 'api', label: 'API', kind: 'service', tier: 0, lane: 0, description: 'Resolves short codes.' },
    { id: 'db', label: 'Postgres', kind: 'store', tier: 1, lane: 0, description: 'Code to URL.' },
  ],
  edges: [{ id: 'read', from: 'api', to: 'db', label: 'lookup' }],
  flows: [],
};

const { ok, issues } = validateSpec(spec);
const layout = layoutDiagram(spec, 960); // { width, height, orientation, nodes, edges, groups }
const svg = renderSvg(spec, { width: 960, theme: 'blueprint' });
```

Status: 0.x, developed inside the casefolio workspace and not yet published.

## License

MIT
