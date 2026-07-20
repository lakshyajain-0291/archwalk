import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { validateSpec } from 'archwalk';
import { ExplorableFigure } from '../examples/accessible-list';
import { CustomWalkthrough } from '../examples/flows';
import { Diagram } from '../examples/quick-start-react';
import { buildSvg } from '../examples/quick-start-svg';
import { spec } from '../examples/spec';
import { BrandedFigure } from '../examples/theming';
import { SystemModel } from '../examples/three';

// Every code sample in the docs is one of these files, so a broken sample fails here.
describe('docs examples', () => {
  it('spec.ts is valid', () => expect(validateSpec(spec).issues).toEqual([]));

  it('quick-start-svg builds a well-formed SVG', () => {
    const doc = new DOMParser().parseFromString(buildSvg(), 'image/svg+xml');
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(doc.querySelectorAll('rect.n-box').length).toBeGreaterThanOrEqual(spec.nodes.length);
  });

  it('quick-start-react walks the flow', () => {
    render(<Diagram />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    expect(screen.getByText('The browser asks the API for the code.')).toBeTruthy();
  });

  it('flows.tsx starts on step 1 with autoplay', () => {
    render(<CustomWalkthrough />);
    expect(document.querySelector('[aria-live]')?.textContent).toContain('Step 1 of 3');
  });

  it('theming.tsx sets the custom properties around a lit figure', () => {
    const { container } = render(<BrandedFigure />);
    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--aw-accent')).toBe('#0f766e');
    expect(container.querySelectorAll('g[data-lit="true"]').length).toBeGreaterThan(0);
  });

  it('three.tsx falls back without WebGL', () => {
    render(<SystemModel />);
    expect(screen.getByText(/drawing shows the same system/)).toBeTruthy();
  });

  it('accessible-list.tsx selects from the list', () => {
    const { container } = render(<ExplorableFigure />);
    fireEvent.click(screen.getByRole('button', { name: /^API/ }));
    expect(container.querySelector('g[data-selected="true"]')).toBeTruthy();
  });
});
