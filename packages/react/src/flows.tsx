import { useState, type KeyboardEvent, type ReactNode } from 'react';
import type { ArchFlow, ArchitectureSpec, FlowStep, ThemeName, DiagramTheme } from 'archwalk';
import { ArchitectureFigure } from './ArchitectureFigure';
import { useFlowPlayer } from './hooks';

export interface FlowWalkOptions {
  /** Advance on a timer (holding on hover/focus, pausing off screen; never under reduced motion). */
  autoplay?: boolean;
  /** Milliseconds per step when autoplaying (default 3600). */
  interval?: number;
}

export interface FlowWalk {
  flows: ArchFlow[];
  flowIndex: number;
  flow: ArchFlow | undefined;
  /** The current step, or null for the overview (never null while autoplaying). */
  stepIndex: number | null;
  step: FlowStep | undefined;
  count: number;
  selectFlow: (i: number) => void;
  /** Go to a step (clamped), or null for the overview. */
  goTo: (i: number | null) => void;
  next: () => void;
  previous: () => void;
  /** Arrow keys move between steps; spread on the stepper. */
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void;
  /** Present when autoplay is on. */
  player?: ReturnType<typeof useFlowPlayer<HTMLDivElement>>;
}

/** State for walking a spec's flows one step at a time. */
export function useFlowWalk(spec: ArchitectureSpec, { autoplay = false, interval }: FlowWalkOptions = {}): FlowWalk {
  const [flowIndex, setFlowIndex] = useState(0);
  const [manual, setManual] = useState<number | null>(null);
  const flow = spec.flows[flowIndex];
  const count = flow?.steps.length ?? 0;
  const player = useFlowPlayer<HTMLDivElement>(autoplay ? count : 0, interval);
  const stepIndex = autoplay && count ? player.index : manual;
  const clamp = (i: number) => Math.max(0, Math.min(count - 1, i));

  const goTo = (i: number | null) => {
    if (autoplay) {
      if (i !== null) player.jump(clamp(i));
    } else setManual(i === null ? null : clamp(i));
  };
  const next = () => goTo(stepIndex === null ? 0 : stepIndex + 1);
  const previous = () => goTo(stepIndex === null || stepIndex === 0 ? (autoplay ? 0 : null) : stepIndex - 1);

  return {
    flows: spec.flows,
    flowIndex,
    flow,
    stepIndex,
    step: flow && stepIndex !== null ? flow.steps[stepIndex] : undefined,
    count,
    selectFlow: (i) => {
      setFlowIndex(i);
      if (autoplay) player.jump(0);
      else setManual(0);
    },
    goTo,
    next,
    previous,
    onKeyDown: (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        previous();
      }
    },
    player: autoplay ? player : undefined,
  };
}

/**
 * The steps of a flow as a numbered list with Back and Next. The step number
 * is printed, not shown by colour alone; a live region announces each change.
 * Unstyled apart from class names (aw-stepper, aw-step, ...).
 */
export function FlowStepper({ walk, className = 'aw-stepper' }: { walk: FlowWalk; className?: string }) {
  const { flow, flows, flowIndex, stepIndex, count, player } = walk;
  if (!flow) return null;
  return (
    <div className={className} onKeyDown={walk.onKeyDown}>
      {flows.length > 1 && (
        <div className="aw-flows" role="group" aria-label="Flows">
          {flows.map((f, i) => (
            <button key={f.id} type="button" aria-pressed={i === flowIndex} onClick={() => walk.selectFlow(i)}>
              {f.title}
            </button>
          ))}
        </div>
      )}
      <ol className="aw-steps" aria-label={`${flow.title}, steps`}>
        {flow.steps.map((s, i) => (
          <li key={s.id} className="aw-step" data-active={i === stepIndex}>
            <button type="button" aria-current={i === stepIndex ? 'step' : undefined} onClick={() => walk.goTo(i === stepIndex && !player ? null : i)}>
              <span className="aw-step-n">{i + 1}</span> <span className="aw-step-title">{s.title}</span>
            </button>
            {i === stepIndex && <p className="aw-step-text">{s.text}</p>}
          </li>
        ))}
      </ol>
      <div className="aw-nav">
        <button type="button" onClick={walk.previous} disabled={stepIndex === null || (Boolean(player) && stepIndex === 0)}>
          Back
        </button>
        <span className="aw-count" aria-live="polite" aria-atomic="true">
          {stepIndex === null ? 'Overview' : `Step ${stepIndex + 1} of ${count}: ${flow.steps[stepIndex].title}`}
        </span>
        <button type="button" onClick={walk.next} disabled={stepIndex === count - 1}>
          {stepIndex === null ? 'Start' : 'Next'}
        </button>
        {player && (
          <button type="button" aria-pressed={!player.playing} onClick={() => player.setPlaying(!player.playing)}>
            {player.playing ? 'Pause' : 'Play'}
          </button>
        )}
      </div>
    </div>
  );
}

export interface FlowWalkthroughProps extends FlowWalkOptions {
  spec: ArchitectureSpec;
  theme?: ThemeName | DiagramTheme;
  /** Class on the <svg> (style it, or embed themeCss from archwalk). */
  figureClassName?: string;
  className?: string;
  /** Shown under the figure (default: the spec's caption). */
  caption?: ReactNode;
}

/** A figure with its flows: each step lights the parts it uses and numbers its connections. */
export function FlowWalkthrough({ spec, theme, figureClassName, className = 'aw-walkthrough', caption, ...options }: FlowWalkthroughProps) {
  const walk = useFlowWalk(spec, options);
  const { step, stepIndex, player } = walk;
  return (
    <div className={className} ref={player?.ref} {...player?.holdProps}>
      <figure className="aw-figure">
        <ArchitectureFigure
          spec={spec}
          theme={theme}
          className={figureClassName}
          description=""
          lit={step}
          pulse={Boolean(step)}
          markers={Boolean(step)}
          stepNumber={step && stepIndex !== null ? stepIndex + 1 : undefined}
          preferWide
        />
        <figcaption>{caption ?? spec.caption}</figcaption>
      </figure>
      <FlowStepper walk={walk} />
    </div>
  );
}
