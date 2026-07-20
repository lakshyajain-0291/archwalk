import type { ReactNode } from 'react';
import accessibleList from '../../examples/accessible-list.tsx?raw';
import flows from '../../examples/flows.tsx?raw';
import quickReact from '../../examples/quick-start-react.tsx?raw';
import quickSvg from '../../examples/quick-start-svg.ts?raw';
import specSource from '../../examples/spec.ts?raw';
import theming from '../../examples/theming.tsx?raw';
import three from '../../examples/three.tsx?raw';
import reference from '../generated/spec-reference.json';

/** A code sample: always one of the tested files in examples/. */
function Code({ children, file }: { children: string; file: string }) {
  return (
    <figure className="pg-code">
      <figcaption>
        <code>examples/{file}</code>
      </figcaption>
      <pre tabIndex={0}>
        <code>{children.trim()}</code>
      </pre>
    </figure>
  );
}

const QuickStart = () => (
  <>
    <p>
      archwalk draws an architecture diagram from a typed spec and lets the reader walk through it one step at a time. It is two packages:{' '}
      <code>archwalk</code> (no dependencies: layout, validation, a flow player and static SVG) and <code>@archwalk/react</code> (the interactive figure).
    </p>
    <pre tabIndex={0}>
      <code>npm install archwalk @archwalk/react</code>
    </pre>
    <p>The packages are not published yet; in this repository they are workspace packages.</p>
    <h2>1. Write a spec</h2>
    <p>Nodes sit on a grid: the tier is the column on a wide screen (the row on a phone), the lane the position within it.</p>
    <Code file="spec.ts">{specSource}</Code>
    <h2>2a. In React</h2>
    <Code file="quick-start-react.tsx">{quickReact}</Code>
    <h2>2b. As a static SVG</h2>
    <p>For a README, a Markdown page or server-rendered HTML. The file carries its own styles, a dark variant and a text alternative.</p>
    <Code file="quick-start-svg.ts">{quickSvg}</Code>
  </>
);

