import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Shape,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { TessellateModifier } from "three/examples/jsm/modifiers/TessellateModifier.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Hero scene: a whale's fluke (the "fluke" in FIRST FLUKE) rising out of a
 * night sea of points under a clover-green moon. The pointer tilts the tail and
 * draws ripples on the water; scrolling makes the whale dive.
 *
 * Loaded with `import()` after first paint, so three.js never blocks the
 * server-rendered hero. Phones run the same scene with fewer sea points and a
 * lower render resolution.
 */

export interface WhaleSceneOptions {
  /** Phone-class device: fewer points, lower pixel ratio, no MSAA. */
  compact: boolean;
  onFirstFrame?: () => void;
}

export interface WhaleScene {
  resize(width: number, height: number): void;
  /** Pointer position over the hero in -1..1 (x right, y up). */
  setPointer(x: number, y: number): void;
  /** A tap or click on the water at the given pointer position. */
  splash(x: number, y: number): void;
  /** 0 at the top of the page, 1 once the hero has scrolled away. */
  setScroll(progress: number): void;
  start(): void;
  stop(): void;
  dispose(): void;
}

const rgb = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const COLORS = {
  abyss: rgb("#04140f"),
  horizon: rgb("#0d3a2c"),
  deep: rgb("#0a2a20"),
  forest: rgb("#1a6b50"),
  sea: rgb("#2f9a72"),
  mint: rgb("#b8e986"),
  clover: rgb("#7ab94c"),
};

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/** Underside view of a humpback fluke: tail stock, two broad lobes, median notch. */
function createFlukeGeometry(curveSegments: number, maxEdge: number) {
  const shape = new Shape();
  shape.moveTo(-0.22, -1.3);
  shape.lineTo(-0.15, 0.48);
  // Left leading edge: flares out of the stock, sweeps to the tip.
  shape.bezierCurveTo(-0.27, 0.86, -0.78, 0.9, -1.12, 1.16);
  shape.bezierCurveTo(-1.36, 1.34, -1.5, 1.6, -1.58, 1.88);
  // Left trailing edge back to the notch.
  shape.bezierCurveTo(-1.32, 1.76, -1.02, 1.66, -0.7, 1.62);
  shape.bezierCurveTo(-0.42, 1.58, -0.2, 1.63, -0.09, 1.56);
  shape.quadraticCurveTo(-0.03, 1.5, 0, 1.43);
  shape.quadraticCurveTo(0.03, 1.5, 0.09, 1.56);
  // Right trailing edge out to the tip.
  shape.bezierCurveTo(0.2, 1.63, 0.42, 1.58, 0.7, 1.62);
  shape.bezierCurveTo(1.02, 1.66, 1.32, 1.76, 1.58, 1.88);
  // Right leading edge back into the stock.
  shape.bezierCurveTo(1.5, 1.6, 1.36, 1.34, 1.12, 1.16);
  shape.bezierCurveTo(0.78, 0.9, 0.27, 0.86, 0.15, 0.48);
  shape.lineTo(0.22, -1.3);
  shape.closePath();

  const extruded = new ExtrudeGeometry(shape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.06,
    bevelSegments: 6,
    curveSegments,
    steps: 1,
  });
  // Split the long cap triangles so the curled lobes shade smoothly.
  let geometry: BufferGeometry = new TessellateModifier(maxEdge, 10).modify(extruded);
  extruded.dispose();
  geometry.translate(0, 0, -0.05);
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  geometry = mergeVertices(geometry, 1e-4);

  const position = geometry.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    let z = position.getZ(i);
    const ax = Math.abs(x);
    const lobe = smoothstep(0.5, 1.2, y);
    // Thick tail stock, lobes thinning toward the tips.
    const thickness = (2.8 - 1.8 * smoothstep(0.1, 0.95, y)) * (1 - 0.72 * smoothstep(0.1, 1.55, ax) * lobe);
    z *= thickness;
    // Lobes curl back toward the tips; the trailing edge bends away.
    z -= 0.55 * (ax / 1.58) ** 2 * lobe;
    z -= 0.12 * smoothstep(1.3, 1.9, y) * smoothstep(0.2, 1.2, ax);
    // The stock arches slightly toward the camera as it leaves the water.
    z += 0.14 * smoothstep(-0.2, 0.9, y) * (1 - lobe * 0.5);
    position.setZ(i, z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** Points along the trailing edge, where water runs off the lobes. */
function createDropletGeometry(count: number) {
  const origins = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const ax = Math.abs(u);
    origins[i * 3] = u * 1.5;
    origins[i * 3 + 1] = 1.55 + 0.3 * ax ** 1.8 - 0.05 * Math.random();
    origins[i * 3 + 2] = -0.55 * ax ** 2 - 0.08;
    seeds[i] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(origins, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  return geometry;
}

function createSeaGeometry(columns: number, rows: number) {
  const count = columns * rows;
  const positions = new Float32Array(count * 3);
  const randoms = new Float32Array(count);
  const width = 34;
  const near = 4.5;
  const far = -24;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const i = r * columns + c;
      const jitterX = (Math.random() - 0.5) * 0.45;
      const jitterZ = (Math.random() - 0.5) * 0.45;
      positions[i * 3] = ((c + 0.5 + jitterX) / columns - 0.5) * width;
      positions[i * 3 + 1] = 0;
      // Rows packed tighter near the camera, looser toward the horizon.
      const t = (r + 0.5 + jitterZ) / rows;
      positions[i * 3 + 2] = near + (far - near) * t ** 1.35;
      randoms[i] = Math.random();
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aRand", new BufferAttribute(randoms, 1));
  return geometry;
}

function createStarGeometry(count: number) {
  const positions = new Float32Array(count * 3);
  const randoms = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 70;
    positions[i * 3 + 1] = 2.5 + Math.random() * 16;
    positions[i * 3 + 2] = -28 - Math.random() * 6;
    randoms[i] = Math.random();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aRand", new BufferAttribute(randoms, 1));
  return geometry;
}

const SKY_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}`;

const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec2 uMoon;
uniform float uHorizonY;
uniform float uAspect;
uniform float uDive;
varying vec2 vUv;
void main() {
  float above = smoothstep(uHorizonY - 0.02, 1.0, vUv.y);
  vec3 color = mix(uHorizon, uTop, pow(above, 0.55));
  vec2 d = (vUv - uMoon) * vec2(uAspect, 1.0);
  float r = length(d);
  color += uGlow * (exp(-r * 9.0) * 0.55 + exp(-r * 2.6) * 0.16);
  color += uGlow * smoothstep(0.012, 0.0, r - 0.022) * 0.9;
  // Below the horizon the sea fades to the abyss; deeper as the whale dives.
  // Below the horizon: a hazy band at the waterline, the deep sea under it.
  float below = smoothstep(uHorizonY + 0.01, uHorizonY - 0.55, vUv.y);
  vec3 sea = mix(uHorizon * 0.9, uTop * 0.8, smoothstep(uHorizonY, uHorizonY - 0.6, vUv.y));
  color = mix(color, sea, smoothstep(uHorizonY + 0.01, uHorizonY - 0.03, vUv.y));
  color = mix(color, uTop * 0.7, below * uDive * 0.6);
  gl_FragColor = vec4(color, 1.0);
}`;

const FLUKE_VERTEX = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vLocalY;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocalY = position.y;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const FLUKE_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uWater;
uniform vec3 uCamera;
uniform vec3 uDeep;
uniform vec3 uForest;
uniform vec3 uMint;
uniform vec3 uMoonDir;
uniform float uGlow;
varying vec3 vNormalW;
varying vec3 vWorld;
varying float vLocalY;
void main() {
  // An uneven, moving waterline instead of a straight clip, so the tail never
  // shows a cut end: it darkens into the water and fades out below it.
  float surface = 0.035 * sin(vWorld.x * 3.1 + uTime * 1.5) + 0.03 * sin(vWorld.z * 4.3 - uTime * 1.15);
  float height = vWorld.y - surface;
  float alpha = smoothstep(0.0, 0.42, height);
  if (alpha < 0.06) discard;
  vec3 n = normalize(vNormalW);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(uCamera - vWorld);
  vec3 key = normalize(vec3(-0.5, 0.8, 0.65));
  float diffuse = max(dot(n, key), 0.0) * 0.7 + 0.3;
  vec3 base = mix(uDeep, uForest, smoothstep(0.1, 2.2, vLocalY));
  vec3 color = base * diffuse;
  vec3 h = normalize(key + v);
  color += vec3(0.82, 1.0, 0.78) * pow(max(dot(n, h), 0.0), 56.0) * 0.5;
  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.4);
  color += uMint * fresnel * (0.5 + uGlow * 0.7);
  // Moonlight catching the edges from behind.
  float back = pow(max(dot(-v, normalize(uMoonDir)), 0.0), 3.0) * fresnel;
  color += uMint * back * 0.6;
  // Wet sheen a little above the water, then the colour of the water below it.
  color += uMint * smoothstep(0.12, 0.38, height) * (1.0 - smoothstep(0.38, 0.85, height)) * 0.16;
  color = mix(color, uWater, (1.0 - smoothstep(0.0, 0.6, height)) * 0.85);
  gl_FragColor = vec4(color, alpha);
}`;

const SEA_VERTEX = /* glsl */ `
attribute float aRand;
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uRing;
uniform float uLightX;
uniform float uFoam;
uniform vec2 uFluke;
uniform vec4 uRipples[4];
varying float vAlpha;
varying float vLight;
float waves(vec2 p, float t) {
  return 0.06 * sin(p.x * 0.8 + t * 0.7)
    + 0.045 * sin(p.y * 1.2 - t * 0.9 + p.x * 0.35)
    + 0.022 * sin((p.x + p.y) * 2.4 + t * 1.7);
}
void main() {
  vec3 p = position;
  float t = uTime;
  float h = waves(p.xz, t);
  float d = distance(p.xz, uFluke);
  float ring = sin(d * 4.0 - t * 2.6) * exp(-d * 0.5);
  h += uRing * 0.1 * ring;
  // Foam where the tail meets the water.
  float foam = exp(-pow((d - 0.34) * 5.5, 2.0)) * uFoam;
  h += foam * 0.05;
  float rippleLight = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 r = uRipples[i];
    float age = t - r.z;
    if (age > 0.0 && age < 4.5) {
      float dr = distance(p.xz, r.xy);
      float wave = exp(-pow((dr - age * 2.1) * 2.0, 2.0)) * exp(-age * 0.85) * r.w;
      h += wave * 0.17;
      rippleLight += wave;
    }
  }
  p.y += h;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  gl_PointSize = uSize * uPixelRatio * (0.65 + aRand * 0.7) * (7.5 / depth);
  vAlpha = smoothstep(30.0, 9.0, depth) * smoothstep(1.0, 3.2, depth);
  float moonPath = exp(-abs(p.x - uLightX) * 0.55) * smoothstep(-1.0, -16.0, p.z);
  vLight = h * 6.0 + 0.3 + exp(-d * 0.6) * 0.55 * uRing + rippleLight * 1.6 + moonPath * 0.9 + foam * 1.6;
}`;

const SEA_FRAGMENT = /* glsl */ `
uniform vec3 uSea;
uniform vec3 uMint;
varying float vAlpha;
varying float vLight;
void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  float soft = smoothstep(0.5, 0.05, r);
  float light = clamp(vLight, 0.0, 2.0);
  vec3 color = mix(uSea, uMint, clamp(light * 0.55, 0.0, 1.0));
  gl_FragColor = vec4(color * soft * vAlpha * (0.5 + light * 0.6), 1.0);
}`;

const DROPLET_VERTEX = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uPixelRatio;
uniform float uDrip;
varying float vAlpha;
void main() {
  float period = 1.3 + aSeed * 1.5;
  float phase = fract(uTime / period + aSeed * 7.13);
  vec3 p = position;
  p.y -= phase * phase * 2.9;
  p.x += (aSeed - 0.5) * 0.3 * phase;
  p.z += 0.2 * phase;
  vec4 world = modelMatrix * vec4(p, 1.0);
  vAlpha = uDrip * (1.0 - phase) * step(0.0, world.y);
  vec4 mv = viewMatrix * world;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uPixelRatio * (2.4 + aSeed * 3.0) * (7.0 / -mv.z);
}`;

