/**
 * Turns a layout into SVG elements as plain data. renderSvg serializes the
 * result to a string; @archwalk/react maps it to React elements. Both draw the
 * same elements at the same coordinates, so a static SVG and the interactive
 * figure never disagree.
 */
import { layoutDiagram, roundedPath, type DiagramLayout, type LayoutEdge, type LayoutNode } from './layout';
import type { ArchitectureSpec, ArchNodeKind } from './types';

export type AttrValue = string | number | boolean | undefined;

/** One SVG element. Attribute names are SVG names (`class`, `text-anchor`, `data-*`). */
export interface SvgElement {
  tag: string;
  attrs: Record<string, AttrValue>;
  /** Inline style, kept apart so a renderer can pass it as an object. */
  style?: Record<string, string | number>;
  children?: Array<SvgElement | string>;
  /** Stable identity among siblings (React key). */
  key?: string;
  /** Set on the transparent box over a node: clicking it selects this node id. */
  hit?: string;
}

export interface DiagramTheme {
  name: string;
  /** Height of a node box. */
  nodeHeight: number;
  /** Average label character width, used to decide when a label wraps onto two lines. */
  labelCharPx: number;
  /** Text inset from a node's left edge. */
  labelInset: number;
  /** Horizontal room a label must leave inside its box. */
  wrapInset: number;
  /** Baselines: one-line label, first of two lines, and the kind line. */
  labelY: { one: number; two: number; kind: number };
  upperCase: boolean;
  arrow: { size: number; spread: number };
  marker: 'square' | 'circle';
  /** Corner ticks on every node (shown by CSS on the selected one). */
  ticks: boolean;
  shapes: (n: LayoutNode) => SvgElement[];
}

export const KIND_LABEL: Record<ArchNodeKind, string> = {
  client: 'client',
  service: 'service',
  worker: 'worker',
  store: 'store',
  queue: 'queue',
  external: 'external service',
  cluster: 'node cluster',
};

const box = (n: LayoutNode, x: number, y: number, w: number, h: number, extra: Record<string, AttrValue> = {}): SvgElement => ({
  tag: 'rect',
  attrs: { class: 'n-box', 'data-kind': n.node.kind, 'data-status': n.node.status, x, y, width: w, height: h, ...extra },
});

const rule = (n: LayoutNode, d: string): SvgElement => ({
  tag: 'path',
  attrs: { class: 'n-box', 'data-kind': n.node.kind, 'data-status': n.node.status, d },
  style: { fill: 'none' },
});

/** Ruled paper: a two-sheet cluster, a lid on stores, a title bar on clients. */
export const paperTheme: DiagramTheme = {
  name: 'paper',
  nodeHeight: 60,
  labelCharPx: 7.7,
  labelInset: 12,
  wrapInset: 24,
  labelY: { one: 28, two: 23, kind: 46 },
  upperCase: false,
  arrow: { size: 7, spread: 0.42 },
  marker: 'square',
  ticks: false,
  shapes: (n) => {
    const { x, y, w, h, node } = n;
    if (node.kind === 'cluster') return [box(n, x + 6, y - 6, w - 6, h), box(n, x, y, w - 6, h)];
    if (node.kind === 'store' || node.kind === 'client') {
      const r = node.kind === 'store' ? 8 : 5;
      return [box(n, x, y, w, h), rule(n, `M ${x} ${y + r} H ${x + w}`)];
    }
    return [box(n, x, y, w, h)];
  },
};

/** Drafting sheet: a three-sheet cluster, a double-ruled store, a rounded client, revision ticks. */
export const blueprintTheme: DiagramTheme = {
  name: 'blueprint',
  nodeHeight: 64,
  labelCharPx: 8.6,
  labelInset: 14,
  wrapInset: 30,
  labelY: { one: 28, two: 24, kind: 48 },
  upperCase: true,
  arrow: { size: 8, spread: 0.36 },
  marker: 'circle',
  ticks: true,
  shapes: (n) => {
    const { x, y, w, h, node } = n;
    if (node.kind === 'cluster') {
      return [box(n, x + 7, y - 7, w - 7, h), box(n, x + 3.5, y - 3.5, w - 7, h), box(n, x, y, w - 7, h)];
    }
    if (node.kind === 'store') {
      return [box(n, x, y, w, h, { rx: 4 }), rule(n, `M ${x} ${y + 9} H ${x + w} M ${x} ${y + 14} H ${x + w}`)];
    }
    return [box(n, x, y, w, h, { rx: node.kind === 'client' ? 10 : 0 })];
  },
};

