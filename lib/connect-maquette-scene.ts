import type { MaquetteSceneId, MaquetteScenes } from "@/lib/load-maquette-scene";
import type { MaquetteWorkerEvent, MaquetteWorkerRequest } from "@/lib/maquette-worker.types";

/**
 * The page's side of the rendering worker. One worker draws every maquette on
 * the page; it starts with the first scene and ends with the last.
 */

let worker: Worker | null = null;
let nextId = 1;
const listeners = new Map<number, (event: MaquetteWorkerEvent["type"]) => void>();
let workerRendering: boolean | null = null;

/** Can this browser draw WebGL 2 on a canvas handed to a worker? */
function supportsWorkerRendering(): boolean {
  if (workerRendering !== null) return workerRendering;
  workerRendering = false;
  if (
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined" ||
    !("transferControlToOffscreen" in HTMLCanvasElement.prototype)
  ) {
    return false;
  }
  try {
    const context = new OffscreenCanvas(1, 1).getContext("webgl2");
    workerRendering = context !== null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    workerRendering = false;
  }
  return workerRendering;
}

function send(message: MaquetteWorkerRequest, transfer: Transferable[] = []) {
  worker?.postMessage(message, transfer);
}

function startWorker(): Worker {
  const created = new Worker(new URL("./maquette.worker.ts", import.meta.url), { type: "module" });
  created.addEventListener("message", ({ data }: MessageEvent<MaquetteWorkerEvent>) => {
    listeners.get(data.id)?.(data.type);
  });
  // The worker itself failed to load or crashed: every scene it drew is gone.
  created.addEventListener("error", () => {
    const waiting = [...listeners.values()];
    listeners.clear();
    created.terminate();
    if (worker === created) worker = null;
    waiting.forEach((notify) => notify("failed"));
  });
  return created;
}

/**
 * Hand `canvas` to the rendering worker and build `scene` on it there. Returns
 * a controller whose every call is forwarded to the scene, or `null` where the
 * browser cannot render in a worker and the page has to draw the scene itself.
 * A canvas can be handed over only once.
 */
export function connectMaquetteScene<Id extends MaquetteSceneId>(
  scene: Id,
  canvas: HTMLCanvasElement,
  options: { compact: boolean; pixelRatio: number },
  onEvent: (event: MaquetteWorkerEvent["type"]) => void,
): MaquetteScenes[Id] | null {
  if (!supportsWorkerRendering()) return null;
  let offscreen: OffscreenCanvas;
  try {
    worker ??= startWorker();
    offscreen = canvas.transferControlToOffscreen();
  } catch {
    return null;
  }
  const id = nextId++;
  listeners.set(id, onEvent);
  send({ type: "init", id, scene, canvas: offscreen, ...options }, [offscreen]);

  const dispose = () => {
    if (!listeners.delete(id)) return;
    send({ type: "dispose", id });
    if (listeners.size === 0) {
      worker?.terminate();
      worker = null;
    }
  };
  return new Proxy({} as MaquetteScenes[Id], {
    get(_target, method) {
      if (method === "dispose") return dispose;
      // Not a promise: `await` must not mistake the controller for one.
      if (typeof method !== "string" || method === "then") return undefined;
      return (...args: unknown[]) => {
        if (listeners.has(id)) send({ type: "call", id, method, args });
      };
    },
  });
}
