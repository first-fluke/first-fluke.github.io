import {
  ACESFilmicToneMapping,
  BackSide,
  BoxGeometry,
  Color,
  DoubleSide,
  FogExp2,
  HalfFloatType,
  InstancedMesh,
  Light,
  Mesh,
  MeshBasicMaterial,
  NoBlending,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import type { StageCanvas, WebGLStageOptions } from "@/lib/webgl-stage.types";

/**
 * The shared stage of the three architecture maquettes: one renderer with a
 * filmic tone curve, a studio reflection environment made in code, fog that
 * fades into the page's Abyss ground, bloom on the practical lights, and a
 * render loop that lowers the render resolution if the device cannot hold the
 * frame rate. It touches no DOM, so it runs the same in a worker.
 */

const ABYSS = "#04140f";
/** Meshes brought into the scene per frame while it warms up. */
const WARM_UP_BATCH = 6;
/** A layer the camera does not see: where meshes wait their turn. */
const WAITING_LAYER = 31;

/** Resolves on the next display frame; works on the page and in a worker. */
const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 16);
  });

export interface MaquetteStageConfig extends WebGLStageOptions {
  /** Vertical field of view in degrees; scenes may change it on resize. */
  fov: number;
  near: number;
  far: number;
  /** Exponential fog density; 0 turns fog off. */
  fog: number;
  exposure: number;
  /** Strength of the studio reflections on glass, metal and stone. */
  environment: number;
  bloom: { strength: number; radius: number; threshold: number };
  /** Draw the key light's shadow map once (`static`: nothing that casts moves) or every frame (`live`). */
  shadows: "static" | "live";
}

export interface MaquetteStage {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly compact: boolean;
  /** Canvas width divided by height. */
  aspect: number;
  /** Called before every frame with the frame time and the time since start, in seconds. */
  onUpdate: (delta: number, time: number) => void;
  /** Called after the drawing buffer changed size, before the next frame. */
  onResize: (aspect: number) => void;
  resize(width: number, height: number): void;
  /**
   * Call once the scene is built. The reflection environment is made, then
   * the scene is brought up a few meshes a frame on a canvas nobody sees yet,
   * every shader compiled in the background before it is first used. That
   * keeps the graphics card free for the page; the first real frame is drawn
   * when everything is in.
   */
  prepare(): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

/**
 * Have the renderer compile everything `draw` would draw, without drawing it,
 * and wait until those shaders are ready. Drawing for real afterwards finds
 * every program compiled, so it never stops to wait for one: on a first visit
 * that wait is what would freeze the whole page for a moment.
 */
async function precompile(renderer: WebGLRenderer, draw: () => void, skip?: Object3D): Promise<void> {
  const materials = new Set<Material>();
  const render = renderer.render;
  renderer.render = (object, camera) => {
    if (object !== skip) renderer.compile(object, camera).forEach((material) => materials.add(material));
  };
  try {
    draw();
  } finally {
    renderer.render = render;
  }
  const deadline = performance.now() + 5000;
  const compiled = () => {
    for (const material of materials) {
      const { currentProgram } = renderer.properties.get(material) as { currentProgram?: { isReady(): boolean } };
      if (currentProgram?.isReady() === false) return false;
    }
    return true;
  };
  while (!compiled() && performance.now() < deadline) await nextFrame();
}

/** Softboxes in a dark room: what the glass and metal of the models reflect. */
async function createStudioEnvironment(renderer: WebGLRenderer): Promise<Texture> {
  const room = new Scene();
  const light = (hex: string, intensity: number) =>
    new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(intensity), side: DoubleSide });

  const shell = new Mesh(new BoxGeometry(44, 26, 44), new MeshBasicMaterial({ color: "#0b1f18", side: BackSide }));
  room.add(shell);

  const panels: Array<[number, number, string, number, [number, number, number]]> = [
    // Key softbox, cool white, high on the left.
    [16, 9, "#eaf6ee", 7.5, [-13, 9, 9]],
    // Narrow moonlight strip behind on the right: the rim on every edge.
    [3.2, 16, "#b8e986", 9, [15, 4, -12]],
    // Low sea-green fill from the front.
    [12, 5, "#2f9a72", 1.4, [9, 1, 15]],
    // A second, dimmer strip on the left for long vertical highlights.
    [2.2, 14, "#dff3e4", 4.5, [-17, 3, -8]],
  ];
  for (const [width, height, hex, intensity, position] of panels) {
    const panel = new Mesh(new PlaneGeometry(width, height), light(hex, intensity));
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  }
  // Overhead strip: a crisp line across glass roofs and polished floors.
  const strip = new Mesh(new PlaneGeometry(22, 1.4), light("#ffffff", 12));
  strip.position.set(0, 12.4, -2);
  strip.rotation.x = Math.PI / 2;
  room.add(strip);
  const floor = new Mesh(new PlaneGeometry(44, 44), light("#0a2a20", 0.55));
  floor.position.y = -6;
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);

  const generator = new PMREMGenerator(renderer);
  await precompile(renderer, () => generator.fromScene(room, 0.035).dispose());
  const texture = generator.fromScene(room, 0.035).texture;
  generator.dispose();
  room.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      (object.material as Material).dispose();
    }
  });
  return texture;
}