const DROPLET_FRAGMENT = /* glsl */ `
uniform vec3 uMint;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  gl_FragColor = vec4(mix(uMint, vec3(1.0), 0.4) * smoothstep(0.5, 0.0, r) * vAlpha, 1.0);
}`;

const STAR_VERTEX = /* glsl */ `
attribute float aRand;
uniform float uTime;
uniform float uPixelRatio;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vAlpha = 0.25 + 0.75 * (0.5 + 0.5 * sin(uTime * (0.6 + aRand * 1.6) + aRand * 40.0));
  gl_PointSize = uPixelRatio * (1.0 + aRand * 1.6);
}`;

const STAR_FRAGMENT = /* glsl */ `
uniform vec3 uMint;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - 0.5);
  if (r > 0.5) discard;
  gl_FragColor = vec4(mix(uMint, vec3(1.0), 0.6) * smoothstep(0.5, 0.0, r) * vAlpha * 0.55, 1.0);
}`;

interface Layout {
  flukeX: number;
  scale: number;
  camera: Vector3;
  target: Vector3;
  fov: number;
}

function layoutFor(aspect: number): Layout {
  if (aspect >= 1.15) {
    // Wide: the headline on the left, the tail on the right.
    const spread = Math.min(1, (aspect - 1.15) / 0.65);
    return {
      flukeX: 1.55 + spread * 0.9,
      scale: 1,
      camera: new Vector3(0, 1.3, 8.4),
      target: new Vector3(0.1, 1.05, 0),
      fov: 36,
    };
  }
  // Portrait: the headline over the sky, the tail low in the frame.
  return {
    flukeX: 0.1,
    scale: 0.8,
    camera: new Vector3(0, 1.75, 10.6),
    target: new Vector3(0, 3.3, 0),
    fov: 44,
  };
}

