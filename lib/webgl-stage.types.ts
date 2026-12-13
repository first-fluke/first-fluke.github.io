/** A canvas on the page, or one handed over to a worker. */
export type StageCanvas = HTMLCanvasElement | OffscreenCanvas;

export interface WebGLStageOptions {
  /** Phone-class device: lighter anti-aliasing and smaller shadow maps, same live 3D scene. */
  compact: boolean;
  /** The display's device pixel ratio, passed in because a worker has no window to ask. */
  pixelRatio: number;
  onFirstFrame?: () => void;
}

export interface WebGLStageController {
  resize(width: number, height: number): void;
  /** Pointer over the canvas in -1..1 (x right, y up). */
  setPointer(x: number, y: number): void;
  /** A tap or click on the canvas at the given pointer position. */
  pulse(x: number, y: number): void;
  start(): void;
  stop(): void;
  dispose(): void;
}
