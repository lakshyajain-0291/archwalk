/**
 * A system diagram as data. Nodes sit on a grid of tiers (columns in the wide
 * layout, rows in the narrow one) and lanes (positions within a tier); edges
 * join nodes; flows are narrated walks through the system, each step naming
 * the nodes and edges it uses.
 */

export type ArchNodeKind = 'client' | 'service' | 'worker' | 'store' | 'queue' | 'external' | 'cluster';

/** Free-form data for the host application (sources, review state, ...); archwalk ignores it. */
export type Meta = Record<string, unknown>;

export interface ArchNode {
  id: string;
  label: string;
  kind: ArchNodeKind;
  /** Grid column in the wide layout (row in the narrow one). */
  tier: number;
  /** Position within the tier. */
  lane: number;
  description: string;
  /** Shown as built, or drawn as planned / design-only. */
  status?: 'built' | 'planned' | 'design';
  /** Id of an ArchGroup that encloses this node. */
  group?: string;
  meta?: Meta;
}

export interface ArchEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  protocol?: string;
  /** Dashed when false (async, periodic or best-effort). */
  sync?: boolean;
  meta?: Meta;
}

export interface ArchGroup {
  id: string;
  label: string;
}

/** One step of a narrated flow: which nodes and edges are active, and what happens. */
export interface FlowStep {
  id: string;
  title: string;
  text: string;
  nodes: string[];
  edges: string[];
}

export interface ArchFlow {
  id: string;
  title: string;
  steps: FlowStep[];
}

export interface ArchitectureSpec {
  id: string;
  title: string;
  caption: string;
  groups: ArchGroup[];
  nodes: ArchNode[];
  edges: ArchEdge[];
  flows: ArchFlow[];
  meta?: Meta;
}