export const THEMES = { paper: paperTheme, blueprint: blueprintTheme } as const;
export type ThemeName = keyof typeof THEMES;

export const resolveTheme = (theme: ThemeName | DiagramTheme = 'paper'): DiagramTheme =>
  typeof theme === 'string' ? THEMES[theme] : theme;

/** Splits a label into at most two lines (the most even split) when it does not fit. */
export function wrapLabel(label: string, width: number, charPx: number): string[] {
  if (label.length * charPx <= width) return [label];
  const words = label.split(' ');
  let best: [string, string] = [label, ''];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      best = [a, b];
      bestDiff = diff;
    }
  }
  return best[1] ? best : [label];
}

function arrowhead(e: LayoutEdge, theme: DiagramTheme): SvgElement | null {
  const pts = e.points;
  if (pts.length < 2) return null;
  const tip = pts[pts.length - 1];
  const prev = pts[pts.length - 2];
  const angle = Math.atan2(tip.y - prev.y, tip.x - prev.x);
  const { size, spread } = theme.arrow;
  const p = (a: number) => `${tip.x - size * Math.cos(angle + a)},${tip.y - size * Math.sin(angle + a)}`;
  return { tag: 'polygon', attrs: { class: 'e-head', points: `${tip.x},${tip.y} ${p(spread)} ${p(-spread)}` } };
}

function ticks(n: LayoutNode, inset: number): SvgElement {
  const { x, y, h } = n;
  const w = n.w - inset;
  const t = 9;
  const o = 4;
  const d = [
    `M ${x - o} ${y - o + t} V ${y - o} H ${x - o + t}`,
    `M ${x + w + o - t} ${y - o} H ${x + w + o} V ${y - o + t}`,
    `M ${x + w + o} ${y + h + o - t} V ${y + h + o} H ${x + w + o - t}`,
    `M ${x - o + t} ${y + h + o} H ${x - o} V ${y + h + o - t}`,
  ].join(' ');
  return { tag: 'path', attrs: { class: 'n-tick', d } };
}

export interface Highlight {
  nodes: ReadonlySet<string> | readonly string[];
  edges: ReadonlySet<string> | readonly string[];
}

export interface DrawOptions {
  theme?: ThemeName | DiagramTheme;
  /** Nodes and edges to light; everything else is dimmed while any are lit. */
  lit?: Highlight;
  /** The selected node (adds data-selected to every node group when given, even as null). */
  selected?: string | null;
  /** Numbered connection markers (default true). */
  markers?: boolean;
  /** While a flow step plays, lit connections show this number and the rest show none. */
  stepNumber?: number;
  /** A dot travelling along each lit connection (SVG animateMotion). */
  pulse?: boolean;
  /** A second copy of each line for a draw-on animation (class e-draw, pathLength 1). */
  drawLines?: boolean;
  /** Add the transparent hit box over each node. */
  hits?: boolean;
}

const asSet = (v: ReadonlySet<string> | readonly string[] | undefined): ReadonlySet<string> =>
  v instanceof Set ? v : new Set(v as readonly string[] | undefined);

