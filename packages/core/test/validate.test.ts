import { describe, expect, it } from 'vitest';
import { validateSpec } from '../src';
import type { ArchitectureSpec } from '../src';
import { URL_SHORTENER } from './fixtures/url-shortener';

const clone = (): ArchitectureSpec => structuredClone(URL_SHORTENER);
const codes = (s: ArchitectureSpec) => validateSpec(s).issues.map((i) => i.code);

describe('validateSpec', () => {
  it('accepts a correct spec', () => expect(validateSpec(URL_SHORTENER)).toEqual({ ok: true, issues: [] }));

  it('reports duplicate node ids', () => {
    const s = clone();
    s.nodes[1].id = s.nodes[0].id;
    expect(codes(s)).toContain('duplicate-id');
  });

  it('reports edges to unknown nodes, with the path', () => {
    const s = clone();
    s.edges[2].to = 'nowhere';
    const issue = validateSpec(s).issues.find((i) => i.code === 'unknown-node');
    expect(issue?.path).toBe('edges[2].to');
  });

  it('reports flow steps that name unknown nodes or edges', () => {
    const s = clone();
    s.flows[0].steps[0].nodes.push('ghost');
    s.flows[0].steps[1].edges.push('ghost-edge');
    expect(codes(s)).toEqual(expect.arrayContaining(['unknown-node', 'unknown-edge']));
  });

  it('reports nodes in unknown groups', () => {
    const s = clone();
    s.nodes[0].group = 'missing';
    expect(codes(s)).toContain('unknown-group');
  });

  it('reports two nodes on the same tier and lane', () => {
    const s = clone();
    s.nodes[1].tier = s.nodes[0].tier;
    s.nodes[1].lane = s.nodes[0].lane;
    expect(codes(s)).toContain('position-collision');
  });

  it('reports tiers and lanes that are not whole numbers >= 0', () => {
    const s = clone();
    s.nodes[0].tier = -1;
    s.nodes[1].lane = 0.5;
    expect(codes(s).filter((c) => c === 'invalid-position')).toHaveLength(2);
  });

  it('reports a spec without nodes', () => {
    expect(codes({ ...clone(), nodes: [], edges: [], flows: [] })).toEqual(['empty']);
  });
});
