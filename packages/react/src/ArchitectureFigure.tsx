import { createElement, useCallback, useId, type ReactNode, type Ref, type SVGAttributes } from 'react';
import {
  describeDiagram,
  drawLayout,
  layoutDiagram,
  resolveTheme,
  type ArchitectureSpec,
  type DiagramLayout,
  type DiagramTheme,
  type Highlight,
  type SvgElement,
  type ThemeName,
} from 'archwalk';
import { useElementWidth, usePrefersReducedMotion } from './hooks';

const REACT_NAMES: Record<string, string> = { class: 'className', 'text-anchor': 'textAnchor' };

function toReact(el: SvgElement | string, onSelect: ((id: string) => void) | undefined, key?: string): ReactNode {
  if (typeof el === 'string') return el;
  const props: Record<string, unknown> = { key: el.key ?? key };
  for (const [k, v] of Object.entries(el.attrs)) if (v !== undefined) props[REACT_NAMES[k] ?? k] = v;
  if (el.style) props.style = el.style;
  if (el.hit && onSelect) {
    const id = el.hit;
    props.onClick = () => onSelect(id);
  }
  const children = el.children?.map((c, i) => toReact(c, onSelect, String(i)));
  return createElement(el.tag, props, ...(children ?? []));
}

/** Width at which a scaled-down side-column figure is laid out, so tiers stay columns. */
const WIDE_AT = 760;
/** Below this the frame is too narrow to draw anything useful. */
const MIN_WIDTH = 240;

export interface ArchitectureFigureProps {
  spec: ArchitectureSpec;
  /** 'paper' (default), 'blueprint', or a custom DiagramTheme. */
  theme?: ThemeName | DiagramTheme;
  /** Nodes and edges to light; the rest dim while any are lit. */
  lit?: Highlight;
  /** Marks a node as selected (data-selected on every node group). */
  selected?: string | null;
  /** Makes nodes clickable. Keep a keyboard equivalent next to the figure (see useDiagramSelection). */
  onSelect?: (id: string) => void;
  /** Numbered connection markers (default true). */
  markers?: boolean;
  /** While a flow step plays, lit connections carry this number and the rest none. */
  stepNumber?: number;
  /** A dot travelling along lit connections. Never shown under reduced motion. */
  pulse?: boolean;
  /** Adds a second copy of each line (class e-draw) for a draw-on animation in CSS. */
  drawLines?: boolean;
  /** In a column narrower than 760 px, keep tiers as columns and scale the drawing down. */
  preferWide?: boolean;
  /** Class on the <svg>; style it, or use themeCss() from archwalk. */
  className?: string;
  /** Class on the measuring <div> around the svg. */
  frameClassName?: string;
  /** Receives the measuring <div>. */
  frameRef?: Ref<HTMLDivElement>;
  /** Accessible name, rendered as the SVG's <title> (default: the spec title and its counts). */
  label?: string;
  /** Longer text alternative, rendered as <desc> (default: the spec caption). Pass '' when the caption is already printed beside the figure. */
  description?: string;
  /** Extra room under the drawing, in layout px, for an overlay. */
  extraHeight?: number;
  /** Drawn on top of the figure, in its coordinates. */
  overlay?: (layout: DiagramLayout, height: number) => ReactNode;
  /** Other attributes for the <svg>. */
  svgProps?: SVGAttributes<SVGSVGElement> & Record<`data-${string}`, unknown>;
}

/**
 * An architecture diagram that follows its container's width: tiers as
 * columns when there is room, rows on a phone. It draws the same elements
 * as renderSvg in archwalk.
 */
export function ArchitectureFigure({
  spec,
  theme = 'paper',
  lit,
  selected,
  onSelect,
  markers = true,
  stepNumber,
  pulse = false,
  drawLines = false,
  preferWide = false,
  className,
  frameClassName,
  frameRef,
  label,
  description,
  extraHeight = 0,
  overlay,
  svgProps,
}: ArchitectureFigureProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const reduced = usePrefersReducedMotion();
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
      if (typeof frameRef === 'function') frameRef(el);
      else if (frameRef) (frameRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
    },
    [ref, frameRef],
  );
  const id = useId();
  const t = resolveTheme(theme);
  const scaled = preferWide && width >= 420 && width < WIDE_AT;
  const layout = width >= MIN_WIDTH ? layoutDiagram(spec, scaled ? WIDE_AT : width, { nodeHeight: t.nodeHeight }) : null;

  let svg: ReactNode = null;
  if (layout) {
    const height = layout.height + extraHeight;
    const desc = description ?? spec.caption;
    const elements = drawLayout(layout, { theme: t, lit, selected, markers, stepNumber, pulse: pulse && !reduced, drawLines, hits: Boolean(onSelect) });
    svg = (
      <svg
        className={className}
        width={scaled ? width : layout.width}
        height={scaled ? (height * width) / layout.width : height}
        viewBox={`0 0 ${layout.width} ${height}`}
        role="img"
        aria-labelledby={`${id}-t`}
        aria-describedby={desc ? `${id}-d` : undefined}
        {...svgProps}
      >
        <title id={`${id}-t`}>{label ?? describeDiagram(spec)}</title>
        {desc && <desc id={`${id}-d`}>{desc}</desc>}
        {elements.map((el, i) => toReact(el, onSelect, String(i)))}
        {overlay?.(layout, height)}
      </svg>
    );
  }
  return (
    <div className={frameClassName} ref={setRef}>
      {svg}
    </div>
  );
}
