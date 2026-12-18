"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface AiCarouselProps {
  cases: { task: string; tab: string }[];
  previous: string;
  next: string;
  children: ReactNode[];
}

interface TabRowProps {
  id: string;
  labelledBy: string;
  labels: string[];
  selected: number;
  onSelect: (index: number) => void;
  primary?: boolean;
}

function TabRow({ id, labelledBy, labels, selected, onSelect, primary }: TabRowProps) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function navigate(event: KeyboardEvent) {
    let target;
    switch (event.key) {
      case "ArrowRight": target = (selected + 1) % labels.length; break;
      case "ArrowLeft": target = (selected + labels.length - 1) % labels.length; break;
      case "Home": target = 0; break;
      case "End": target = labels.length - 1; break;
      default: return;
    }
    event.preventDefault();
    onSelect(target);
    tabs.current[target]?.focus();
  }

  return (
    <div role="tablist" aria-labelledby={labelledBy} onKeyDown={navigate}
      className={primary
        ? "flex gap-4 overflow-x-auto border-b border-[var(--color-deep-line)] text-xl font-bold sm:gap-10 sm:text-2xl max-sm:[&:lang(en)]:text-base"
        : "mr-28 flex gap-6 overflow-x-auto text-sm font-medium sm:gap-8 sm:text-base"}>
      {labels.map((label, index) => (
        <button
          type="button"
          role="tab"
          key={label}
          ref={(node) => { tabs.current[index] = node; }}
          id={`${id}-tab-${index}`}
          aria-controls={`${id}-panel-${index}`}
          aria-selected={selected === index}
          tabIndex={selected === index ? 0 : -1}
          onClick={() => onSelect(index)}
          className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap text-[var(--color-on-dark-muted)] outline-offset-[-3px] hover:text-white ${primary
            ? "border-b-[3px] border-transparent pb-2 aria-selected:border-current aria-selected:text-[var(--color-glow)]"
            : "aria-selected:font-semibold aria-selected:text-[var(--color-on-dark)] aria-selected:underline aria-selected:underline-offset-8"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function AiCarousel({ cases, previous, next, children }: AiCarouselProps) {
  const [current, setCurrent] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const wrap = (index: number) => (index + cases.length) % cases.length;
  const tasks = [...new Set(cases.map(({ task }) => task))];
  const activeTask = tasks.indexOf(cases[current].task);

  return (
    <div>
      <TabRow primary id="ai-task" labelledBy="ai-heading" labels={tasks} selected={activeTask}
        onSelect={(index) => {
          if (index !== activeTask) setCurrent(cases.findIndex(({ task }) => task === tasks[index]));
        }} />
      <div className="relative mt-3">
        <div className="absolute right-0 top-0 flex gap-1 sm:gap-3">
          {[previous, next].map((label, index) => (
            <Button key={label} type="button" variant="outlineInverse" className="w-11 p-0"
              aria-label={label} onClick={() => setCurrent(wrap(current + (index ? 1 : -1)))}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" className={index ? "" : "rotate-180"}>
                <path d="M3 10h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.7" />
              </svg>
            </Button>
          ))}
        </div>
        {tasks.map((task, taskIndex) => {
          const indices = cases.flatMap((item, index) => item.task === task ? [index] : []);
          const id = `ai-case-${taskIndex}`;
          return (
            <div key={task} role="tabpanel" hidden={activeTask !== taskIndex}
              id={`ai-task-panel-${taskIndex}`} aria-labelledby={`ai-task-tab-${taskIndex}`}>
              <TabRow id={id} labelledBy={`ai-task-tab-${taskIndex}`}
                labels={indices.map((index) => cases[index].tab)}
                selected={Math.max(0, indices.indexOf(current))}
                onSelect={(index) => setCurrent(indices[index])} />
              <div
                aria-live="polite"
                className="touch-pan-y touch-pinch-zoom pt-6 lg:pt-10"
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
                {indices.map((index, localIndex) => (
                  <div key={cases[index].tab} role="tabpanel" tabIndex={0} hidden={current !== index}
                    id={`${id}-panel-${localIndex}`} aria-labelledby={`${id}-tab-${localIndex}`}>
                    {children[index]}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
