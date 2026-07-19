import { describe, expect, it } from 'vitest';
import { layoutDiagram, parseSpec, validateSpec } from 'archwalk';
import { GALLERY } from '../src/gallery';

describe('gallery', () => {
  it('has six specs with unique ids', () => {
    expect(GALLERY).toHaveLength(6);
    expect(new Set(GALLERY.map((s) => s.id)).size).toBe(6);
  });

  for (const spec of GALLERY) {
    it(`${spec.id} passes validateSpec and survives a JSON round trip`, () => {
      expect(validateSpec(spec).issues).toEqual([]);
      expect(parseSpec(JSON.parse(JSON.stringify(spec))).ok).toBe(true);
    });

    it(`${spec.id} keeps edge markers off nodes at phone and desktop widths`, () => {
      for (const width of [360, 1280]) {
        const l = layoutDiagram(spec, width);
        for (const e of l.edges) {
          for (const n of l.nodes) {
            const inside = e.marker.x > n.x && e.marker.x < n.x + n.w && e.marker.y > n.y && e.marker.y < n.y + n.h;
            expect(inside, `${spec.id} ${e.id} on ${n.id} at ${width}`).toBe(false);
          }
        }
      }
    });
  }
});