/** The drawing's elements (groups, edges, markers, nodes), in paint order, for a computed layout. */
export function drawLayout(layout: DiagramLayout, options: DrawOptions = {}): SvgElement[] {
  const theme = resolveTheme(options.theme);
  const litNodes = asSet(options.lit?.nodes);
  const litEdges = asSet(options.lit?.edges);
  const active = litNodes.size > 0 || litEdges.size > 0;
  const { stepNumber, markers = true } = options;
  const up = (s: string) => (theme.upperCase ? s.toUpperCase() : s);
  const out: SvgElement[] = [];

  for (const g of layout.groups) {
    out.push({
      tag: 'g',
      key: g.id,
      attrs: {},
      children: [
        { tag: 'rect', attrs: { class: 'g-box', x: g.x, y: g.y, width: g.w, height: g.h } },
        { tag: 'text', attrs: { class: 'g-label', x: g.x + 10, y: g.y + 16 }, children: [up(g.label)] },
      ],
    });
  }

  for (const e of layout.edges) {
    const on = litEdges.has(e.id);
    const d = roundedPath(e.points);
    const async = e.edge.sync === false;
    const children: SvgElement[] = [{ tag: 'path', attrs: { class: 'e-line', 'data-async': async, d } }];
    if (options.drawLines) {
      children.push({ tag: 'path', attrs: { class: 'e-draw', 'data-async': async, d, pathLength: 1 }, style: on ? { opacity: 0 } : undefined });
    }
    const head = arrowhead(e, theme);
    if (head) children.push(head);
    if (on && options.pulse) {
      children.push({
        tag: 'circle',
        attrs: { class: 'e-pulse', r: 3.5 },
        children: [{ tag: 'animateMotion', attrs: { dur: '1.6s', repeatCount: 'indefinite', path: d } }],
      });
    }
    out.push({ tag: 'g', key: e.id, attrs: { 'data-lit': on, 'data-dim': active && !on }, children });
  }

  for (const e of layout.edges) {
    const on = litEdges.has(e.id);
    if (!markers || (stepNumber !== undefined && !on)) continue;
    const { x, y } = e.marker;
    const shape: SvgElement =
      theme.marker === 'circle'
        ? { tag: 'circle', attrs: { class: 'e-mark', cx: x, cy: y, r: 11 } }
        : { tag: 'rect', attrs: { class: 'e-mark', x: x - 10, y: y - 10, width: 20, height: 20 } };
    out.push({
      tag: 'g',
      key: `m-${e.id}`,
      attrs: { 'data-lit': on, 'data-dim': active && !on },
      children: [shape, { tag: 'text', attrs: { class: 'e-mark-n', x, y: y + 4.2, 'text-anchor': 'middle' }, children: [String(stepNumber ?? e.index)] }],
    });
  }

  for (const n of layout.nodes) {
    const on = litNodes.has(n.id);
    const lines = wrapLabel(up(n.node.label), n.w - theme.wrapInset, theme.labelCharPx);
    const kind = n.node.status === 'planned' ? 'planned' : KIND_LABEL[n.node.kind];
    const children: SvgElement[] = [...theme.shapes(n)];
    if (theme.ticks) children.push(ticks(n, n.node.kind === 'cluster' ? 7 : 0));
    lines.forEach((line, i) => {
      const y = n.y + (lines.length > 1 ? theme.labelY.two + i * 17 : theme.labelY.one);
      children.push({ tag: 'text', key: line, attrs: { class: 'n-label', x: n.x + theme.labelInset, y }, children: [line] });
    });
    if (lines.length === 1) {
      children.push({ tag: 'text', attrs: { class: 'n-kind', x: n.x + theme.labelInset, y: n.y + theme.labelY.kind }, children: [kind] });
    }
    if (options.hits) {
      children.push({ tag: 'rect', hit: n.id, attrs: { class: 'n-hit', x: n.x, y: n.y, width: n.w, height: n.h, 'aria-hidden': true } });
    }
    const attrs: Record<string, AttrValue> = { 'data-lit': on, 'data-dim': active && !on };
    if (options.selected !== undefined) attrs['data-selected'] = options.selected === n.id;
    out.push({ tag: 'g', key: n.id, attrs, children });
  }
  return out;
}

/** Lays out and draws a spec at a width with a theme's node height. */
export function drawDiagram(spec: ArchitectureSpec, width: number, options: DrawOptions = {}) {
  const theme = resolveTheme(options.theme);
  const layout = layoutDiagram(spec, width, { nodeHeight: theme.nodeHeight });
  return { layout, elements: drawLayout(layout, options) };
}

/** A one-sentence text alternative for the drawing. */
export const describeDiagram = (spec: ArchitectureSpec) =>
  `${spec.title}. ${spec.nodes.length} components and ${spec.edges.length} connections.`;
