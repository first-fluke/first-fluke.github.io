import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import { createLogoGeometry } from "./hero-logo.geometry";

/**
 * The First Logo mark floats just above a moonlit sea of points.
 * Pointer and touch rock the mark. Scrolling turns it into the water.
 *
 * Loaded with `import()` after first paint, so three.js never blocks the
 * server-rendered hero. Phones run the same scene with fewer sea points and a
 * lower render resolution.
 */

export interface LogoSceneOptions {
  /** Phone-class device: fewer points, lower pixel ratio, no MSAA. */
  compact: boolean;
  onFirstFrame?: () => void;
}

export interface LogoScene {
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
function createSeaGeometry(columns: number, rows: number, random: () => number) {
  const count = columns * rows;
  const positions = new Float32Array(count * 3);
  const randoms = new Float32Array(count);
  const width = 34;
  const near = 4.5;
  const far = -24;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const i = r * columns + c;
      const jitterX = (random() - 0.5) * 0.45;
      const jitterZ = (random() - 0.5) * 0.45;
      positions[i * 3] = ((c + 0.5 + jitterX) / columns - 0.5) * width;
      positions[i * 3 + 1] = 0;
      // Rows packed tighter near the camera, looser toward the horizon.
      const t = (r + 0.5 + jitterZ) / rows;
      positions[i * 3 + 2] = near + (far - near) * t ** 1.35;
      randoms[i] = random();
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aRand", new BufferAttribute(randoms, 1));
  return geometry;
}

function createStarGeometry(count: number, random: () => number) {
  const positions = new Float32Array(count * 3);
  const randoms = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (random() - 0.5) * 70;
    positions[i * 3 + 1] = 2.5 + random() * 16;
    positions[i * 3 + 2] = -28 - random() * 6;
    randoms[i] = random();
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
uniform vec2 uPool;
uniform float uRadius;
uniform float uTime;
varying vec2 vUv;
void main() {
  float above = smoothstep(uHorizonY - 0.02, 1.0, vUv.y);
  vec3 color = mix(uHorizon, uTop, pow(above, 0.55));
  vec2 d = (vUv - uMoon) * vec2(uAspect, 1.0);
  float r = length(d);
  color += uGlow * (exp(-r * 9.0) * 0.55 + exp(-r * 2.6) * 0.16);
  color += uGlow * smoothstep(0.012, 0.0, r - 0.022) * 0.9;
  // Below the horizon: a hazy band at the waterline, the deep sea under it.
  float below = smoothstep(uHorizonY + 0.01, uHorizonY - 0.55, vUv.y);
  vec3 sea = mix(uHorizon * 0.9, uTop * 0.8, smoothstep(uHorizonY, uHorizonY - 0.6, vUv.y));
  color = mix(color, sea, smoothstep(uHorizonY + 0.01, uHorizonY - 0.03, vUv.y));
  color = mix(color, uTop * 0.7, below * uDive * 0.6);
  // Project the pool of light immediately below the mark. Thin wave crests
  // break up the reflection as they expand across the surface.
  vec2 pool = (vUv - uPool) * vec2(uAspect, 5.4) / uRadius;
  float dist = length(pool) + 0.015 * sin(pool.x * 12.0 + uTime);
  float crest = 0.5 + 0.5 * cos(18.0 * dist - 2.4 * uTime);
  float light = (0.17 + 0.26 * pow(crest, 8.0)) * exp(-dist * dist * 0.65);
  color += uGlow * light * (1.0 + uDive);
  gl_FragColor = vec4(color, 1.0);
}`;

const LOGO_VERTEX = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorld;
varying vec3 vLocal;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocal = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const LOGO_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uForest;
uniform vec3 uMint;
uniform vec3 uClover;
uniform vec3 uMoon;
uniform float uPulse;
varying vec3 vNormalW;
varying vec3 vWorld;
varying vec3 vLocal;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vWorld);
  vec3 moon = normalize(uMoon - vWorld);
  vec3 key = normalize(vec3(-0.55, 0.85, 0.75));
  vec3 reflection = reflect(-v, n);
  float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.5);
  float face = smoothstep(0.07, 0.155, abs(vLocal.z));
  float lift = smoothstep(-1.25, 1.35, vLocal.y + vLocal.x * 0.25);
  vec3 jade = mix(uForest, uClover, lift);
  vec3 color = mix(uDeep, jade, 0.08 + 0.92 * face);
  color *= 0.43 + 0.82 * max(dot(n, key), 0.0);
  // Broad sky reflection across the domes, narrow highlights on the bevel.
  float spec = max(dot(reflection, key), 0.0);
  color += vec3(0.88, 1.0, 0.94) * (0.16 * pow(spec, 10.0) + 0.36 * pow(spec, 120.0));
  color += uMint * (rim * (0.4 + uPulse) + max(dot(n, moon), 0.0) * 0.7);
  float edge = exp(-pow(abs(vLocal.z + 0.045) * 26.0, 2.0));
  color += uMint * (edge * 0.52 + 0.25 * pow(max(reflection.y, 0.0), 4.0));
  color += uForest * max(-reflection.y, 0.0) * 0.46;
  float surface = 0.04 * sin(vWorld.x * 3.1 + uTime * 1.5) + 0.03 * sin(vWorld.z * 4.3 - uTime);
  float height = vWorld.y - surface;
  float alpha = smoothstep(-0.16, 0.12, height);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(mix(uDeep, color, smoothstep(-0.1, 0.24, height)), alpha);
}`;

const SEA_VERTEX = /* glsl */ `
attribute float aRand;
uniform float uTime;
uniform float uPixelRatio;
uniform float uSize;
uniform float uRing;
uniform float uLightX;
uniform float uFoam;
uniform vec2 uLogo;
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
  float d = distance(p.xz, uLogo);
  float ring = sin(d * 4.0 - t * 2.6) * exp(-d * 0.5);
  h += uRing * 0.1 * ring;
  // Reflected light gathers in a ring as the mark touches down.
  float foam = exp(-pow(abs(d - 0.84) * 4.0, 2.0)) * uFoam;
  h += foam * 0.05;
  float rippleLight = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 r = uRipples[i];
    float age = t - r.z;
    if (age > 0.0 && age < 4.5) {
      float dr = distance(p.xz, r.xy);
      float wave = exp(-pow(abs(dr - age * 2.1) * 2.0, 2.0)) * exp(-age * 0.85) * r.w;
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
  float sheen = exp(-abs(p.x - uLogo.x - h * 1.6) * 2.8 - abs(p.z) * 0.5);
  vLight = h * 4.5 + 0.24 + sheen * 1.45 * uRing + rippleLight * 1.6 + moonPath * 0.85 + foam * 1.6;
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
  logoX: number;
  scale: number;
  camera: Vector3;
  target: Vector3;
  fov: number;
}

function layoutFor(aspect: number): Layout {
  if (aspect >= 1.15) {
    // Wide: the headline on the left, the logo on the right.
    return {
      logoX: 2.25,
      scale: 1,
      camera: new Vector3(0, 1.3, 8.4),
      target: new Vector3(0.1, 1.05, 0),
      fov: 36,
    };
  }
  // Portrait: the headline over the sky, the logo low in the frame.
  return {
    logoX: 0,
    scale: 0.77,
    camera: new Vector3(0, 1.75, 10.6),
    target: new Vector3(0, 3.45, 0),
    fov: 44,
  };
}

export function createLogoScene(canvas: HTMLCanvasElement, { compact, onFirstFrame }: LogoSceneOptions): LogoScene {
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
  const moonWorld = new Vector3(11.7, 8.3, -26);
  const skyUniforms = {
    uTop: { value: COLORS.abyss },
    uHorizon: { value: COLORS.horizon },
    uGlow: { value: COLORS.mint },
    uMoon: { value: new Vector2(0.7, 0.75) },
    uHorizonY: { value: 0.5 },
    uAspect: { value: 1.6 },
    uDive: { value: 0 },
    uPool: { value: new Vector2() },
    uRadius: { value: 0 },
    uTime: { value: 0 },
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

  // Keep the first frame aligned with the inline posters.
  let seed = 42;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const stars = new Points(
    createStarGeometry(compact ? 140 : 260, random),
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
    uLogo: { value: new Vector2(2, 0) },
    uRipples: { value: ripples },
    uSea: { value: COLORS.sea },
    uMint: { value: COLORS.mint },
  };
  const sea = new Points(
    compact ? createSeaGeometry(132, 104, random) : createSeaGeometry(230, 150, random),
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

  const logoUniforms = {
    uTime: { value: 0 },
    uDeep: { value: COLORS.deep },
    uForest: { value: COLORS.forest },
    uMint: { value: COLORS.mint },
    uClover: { value: COLORS.clover },
    uMoon: { value: moonWorld },
    uPulse: { value: 0 },
  };
  const logo = new Mesh(
    createLogoGeometry(),
    new ShaderMaterial({
      vertexShader: LOGO_VERTEX,
      fragmentShader: LOGO_FRAGMENT,
      uniforms: logoUniforms,
      transparent: true,
    }),
  );
  logo.renderOrder = -1;
  scene.add(logo);

  const raycaster = new Raycaster();
  const waterPlane = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  const lastRipple = new Vector2(1e3, 1e3);
  let lastRippleTime = -10;
  let rippleSlot = 0;
  let scrollTarget = 0;
  let scroll = 0;
  let running = false;
  let firstFrame = true;
  const startTime = performance.now();
  const projected = new Vector3();
  let tappedAt = -10;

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
    lastRipple.set(hit.x, hit.z);
    lastRippleTime = now;
  };

  const render = () => {
    const t = firstFrame ? 0 : elapsed();
    scroll += (scrollTarget - scroll) * 0.1;
    pointer.lerp(pointerTarget, 0.06);

    const dive = smoothstep(0, 0.72, scroll);
    const age = t - tappedAt;
    const pulse = age < 2 ? Math.sin(age * 8) * Math.exp(-age * 3) : 0;
    logo.position.set(
      layout.logoX + pointer.x * 0.11 + Math.sin(t * 0.47) * 0.045,
      layout.scale * (1.42 + Math.sin(t * 0.86) * 0.055 + pulse * 0.28 - dive * 2.6),
      0,
    );
    logo.scale.setScalar(layout.scale);
    logo.rotation.set(
      -0.16 - pointer.y * 0.22 + dive * 0.9 + pulse * 0.32,
      0.21 + pointer.x * 0.48 + Math.sin(t * 0.53) * 0.1 - dive * 1.65,
      Math.sin(t * 0.55) * 0.045 - pointer.x * 0.08 - dive * 0.58 + pulse * 0.16,
    );

    camera.position.set(
      layout.camera.x + pointer.x * 0.35,
      layout.camera.y - pointer.y * 0.16 - dive * 0.55,
      layout.camera.z - dive * 1.3,
    );
    camera.lookAt(layout.target.x, layout.target.y - dive * 0.45, layout.target.z);

    camera.updateMatrixWorld();
    projected.copy(moonWorld).project(camera);
    skyUniforms.uMoon.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
    projected.set(0, 0, -40).project(camera);
    skyUniforms.uHorizonY.value = projected.y * 0.5 + 0.5;
    skyUniforms.uDive.value = dive;
    projected.set(logo.position.x, 0, 0).project(camera);
    skyUniforms.uPool.value.set(projected.x * 0.5 + 0.5, projected.y * 0.5 + 0.5);
    skyUniforms.uRadius.value = layout.scale * camera.projectionMatrix.elements[5] / (2 * camera.position.z);
    skyUniforms.uTime.value = t;

    seaUniforms.uTime.value = t;
    seaUniforms.uRing.value = 0.85 + dive + Math.abs(pulse);
    seaUniforms.uLogo.value.set(logo.position.x, logo.position.z);
    seaUniforms.uFoam.value = 0.3 + 0.75 * Math.sin(dive * Math.PI) + Math.abs(pulse);
    seaUniforms.uLightX.value = moonWorld.x * 0.45;
    logoUniforms.uTime.value = t;
    logoUniforms.uPulse.value = Math.abs(pulse);
    stars.material.uniforms.uTime.value = t;

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  };

  return {
    resize(nextWidth, nextHeight) {
      const width = Math.max(1, nextWidth);
      const height = Math.max(1, nextHeight);
      renderer.setSize(width, height, false);
      const aspect = width / height;
      layout = layoutFor(aspect);
      camera.fov = layout.fov;
      // Match the poster's object-cover crop. The landscape focal point
      // stays at 75% of the width and the portrait mark stays centered.
      const wide = aspect >= 1.15;
      const frameWidth = (wide ? 1.6 : 1.15) * height;
      const offset = (frameWidth - width) * (wide ? 0.75 : 0.5);
      camera.setViewOffset(frameWidth, height, offset, 0, width, height);
      skyUniforms.uAspect.value = aspect;
      moonWorld.set(wide ? 11.7 : 4.65, wide ? 8.3 : 1.45, -26);
      if (!running) render();
    },
    setPointer(x, y) {
      pointerTarget.set(x, y);
      addRipple(x, y, 0.8, false);
    },
    splash(x, y) {
      tappedAt = elapsed();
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
