import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalScrollBarProps {
  targetRef: React.RefObject<HTMLDivElement | null>;
  className?: string;
}

/**
 * Sticky bottom horizontal scrollbar synchronized with a wide table container.
 * Always keeps a visible left/right scrollbar and arrow controls in view while scrolling vertically.
 */
export const HorizontalScrollBar: React.FC<HorizontalScrollBarProps> = ({
  targetRef,
  className = '',
}) => {
  const proxyRef = useRef<HTMLDivElement | null>(null);
  const syncingRef = useRef<'target' | 'proxy' | null>(null);
  const [contentWidth, setContentWidth] = useState(0);
  const [visibleWidth, setVisibleWidth] = useState(0);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const hasOverflow = contentWidth > visibleWidth + 1;

  useEffect(() => {
    const target = targetRef.current;
    if (!target) return;

    const updateMetrics = () => {
      const nextContentWidth = target.scrollWidth;
      const nextVisibleWidth = target.clientWidth;
      setContentWidth(nextContentWidth);
      setVisibleWidth(nextVisibleWidth);
      setCanScrollLeft(target.scrollLeft > 1);
      setCanScrollRight(target.scrollLeft < nextContentWidth - nextVisibleWidth - 1);
      if (proxyRef.current && syncingRef.current !== 'proxy') {
        proxyRef.current.scrollLeft = target.scrollLeft;
      }
    };

    updateMetrics();

    const handleTargetScroll = () => {
      if (syncingRef.current === 'proxy') return;
      syncingRef.current = 'target';
      if (proxyRef.current) {
        proxyRef.current.scrollLeft = target.scrollLeft;
      }
      setCanScrollLeft(target.scrollLeft > 1);
      setCanScrollRight(target.scrollLeft < target.scrollWidth - target.clientWidth - 1);
      requestAnimationFrame(() => {
        if (syncingRef.current === 'target') syncingRef.current = null;
      });
    };

    target.addEventListener('scroll', handleTargetScroll, { passive: true });
    window.addEventListener('resize', updateMetrics);

    const resizeObserver = new ResizeObserver(updateMetrics);
    resizeObserver.observe(target);
    if (target.firstElementChild) {
      resizeObserver.observe(target.firstElementChild);
    }

    return () => {
      target.removeEventListener('scroll', handleTargetScroll);
      window.removeEventListener('resize', updateMetrics);
      resizeObserver.disconnect();
    };
  }, [targetRef]);

  useEffect(() => {
    if (hasOverflow && proxyRef.current && targetRef.current) {
      proxyRef.current.scrollLeft = targetRef.current.scrollLeft;
    }
  }, [hasOverflow, targetRef]);

  const handleProxyScroll = () => {
    const proxy = proxyRef.current;
    const target = targetRef.current;
    if (!proxy || !target || syncingRef.current === 'target') return;
    syncingRef.current = 'proxy';
    target.scrollLeft = proxy.scrollLeft;
    setCanScrollLeft(proxy.scrollLeft > 1);
    setCanScrollRight(proxy.scrollLeft < target.scrollWidth - target.clientWidth - 1);
    requestAnimationFrame(() => {
      if (syncingRef.current === 'proxy') syncingRef.current = null;
    });
  };

  const scrollByAmount = (delta: number) => {
    const target = targetRef.current;
    if (!target) return;
    target.scrollBy({ left: delta, behavior: 'smooth' });
  };

  if (!hasOverflow) {
    return null;
  }

  return (
    <div
      className={`sticky bottom-2 z-20 flex items-center gap-1.5 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xs border border-slate-200 dark:border-neutral-700 rounded-xl shadow-md px-1.5 py-1 ${className}`}
      role="region"
      aria-label="Horizontal table scrollbar"
    >
      <button
        type="button"
        onClick={() => scrollByAmount(-280)}
        disabled={!canScrollLeft}
        className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-neutral-300 dark:hover:text-white dark:hover:bg-neutral-800 disabled:opacity-35 disabled:cursor-not-allowed shrink-0 transition-colors cursor-pointer"
        aria-label="Scroll table left"
        title="Scroll left"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div
        ref={proxyRef}
        onScroll={handleProxyScroll}
        className="flex-1 min-w-0 overflow-x-scroll admin-horizontal-scroll"
      >
        <div
          style={{
            width: `${Math.max(0, contentWidth)}px`,
            height: '1px',
          }}
        />
      </div>

      <button
        type="button"
        onClick={() => scrollByAmount(280)}
        disabled={!canScrollRight}
        className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-neutral-300 dark:hover:text-white dark:hover:bg-neutral-800 disabled:opacity-35 disabled:cursor-not-allowed shrink-0 transition-colors cursor-pointer"
        aria-label="Scroll table right"
        title="Scroll right"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};
