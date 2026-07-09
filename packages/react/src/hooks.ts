import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react';
import { FlowPlayer, neighbourhood, type ArchitectureSpec } from 'archwalk';

const REDUCED = '(prefers-reduced-motion: reduce)';

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(REDUCED).matches;

/** The OS reduced-motion preference, updated live. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(prefersReducedMotion);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mql = window.matchMedia(REDUCED);
    const onChange = () => setReduced(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/** Content-box width of an element, tracked with ResizeObserver (0 until measured). */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, width };
}

/**
 * Selection shared by a diagram's SVG and its text list. The list is the
 * keyboard surface: one tab stop, arrow keys move and select, Escape clears.
 * The SVG mirrors the selection and accepts pointer selection.
 */
export function useDiagramSelection(spec: ArchitectureSpec) {
  const [selected, setSelected] = useState<string | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const ids = useMemo(() => [...spec.nodes].sort((a, b) => a.tier - b.tier || a.lane - b.lane).map((n) => n.id), [spec]);
  const lit = useMemo(() => neighbourhood(spec, selected), [spec, selected]);

  const select = useCallback(
    (id: string | null) => {
      setSelected((cur) => (cur === id ? null : id));
      if (id) setFocusIndex(Math.max(0, ids.indexOf(id)));
    },
    [ids],
  );

  const move = (index: number) => {
    const i = (index + ids.length) % ids.length;
    setFocusIndex(i);
    setSelected(ids[i]);
    itemRefs.current[i]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () => move(focusIndex + 1),
      ArrowRight: () => move(focusIndex + 1),
      ArrowUp: () => move(focusIndex - 1),
      ArrowLeft: () => move(focusIndex - 1),
      Home: () => move(0),
      End: () => move(ids.length - 1),
      Escape: () => setSelected(null),
    };
    const run = keys[e.key];
    if (run) {
      e.preventDefault();
      run();
    }
  };

  const itemProps = (id: string) => {
    const i = ids.indexOf(id);
    return {
      ref: (el: HTMLElement | null) => {
        itemRefs.current[i] = el;
      },
      tabIndex: i === focusIndex ? 0 : -1,
      'aria-pressed': selected === id,
      onClick: () => select(id),
      onKeyDown,
      onFocus: () => setFocusIndex(i),
    };
  };

  return { ids, selected, select, lit, itemProps };
}

export type DiagramSelection = ReturnType<typeof useDiagramSelection>;

export interface FlowPlayerBinding<T extends HTMLElement> {
  /** Attach to the element that holds the figure and its controls. */
  ref: React.RefObject<T>;
  index: number;
  /** True while steps are advancing on their own. */
  running: boolean;
  /** The visitor's choice: false after Pause, true after Play. */
  playing: boolean;
  setPlaying: (on: boolean) => void;
  jump: (i: number) => void;
  /** Spread on the container: hovering or focusing inside holds the current step. */
  holdProps: {
    onPointerEnter: () => void;
    onPointerLeave: () => void;
    onFocus: () => void;
    onBlur: (e: React.FocusEvent) => void;
  };
}

/**
 * React binding for archwalk's FlowPlayer: one step every `interval` ms,
 * holding while the pointer or focus is inside, pausing off screen and in
 * background tabs, and never starting on its own under reduced motion.
 */
export function useFlowPlayer<T extends HTMLElement>(count: number, interval = 3600): FlowPlayerBinding<T> {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<T>(null);
  const [player] = useState(() => new FlowPlayer(count, { interval, autoplay: !reduced }));
  const state = useSyncExternalStore(player.subscribe, player.getState, player.getState);

  useEffect(() => {
    if (reduced) player.pause();
  }, [reduced, player]);

  useEffect(() => player.setCount(count), [count, player]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const detach = player.attach(el);
    // Not visible once unmounted, which also stops the timer. (No destroy():
    // StrictMode re-runs effects on the same player.)
    return () => {
      detach();
      player.setVisible(false);
    };
  }, [player]);

  const holdProps = useMemo(
    () => ({
      onPointerEnter: () => player.setHeld(true),
      onPointerLeave: () => player.setHeld(false),
      onFocus: () => player.setHeld(true),
      onBlur: (e: React.FocusEvent) => {
        if (!ref.current?.contains(e.relatedTarget as Node | null)) player.setHeld(false);
      },
    }),
    [player],
  );

  return { ref, index: state.index, running: state.running, playing: state.playing, setPlaying: player.setPlaying, jump: player.jump, holdProps };
}