/**
 * Draws the scene with multisample anti-aliasing into a target of its own,
 * then copies the resolved picture into the composer's buffer, so the bloom
 * pass that follows adds its glow onto an ordinary, already resolved buffer.
 */
class MultisampleScenePass extends Pass {
  private readonly target: WebGLRenderTarget;
  private readonly copy: FullScreenQuad;
  private readonly material: ShaderMaterial;

  constructor(
    private readonly scene: Scene,
    private readonly camera: PerspectiveCamera,
    samples: number,
  ) {
    super();
    this.needsSwap = false;
    this.target = new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples });
    this.material = new ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      // One undefined pixel would be smeared over the whole frame by the
      // bloom's blur. max() and min() return their finite operand, so this
      // drops anything that is not a number and caps the brightest glints.
      fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
varying vec2 vUv;
void main() {
  vec3 color = texture2D(tDiffuse, vUv).rgb;
  gl_FragColor = vec4(min(max(color, vec3(0.0)), vec3(40.0)), 1.0);
}`,
      blending: NoBlending,
      depthTest: false,
      depthWrite: false,
    });
    this.copy = new FullScreenQuad(this.material);
  }

  setSize(width: number, height: number) {
    this.target.setSize(width, height);
  }

  /**
   * Compile the shaders these objects need, in the form this target uses,
   * without waiting on them. Resolves once all of them are ready to draw.
   */
  compile(renderer: WebGLRenderer, objects: Object3D[]): Promise<unknown> {
    renderer.setRenderTarget(this.target);
    const compiled = Promise.all(objects.map((object) => renderer.compileAsync(object, this.camera, this.scene)));
    renderer.setRenderTarget(null);
    return compiled;
  }

  render(renderer: WebGLRenderer, _writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget) {
    renderer.setRenderTarget(this.target);
    renderer.render(this.scene, this.camera);
    this.material.uniforms.tDiffuse.value = this.target.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    this.copy.render(renderer);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.copy.dispose();
  }
}

/** Free every geometry, material, texture and shadow map under `root`, each once. */
function disposeTree(root: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  root.traverse((object) => {
    if (object instanceof Light || object instanceof InstancedMesh) object.dispose();
    const mesh = object as Partial<Mesh>;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((item) => materials.add(item));
    else if (material) materials.add(material);
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    for (const value of Object.values(material)) {
      if (value && typeof value === "object" && (value as Texture).isTexture) (value as Texture).dispose();
    }
    material.dispose();
  });
}

export function createMaquetteStage(canvas: StageCanvas, config: MaquetteStageConfig): MaquetteStage {
  const { compact, onFirstFrame } = config;
  const renderer = new WebGLRenderer({
    canvas,
    // The composer's own multisampled target does the anti-aliasing.
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  let pixelRatio = Math.min(config.pixelRatio, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(ABYSS, 1);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = config.exposure;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = config.shadows === "live";
  renderer.shadowMap.needsUpdate = true;

  const scene = new Scene();
  scene.background = new Color(ABYSS);
  if (config.fog > 0) scene.fog = new FogExp2(ABYSS, config.fog);
  scene.environmentIntensity = config.environment;

  const camera = new PerspectiveCamera(config.fov, 1, config.near, config.far);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio);
  const scenePass = new MultisampleScenePass(scene, camera, compact ? 2 : 4);
  composer.addPass(scenePass);
  const bloom = new UnrealBloomPass(
    new Vector2(256, 256),
    config.bloom.strength,
    config.bloom.radius,
    config.bloom.threshold,
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let width = 1;
  let height = 1;
  let running = false;
  let firstFrame = true;
  let disposed = false;
  let prepared = false;
  let last = performance.now();
  const startedAt = last;
  // Frame-rate guard: once the scene has settled, two seconds in a row with
  // too many slow frames step the render resolution down. It never steps back
  // up, so it cannot oscillate, and it never goes below one device pixel per
  // CSS pixel.
  let slowFrames = 0;
  let measuredFrames = 0;
  let slowSeconds = 0;

  const applySize = () => {
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(width, height);
  };

  const stage: MaquetteStage = {
    scene,
    camera,
    compact,
    aspect: 1,
    onUpdate: () => {},
    onResize: () => {},
    resize(nextWidth, nextHeight) {
      width = Math.max(1, Math.round(nextWidth));
      height = Math.max(1, Math.round(nextHeight));
      stage.aspect = width / height;
      camera.aspect = stage.aspect;
      applySize();
      stage.onResize(stage.aspect);
      camera.updateProjectionMatrix();
      if (!running) frame();
    },
    prepare() {
      void warmUp();
    },
    start() {
      if (running || disposed) return;
      running = true;
      last = performance.now();
      renderer.setAnimationLoop(frame);
    },
    stop() {
      if (!running) return;
      running = false;
      renderer.setAnimationLoop(null);
    },
    dispose() {
      disposed = true;
      running = false;
      renderer.setAnimationLoop(null);
      disposeTree(scene);
      scene.environment?.dispose();
      scenePass.dispose();
      bloom.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };

  async function warmUp() {
    const environment = await createStudioEnvironment(renderer);
    if (disposed) {
      environment.dispose();
      return;
    }
    scene.environment = environment;
    // The post-processing passes' own shaders, before the first composed frame.
    await precompile(renderer, () => composer.render(0), scene);
    if (disposed) return;
    const meshes: Mesh[] = [];
    scene.traverse((object) => {
      if (object instanceof Mesh) meshes.push(object);
    });
    // Lights stay where they are, so every shader is compiled for the final lighting.
    const culled = meshes.map((mesh) => mesh.frustumCulled);
    meshes.forEach((mesh) => {
      mesh.layers.set(WAITING_LAYER);
      mesh.frustumCulled = false;
    });
    for (let from = 0; from < meshes.length && !disposed; from += WARM_UP_BATCH) {
      const batch = meshes.slice(from, from + WARM_UP_BATCH);
      await scenePass.compile(renderer, batch).catch(() => {});
      if (disposed) return;
      batch.forEach((mesh) => mesh.layers.set(0));
      stage.onUpdate(0, 0);
      composer.render(0);
      await nextFrame();
    }
    if (disposed) return;
    meshes.forEach((mesh, index) => {
      mesh.frustumCulled = culled[index];
    });
    // The shadow map was first drawn with only a few meshes in the scene.
    renderer.shadowMap.needsUpdate = true;
    prepared = true;
    last = performance.now();
    if (!running) frame();
  }

  function frame() {
    if (disposed || !prepared) return;
    const now = performance.now();
    const elapsedMs = now - last;
    last = now;
    const delta = firstFrame ? 0 : Math.min(0.1, elapsedMs / 1000);
    stage.onUpdate(delta, firstFrame ? 0 : (now - startedAt) / 1000);
    composer.render(delta);

    if (running && now - startedAt > 2500 && pixelRatio > 1) {
      measuredFrames += 1;
      if (elapsedMs > 24) slowFrames += 1;
      if (measuredFrames >= 60) {
        slowSeconds = slowFrames > 15 ? slowSeconds + 1 : 0;
        if (slowSeconds >= 2) {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          applySize();
          slowSeconds = 0;
        }
        measuredFrames = 0;
        slowFrames = 0;
      }
    }

    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  }

  return stage;
}
