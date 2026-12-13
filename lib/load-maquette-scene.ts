import type { ArchitecturePavilionScene } from "@/lib/architecture-pavilion.scene";
import type { MulticloudCampusScene } from "@/lib/multicloud-campus.scene";
import type { SecurityWalkthroughScene } from "@/lib/security-walkthrough.scene";
import type { StageCanvas, WebGLStageOptions } from "@/lib/webgl-stage.types";

/** The three architecture maquettes and what each one can be told to do. */
export interface MaquetteScenes {
  pavilion: ArchitecturePavilionScene;
  campus: MulticloudCampusScene;
  walkthrough: SecurityWalkthroughScene;
}

export type MaquetteSceneId = keyof MaquetteScenes;

/**
 * Fetch one maquette's code on demand and build it on the given canvas. Used
 * inside the rendering worker, and on the page itself where a browser cannot
 * draw WebGL in a worker.
 */
export async function loadMaquetteScene<Id extends MaquetteSceneId>(
  id: Id,
  canvas: StageCanvas,
  options: WebGLStageOptions,
): Promise<MaquetteScenes[Id]>;
export async function loadMaquetteScene(
  id: MaquetteSceneId,
  canvas: StageCanvas,
  options: WebGLStageOptions,
): Promise<MaquetteScenes[MaquetteSceneId]> {
  if (id === "pavilion") {
    const { createArchitecturePavilionScene } = await import("@/lib/architecture-pavilion.scene");
    return createArchitecturePavilionScene(canvas, options);
  }
  if (id === "campus") {
    const { createMulticloudCampusScene } = await import("@/lib/multicloud-campus.scene");
    return createMulticloudCampusScene(canvas, options);
  }
  const { createSecurityWalkthroughScene } = await import("@/lib/security-walkthrough.scene");
  return createSecurityWalkthroughScene(canvas, options);
}
