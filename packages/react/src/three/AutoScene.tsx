import { useMemo } from 'react';
import type { ArchEdge } from 'archwalk';
import { FloorGrid, Label, Link, Pulse, Stage, WireBox, WireDrum } from './kit';
import { placeNodes, routeEdge, type Placed } from './autoLayout';
import { PALETTES, colorFor, tone, type SceneProps, type V3 } from './types';

function Shape({ p, color, fill }: { p: Placed; color: string; fill: string }) {
  const [x, , z] = p.at;
  const { kind, status } = p.node;
  const dashed = kind === 'external' || status === 'planned' || status === 'design';
  switch (kind) {
    case 'store':
      return <WireDrum at={[x, 0.35, z]} radius={0.55} height={0.7} color={color} fill={fill} />;
    case 'cluster':
      return (
        <>
          {[0, 1, 2].map((i) => (
            <WireBox key={i} at={[x, 0.17 + i * 0.35, z]} size={[1.3, 0.3, 0.9]} color={color} fill={fill} />
          ))}
        </>
      );
    case 'queue':
      return <WireBox at={[x, 0.2, z]} size={[1.6, 0.4, 0.6]} color={color} fill={fill} />;
    case 'client':
      return <WireBox at={[x, 0.45, z]} size={[1.3, 0.9, 0.12]} color={color} fill={fill} />;
    default:
      return <WireBox at={[x, 0.35, z]} size={[1.4, 0.7, 1]} color={color} fill={fill} dashed={dashed} />;
  }
}

/**
 * A default model built from the spec alone, for systems without a hand-made
 * scene: tiers along x, lanes along z, a shape per kind (stores are drums,
 * clusters stacked boxes, queues long and low, clients upright panels),
 * edges routed on the floor, and pulses along the current step's edges.
 */
export default function AutoScene({ spec, theme, litNodes, litEdges, reducedMotion }: SceneProps) {
  const p = PALETTES[theme];
  const placed = useMemo(() => (spec ? placeNodes(spec) : new Map<string, Placed>()), [spec]);
  const routes = useMemo(
    () => (spec ? spec.edges.map((e) => ({ edge: e, points: routeEdge(e, placed) })).filter((r): r is { edge: ArchEdge; points: V3[] } => r.points !== null) : []),
    [spec, placed],
  );
  if (!spec) return null;
  const xs = [...placed.values()].map((v) => v.at[0]);
  const zs = [...placed.values()].map((v) => v.at[2]);
  const extent = Math.max(Math.max(...xs) - Math.min(...xs) + 2, (Math.max(...zs) - Math.min(...zs) + 2) * 1.4, 6);
  const animating = !reducedMotion && litEdges.size > 0;
  return (
    <Stage theme={theme} animating={animating} zoom={Math.min(70, 640 / extent)}>
      <FloorGrid size={Math.ceil(extent + 4)} color={p.dim} />
      {routes.map(({ edge, points }) => {
        const t = tone(edge.id, litEdges);
        return (
          <group key={edge.id}>
            <Link points={points} color={colorFor(t, p)} dashed={edge.sync === false} width={t === 'lit' ? 2 : 1.25} />
            {t === 'lit' && !reducedMotion && <Pulse points={points} color={p.rev} />}
          </group>
        );
      })}
      {[...placed.values()].map((v) => {
        const t = tone(v.node.id, litNodes);
        return (
          <group key={v.node.id}>
            <Shape p={v} color={colorFor(t, p)} fill={t === 'lit' ? p.fill : p.ground} />
            <Label at={[v.at[0], v.top + 0.35, v.at[2]]} text={v.node.label} state={t} />
          </group>
        );
      })}
    </Stage>
  );
}
