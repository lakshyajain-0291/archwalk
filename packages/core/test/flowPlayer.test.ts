import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FlowPlayer } from '../src';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const visiblePlayer = (count = 3, interval = 1000) => new FlowPlayer(count, { interval, visible: true });

describe('FlowPlayer', () => {
  it('advances one step per interval and wraps around', () => {
    const p = visiblePlayer();
    vi.advanceTimersByTime(1000);
    expect(p.getState().index).toBe(1);
    vi.advanceTimersByTime(2000);
    expect(p.getState().index).toBe(0);
  });

  it('does not run while off screen, held, paused or in a hidden tab', () => {
    for (const stop of ['visible', 'held', 'playing', 'tabVisible'] as const) {
      const p = visiblePlayer();
      if (stop === 'visible') p.setVisible(false);
      if (stop === 'held') p.setHeld(true);
      if (stop === 'playing') p.pause();
      if (stop === 'tabVisible') p.setTabVisible(false);
      vi.advanceTimersByTime(5000);
      expect(p.getState()).toMatchObject({ index: 0, running: false });
    }
  });

  it('does not start on its own when autoplay is off (reduced motion)', () => {
    const p = new FlowPlayer(3, { interval: 1000, visible: true, autoplay: false });
    vi.advanceTimersByTime(5000);
    expect(p.getState().index).toBe(0);
    p.play();
    vi.advanceTimersByTime(1000);
    expect(p.getState().index).toBe(1);
  });

  it('never runs with a single step', () => {
    expect(visiblePlayer(1).getState().running).toBe(false);
  });

  it('jump wraps in both directions and restarts the step timer', () => {
    const p = visiblePlayer(4);
    vi.advanceTimersByTime(900);
    p.jump(-1);
    expect(p.getState().index).toBe(3);
    vi.advanceTimersByTime(900);
    expect(p.getState().index).toBe(3);
    vi.advanceTimersByTime(100);
    expect(p.getState().index).toBe(0);
  });

  it('returns to the first step when the count shrinks below the index', () => {
    const p = visiblePlayer(5);
    p.jump(4);
    p.setCount(2);
    expect(p.getState()).toMatchObject({ index: 0, count: 2 });
  });

  it('notifies subscribers with a new state object, and stops after unsubscribe', () => {
    const p = visiblePlayer();
    const seen: number[] = [];
    const off = p.subscribe((s) => seen.push(s.index));
    const before = p.getState();
    p.next();
    expect(p.getState()).not.toBe(before);
    off();
    p.next();
    expect(seen).toEqual([1]);
  });

  it('stops after destroy', () => {
    const p = visiblePlayer();
    p.destroy();
    vi.advanceTimersByTime(5000);
    expect(p.getState().index).toBe(0);
  });
});
