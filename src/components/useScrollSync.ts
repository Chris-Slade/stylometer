import { useCallback, useRef } from 'react';

/** Mirrors `scrollTop` between two equally tall scroll containers without feedback loops. */
export function useScrollSync() {
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const leader = useRef<HTMLDivElement | null>(null);
  const release = useRef(0);

  const follow = useCallback(
    (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
      if (!from || !to) return;
      if (leader.current && leader.current !== from) return;
      leader.current = from;
      to.scrollTop = from.scrollTop;
      cancelAnimationFrame(release.current);
      release.current = requestAnimationFrame(() => {
        leader.current = null;
      });
    },
    [],
  );

  const onLeftScroll = useCallback(
    () => follow(left.current, right.current),
    [follow],
  );
  const onRightScroll = useCallback(
    () => follow(right.current, left.current),
    [follow],
  );

  return { left, right, onLeftScroll, onRightScroll };
}
