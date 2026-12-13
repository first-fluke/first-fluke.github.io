"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

const PHONE_QUERY = "(max-width: 767px), (pointer: coarse)";

interface WebGLStageCanvasProps<T extends WebGLStageController> {
  /** Dynamically imports and constructs the Three.js scene when near viewport. */
  loadScene: (canvas: HTMLCanvasElement, options: WebGLStageOptions) => Promise<T>;
  /** Synchronizes React UI selection state into the active Three.js scene. */
  onSync?: (controller: T) => void;
  className?: string;
}

/**
 * Shared lazy-loading Three.js canvas host for interactive 3D architecture scenes.
 * Keeps `three` out of the initial JS bundle via viewport-triggered dynamic import,
 * pauses rendering off-screen, and runs the full 3D scene on mobile and desktop alike.
 */
export function WebGLStageCanvas<T extends WebGLStageController>({
  loadScene,
  onSync,
  className,
}: WebGLStageCanvasProps<T>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<T | null>(null);
  const loadSceneRef = useRef(loadScene);
  const onSyncRef = useRef(onSync);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadSceneRef.current = loadScene;
  }, [loadScene]);

  useEffect(() => {
    onSyncRef.current = onSync;
    const controller = controllerRef.current;
    if (controller) onSync?.(controller);
  }, [onSync]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;

    let disposed = false;
    let booted = false;
    let visible = false;
    const cleanups: Array<() => void> = [];

    const pointerFromEvent = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const y = -(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      return [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))] as const;
    };

    const boot = async () => {
      if (booted || disposed) return;
      booted = true;

      let scene: T;
      try {
        scene = await loadSceneRef.current(canvas, {
          compact: window.matchMedia(PHONE_QUERY).matches,
          onFirstFrame: () => setReady(true),
        });
      } catch {
        return;
      }

      if (disposed) {
        scene.dispose();
        return;
      }

      controllerRef.current = scene;
      onSyncRef.current?.(scene);

      const resize = () => scene.resize(host.clientWidth, host.clientHeight);
      resize();
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      cleanups.push(() => resizeObserver.disconnect());

      const updateScroll = () => {
        const rect = host.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const progress = (vh - rect.top) / Math.max(1, vh + rect.height);
        scene.setScroll(progress);
      };
      updateScroll();
      window.addEventListener("scroll", updateScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", updateScroll));

      const onPointerMove = (event: PointerEvent) => {
        if (!visible) return;
        const [x, y] = pointerFromEvent(event);
        scene.setPointer(x, y);
      };
      const onPointerLeave = () => {
        scene.setPointer(0, 0);
      };
      const onPointerDown = (event: PointerEvent) => {
        if (!visible) return;
        const [x, y] = pointerFromEvent(event);
        scene.pulse(x, y);
      };
      host.addEventListener("pointermove", onPointerMove, { passive: true });
      host.addEventListener("pointerleave", onPointerLeave, { passive: true });
      host.addEventListener("pointerdown", onPointerDown, { passive: true });
      cleanups.push(() => {
        host.removeEventListener("pointermove", onPointerMove);
        host.removeEventListener("pointerleave", onPointerLeave);
        host.removeEventListener("pointerdown", onPointerDown);
      });

      const onContextLost = () => {
        scene.stop();
        setReady(false);
      };
      canvas.addEventListener("webglcontextlost", onContextLost);
      cleanups.push(() => canvas.removeEventListener("webglcontextlost", onContextLost));

      const renderObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) scene.start();
        else scene.stop();
      });
      renderObserver.observe(host);
      cleanups.push(() => renderObserver.disconnect());
    };

    if (!("IntersectionObserver" in window)) {
      void boot();
    } else {
      const preloadObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            preloadObserver.disconnect();
            void boot();
          }
        },
        { rootMargin: "360px 0px" },
      );
      preloadObserver.observe(host);
      cleanups.push(() => preloadObserver.disconnect());
    }

    return () => {
      disposed = true;
      cleanups.forEach((cleanup) => cleanup());
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-ready={ready ? "true" : "false"}
      className={cn(
        "hero-canvas block h-full w-full touch-pan-y",
        className,
      )}
    />
  );
}
