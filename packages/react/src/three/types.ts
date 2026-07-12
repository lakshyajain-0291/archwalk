import type { ArchitectureSpec } from 'archwalk';

/** Types and palettes shared by 3D scenes. No three.js here: safe for initial bundles. */

/** Atlas blueprint and whiteprint, and Paper's light and dark pages. */
export type SceneTheme = 'blue' | 'white' | 'paper' | 'paper-dark';

export interface ScenePalette {
  ground: string;
  line: string;
  dim: string;
  rev: string;
  fill: string;
}

export const PALETTES: Record<SceneTheme, ScenePalette> = {
  blue: { ground: '#0c2c4c', line: '#e8f1fa', dim: '#5d7d9c', rev: '#ff7a1f', fill: '#123a61' },
  white: { ground: '#eef3f8', line: '#0e3a66', dim: '#9fb4c9', rev: '#d9560a', fill: '#dbe6f0' },
  paper: { ground: '#fdfdfc', line: '#16181d', dim: '#b9bec8', rev: '#1f4bb8', fill: '#f2f3f5' },
  'paper-dark': { ground: '#121418', line: '#e7e8eb', dim: '#4c525e', rev: '#93b2ff', fill: '#1b1e24' },
};

export interface SceneProps {
  /** The system being modelled (the auto scene builds itself from it; hand-placed scenes may ignore it). */
  spec?: ArchitectureSpec;
  theme: SceneTheme;
  /** Components and connections the current step uses; empty means nothing is singled out. */
  litNodes: Set<string>;
  litEdges: Set<string>;
  flowId: string | null;
  stepId: string | null;
  reducedMotion: boolean;
}

export type V3 = [number, number, number];

/** Whether a component reads as lit, dimmed or plain in the current step. */
export function tone(id: string, lit: Set<string>): 'lit' | 'dim' | 'plain' {
  if (lit.size === 0) return 'plain';
  return lit.has(id) ? 'lit' : 'dim';
}

export function colorFor(t: 'lit' | 'dim' | 'plain', p: ScenePalette) {
  return t === 'lit' ? p.rev : t === 'dim' ? p.dim : p.line;
}

