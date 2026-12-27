import { useEffect, useRef, useState } from 'react';

export function useSlides(enabled, advance, delay) {
  const [node, ref] = useState(null);
  const [paused, pause] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover, setHover] = useState(false);
  const next = useRef(advance);
  useEffect(() => { next.current = advance; });
  useEffect(() => {
    if (!node || !enabled || paused || hover) return;
    let timer;
    let visible = false;
    function schedule() {
      clearInterval(timer);
      if (visible && !document.hidden) timer = setInterval(() => next.current(), delay);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .35;
      schedule();
    }, { threshold: .35 });
    observer.observe(node);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearInterval(timer);
      observer.disconnect();
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [node, enabled, paused, hover, delay]);
  const stop = e => { if (!e.target.closest('[data-playback]')) pause(true); };
  return {
    paused,
    running: !paused && !hover,
    controls: { 'data-playback': '', onClick: () => { setHover(false); pause(v => !v); } },
    region: {
      ref,
      onPointerMove: e => { if (e.pointerType === 'mouse') setHover(!!e.target.closest('button,a,.design-frame')); },
      onPointerLeave: () => setHover(false),
      onPointerDown: stop,
      onFocus: stop
    }
  };
}
