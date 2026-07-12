import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Model3D, placeNodes, routeEdge } from '../src/three';
import { URL_SHORTENER as spec } from './spec';

describe('auto scene layout', () => {
  const placed = placeNodes(spec);

  it('puts higher tiers further along x and centres the model', () => {
    const byTier = [...placed.values()].sort((a, b) => a.node.tier - b.node.tier);
    for (let i = 1; i < byTier.length; i++) {
      if (byTier[i].node.tier > byTier[i - 1].node.tier) expect(byTier[i].at[0]).toBeGreaterThan(byTier[i - 1].at[0]);
    }
    const xs = [...placed.values()].map((p) => p.at[0]);
    expect(Math.min(...xs)).toBeCloseTo(-Math.max(...xs));
  });

  it('routes every edge between its two nodes with right angles', () => {
    for (const e of spec.edges) {
      const pts = routeEdge(e, placed)!;
      expect(pts[0][0]).toBe(placed.get(e.from)!.at[0]);
      expect(pts[pts.length - 1][2]).toBe(placed.get(e.to)!.at[2]);
      pts.slice(1).forEach((p, i) => expect(p[0] === pts[i][0] || p[2] === pts[i][2]).toBe(true));
    }
    expect(routeEdge({ id: 'x', from: 'nope', to: spec.nodes[0].id }, placed)).toBeNull();
  });
});

describe('Model3D', () => {
  it('shows the fallback when WebGL is missing, without loading a scene', () => {
    render(<Model3D spec={spec} theme="paper" fallback={(m) => <p>{m} See the drawing.</p>} />);
    expect(screen.getByText(/cannot draw WebGL\. See the drawing\./)).toBeTruthy();
    expect(document.querySelector('canvas')).toBeNull();
  });
});
