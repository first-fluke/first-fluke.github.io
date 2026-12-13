export interface WebGLStageOptions {
  /** Phone-class device: lower pixel ratio, no MSAA, same live 3D scene. */
  compact: boolean;
  onFirstFrame?: () => void;
}

export interface WebGLStageController {
  resize(width: number, height: number): void;
  /** Pointer over the canvas in -1..1 (x right, y up). */
  setPointer(x: number, y: number): void;
  /** Subtle ripple/focus kick on tap or click. */
  pulse(x: number, y: number): void;
  /** 0..1 viewport scroll progress across the stage. */
  setScroll(progress: number): void;
  start(): void;
  stop(): void;
  dispose(): void;
}
