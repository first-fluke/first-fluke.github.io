"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface BorderGlowProps {
  children: ReactNode;
  className?: string;
  /** Card fill, repeated inside the 2px ring so only the ring shows the light. */
  surface?: string;
  /** Ring colours (mesh gradient); the first is also the ring's base. */
  colors?: readonly [string, string, string];
  /** Outer glow colour as `h s l` without commas. */
  glowColor?: string;
  /** Multiplies the glow layers' opacity; above 1 to read on a light ground. */
  glowIntensity?: number;
  glowRadius?: number;
  /** How close to the edge (percent of the way out from the centre) the glow starts. */
  edgeSensitivity?: number;
  /** Width of the lit arc, in percent of a turn on each side. */
  coneSpread?: number;
  /** Where the self-running light starts on its lap, in degrees. */
  phase?: number;
  /** One self-running lap, in milliseconds. */
  lapDuration?: number;
}

const MESH_POSITIONS = ["80% 55%", "69% 34%", "8% 6%", "41% 38%", "86% 85%", "82% 18%", "51% 4%"];
const MESH_COLOR = [0, 1, 2, 0, 1, 2, 1];
/** Inset layers stop at a 6px blur so the light stays on the edge, off the copy. */
const GLOW_LAYERS: [blur: number, spread: number, alpha: number, inset: boolean][] = [
  [0, 1, 100, true], [1, 0, 60, true], [3, 0, 50, true], [6, 0, 40, true],
  [1, 0, 60, false], [3, 0, 50, false], [6, 0, 40, false], [15, 0, 30, false], [25, 2, 20, false], [50, 2, 10, false],
];

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);

/**
 * A card whose edge lights up on the side facing the pointer, after React Bits
 * `BorderGlow` (a mesh-gradient ring plus an outer glow, both masked to a cone
 * that turns with the pointer). The light is driven through CSS variables, so
 * moving the pointer never re-renders the card. With a fine pointer it follows
 * the pointer, after one lap when the card first comes into view; on touch
 * screens it laps the card on its own while the card is on screen. Every layer
 * is absolutely positioned under the content: the card keeps its size, and
 * the copy and photos sit above the light.
 */
export function BorderGlow({
  children,
  className,
  surface = "#ffffff",
  colors = ["#7ab94c", "#0f4c3a", "#b8e986"],
  glowColor = "95 52 46",
  glowIntensity = 1.5,
  glowRadius = 40,
  edgeSensitivity = 30,
  coneSpread = 25,
  phase = 0,
  lapDuration = 6000,
}: BorderGlowProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const ringSensitivity = edgeSensitivity + 20;
    const paint = (angle: number, proximity: number) => {
      card.style.setProperty("--glow-angle", `${angle.toFixed(2)}deg`);
      card.style.setProperty("--glow-ring", clamp01((proximity * 100 - ringSensitivity) / (100 - ringSensitivity)).toFixed(3));
      card.style.setProperty("--glow-outer", clamp01((proximity * 100 - edgeSensitivity) / (100 - edgeSensitivity)).toFixed(3));
    };

    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let onScreen = false;
    let onViewChange = () => {};
    let stopMode = () => {};

    const pointerMode = () => {
      let swept = false;
      const sweep = () => {
        // One lap from the lower right round to the top, fading in and out.
        const start = performance.now();
        const duration = 2600;
        const tick = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
          paint(110 + 355 * eased, Math.sin(Math.PI * t));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      };
      const move = (event: PointerEvent) => {
        cancelAnimationFrame(frame);
        const rect = card.getBoundingClientRect();
        const dx = event.clientX - rect.left - rect.width / 2;
        const dy = event.clientY - rect.top - rect.height / 2;
        const kx = dx === 0 ? Infinity : rect.width / 2 / Math.abs(dx);
        const ky = dy === 0 ? Infinity : rect.height / 2 / Math.abs(dy);
        const angle = dx === 0 && dy === 0 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        paint(angle < 0 ? angle + 360 : angle, clamp01(1 / Math.min(kx, ky)));
      };
      const leave = () => {
        card.style.setProperty("--glow-ring", "0");
        card.style.setProperty("--glow-outer", "0");
      };
      card.addEventListener("pointermove", move);
      card.addEventListener("pointerleave", leave);
      const onView = () => {
        if (onScreen && !swept) {
          swept = true;
          sweep();
        }
      };
      onViewChange = onView;
      onView();
      return () => {
        card.removeEventListener("pointermove", move);
        card.removeEventListener("pointerleave", leave);
        cancelAnimationFrame(frame);
        onViewChange = () => {};
      };
    };

    const lapMode = () => {
      let origin = 0;
      const tick = (now: number) => {
        if (!origin) origin = now;
        paint(phase + ((now - origin) / lapDuration) * 360, 0.9);
        frame = requestAnimationFrame(tick);
      };
      const onView = () => {
        cancelAnimationFrame(frame);
        if (onScreen) frame = requestAnimationFrame(tick);
      };
      onViewChange = onView;
      onView();
      return () => {
        cancelAnimationFrame(frame);
        onViewChange = () => {};
      };
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      onViewChange();
    }, { threshold: 0.35 });
    observer.observe(card);

    const start = () => {
      stopMode();
      paint(phase, 0);
      stopMode = finePointer.matches ? pointerMode() : lapMode();
    };
    start();
    finePointer.addEventListener("change", start);
    return () => {
      finePointer.removeEventListener("change", start);
      observer.disconnect();
      stopMode();
    };
  }, [edgeSensitivity, lapDuration, phase]);

  const mesh = MESH_POSITIONS.map(
    (position, index) => `radial-gradient(at ${position}, ${colors[MESH_COLOR[index]]} 0px, transparent 50%) border-box`,
  );
  const ringMask = `conic-gradient(from var(--glow-angle) at center, black ${coneSpread}%, transparent ${coneSpread + 15}%, transparent ${100 - coneSpread - 15}%, black ${100 - coneSpread}%)`;
  const glowMask = "conic-gradient(from var(--glow-angle) at center, black 4%, transparent 16%, transparent 84%, black 96%)";
  const [hue, saturation, lightness] = glowColor.split(" ");
  const glowShadow = GLOW_LAYERS.map(
    ([blur, spread, alpha, inset]) =>
      `${inset ? "inset " : ""}0 0 ${blur}px ${spread}px hsl(${hue}deg ${saturation}% ${lightness}% / ${Math.min(alpha * glowIntensity, 100)}%)`,
  ).join(", ");

  return (
    <div
      ref={cardRef}
      className={cn("relative isolate", className)}
      style={{ "--glow-angle": `${phase}deg`, "--glow-ring": 0, "--glow-outer": 0 } as CSSProperties}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-[1] rounded-[inherit] opacity-[var(--glow-ring)] transition-opacity duration-300 ease-out"
        style={{
          border: "2px solid transparent",
          background: [`linear-gradient(${surface} 0 100%) padding-box`, ...mesh, `linear-gradient(${colors[0]} 0 100%) border-box`].join(", "),
          maskImage: ringMask,
          WebkitMaskImage: ringMask,
        }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -z-[1] rounded-[inherit] opacity-[var(--glow-outer)] transition-opacity duration-300 ease-out"
        style={{ inset: -glowRadius, maskImage: glowMask, WebkitMaskImage: glowMask }}
      >
        <span className="absolute rounded-[inherit]" style={{ inset: glowRadius, boxShadow: glowShadow }} />
      </span>
      {children}
    </div>
  );
}
