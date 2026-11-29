// Scales its content down (never up) so it fits the space it is given, keeping it centred at the bottom.
// Used so the whole station scene fits on one screen on first load, whatever the window size.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface Fit {
  scale: number;
  w: number;
  h: number;
}

// Remembered across remounts: the machine view unmounts while the kiosk is open, and the zoom-out
// animation measures it in the same frame it remounts, before a fresh measurement could land.
const lastFit = new Map<string, Fit>();

export function FitBox({ id, children, className = "" }: { id: string; children: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<Fit>(() => lastFit.get(id) ?? { scale: 1, w: 0, h: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      const o = outer.current;
      const i = inner.current;
      if (!o || !i) return;
      // offsetWidth/Height ignore transforms, so this is the natural size.
      const w = i.offsetWidth;
      const h = i.offsetHeight;
      if (!w || !h) return;
      const scale = Math.min(1, o.clientWidth / w, o.clientHeight / h);
      const next = { scale, w, h };
      lastFit.set(id, next);
      setFit((prev) => (Math.abs(prev.scale - scale) < 0.002 && prev.w === w && prev.h === h ? prev : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (outer.current) ro.observe(outer.current);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, [id]);

  return (
    <div ref={outer} className={`relative min-h-0 min-w-0 flex items-end justify-center ${className}`}>
      <div className="relative shrink-0" style={{ width: fit.w * fit.scale, height: fit.h * fit.scale }}>
        <div ref={inner} className="absolute left-0 top-0 w-max origin-top-left" style={{ transform: `scale(${fit.scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
