"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface AiCarouselProps {
  labels: string[];
  previous: string;
  next: string;
  children: ReactNode[];
}

export function AiCarousel({ labels, previous, next, children }: AiCarouselProps) {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = labels.length;
  const wrap = (index: number) => (index + count) % count;

  function navigate(event: KeyboardEvent) {
    let target;
    switch (event.key) {
      case "ArrowRight": target = wrap(current + 1); break;
      case "ArrowLeft": target = wrap(current - 1); break;
      case "Home": target = 0; break;
      case "End": target = count - 1; break;
      default: return;
    }
    event.preventDefault();
    setCurrent(target);
    tabs.current[target]?.focus();
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-deep-line)] pb-3">
        <div role="tablist" aria-labelledby="ai-heading" onKeyDown={navigate} className="flex gap-3 sm:gap-8">
          {labels.map((label, index) => (
            <button
              type="button"
              role="tab"
              key={label}
              ref={(node) => { tabs.current[index] = node; }}
              id={`ai-tab-${index}`}
              aria-controls={`ai-panel-${index}`}
              aria-selected={current === index}
              tabIndex={current === index ? 0 : -1}
              onClick={() => setCurrent(index)}
              className="min-h-11 cursor-pointer border-b-2 border-transparent text-sm font-semibold text-[var(--color-on-dark-muted)] hover:text-white aria-selected:border-current aria-selected:text-[var(--color-glow)] sm:text-lg"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 sm:gap-3">
          {[previous, next].map((label, index) => (
            <Button key={label} type="button" variant="outlineInverse" className="w-11 p-0"
              aria-label={label} onClick={() => setCurrent(wrap(current + (index ? 1 : -1)))}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className={index ? "" : "rotate-180"}>
                <path d="M3 10h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.7" />
              </svg>
            </Button>
          ))}
        </div>
      </div>
      <div
        aria-live="polite"
        className="touch-pan-y touch-pinch-zoom pt-8 lg:pt-12"
        onTouchStart={({ touches }) => {
          start.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={({ changedTouches }) => {
          if (!start.current) return;
          const dx = changedTouches[0].clientX - start.current.x;
          const dy = changedTouches[0].clientY - start.current.y;
          start.current = null;
          if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.5)) {
            setCurrent(wrap(current + (dx < 0 ? 1 : -1)));
          }
        }}
      >
        {children.map((child, index) => (
          <div key={labels[index]} role="tabpanel" tabIndex={0} hidden={current !== index}
            id={`ai-panel-${index}`} aria-labelledby={`ai-tab-${index}`}>
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}
