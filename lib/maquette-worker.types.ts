import type { MaquetteSceneId } from "@/lib/load-maquette-scene";

/** What the page tells the rendering worker. `id` names one canvas among the several it draws. */
export type MaquetteWorkerRequest =
  | {
      type: "init";
      id: number;
      scene: MaquetteSceneId;
      canvas: OffscreenCanvas;
      compact: boolean;
      pixelRatio: number;
    }
  /** Call a method of that canvas's scene controller. */
  | { type: "call"; id: number; method: string; args: unknown[] }
  | { type: "dispose"; id: number };

/**
 * What the worker tells the page: the first frame is drawn (`ready`), the
 * graphics context was lost (`lost`), or the scene could not be built (`failed`).
 */
export interface MaquetteWorkerEvent {
  type: "ready" | "lost" | "failed";
  id: number;
}
