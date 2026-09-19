# archwalk

Architecture diagrams that walk the reader through the system.

![A URL shortener drawn by archwalk, stepping through the redirect flow: each step lights the nodes and the numbered connection it uses](packages/core/media/walkthrough.gif)

Write the system as a typed spec: nodes on a grid of tiers and lanes, edges, and narrated flows. archwalk draws
it at any width (tiers are columns on a desktop and rows on a phone), lights each step of a flow, and keeps a
text list in step with the drawing for keyboards and screen readers. There is no layout engine to tune and no
runtime dependency in the core.

**[Playground and docs](https://lakshyajain-0291.github.io/archwalk/)**: a gallery, a live editor and the docs.

| Package | What | Size (gzip) |
| --- | --- | --- |
| [`archwalk`](packages/core) | spec types, layout, validation, a flow player, static SVG | under 8 kB |
| [`@archwalk/react`](packages/react) | the figure, the flow walkthrough and stepper, selection | under 12 kB |
| `@archwalk/react/three` | an optional 3D model of the same spec; three.js loads only when it renders | under 4 kB + three.js |

```bash
npm install archwalk @archwalk/react
```

```tsx
import { FlowWalkthrough } from '@archwalk/react';
import { themeCss, type ArchitectureSpec } from 'archwalk';

const spec: ArchitectureSpec = { id: 'shortener', title: 'URL shortener', caption: 'Reads hit the cache first.', groups: [],
  nodes: [{ id: 'api', label: 'API', kind: 'service', tier: 0, lane: 0, description: 'Resolves short codes.' },
          { id: 'db', label: 'Postgres', kind: 'store', tier: 1, lane: 0, description: 'Every code.' }],
  edges: [{ id: 'read', from: 'api', to: 'db', label: 'lookup' }],
  flows: [{ id: 'get', title: 'Follow a link', steps: [{ id: 'read', title: 'Read', text: 'The API looks the code up.', nodes: ['api', 'db'], edges: ['read'] }] }] };

export const Diagram = () => (<><style>{themeCss('paper')}</style><FlowWalkthrough spec={spec} figureClassName="aw-paper" /></>);
```

No React? `renderSvg(spec, { width: 960 })` from `archwalk` returns a standalone SVG with a title, a description
and a dark variant, for a README, a Markdown page or server-rendered HTML.

## Compared with Mermaid, D2 and LikeC4

| | archwalk | Mermaid | D2 | LikeC4 / Structurizr |
|---|---|---|---|---|
| Layout | a tier/lane grid you choose | automatic | automatic | automatic |
| On a phone | re-laid out: tiers become rows | scaled down | scaled down | depends on the viewer |
| Step-through | narrated flows, keyboard, live region | no (for architecture) | boards on a timer | dynamic views |
| Diagram kinds | architecture only | many | many | architecture (C4) |
| Renders in GitHub Markdown | commit the SVG | yes | no | no |

The others are more mature and do more; the docs' "Why not" page says when to pick which.

## Develop

```bash
corepack enable && pnpm install
pnpm playground                       # http://localhost:5174
pnpm -r typecheck && pnpm -r lint && pnpm -r test
pnpm size && pnpm check:packages
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Status: 0.x; the API may change before 1.0.

## License

MIT. See [LICENSE](LICENSE).
