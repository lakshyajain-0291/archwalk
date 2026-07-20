import { FlowWalkthrough } from '@archwalk/react';
import { themeCss } from 'archwalk';
import { spec } from './spec';

export function Diagram() {
  return (
    <>
      {/* The default look; or style the class names yourself. */}
      <style>{themeCss('paper')}</style>
      <FlowWalkthrough spec={spec} figureClassName="aw-paper" />
    </>
  );
}
