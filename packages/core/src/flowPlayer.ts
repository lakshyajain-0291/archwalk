/**
 * Plays a flow's steps in a loop, one step every `interval` ms, with no
 * framework. It advances only while it is playing, visible, not held (pointer
 * or focus inside) and in a visible tab, and only when there is more than one
 * step. Subscribe to re-render on change; `getState` returns a new object
 * after each change, so it works with React's useSyncExternalStore.
 */

export interface FlowPlayerState {
  index: number;
  count: number;
  /** The visitor's choice: false after pause(), true after play(). */
  playing: boolean;
  /** True while steps are advancing on their own. */
  running: boolean;
  visible: boolean;
  held: boolean;
  tabVisible: boolean;
}

export interface FlowPlayerOptions {
  /** Milliseconds per step (default 3600). */
  interval?: number;
  /** Start playing (default true). Pass false when the visitor prefers reduced motion. */
  autoplay?: boolean;
  /** Start as visible; attach() then tracks it (default false). */
  visible?: boolean;
}

export interface AttachOptions {
  /** Share of the element that must be on screen to count as visible (default 0.35). */
  threshold?: number;
}

type Listener = (state: FlowPlayerState) => void;

export class FlowPlayer {
  private s: FlowPlayerState;
  private readonly interval: number;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<Listener>();
  private detachers: Array<() => void> = [];

  constructor(count: number, options: FlowPlayerOptions = {}) {
    this.interval = options.interval ?? 3600;
    this.s = this.derive({
      index: 0,
      count: Math.max(0, count),
      playing: options.autoplay ?? true,
      visible: options.visible ?? false,
      held: false,
      tabVisible: typeof document === 'undefined' || document.visibilityState !== 'hidden',
    });
    this.schedule();
  }

  getState = (): FlowPlayerState => this.s;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  play = () => this.update({ playing: true });
  pause = () => this.update({ playing: false });
  setPlaying = (playing: boolean) => this.update({ playing });
  setHeld = (held: boolean) => this.update({ held });
  setVisible = (visible: boolean) => this.update({ visible });
  setTabVisible = (tabVisible: boolean) => this.update({ tabVisible });

  /** Change the number of steps; the index returns to 0 if it no longer exists. */
  setCount = (count: number) => {
    const c = Math.max(0, count);
    this.update({ count: c, index: this.s.index < c ? this.s.index : 0 });
  };

  /** Go to step i (wraps around in both directions). Restarts the step timer. */
  jump = (i: number) => {
    const c = this.s.count;
    if (c === 0) return;
    this.update({ index: ((i % c) + c) % c }, true);
  };

  next = () => this.jump(this.s.index + 1);
  previous = () => this.jump(this.s.index - 1);

  /**
   * Track whether `element` is on screen and whether the tab is visible.
   * Without IntersectionObserver the element counts as visible.
   */
  attach(element: Element, options: AttachOptions = {}): () => void {
    const off: Array<() => void> = [];
    if (typeof IntersectionObserver === 'undefined') {
      this.setVisible(true);
    } else {
      const io = new IntersectionObserver(([e]) => this.setVisible(e.isIntersecting), { threshold: options.threshold ?? 0.35 });
      io.observe(element);
      off.push(() => io.disconnect());
    }
    if (typeof document !== 'undefined') {
      const onVis = () => this.setTabVisible(document.visibilityState !== 'hidden');
      document.addEventListener('visibilitychange', onVis);
      off.push(() => document.removeEventListener('visibilitychange', onVis));
    }
    const detach = () => {
      off.forEach((f) => f());
      this.detachers = this.detachers.filter((d) => d !== detach);
    };
    this.detachers.push(detach);
    return detach;
  }

  /** Stop the timer, detach observers and drop listeners. */
  destroy() {
    this.clear();
    [...this.detachers].forEach((d) => d());
    this.listeners.clear();
  }

  private derive(s: Omit<FlowPlayerState, 'running'>): FlowPlayerState {
    return { ...s, running: s.playing && s.visible && !s.held && s.tabVisible && s.count > 1 };
  }

  private update(patch: Partial<Omit<FlowPlayerState, 'running'>>, restart = false) {
    const prev = this.s;
    const next = this.derive({ ...prev, ...patch });
    const changed = (Object.keys(next) as Array<keyof FlowPlayerState>).some((k) => next[k] !== prev[k]);
    if (!changed && !restart) return;
    this.s = next;
    if (restart || next.running !== prev.running || next.index !== prev.index) this.schedule();
    if (changed) this.listeners.forEach((l) => l(next));
  }

  private clear() {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = undefined;
  }

  private schedule() {
    this.clear();
    if (!this.s.running) return;
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.update({ index: (this.s.index + 1) % this.s.count });
    }, this.interval);
  }
}
