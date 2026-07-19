import { Component, lazy, Suspense, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArchitectureFigure, FlowStepper, useFlowWalk } from '@archwalk/react';
import { Model3D } from '@archwalk/react/three';
import { parseSpec, type ArchitectureSpec, type SpecIssue } from 'archwalk';
import { findGallerySpec, GALLERY } from '../gallery';
import type { Route } from '../router';
import { decodeSpec, encodeSpec } from '../share';

const Editor = lazy(() => import('../Editor'));

const pretty = (spec: ArchitectureSpec) => JSON.stringify(spec, null, 2);

/** Turns editor text into a spec and its problems. Never throws. */
export function readSpecText(text: string): { spec?: ArchitectureSpec; issues: SpecIssue[] } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (e) {
    return { issues: [{ code: 'invalid-shape', path: '', message: `Not valid JSON: ${(e as Error).message}` }] };
  }
  const { spec, issues } = parseSpec(value);
  return { spec, issues };
}

/** Keeps a drawing failure inside the preview. */
class Contained extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  render() {
    return this.state.error ? <p className="pg-error">This spec could not be drawn: {this.state.error}</p> : this.props.children;
  }
}

function Preview({ spec, theme, show3d }: { spec: ArchitectureSpec; theme: 'paper' | 'blueprint'; show3d: boolean }) {
  const walk = useFlowWalk(spec);
  const cls = theme === 'paper' ? 'aw-paper' : 'aw-blueprint pg-ground';
  return (
    <>
      {show3d ? (
        <Model3D
          spec={spec}
          theme={theme === 'paper' ? 'paper' : 'blue'}
          lit={walk.step}
          flowId={walk.flow?.id ?? null}
          stepId={walk.step?.id ?? null}
          className="pg-model"
          loading={<p>Loading the 3D model.</p>}
          fallback={(m) => <p className="pg-note">{m}</p>}
        />
      ) : (
        <ArchitectureFigure
          spec={spec}
          theme={theme}
          className={cls}
          lit={walk.step}
          markers
          stepNumber={walk.step && walk.stepIndex !== null ? walk.stepIndex + 1 : undefined}
          pulse={Boolean(walk.step)}
        />
      )}
      {spec.flows.length > 0 ? <FlowStepper walk={walk} /> : <p className="pg-note">This spec has no flows.</p>}
    </>
  );
}

export default function Play({ route }: { route: Route }) {
  const initial = useMemo(() => {
    const shared = decodeSpec(route.params.get('spec'));
    if (shared) return shared;
    const example = findGallerySpec(route.params.get('example') ?? '');
    return pretty(example ?? GALLERY[0]);
  }, [route]);

  const [text, setText] = useState(initial);
  const [doc, setDoc] = useState({ key: 0, text: initial });
  const [width, setWidth] = useState(900);
  const [theme, setTheme] = useState<'paper' | 'blueprint'>('paper');
  const [show3d, setShow3d] = useState(false);
  const [link, setLink] = useState('');
  const lastGood = useRef<ArchitectureSpec | undefined>(undefined);

  const { spec, issues } = useMemo(() => readSpecText(text), [text]);
  if (spec) lastGood.current = spec;
  const shown = spec ?? lastGood.current;

  const load = (next: string) => {
    setText(next);
    setDoc((d) => ({ key: d.key + 1, text: next }));
    setLink('');
  };

  const share = () => {
    const url = `${window.location.origin}${window.location.pathname}#/play?spec=${encodeSpec(text)}`;
    setLink(url);
    navigator.clipboard?.writeText(url).catch(() => undefined);
  };

  return (
    <div className="pg-play">
      <h1>Playground</h1>
      <p>Edit the spec on the left; the figure redraws as you type. Problems are listed under the editor and never break the page.</p>
      <div className="pg-toolbar" role="group" aria-label="Playground controls">
        <label>
          Example{' '}
          <select
            value=""
            onChange={(e) => {
              const s = findGallerySpec(e.target.value);
              if (s) load(pretty(s));
            }}
          >
            <option value="">Load an example…</option>
            {GALLERY.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Width {width}px{' '}
          <input type="range" min={280} max={1200} step={10} value={width} onChange={(e) => setWidth(Number(e.target.value))} />
        </label>
        <span role="group" aria-label="Theme">
          <button type="button" aria-pressed={theme === 'paper'} onClick={() => setTheme('paper')}>
            Paper
          </button>
          <button type="button" aria-pressed={theme === 'blueprint'} onClick={() => setTheme('blueprint')}>
            Blueprint
          </button>
        </span>
        <button type="button" aria-pressed={show3d} onClick={() => setShow3d((v) => !v)}>
          3D model
        </button>
        <button type="button" onClick={share}>
          Copy share link
        </button>
      </div>
      {link && (
        <label className="pg-link">
          Share link <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}

      <div className="pg-split pg-play-split">
        <div>
          <Suspense
            fallback={<textarea className="pg-editor-fallback" aria-label="Spec (JSON)" value={text} onChange={(e) => setText(e.target.value)} />}
          >
            <Editor key={doc.key} value={doc.text} onChange={setText} label="Spec (JSON)" />
          </Suspense>
          <div className="pg-issues" aria-live="polite">
            {issues.length === 0 ? (
              <p className="pg-ok">No problems.</p>
            ) : (
              <>
                <p className="pg-error">
                  {issues.length} {issues.length === 1 ? 'problem' : 'problems'}
                  {!spec && shown ? '; showing the last version that could be drawn.' : '.'}
                </p>
                <ul>
                  {issues.slice(0, 30).map((i, k) => (
                    <li key={k}>
                      {i.path && <code>{i.path}</code>} {i.message}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
        <div className="pg-stage">
          <div className="pg-frame" style={{ width }}>
            {shown ? (
              <Contained key={text}>
                <Preview key={`${shown.id}:${shown.flows.length}`} spec={shown} theme={theme} show3d={show3d} />
              </Contained>
            ) : (
              <p className="pg-note">Nothing to draw yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