export function createWhaleScene(canvas: HTMLCanvasElement, { compact, onFirstFrame }: WhaleSceneOptions): WhaleScene {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !compact,
    alpha: false,
    powerPreference: "high-performance",
  });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x04140f, 1);
  renderer.autoClear = true;

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 1, 0.1, 90);
  let layout = layoutFor(1.6);

  // Sky: a full-screen gradient with the moon, drawn behind everything.
  const moonWorld = new Vector3(9.5, 8.8, -26);
  const skyUniforms = {
    uTop: { value: COLORS.abyss },
    uHorizon: { value: COLORS.horizon },
    uGlow: { value: COLORS.mint },
    uMoon: { value: new Vector2(0.7, 0.75) },
    uHorizonY: { value: 0.5 },
    uAspect: { value: 1.6 },
    uDive: { value: 0 },
  };
  const sky = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: skyUniforms,
      depthWrite: false,
      depthTest: false,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  const stars = new Points(
    createStarGeometry(compact ? 140 : 260),
    new ShaderMaterial({
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      uniforms: { uTime: { value: 0 }, uPixelRatio: { value: pixelRatio }, uMint: { value: COLORS.mint } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  stars.renderOrder = -5;
  scene.add(stars);

  const ripples = Array.from({ length: 4 }, () => new Vector4(0, 0, -100, 0));
  const seaUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uSize: { value: compact ? 3.0 : 2.6 },
    uRing: { value: 1 },
    uLightX: { value: 3 },
    uFoam: { value: 0 },
    uFluke: { value: new Vector2(2, 0) },
    uRipples: { value: ripples },
    uSea: { value: COLORS.sea },
    uMint: { value: COLORS.mint },
  };
  const sea = new Points(
    compact ? createSeaGeometry(132, 104) : createSeaGeometry(230, 150),
    new ShaderMaterial({
      vertexShader: SEA_VERTEX,
      fragmentShader: SEA_FRAGMENT,
      uniforms: seaUniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  sea.frustumCulled = false;
  scene.add(sea);

  const whale = new Group();
  const flukeUniforms = {
    uTime: { value: 0 },
    uWater: { value: rgb("#06231a") },
    uCamera: { value: new Vector3() },
    uDeep: { value: COLORS.deep },
    uForest: { value: COLORS.forest },
    uMint: { value: COLORS.mint },
    uMoonDir: { value: new Vector3(0.1, 0.2, -1) },
    uGlow: { value: 0 },
  };
  const fluke = new Mesh(
    createFlukeGeometry(compact ? 18 : 30, compact ? 0.09 : 0.06),
    new ShaderMaterial({
      vertexShader: FLUKE_VERTEX,
      fragmentShader: FLUKE_FRAGMENT,
      uniforms: flukeUniforms,
      transparent: true,
      depthWrite: true,
    }),
  );
  // Drawn before the sea points, so the foam and ripples sit over its base.
  fluke.renderOrder = -1;
  whale.add(fluke);
  const dropletUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uDrip: { value: 0 },
    uMint: { value: COLORS.mint },
  };
  const droplets = new Points(
    createDropletGeometry(compact ? 90 : 170),
    new ShaderMaterial({
      vertexShader: DROPLET_VERTEX,
      fragmentShader: DROPLET_FRAGMENT,
      uniforms: dropletUniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  droplets.frustumCulled = false;
  whale.add(droplets);
  scene.add(whale);

  const raycaster = new Raycaster();
  const waterPlane = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  let lastRipple = new Vector2(1e3, 1e3);
  let lastRippleTime = -10;
  let rippleSlot = 0;
  let scrollTarget = 0;
  let scroll = 0;
  let running = false;
  let firstFrame = true;
  let width = 1;
  let height = 1;
  const startTime = performance.now();
  const projected = new Vector3();
  const whaleUp = new Vector3();

  const elapsed = () => (performance.now() - startTime) / 1000;

  const addRipple = (x: number, y: number, strength: number, force: boolean) => {
    raycaster.setFromCamera(new Vector2(x, y), camera);
    if (!raycaster.ray.intersectPlane(waterPlane, hit)) return;
    if (hit.z < -20) return;
    const now = elapsed();
    const moved = Math.hypot(hit.x - lastRipple.x, hit.z - lastRipple.y);
    if (!force && (moved < 0.9 || now - lastRippleTime < 0.28)) return;
    ripples[rippleSlot].set(hit.x, hit.z, now, strength);
    rippleSlot = (rippleSlot + 1) % ripples.length;
    lastRipple = new Vector2(hit.x, hit.z);
    lastRippleTime = now;
  };

  const render = () => {
    const t = elapsed();
    scroll += (scrollTarget - scroll) * 0.1;
    pointer.lerp(pointerTarget, 0.06);

    const emerge = easeOutCubic((t - 0.1) / 2.8);
    const dive = smoothstep(0, 1, scroll);
    whale.position.set(
      layout.flukeX + pointer.x * 0.1,
      -3.4 + 3.4 * emerge + Math.sin(t * 0.8) * 0.035 - dive * 3.1,
      0,
    );
    whale.scale.setScalar(layout.scale);
    whale.rotation.set(
      -0.1 + pointer.y * 0.07 - dive * 0.22,
      -0.32 + pointer.x * 0.45 + Math.sin(t * 0.33) * 0.06,
      Math.sin(t * 0.55) * 0.025 - pointer.x * 0.06,
    );

    camera.position.set(
      layout.camera.x + pointer.x * 0.35,
      layout.camera.y - pointer.y * 0.16 - dive * 0.55,
      layout.camera.z - dive * 1.3,
    );
    camera.lookAt(layout.target.x, layout.target.y - dive * 0.45, layout.target.z);

    projected.copy(moonWorld).project(camera);
    skyUniforms.uMoon.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
    projected.set(0, 0, -40).project(camera);
    skyUniforms.uHorizonY.value = projected.y * 0.5 + 0.5;
    skyUniforms.uDive.value = dive;

    seaUniforms.uTime.value = t;
    seaUniforms.uRing.value = (0.45 + (1 - smoothstep(0.5, 4.5, t)) * 1.2) * emerge * (1 - dive * 0.6) + dive * 1.4;
    // Where the tail crosses the water, as it leans and dives.
    whaleUp.set(0, 1, 0).applyQuaternion(whale.quaternion);
    const reach = -whale.position.y / Math.max(0.2, whaleUp.y);
    seaUniforms.uFluke.value.set(whale.position.x + whaleUp.x * reach, whale.position.z + whaleUp.z * reach);
    seaUniforms.uFoam.value = emerge * (0.8 + dive * 0.6);
    flukeUniforms.uTime.value = t;
    seaUniforms.uLightX.value = moonWorld.x * 0.45;
    dropletUniforms.uTime.value = t;
    dropletUniforms.uDrip.value = emerge * (1 - dive);
    flukeUniforms.uCamera.value.copy(camera.position);
    flukeUniforms.uGlow.value = 0.5 + 0.25 * Math.sin(t * 0.9) + dive;
    stars.material.uniforms.uTime.value = t;

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  };

  return {
    resize(nextWidth, nextHeight) {
      width = Math.max(1, nextWidth);
      height = Math.max(1, nextHeight);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      layout = layoutFor(aspect);
      camera.aspect = aspect;
      camera.fov = layout.fov;
      camera.updateProjectionMatrix();
      skyUniforms.uAspect.value = aspect;
      if (!running) render();
    },
    setPointer(x, y) {
      pointerTarget.set(x, y);
      addRipple(x, y, 0.8, false);
    },
    splash(x, y) {
      addRipple(x, y, 1.4, true);
    },
    setScroll(progress) {
      scrollTarget = Math.min(1, Math.max(0, progress));
    },
    start() {
      if (running) return;
      running = true;
      renderer.setAnimationLoop(render);
    },
    stop() {
      if (!running) return;
      running = false;
      renderer.setAnimationLoop(null);
    },
    dispose() {
      renderer.setAnimationLoop(null);
      running = false;
      scene.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) {
          object.geometry.dispose();
          (object.material as ShaderMaterial).dispose();
        }
      });
      renderer.dispose();
    },
  };
}
