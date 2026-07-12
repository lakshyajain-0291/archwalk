import type { ArchEdge, ArchNode, ArchitectureSpec } from 'archwalk';
import type { V3 } from './types';

/** Where the auto scene puts things. No three.js: plain numbers. */

/** Spacing between tiers (x) and lanes (z), in scene units. */
const DX = 2.9;
const DZ = 2.1;

export interface Placed {
  node: ArchNode;
  at: V3;
  /** Top of the shape, for labels and edge anchors. */
  top: number;
}

/** Positions every node: tier → x, lane → z, both centred on the origin. */
export function placeNodes(spec: ArchitectureSpec): Map<string, Placed> {
  const tiers = [...new Set(spec.nodes.map((n) => n.tier))].sort((a, b) => a - b);
  const maxLane = Math.max(0, ...spec.nodes.map((n) => n.lane));
  const out = new Map<string, Placed>();
  for (const node of spec.nodes) {
    const x = (tiers.indexOf(node.tier) - (tiers.length - 1) / 2) * DX;
    const z = (node.lane - maxLane / 2) * DZ;
    const top = node.kind === 'cluster' ? 1.05 : node.kind === 'client' ? 0.9 : node.kind === 'queue' ? 0.4 : 0.7;
    out.set(node.id, { node, at: [x, 0, z], top });
  }
  return out;
}

/** An edge as an orthogonal route on the floor: out along x, across in z, in along x. */
export function routeEdge(edge: ArchEdge, nodes: Map<string, Placed>): V3[] | null {
  const a = nodes.get(edge.from);
  const b = nodes.get(edge.to);
  if (!a || !b) return null;
  const y = 0.25;
  const [ax, , az] = a.at;
  const [bx, , bz] = b.at;
  if (ax === bx || az === bz) return [[ax, y, az], [bx, y, bz]];
  const mx = (ax + bx) / 2;
  return [[ax, y, az], [mx, y, az], [mx, y, bz], [bx, y, bz]];
}

