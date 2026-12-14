"use client";

import { useEffect, useRef, useState } from "react";
import type { LogoScene } from "@/lib/hero-logo.scene";

const PHONE_QUERY = "(max-width: 767px), (pointer: coarse)";

/**
 * Mounts the three.js logo scene behind the hero once the server HTML has
 * painted. Until its first frame the poster underneath stays visible; if WebGL
 * is unavailable the poster simply remains.
 */
export function HeroLogoCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const hero = canvas?.closest("section");
    if (!canvas || !host || !hero) return;

    let scene: LogoScene | null = null;
    let disposed = false;
    let visible = true;
    let innerFrame = 0;
    const cleanups: Array<() => void> = [];

    const pointerFromEvent = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      return [
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      ] as const;
    };

    const boot = async () => {
      const { createLogoScene } = await import("@/lib/hero-logo.scene");
      if (disposed) return;
      try {
        scene = createLogoScene(canvas, {
          compact: window.matchMedia(PHONE_QUERY).matches,
          onFirstFrame: () => setReady(true),
        });
      } catch {
        return;
      }
      const activeScene = scene;

      const resize = () => activeScene.resize(host.clientWidth, host.clientHeight);
      resize();
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      cleanups.push(() => resizeObserver.disconnect());

      const onScroll = () => {
        const span = Math.max(1, hero.offsetHeight);
        activeScene.setScroll(window.scrollY / span);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", onScroll));

      const onPointerMove = (event: PointerEvent) => {
        if (!visible) return;
        const [x, y] = pointerFromEvent(event);
        activeScene.setPointer(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
      };
      const onPointerDown = (event: PointerEvent) => {
        if (!visible) return;
        const [x, y] = pointerFromEvent(event);
        activeScene.splash(x, y);
      };
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      hero.addEventListener("pointerdown", onPointerDown, { passive: true });
      cleanups.push(() => {
        window.removeEventListener("pointermove", onPointerMove);
        hero.removeEventListener("pointerdown", onPointerDown);
      });

      // Render only while the hero is on screen.
      const intersection = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) activeScene.start();
        else activeScene.stop();
      });
      intersection.observe(host);
      cleanups.push(() => intersection.disconnect());

      const onContextLost = () => {
        activeScene.stop();
        setReady(false);
      };
      canvas.addEventListener("webglcontextlost", onContextLost);
      cleanups.push(() => canvas.removeEventListener("webglcontextlost", onContextLost));

      activeScene.start();
    };

    // Wait for the first paint so the server-rendered hero and inline poster
    // appear immediately, then load and warm up three.js right away.
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        void boot();
      });
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
      cleanups.forEach((cleanup) => cleanup());
      scene?.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-ready={ready ? "true" : "false"}
      className="hero-canvas absolute inset-0 block h-full w-full touch-pan-y"
    />
  );
}
