import { loadMaquetteScene } from "@/lib/load-maquette-scene";
import type { MaquetteWorkerEvent, MaquetteWorkerRequest } from "@/lib/maquette-worker.types";
import type { WebGLStageController } from "@/lib/webgl-stage.types";

/**
 * The rendering worker of the architecture maquettes. Building a scene and
 * drawing it every frame both happen here, on canvases the page has handed
 * over, so the page's own thread stays free for scrolling and input.
 */

const scenes = new Map<number, Promise<WebGLStageController | null>>();

const report = (event: MaquetteWorkerEvent) => self.postMessage(event);

self.addEventListener("message", ({ data }: MessageEvent<MaquetteWorkerRequest>) => {
  const { id } = data;
  if (data.type === "init") {
    data.canvas.addEventListener("webglcontextlost", () => report({ type: "lost", id }));
    scenes.set(
      id,
      loadMaquetteScene(data.scene, data.canvas, {
        compact: data.compact,
        pixelRatio: data.pixelRatio,
        onFirstFrame: () => report({ type: "ready", id }),
      }).catch(() => {
        report({ type: "failed", id });
        return null;
      }),
    );
    return;
  }
  const scene = scenes.get(id);
  if (!scene) return;
  if (data.type === "dispose") {
    scenes.delete(id);
    void scene.then((controller) => controller?.dispose());
    return;
  }
  // Calls queue behind the build and then run in the order they were sent.
  const { method, args } = data;
  void scene.then((controller) => {
    const target = controller as unknown as Record<string, ((...values: unknown[]) => void) | undefined> | null;
    target?.[method]?.(...args);
  });
});
