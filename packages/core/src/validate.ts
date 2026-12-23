import type { ArchitectureSpec } from './types';

export type IssueCode =
  | 'duplicate-id'
  | 'unknown-node'
  | 'unknown-edge'
  | 'unknown-group'
  | 'position-collision'
  | 'invalid-position'
  | 'empty'
  | 'invalid-shape';

export interface SpecIssue {
  code: IssueCode;
  /** Where the problem is, e.g. "edges[2].to" or "flows[0].steps[1].nodes[0]". */
  path: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: SpecIssue[];
}

/**
 * Checks a spec before it is drawn: duplicate ids; edges, groups and flow
 * steps that name nodes, edges or groups that do not exist; two nodes on the
 * same tier and lane; and tiers or lanes that are not whole numbers >= 0.
 */
export function validateSpec(spec: ArchitectureSpec): ValidationResult {
  const issues: SpecIssue[] = [];
  const add = (code: IssueCode, path: string, message: string) => issues.push({ code, path, message });

  const unique = (items: { id: string }[], path: string, what: string) => {
    const seen = new Set<string>();
    items.forEach((it, i) => {
      if (seen.has(it.id)) add('duplicate-id', `${path}[${i}].id`, `${what} id "${it.id}" is used more than once`);
      seen.add(it.id);
    });
    return seen;
  };

  if (!spec.nodes.length) add('empty', 'nodes', 'the spec has no nodes');
  const nodes = unique(spec.nodes, 'nodes', 'node');
  const edges = unique(spec.edges, 'edges', 'edge');
  const groups = unique(spec.groups, 'groups', 'group');
  unique(spec.flows, 'flows', 'flow');

  const cells = new Map<string, string>();
  spec.nodes.forEach((n, i) => {
    for (const key of ['tier', 'lane'] as const) {
      const v = n[key];
      if (!Number.isInteger(v) || v < 0) add('invalid-position', `nodes[${i}].${key}`, `node "${n.id}" has ${key} ${v}; use a whole number >= 0`);
    }
    const cell = `${n.tier}:${n.lane}`;
    const other = cells.get(cell);
    if (other !== undefined) add('position-collision', `nodes[${i}]`, `nodes "${other}" and "${n.id}" are both at tier ${n.tier}, lane ${n.lane}`);
    else cells.set(cell, n.id);
    if (n.group !== undefined && !groups.has(n.group)) add('unknown-group', `nodes[${i}].group`, `node "${n.id}" is in unknown group "${n.group}"`);
  });

  spec.edges.forEach((e, i) => {
    for (const end of ['from', 'to'] as const) {
      if (!nodes.has(e[end])) add('unknown-node', `edges[${i}].${end}`, `edge "${e.id}" ${end === 'from' ? 'starts' : 'ends'} at unknown node "${e[end]}"`);
    }
  });

  spec.flows.forEach((f, fi) => {
    unique(f.steps, `flows[${fi}].steps`, `step in flow "${f.id}"`);
    f.steps.forEach((s, si) => {
      s.nodes.forEach((id, k) => {
        if (!nodes.has(id)) add('unknown-node', `flows[${fi}].steps[${si}].nodes[${k}]`, `step "${s.id}" of flow "${f.id}" names unknown node "${id}"`);
      });
      s.edges.forEach((id, k) => {
        if (!edges.has(id)) add('unknown-edge', `flows[${fi}].steps[${si}].edges[${k}]`, `step "${s.id}" of flow "${f.id}" names unknown edge "${id}"`);
      });
    });
  });

  return { ok: issues.length === 0, issues };
}

const KINDS = new Set(['client', 'service', 'worker', 'store', 'queue', 'external', 'cluster']);
const STATUSES = new Set(['built', 'planned', 'design']);

type Check = (v: unknown) => boolean;
const str: Check = (v) => typeof v === 'string';
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const strs: Check = (v) => {
  if (!Array.isArray(v)) return false;
  for (let i = 0; i < v.length; i++) if (!str(v[i])) return false;
  return true;
};
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Checks untrusted input (parsed JSON, user edits) before anything reads it:
 * every required field present with the right type, kinds and statuses from
 * the known sets. Then runs validateSpec. Never throws.
 */
export function parseSpec(value: unknown): ValidationResult & { spec?: ArchitectureSpec } {
  const issues: SpecIssue[] = [];
  const bad = (path: string, message: string) => issues.push({ code: 'invalid-shape', path, message });
  const fields = (o: unknown, path: string, required: Record<string, Check>, optional: Record<string, Check> = {}) => {
    if (!isObj(o)) return bad(path, `${path || 'the spec'} must be an object`);
    for (const [k, check] of Object.entries(required)) {
      if (!(k in o)) bad(`${path ? `${path}.` : ''}${k}`, `missing "${k}"`);
      else if (!check(o[k])) bad(`${path ? `${path}.` : ''}${k}`, `"${k}" has the wrong type`);
    }
    for (const [k, check] of Object.entries(optional)) {
      if (k in o && o[k] !== undefined && !check(o[k])) bad(`${path ? `${path}.` : ''}${k}`, `"${k}" has the wrong type`);
    }
  };
  const list = (v: unknown, path: string, each: (item: unknown, path: string) => void) => {
    if (!Array.isArray(v)) return;
    // Array.forEach skips holes; check every index before returning a typed spec.
    for (let i = 0; i < v.length; i++) {
      const itemPath = `${path}[${i}]`;
      if (!(i in v)) return bad(itemPath, 'missing array item');
      each(v[i], itemPath);
    }
  };

  fields(value, '', { id: str, title: str, caption: str, groups: Array.isArray, nodes: Array.isArray, edges: Array.isArray, flows: Array.isArray }, { meta: isObj });
  if (!isObj(value)) return { ok: false, issues };
  list(value.groups, 'groups', (g, p) => fields(g, p, { id: str, label: str }));
  list(value.nodes, 'nodes', (n, p) => {
    fields(n, p, { id: str, label: str, kind: (k) => KINDS.has(k as string), tier: num, lane: num, description: str }, {
      status: (s) => STATUSES.has(s as string),
      group: str,
      meta: isObj,
    });
  });
  list(value.edges, 'edges', (e, p) => fields(e, p, { id: str, from: str, to: str }, { label: str, protocol: str, sync: (b) => typeof b === 'boolean', meta: isObj }));
  list(value.flows, 'flows', (f, p) => {
    fields(f, p, { id: str, title: str, steps: Array.isArray });
    if (isObj(f)) list(f.steps, `${p}.steps`, (s, path) => fields(s, path, { id: str, title: str, text: str, nodes: strs, edges: strs }));
  });
  if (issues.length) return { ok: false, issues };
  const spec = value as unknown as ArchitectureSpec;
  return { ...validateSpec(spec), spec };
}
