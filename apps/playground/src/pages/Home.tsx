import { renderSvg } from 'archwalk';
import { GALLERY } from '../gallery';

export default function Home() {
  return (
    <>
      <h1>Architecture diagrams that walk the reader through the system</h1>
      <p className="pg-lede">
        Write the system as a typed spec. archwalk draws it at any width (tiers as columns on a desktop, rows on a phone), lights each step of a
        flow, and keeps a text list in step with the drawing for keyboards and screen readers. No layout engine and no dependencies in the core; React
        and an optional 3D model on top.
      </p>
      <p>
        <a className="pg-button" href="#/play">
          Open the playground
        </a>{' '}
        <a href="#/docs/quick-start">Quick start</a>
      </p>
      <h2>Gallery</h2>
      <ul className="pg-gallery">
        {GALLERY.map((spec) => (
          <li key={spec.id}>
            <a href={`#/play?example=${spec.id}`}>
              <span
                className="pg-thumb"
                aria-hidden="true"
                dangerouslySetInnerHTML={{ __html: renderSvg(spec, { width: 960, idPrefix: `g-${spec.id}`, background: false }) }}
              />
              <strong>{spec.title}</strong>
            </a>
            <p>{spec.caption}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
