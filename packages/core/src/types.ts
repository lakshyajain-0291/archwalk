/**
 * A system diagram as data. Nodes sit on a grid of tiers (columns in the wide
 * layout, rows in the narrow one) and lanes (positions within a tier); edges
 * join nodes; flows are narrated walks through the system, each step naming
 * the nodes and edges it uses.
 */

/** What a node is. It picks the shape: stores get a lid, clusters are stacked, clients a title bar, externals are dashed. */
export type ArchNodeKind = 'client' | 'service' | 'worker' | 'store' | 'queue' | 'external' | 'cluster';

/** Free-form data for the host application (sources, review state, ...); archwalk ignores it. */
export type Meta = Record<string, unknown>;

/** A component of the system. */
export interface ArchNode {
  /** Unique among nodes; edges and flow steps refer to it. */
  id: string;
  /** Shown in the box; wraps onto two lines when long. */
  label: string;
  kind: ArchNodeKind;
  /** Grid column in the wide layout (row in the narrow one). */
  tier: number;
  /** Position within the tier (row in the wide layout). Two nodes may not share a tier and lane. */
  lane: number;
  /** One sentence for the text list that mirrors the drawing. */
  description: string;
  /** Shown as built, or drawn as planned / design-only. */
  status?: 'built' | 'planned' | 'design';
  /** Id of an ArchGroup that encloses this node. */
  group?: string;
  meta?: Meta;
}

/** A connection. The drawing shows its number; the text list explains it. */
export interface ArchEdge {
  /** Unique among edges; flow steps refer to it. */
  id: string;
  /** Id of the node it starts at. */
  from: string;
  /** Id of the node it points to. */
  to: string;
  /** What travels along it, e.g. "lookup". */
  label?: string;
  /** e.g. HTTPS, gRPC. */
  protocol?: string;
  /** Dashed when false (async, periodic or best-effort). */
  sync?: boolean;
  meta?: Meta;
}

/** A labelled box drawn around the nodes that name it. */
export interface ArchGroup {
  id: string;
  label: string;
}

/** One step of a narrated flow: which nodes and edges are active, and what happens. */
export interface FlowStep {
  /** Unique within its flow. */
  id: string;
  /** A word or two, shown in the step list. */
  title: string;
  /** What happens, shown while the step is current. */
  text: string;
  /** Ids of the nodes this step lights. */
  nodes: string[];
  /** Ids of the edges this step lights and numbers. */
  edges: string[];
}

/** A narrated walk through the system, e.g. "Follow a link". */
export interface ArchFlow {
  id: string;
  title: string;
  steps: FlowStep[];
}

/** The whole diagram. */
export interface ArchitectureSpec {
  id: string;
  /** The accessible name of the drawing. */
  title: string;
  /** One or two sentences: the figure's caption and its description for screen readers. */
  caption: string;
  groups: ArchGroup[];
  nodes: ArchNode[];
  edges: ArchEdge[];
  flows: ArchFlow[];
  meta?: Meta;
}
