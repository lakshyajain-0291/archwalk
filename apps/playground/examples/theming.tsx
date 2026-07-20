import type { CSSProperties } from 'react';
import { ArchitectureFigure } from '@archwalk/react';
import { themeCss } from 'archwalk';
import { spec } from './spec';

// Every colour and font in the built-in stylesheets is a custom property.
const brand = { '--aw-accent': '#0f766e', '--aw-accent-fill': 'rgba(15, 118, 110, 0.1)', '--aw-font': 'Georgia, serif' } as CSSProperties;

export function BrandedFigure() {
  return (
    <div style={brand}>
      <style>{themeCss('paper')}</style>
      <ArchitectureFigure spec={spec} className="aw-paper" lit={spec.flows[0].steps[1]} />
    </div>
  );
}
