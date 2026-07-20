import { Model3D } from '@archwalk/react/three';
import { spec } from './spec';

// three.js downloads only when this renders. Without `scene`, the model is built from the spec.
export function SystemModel() {
  return (
    <Model3D
      spec={spec}
      theme="paper"
      className="model" // give it a height: the canvas fills it
      loading={<p>Loading the 3D model.</p>}
      fallback={(reason) => <p>{reason} The drawing shows the same system.</p>}
    />
  );
}

// A hand-made scene instead: const Scene = lazy(() => import('./my-scene')); <Model3D scene={Scene} ... />
