/**
 * Optional 3D models. This entry has no three.js in it: Model3D loads the
 * scene (and three.js with it) only when it renders. Hand-made scenes build
 * on the primitives in '@archwalk/react/three/kit'.
 */
export { AutoScene, Model3D, SCENE_FAILED } from './Model3D';
export type { Model3DProps } from './Model3D';
export { placeNodes, routeEdge } from './autoLayout';
export type { Placed } from './autoLayout';
export { canUseWebGL, isLowEndDevice, SceneErrorBoundary, sceneUnavailableReason } from './guards';
export { colorFor, PALETTES, tone } from './types';
export type { ScenePalette, SceneProps, SceneTheme, V3 } from './types';
