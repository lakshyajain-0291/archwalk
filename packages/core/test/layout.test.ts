import { describe, expect, it } from 'vitest';
import { layoutDiagram, neighbourhood, NARROW_BELOW, roundedPath } from '../src';
import type { ArchitectureSpec } from '../src';
import { URL_SHORTENER } from './fixtures/url-shortener';

const node = (id: string, tier: number, lane: number, group?: string) =>
  ({ id, label: id, kind: 'service', tier, lane, description: id, group }) as const;

const CHAIN: ArchitectureSpec = {
  id: 'chain',
  title: 'Chain',
  caption: 'Three nodes in a row',
  groups: [{ id: 'g', label: 'Group' }],
  nodes: [node('a', 0, 0), node('b', 1, 0, 'g'), node('c', 2, 0, 'g')],
  edges: [
    { id: 'ab', from: 'a', to: 'b' },
    { id: 'bc', from: 'b', to: 'c' },
  ],
  flows: [],
};

const inside = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }) =>
  p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;

describe('layoutDiagram', () => {
  it('uses the wide orientation at desktop width and the narrow one on phones', () => {
    expect(layoutDiagram(URL_SHORTENER, 1280).orientation).toBe('wide');
    expect(layoutDiagram(URL_SHORTENER, 360).orientation).toBe('narrow');
    expect(layoutDiagram(URL_SHORTENER, NARROW_BELOW - 1).orientation).toBe('narrow');
  });

  it('honours a forced orientation', () => {
    expect(layoutDiagram(URL_SHORTENER, 1280, { orientation: 'narrow' }).orientation).toBe('narrow');
  });

  it('places every node and edge, in spec order', () => {
    const l = layoutDiagram(URL_SHORTENER, 1280);
    expect(l.nodes.map((n) => n.id)).toEqual(URL_SHORTENER.nodes.map((n) => n.id));
    expect(l.edges.map((e) => e.index)).toEqual(URL_SHORTENER.edges.map((_, i) => i + 1));
  });

  it('puts higher tiers further right when wide and further down when narrow', () => {
    const wide = layoutDiagram(CHAIN, 1280);
    const narrow = layoutDiagram(CHAIN, 360);
    const xs = wide.nodes.map((n) => n.x);
    const ys = narrow.nodes.map((n) => n.y);
    expect(xs[0]).toBeLessThan(xs[1]);
    expect(xs[1]).toBeLessThan(xs[2]);
    expect(ys[0]).toBeLessThan(ys[1]);
    expect(ys[1]).toBeLessThan(ys[2]);
  });

  it('keeps every node inside the drawing at every width', () => {
    for (const width of [320, 360, 640, 768, 1280]) {
      const l = layoutDiagram(URL_SHORTENER, width);
      for (const n of l.nodes) {
        expect(n.x).toBeGreaterThanOrEqual(0);
        expect(n.x + n.w).toBeLessThanOrEqual(l.width);
        expect(n.y + n.h).toBeLessThanOrEqual(l.height);
      }
    }
  });

  it('draws edges as orthogonal polylines', () => {
    for (const width of [360, 1280]) {
      for (const e of layoutDiagram(URL_SHORTENER, width).edges) {
        e.points.slice(1).forEach((p, i) => {
          const a = e.points[i];
          expect(a.x === p.x || a.y === p.y).toBe(true);
        });
      }
    }
  });

  it('never puts an edge number on top of a node', () => {
    for (const width of [360, 768, 1280]) {
      const l = layoutDiagram(URL_SHORTENER, width);
      for (const e of l.edges) for (const n of l.nodes) expect(inside(e.marker, n)).toBe(false);
    }
  });

  it('draws a group box around all of its members', () => {
    const l = layoutDiagram(CHAIN, 1280);
    const g = l.groups[0];
    for (const n of l.nodes.filter((n) => n.node.group === 'g')) {
      expect(n.x).toBeGreaterThan(g.x);
      expect(n.x + n.w).toBeLessThan(g.x + g.w);
    }
  });

  it('skips groups that have no members', () => {
    const spec = { ...CHAIN, groups: [...CHAIN.groups, { id: 'empty', label: 'Empty' }] };
    expect(layoutDiagram(spec, 1280).groups.map((g) => g.id)).toEqual(['g']);
  });

  it('is deterministic', () => {
    expect(layoutDiagram(URL_SHORTENER, 768)).toEqual(layoutDiagram(URL_SHORTENER, 768));
  });

  it.each([360, 768, 1280])('matches the recorded geometry at %ipx', (width) => {
    expect(layoutDiagram(URL_SHORTENER, width)).toMatchSnapshot();
  });
});

describe('neighbourhood', () => {
  it('returns the node, its edges and the nodes at their other ends', () => {
    const { nodes, edges } = neighbourhood(CHAIN, 'b');
    expect([...nodes].sort()).toEqual(['a', 'b', 'c']);
    expect([...edges].sort()).toEqual(['ab', 'bc']);
  });

  it('is empty without a node', () => {
    const { nodes, edges } = neighbourhood(CHAIN, null);
    expect(nodes.size + edges.size).toBe(0);
  });
});

describe('roundedPath', () => {
  it('is empty for fewer than two points', () => expect(roundedPath([{ x: 0, y: 0 }])).toBe(''));
  it('draws a straight line without curves', () => expect(roundedPath([{ x: 0, y: 0 }, { x: 10, y: 0 }])).toBe('M 0 0 L 10 0'));
  it('rounds each corner with a quadratic curve', () => {
    const d = roundedPath([{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 20 }]);
    expect(d).toBe('M 0 0 L 14 0 Q 20 0 20 6 L 20 20');
  });
});
