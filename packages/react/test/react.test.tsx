import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { layoutDiagram, renderSvg } from 'archwalk';
import { ArchitectureFigure, FlowWalkthrough } from '../src';
import { URL_SHORTENER as spec } from './spec';

const boxes = (root: ParentNode) =>
  [...root.querySelectorAll('rect.n-box')].map((r) => ['x', 'y', 'width', 'height'].map((a) => r.getAttribute(a)).join(','));

describe('ArchitectureFigure', () => {
  it('draws the same boxes as renderSvg at the same width', () => {
    const { container } = render(<ArchitectureFigure spec={spec} />);
    const doc = new DOMParser().parseFromString(renderSvg(spec, { width: 900 }), 'image/svg+xml');
    expect(boxes(container)).toEqual(boxes(doc));
    expect(boxes(container).length).toBeGreaterThanOrEqual(spec.nodes.length);
  });

  it('sizes the svg to the layout', () => {
    const { container } = render(<ArchitectureFigure spec={spec} theme="blueprint" />);
    const l = layoutDiagram(spec, 900, { nodeHeight: 64 });
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe(`0 0 ${l.width} ${l.height}`);
  });

  it('calls onSelect with the node id when a node is clicked', () => {
    const onSelect = vi.fn();
    const { container } = render(<ArchitectureFigure spec={spec} onSelect={onSelect} />);
    fireEvent.click(container.querySelectorAll('rect.n-hit')[1]);
    expect(onSelect).toHaveBeenCalledWith(spec.nodes[1].id);
  });

  it('has no hit boxes without onSelect, and an accessible name', () => {
    render(<ArchitectureFigure spec={spec} />);
    expect(document.querySelector('rect.n-hit')).toBeNull();
    const img = screen.getByRole('img');
    const t = img.getAttribute('aria-labelledby')!;
    const d = img.getAttribute('aria-describedby')!;
    expect(document.getElementById(t)?.tagName).toBe('title');
    expect(document.getElementById(t)?.textContent).toContain(spec.title);
    expect(document.getElementById(d)?.textContent).toBe(spec.caption);
  });

  it('draws no pulse under reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (q: string) => ({ matches: q.includes('reduce'), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
    );
    const step = spec.flows[0].steps[0];
    const { container } = render(<ArchitectureFigure spec={spec} lit={step} pulse />);
    expect(container.querySelector('.e-pulse')).toBeNull();
  });
});

describe('FlowWalkthrough', () => {
  const live = () => document.querySelector('[aria-live]')!.textContent;

  it('starts at the overview and announces each step', () => {
    render(<FlowWalkthrough spec={spec} />);
    expect(live()).toBe('Overview');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const first = spec.flows[0].steps[0];
    expect(live()).toBe(`Step 1 of ${spec.flows[0].steps.length}: ${first.title}`);
    expect(screen.getByRole('button', { current: 'step' }).textContent).toContain('1');
  });

  it('lights the step and numbers only its connections', () => {
    const { container } = render(<FlowWalkthrough spec={spec} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const step = spec.flows[0].steps[0];
    expect(container.querySelectorAll('.e-mark-n')).toHaveLength(step.edges.length);
    expect([...container.querySelectorAll('.e-mark-n')].every((t) => t.textContent === '1')).toBe(true);
  });

  it('moves with the arrow keys and stops at the last step', () => {
    render(<FlowWalkthrough spec={spec} />);
    const list = screen.getByRole('list');
    const n = spec.flows[0].steps.length;
    for (let i = 0; i < n + 2; i++) fireEvent.keyDown(list, { key: 'ArrowRight' });
    expect(live()).toContain(`Step ${n} of ${n}`);
    fireEvent.keyDown(list, { key: 'ArrowLeft' });
    expect(live()).toContain(`Step ${n - 1} of ${n}`);
  });

  it('exposes autoplay as one focused button with the current action', () => {
    render(<FlowWalkthrough spec={spec} autoplay />);
    const pause = screen.getByRole('button', { name: 'Pause' });
    act(() => pause.focus());
    expect(pause.hasAttribute('aria-pressed')).toBe(false);

    fireEvent.click(pause);
    const play = screen.getByRole('button', { name: 'Play' });
    expect(play).toBe(pause);
    expect(document.activeElement).toBe(play);
    expect(play.hasAttribute('aria-pressed')).toBe(false);

    fireEvent.click(play);
    expect(screen.getByRole('button', { name: 'Pause' })).toBe(pause);
    expect(document.activeElement).toBe(pause);
    expect(pause.hasAttribute('aria-pressed')).toBe(false);
  });

  it('advances on its own with autoplay, and Pause stops it', () => {
    vi.useFakeTimers();
    try {
      render(<FlowWalkthrough spec={spec} autoplay interval={1000} />);
      expect(live()).toContain('Step 1 of');
      act(() => void vi.advanceTimersByTime(1000));
      expect(live()).toContain('Step 2 of');
      fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
      act(() => void vi.advanceTimersByTime(5000));
      expect(live()).toContain('Step 2 of');
    } finally {
      vi.useRealTimers();
    }
  });
});
