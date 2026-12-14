"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { connectMaquetteScene } from "@/lib/connect-maquette-scene";
import { loadMaquetteScene, type MaquetteSceneId, type MaquetteScenes } from "@/lib/load-maquette-scene";

const PHONE_QUERY = "(max-width: 767px), (pointer: coarse)";

interface WebGLStageCanvasProps<Id extends MaquetteSceneId> {
  /** Which maquette to draw. */
  scene: Id;
  /** Pushes the current selection into the scene; called again whenever it changes. */
  onSync?: (controller: MaquetteScenes[Id]) => void;
  /** Hands the scene to its owner once it exists, and `null` when it is torn down. */
  onReady?: (controller: MaquetteScenes[Id] | null) => void;
  className?: string;
}

/**
 * Canvas host of the architecture maquettes. Each scene begins loading and
 * compiling shaders in the rendering worker right after the initial page has
 * painted, then pauses off screen after its warmup frame so scrolling into
 * view reveals a live scene immediately. A browser that cannot render in a
 * worker draws the same scene on the page instead. Phones and desktops get
 * the same live scene.
 */
export function WebGLStageCanvas<Id extends MaquetteSceneId>({
  scene,
  onSync,
  onReady,
  className,
}: WebGLStageCanvasProps<Id>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controllerRef = useRef<MaquetteScenes[Id] | null>(null);
  const onSyncRef = useRef(onSync);
  const onReadyRef = useRef(onReady);
  const [ready, setReady] = useState(false);
  // Set when the worker could not draw the scene: a canvas handed to a worker
  // cannot be taken back, so the page starts again on a fresh one.
  const [onPage, setOnPage] = useState(false);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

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

      const options = {
        compact: window.matchMedia(PHONE_QUERY).matches,
        pixelRatio: window.devicePixelRatio || 1,
      };
      let controller: MaquetteScenes[Id] | null = null;
      if (!onPage) {
        controller = connectMaquetteScene(scene, canvas, options, (event) => {
          if (disposed) return;
          if (event === "ready") setReady(true);
          else if (event === "lost") setReady(false);
          else setOnPage(true);
        });
      }
      if (!controller) {
        try {
          controller = await loadMaquetteScene(scene, canvas, { ...options, onFirstFrame: () => setReady(true) });
        } catch {
          return;
        }
        const drawn = controller;
        const onContextLost = () => {
          drawn.stop();
          setReady(false);
        };
        canvas.addEventListener("webglcontextlost", onContextLost);
        cleanups.push(() => canvas.removeEventListener("webglcontextlost", onContextLost));
      }
      const stage = controller;
      if (disposed) {
        stage.dispose();
        return;
      }

      controllerRef.current = stage;
      onSyncRef.current?.(stage);
      onReadyRef.current?.(stage);

      const resize = () => stage.resize(host.clientWidth, host.clientHeight);
      resize();
      const resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      cleanups.push(() => resizeObserver.disconnect());

      const onPointerMove = (event: PointerEvent) => {
        if (!visible) return;
        const [x, y] = pointerFromEvent(event);
        stage.setPointer(x, y);
      };
      const onPointerLeave = () => stage.setPointer(0, 0);
      const onPointerDown = (event: PointerEvent) => {
        if (!visible) return;
        const [x, y] = pointerFromEvent(event);
        stage.pulse(x, y);
      };
      host.addEventListener("pointermove", onPointerMove, { passive: true });
      host.addEventListener("pointerleave", onPointerLeave, { passive: true });
      host.addEventListener("pointerdown", onPointerDown, { passive: true });
      cleanups.push(() => {
        host.removeEventListener("pointermove", onPointerMove);
        host.removeEventListener("pointerleave", onPointerLeave);
        host.removeEventListener("pointerdown", onPointerDown);
      });

      const renderObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) stage.start();
        else stage.stop();
      });
      renderObserver.observe(host);
      cleanups.push(() => renderObserver.disconnect());
    };

    // Start preloading and warming up the scene right after the initial HTML
    // has painted, so scrolling to the section reveals a live 3D frame without
    // waiting on chunk downloads or shader compilation.
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        void boot();
      });
    });
    cleanups.push(() => {
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    });

    return () => {
      disposed = true;
      cleanups.forEach((cleanup) => cleanup());
      onReadyRef.current?.(null);
      controllerRef.current?.dispose();
      controllerRef.current = null;
      setReady(false);
    };
  }, [scene, onPage]);

  return (
    <canvas
      key={onPage ? "page" : "worker"}
      ref={canvasRef}
      aria-hidden
      data-ready={ready ? "true" : "false"}
      className={cn("hero-canvas block h-full w-full touch-pan-y", className)}
    />
  );
}
