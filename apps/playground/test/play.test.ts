import { describe, expect, it } from 'vitest';
import { GALLERY } from '../src/gallery';
import { readSpecText } from '../src/pages/Play';
import { decodeSpec, encodeSpec } from '../src/share';

const good = JSON.stringify(GALLERY[1], null, 2);

describe('readSpecText', () => {
  it('reads a gallery spec with no problems', () => {
    const r = readSpecText(good);
    expect(r.issues).toEqual([]);
    expect(r.spec?.id).toBe(GALLERY[1].id);
  });

  it.each(['', '{', '[]', 'null', '"text"', '{"id": 1}', '{"nodes": "x"}', good.slice(0, good.length / 2)])('reports %j without a spec or a throw', (text) => {
    const r = readSpecText(text);
    expect(r.spec).toBeUndefined();
    expect(r.issues.length).toBeGreaterThan(0);
  });

  it('survives every truncation of a valid spec', () => {
    for (let i = 0; i < good.length; i += 37) expect(() => readSpecText(good.slice(0, i))).not.toThrow();
  });

  it('keeps a drawable spec when only references are wrong', () => {
    const r = readSpecText(good.replace('"to": "collector"', '"to": "nowhere"'));
    expect(r.spec).toBeDefined();
    expect(r.issues.map((i) => i.code)).toContain('unknown-node');
  });
});

describe('share links', () => {
  it('round-trip the editor text', () => expect(decodeSpec(encodeSpec(good))).toBe(good));
  it('ignore a damaged link', () => expect(decodeSpec('%%%not-lz')).toBeNull());
});
