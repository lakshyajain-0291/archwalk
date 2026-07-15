import { ArchitectureFigure, FlowWalkthrough, useDiagramSelection } from '@archwalk/react';
import { Model3D } from '@archwalk/react/three';
import { renderSvg, themeCss, validateSpec } from 'archwalk';
import { useState } from 'react';
import { URL_SHORTENER as spec } from './spec';

const STYLES = `${themeCss('paper')}\n${themeCss('blueprint')}`;

function Selectable() {
  const selection = useDiagramSelection(spec);
  const byId = new Map(spec.nodes.map((n) => [n.id, n]));
  return (
    <div className="pg-split">
      <ArchitectureFigure
        spec={spec}
        theme="blueprint"
        className="aw-blueprint pg-ground"
        lit={selection.lit}
        selected={selection.selected}
        onSelect={selection.select}
      />
      <div>
        <h3 id="parts">Components</h3>
        <p className="pg-hint">Tab to the list, then use the arrow keys. Escape clears.</p>
        <ul aria-labelledby="parts" className="pg-parts">
          {selection.ids.map((id) => (
            <li key={id}>
              <button type="button" {...selection.itemProps(id)}>
                <strong>{byId.get(id)!.label}</strong> <span>{byId.get(id)!.description}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function App() {
  const [show3d, setShow3d] = useState(false);
  const { ok, issues } = validateSpec(spec);
  return (
    <main>
      <style>{STYLES}</style>
      <header>
        <h1>archwalk playground</h1>
        <p>
          One spec, <code>{spec.id}</code>, drawn every way the packages can draw it. validateSpec:{' '}
          <strong>{ok ? 'no issues' : `${issues.length} issues`}</strong>.
        </p>
      </header>

      <section aria-labelledby="walk">
        <h2 id="walk">Flow walkthrough, paper theme</h2>
        <FlowWalkthrough spec={spec} figureClassName="aw-paper" />
      </section>

      <section aria-labelledby="auto">
        <h2 id="auto">Autoplay, blueprint theme</h2>
        <p className="pg-hint">Holds while the pointer or focus is inside; never starts under reduced motion.</p>
        <FlowWalkthrough spec={spec} theme="blueprint" figureClassName="aw-blueprint pg-ground" autoplay />
      </section>

      <section aria-labelledby="select">
        <h2 id="select">Selection</h2>
        <Selectable />
      </section>

      <section aria-labelledby="static">
        <h2 id="static">Static SVG (renderSvg)</h2>
        <div className="pg-static" dangerouslySetInnerHTML={{ __html: renderSvg(spec, { width: 900, idPrefix: 'static' }) }} />
      </section>

      <section aria-labelledby="model">
        <h2 id="model">3D model, built from the spec</h2>
        {show3d ? (
          <Model3D spec={spec} theme="paper" className="pg-model" loading={<p>Loading the 3D model.</p>} fallback={(m) => <p>{m}</p>} />
        ) : (
          <button type="button" onClick={() => setShow3d(true)}>
            Load the 3D model
          </button>
        )}
      </section>
    </main>
  );
}
