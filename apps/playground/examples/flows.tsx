import { ArchitectureFigure, FlowStepper, useFlowWalk } from '@archwalk/react';
import { spec } from './spec';

// Your own layout: the hook holds the state, the figure and the stepper read it.
export function CustomWalkthrough() {
  const walk = useFlowWalk(spec, { autoplay: true, interval: 4000 });
  return (
    <div ref={walk.player?.ref} {...walk.player?.holdProps} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16 }}>
      <ArchitectureFigure
        spec={spec}
        className="aw-paper"
        lit={walk.step}
        stepNumber={walk.stepIndex === null ? undefined : walk.stepIndex + 1}
        pulse
      />
      <FlowStepper walk={walk} />
    </div>
  );
}
