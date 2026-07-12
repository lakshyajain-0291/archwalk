import { lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react';
import type { ArchitectureSpec, Highlight } from 'archwalk';
import { usePrefersReducedMotion } from '../hooks';
import { SceneErrorBoundary, sceneUnavailableReason } from './guards';
import type { SceneProps, SceneTheme } from './types';

/** Built from the spec when no hand-made scene is given. Its own chunk, with three.js. */
export const AutoScene = lazy(() => import('./AutoScene'));

export const SCENE_FAILED = 'The 3D model stopped working in this browser.';

export interface Model3DProps {
  spec: ArchitectureSpec;
  /** A lazily loaded scene (React.lazy(() => import('./my-scene'))); defaults to the auto scene. */
  scene?: ComponentType<SceneProps>;
  theme: SceneTheme;
  /** Nodes and edges the current step uses. */
  lit?: Highlight;
  flowId?: string | null;
  stepId?: string | null;
  /** Class on the container the canvas fills (give it a height). */
  className?: string;
  /** Shown while the scene and three.js download. */
  loading?: ReactNode;
  /** Shown instead of the model when WebGL is missing, the device saves data, or the scene throws. */
  fallback?: (message: string) => ReactNode;
  /** Rendered inside the container after the canvas (e.g. a hint). */
  children?: ReactNode;
}

const toSet = (v: Highlight['nodes'] | undefined) => (v instanceof Set ? new Set(v) : new Set(v ?? []));

/**
 * A 3D model of the system, loaded only when rendered. It checks for WebGL
 * and low-end devices first, survives a scene that throws, and passes the
 * reduced-motion preference to the scene.
 */
export function Model3D({ spec, scene: Scene = AutoScene, theme, lit, flowId = null, stepId = null, className, loading = null, fallback, children }: Model3DProps) {
  const reduced = usePrefersReducedMotion();
  const [failed, setFailed] = useState(false);
  const [reason] = useState(sceneUnavailableReason);
  if (reason || failed) return fallback ? <>{fallback(failed ? SCENE_FAILED : (reason as string))}</> : null;
  return (
    <div className={className}>
      <SceneErrorBoundary onError={() => setFailed(true)}>
        <Suspense fallback={loading}>
          <Scene
            spec={spec}
            theme={theme}
            litNodes={toSet(lit?.nodes)}
            litEdges={toSet(lit?.edges)}
            flowId={flowId}
            stepId={stepId}
            reducedMotion={reduced}
          />
        </Suspense>
      </SceneErrorBoundary>
      {children}
    </div>
  );
}
