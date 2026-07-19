import { lazy, Suspense } from 'react';
import { themeCss } from 'archwalk';
import { DOCS } from './docs/pages';
import Home from './pages/Home';
import { useRoute } from './router';

const Play = lazy(() => import('./pages/Play'));
const AllWays = lazy(() => import('./pages/AllWays'));
const STYLES = `${themeCss('paper')}\n${themeCss('blueprint')}`;

export function App() {
  const route = useRoute();
  const doc = route.page.startsWith('docs/') ? DOCS.find((d) => `docs/${d.slug}` === route.page) : undefined;
  const current = (p: string) => (route.page === p ? 'page' : undefined);

  let body;
  if (route.page === 'play') body = <Play route={route} />;
  else if (route.page === 'all') body = <AllWays />;
  else if (doc)
    body = (
      <article>
        <h1>{doc.title}</h1>
        {doc.body()}
      </article>
    );
  else if (route.page === 'home') body = <Home />;
  else
    body = (
      <p>
        No page here. <a href="#/">Go to the start</a>.
      </p>
    );

  return (
    <>
      <style>{STYLES}</style>
      <a className="pg-skip" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>
        Skip to content
      </a>
      <header className="pg-header">
        <a className="pg-brand" href="#/">
          archwalk
        </a>
        <nav aria-label="Site">
          <a href="#/" aria-current={current('home')}>
            Gallery
          </a>
          <a href="#/play" aria-current={current('play')}>
            Playground
          </a>
          {DOCS.map((d) => (
            <a key={d.slug} href={`#/docs/${d.slug}`} aria-current={current(`docs/${d.slug}`)}>
              {d.title}
            </a>
          ))}
          <a href="#/all" aria-current={current('all')}>
            All renderers
          </a>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<p>Loading.</p>}>{body}</Suspense>
      </main>
    </>
  );
}