const SpecReference = () => (
  <>
    <p>{reference.header}</p>
    <p>
      Generated from the TSDoc in <code>packages/core/src/types.ts</code>. <code>validateSpec</code> checks references and positions;{' '}
      <code>parseSpec</code> also checks the shape of untrusted JSON first.
    </p>
    {reference.entries.map((e) => (
      <section key={e.name} aria-labelledby={`ref-${e.name}`}>
        <h2 id={`ref-${e.name}`}>
          <code>{e.name}</code>
        </h2>
        {e.doc && <p>{e.doc}</p>}
        {'type' in e && e.type && (
          <pre tabIndex={0}>
            <code>{e.type}</code>
          </pre>
        )}
        {'fields' in e && e.fields && e.fields.length > 0 && (
          <table className="pg-table">
            <thead>
              <tr>
                <th scope="col">Field</th>
                <th scope="col">Type</th>
                <th scope="col">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {e.fields.map((f) => (
                <tr key={f.name}>
                  <td>
                    <code>
                      {f.name}
                      {f.optional ? '?' : ''}
                    </code>
                  </td>
                  <td>
                    <code>{f.type}</code>
                  </td>
                  <td>{f.doc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    ))}
  </>
);

const Flows = () => (
  <>
    <p>
      A flow is a list of steps; each step names the nodes and edges it uses. While a step is current, those parts are lit, the rest are dimmed, and
      only the step's connections carry a number: the step number, which is also printed in the step list, so nothing depends on colour alone.
    </p>
    <p>
      <code>&lt;FlowWalkthrough&gt;</code> is the ready-made version. For your own layout, <code>useFlowWalk</code> holds the state and{' '}
      <code>&lt;FlowStepper&gt;</code> renders the list and the Back/Next controls:
    </p>
    <Code file="flows.tsx">{flows}</Code>
    <h2>Autoplay</h2>
    <p>
      With <code>autoplay</code>, steps advance on a timer run by <code>FlowPlayer</code> from archwalk, which has no framework dependency. It holds
      while the pointer or keyboard focus is inside, pauses while the figure is off screen or the tab is hidden, and never starts on its own when the
      reader prefers reduced motion. Pause and Play are always offered.
    </p>
  </>
);

const Theming = () => (
  <>
    <p>
      The figure is plain SVG with class names (<code>n-box</code>, <code>e-line</code>, <code>e-mark</code>, …) and data attributes (
      <code>data-lit</code>, <code>data-dim</code>, <code>data-kind</code>, <code>data-async</code>). Style them yourself, or use the built-in
      stylesheets from <code>themeCss('paper')</code> and <code>themeCss('blueprint')</code>, which read <code>--aw-*</code> custom properties:
    </p>
    <Code file="theming.tsx">{theming}</Code>
    <p>
      The two themes also change geometry, not just colour: node height, label metrics, marker shape and node outlines. A custom{' '}
      <code>DiagramTheme</code> object can change those too.
    </p>
  </>
);

const ThreeD = () => (
  <>
    <p>
      <code>@archwalk/react/three</code> adds an optional 3D model of the same system. It needs <code>three</code>, <code>@react-three/fiber</code> 8
      and <code>@react-three/drei</code> 9, and none of them load until the model renders: the entry itself contains no three.js.
    </p>
    <Code file="three.tsx">{three}</Code>
    <p>
      Without a hand-made scene the model is built from the spec: tiers along one axis, lanes along the other, a shape per node kind (stores are drums,
      clusters are stacks, queues are long and low), links on the floor and pulses along the current step. Browsers without WebGL, and devices that
      save data or have little memory, get the fallback instead.
    </p>
  </>
);

const Accessibility = () => (
  <>
    <ul>
      <li>
        The drawing is <code>role="img"</code>, named by an SVG <code>&lt;title&gt;</code> and described by a <code>&lt;desc&gt;</code> (the caption,
        unless you print it next to the figure).
      </li>
      <li>
        A text list mirrors it. With <code>useDiagramSelection</code> the list is the keyboard surface: one tab stop, arrow keys move and select, Home
        and End jump, Escape clears; the drawing follows. Pointer selection works on the drawing too.
      </li>
      <li>The step list marks the current step with <code>aria-current="step"</code> and its number; a polite live region announces each step.</li>
      <li>Reduced motion: no autoplay, no travelling pulse.</li>
      <li>
        This site is checked with axe-core on every build (<code>pnpm --filter playground test</code>).
      </li>
    </ul>
    <Code file="accessible-list.tsx">{accessibleList}</Code>
  </>
);

const WhyNot = () => (
  <>
    <p>
      Use the tool that fits. archwalk does one thing: architecture figures a reader steps through, that reflow for a phone. The others do more, and
      are more mature.
    </p>
    <div className="pg-table-wrap" tabIndex={0} role="region" aria-label="Comparison table">
      <table className="pg-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="pg-sr">Aspect</span>
            </th>
            <th scope="col">archwalk</th>
            <th scope="col">Mermaid</th>
            <th scope="col">D2</th>
            <th scope="col">LikeC4 / Structurizr</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Source</th>
            <td>TypeScript/JSON spec</td>
            <td>Text DSL</td>
            <td>Text DSL</td>
            <td>Model-as-code DSL with views</td>
          </tr>
          <tr>
            <th scope="row">Diagram kinds</th>
            <td>Architecture only</td>
            <td>Many (flowchart, sequence, class, an architecture beta, …)</td>
            <td>Many</td>
            <td>Architecture (C4)</td>
          </tr>
          <tr>
            <th scope="row">Layout</th>
            <td>A tier/lane grid you choose; no layout engine</td>
            <td>Automatic</td>
            <td>Automatic, with several engines</td>
            <td>Automatic</td>
          </tr>
          <tr>
            <th scope="row">On a phone</th>
            <td>Re-laid out: tiers become rows</td>
            <td>The image scales down</td>
            <td>The image scales down</td>
            <td>Depends on the viewer</td>
          </tr>
          <tr>
            <th scope="row">Step-through</th>
            <td>Narrated flows that light parts, keyboard and live region</td>
            <td>Not for architecture figures</td>
            <td>Boards animated on an interval</td>
            <td>Dynamic views; LikeC4 has a walkthrough mode</td>
          </tr>
          <tr>
            <th scope="row">Text alternative</th>
            <td>Generated title and description, plus a component and connection list</td>
            <td>
              <code>accTitle</code> / <code>accDescr</code> that you write
            </td>
            <td>Not checked here</td>
            <td>Not checked here</td>
          </tr>
          <tr>
            <th scope="row">Renders on GitHub without a build</th>
            <td>No (commit the SVG from renderSvg)</td>
            <td>Yes</td>
            <td>No</td>
            <td>No</td>
          </tr>
          <tr>
            <th scope="row">Maturity</th>
            <td>0.x, small</td>
            <td>Large ecosystem</td>
            <td>Established</td>
            <td>Established</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p>
      Pick archwalk when the reader should follow a request through the system on any screen, and you are happy to place nodes on a grid yourself.
      Pick Mermaid for diagrams inside GitHub Markdown, D2 for automatic layout of large graphs, and LikeC4 or Structurizr for a model of the whole
      system with many views.
    </p>
  </>
);

export interface DocPage {
  slug: string;
  title: string;
  body: () => ReactNode;
}

export const DOCS: DocPage[] = [
  { slug: 'quick-start', title: 'Quick start', body: QuickStart },
  { slug: 'spec', title: 'Spec reference', body: SpecReference },
  { slug: 'flows', title: 'Flows', body: Flows },
  { slug: 'theming', title: 'Theming', body: Theming },
  { slug: '3d', title: '3D models', body: ThreeD },
  { slug: 'accessibility', title: 'Accessibility', body: Accessibility },
  { slug: 'why-not', title: 'Why not Mermaid, D2 or LikeC4', body: WhyNot },
];
