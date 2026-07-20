import { renderSvg, validateSpec } from 'archwalk';
import { spec } from './spec';

// In a build script or on the server: no DOM, no React.
export function buildSvg(): string {
  const { ok, issues } = validateSpec(spec);
  if (!ok) throw new Error(issues.map((i) => `${i.path}: ${i.message}`).join('\n'));
  return renderSvg(spec, { width: 960, theme: 'paper' });
}

// e.g. writeFileSync('docs/architecture.svg', buildSvg()), then ![Architecture](docs/architecture.svg)
