import {
  AdditiveBlending,
  BackSide,
  Color,
  CustomBlending,
  DoubleSide,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from "three";

/**
 * Materials of the architecture maquettes, in the site's "Deep water, first
 * light" palette: cast stone with formwork joints, anodised metal, glass that
 * keeps its reflections, practical lights bright enough to bloom, and the
 * shaders for flowing light, light fences, lattice seals, beams, the night sky
 * and screens.
 */

export const MAQUETTE_COLORS = {
  abyss: "#04140f",
  deep: "#0a2a20",
  deepRaised: "#0f3528",
  deepLine: "#1d4a3a",
  forest: "#0f4c3a",
  sea: "#2f9a72",
  clover: "#7ab94c",
  moonlight: "#b8e986",
  foam: "#eef4ec",
  /** Lamp light of a lobby and a home: the one warm note against the greens. */
  warm: "#ffd9a0",
  /** A turned-away request. */
  alert: "#ff7a3d",
  /** The owner's key, and the seal it alone lifts. */
  gold: "#ffc861",
  /** The nodes of that seal, and the data it keeps. */
  cyan: "#7fe9ff",
} as const;

export type TimeUniform = IUniform<number>;

interface StoneOptions {
  color: string;
  roughness: number;
  metalness?: number;
  /** Height of one course between horizontal joints, in world units. */
  course: number;
  /** Width of one bay between vertical joints. */
  bay: number;
  /** Paving joints on upward faces, in world units; 0 for none. */
  paving?: number;
}

/**
 * Cast stone or concrete with joints drawn in world space, so every wall,
 * tower and plinth shares one continuous module, whatever its mesh. The
 * module sizes are uniforms: all stone compiles to one shader program.
 */
export function createStoneMaterial(options: StoneOptions): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: options.color,
    roughness: options.roughness,
    metalness: options.metalness ?? 0,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uStoneCourse = { value: options.course };
    shader.uniforms.uStoneBay = { value: options.bay };
    shader.uniforms.uStonePaving = { value: options.paving ?? 0 };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vStoneWorld;\nvarying vec3 vStoneNormal;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvStoneWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvStoneNormal = mat3(modelMatrix) * objectNormal;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        /* glsl */ `#include <common>
uniform float uStoneCourse;
uniform float uStoneBay;
uniform float uStonePaving;
varying vec3 vStoneWorld;
varying vec3 vStoneNormal;
float stoneHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
// 1 on a joint line, 0 away from it; fades out once the line is thinner than a pixel.
float stoneJoint(float coord, float period, float halfWidth) {
  float d = abs(fract(coord / period + 0.5) - 0.5) * period;
  float aa = max(fwidth(coord), 1e-4);
  return (1.0 - smoothstep(halfWidth - aa, halfWidth + aa, d)) * clamp(halfWidth * 2.5 / aa, 0.0, 1.0);
}`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
{
  vec3 wn = normalize(vStoneNormal);
  float wall = 1.0 - smoothstep(0.45, 0.8, abs(wn.y));
  float along = abs(wn.x) > abs(wn.z) ? vStoneWorld.z : vStoneWorld.x;
  float joint = max(stoneJoint(vStoneWorld.y, uStoneCourse, 0.018), stoneJoint(along, uStoneBay, 0.014)) * wall;
  float cell = stoneHash(floor(vec2(along / uStoneBay + 0.5, vStoneWorld.y / uStoneCourse + 0.5)));
  float tone = mix(1.0, 0.9 + cell * 0.2, wall);
  if (uStonePaving > 0.0) {
    float ground = smoothstep(0.8, 0.95, wn.y);
    float seam = max(stoneJoint(vStoneWorld.x, uStonePaving, 0.016), stoneJoint(vStoneWorld.z, uStonePaving, 0.016)) * ground;
    float slabCell = stoneHash(floor(vec2(vStoneWorld.x, vStoneWorld.z) / uStonePaving + 0.5));
    joint = max(joint, seam);
    tone = mix(tone, 0.9 + slabCell * 0.2, ground);
    roughnessFactor = clamp(roughnessFactor + (slabCell - 0.5) * 0.22 * ground, 0.04, 1.0);
  }
  diffuseColor.rgb *= tone * (1.0 - joint * 0.5);
  roughnessFactor = clamp(roughnessFactor + (cell - 0.5) * 0.1 * wall + joint * 0.2, 0.04, 1.0);
}`,
      );
  };
  material.customProgramCacheKey = () => "stone";
  return material;
}

interface GlassOptions {
  color: string;
  /** How much the pane hides what is behind it, before reflections. */
  opacity: number;
  roughness: number;
  /** Glow that gathers where the pane turns away from the eye. */
  edge?: { color: string; strength: number };
  /** Light the pane gives off itself (a lit balustrade, a screen behind frosting). */
  emissive?: { color: string; intensity: number };
  clearcoat?: number;
  /** How much a pane seen edge-on closes up; lower for glass the camera travels beside. */
  grazing?: number;
}

/**
 * Architectural glass. Ordinary alpha blending would fade the reflections
 * along with the pane, so this blends premultiplied: the tint thins with
 * opacity while reflections and the edge glow stay at full strength. Tint,
 * edge and grazing are uniforms, so every pane shares one shader program
 * (two, counting the clear-coated ones).
 */
export function createGlassMaterial(options: GlassOptions): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({
    color: options.color,
    roughness: options.roughness,
    metalness: 0,
    ior: 1.5,
    clearcoat: options.clearcoat ?? 0,
    clearcoatRoughness: 0.08,
    opacity: options.opacity,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    emissive: options.emissive?.color ?? "#000000",
    emissiveIntensity: options.emissive?.intensity ?? 0,
  });
  const edge = new Color(options.edge?.color ?? "#000000").multiplyScalar(options.edge?.strength ?? 0);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGlassEdge = { value: edge };
    shader.uniforms.uGlassGrazing = { value: options.grazing ?? 0.3 };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uGlassEdge;\nuniform float uGlassGrazing;")
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `{
  float glassFresnel = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
  vec3 glassShine = max(outgoingLight - totalDiffuse, vec3(0.0)) + uGlassEdge * glassFresnel;
  outgoingLight = totalDiffuse * diffuseColor.a + glassShine;
  diffuseColor.a = clamp(diffuseColor.a + glassFresnel * uGlassGrazing + dot(glassShine, vec3(0.3333)) * 0.45, 0.0, 1.0);
}
#include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "glass";
  return material;
}

/**
 * A pane the camera rides behind. It takes no light from the lamps around it,
 * so a lit lift car does not fog its own windows: only a sheen that follows
 * the eye, and a brighter edge where the pane turns away.
 */
export function createPaneMaterial(tint: string, opacity = 0.025): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform vec3 uTint;
uniform float uOpacity;
varying vec3 vNormalV;
varying vec3 vViewV;
void main() {
  vec3 n = normalize(vNormalV);
  vec3 v = normalize(vViewV);
  float facing = abs(dot(n, v));
  float fresnel = pow(1.0 - facing, 5.0);
  vec3 reflected = reflect(-v, n * sign(dot(n, v)));
  float streak = smoothstep(0.55, 1.0, sin(reflected.x * 5.0 + reflected.y * 2.5) * 0.5 + 0.5);
  float sheen = (0.004 + fresnel * 0.2) * (0.35 + streak * 0.65);
  gl_FragColor = vec4(uTint * sheen, clamp(uOpacity + fresnel * 0.3, 0.0, 1.0));
}`,
    uniforms: {
      uTint: { value: new Color(tint) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
}

/** A light source: brighter than white, so the bloom pass picks it up. */
export function createGlowMaterial(hex: string, intensity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({ color: new Color(hex).multiplyScalar(intensity) });
}

const FADE_VERTEX = /* glsl */ `
varying vec2 vUv;
varying float vDepth;
varying vec3 vNormalV;
varying vec3 vViewV;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  vNormalV = normalize(normalMatrix * normal);
  vViewV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

interface FlowOptions {
  color: string;
  /** Brightness of a packet's head; above 1 blooms. */
  intensity: number;
  /** Packets along the whole tube. */
  packets: number;
  /** Tube lengths travelled per second; negative runs backwards. */
  speed: number;
  /** Faint light of the conduit itself between packets. */
  rail?: number;
  /** Larger values give shorter tails. */
  tail?: number;
  fog?: number;
}

export interface FlowMaterial extends ShaderMaterial {
  uniforms: {
    uTime: TimeUniform;
    uColor: IUniform<Color>;
    uIntensity: IUniform<number>;
    uPackets: IUniform<number>;
    uSpeed: IUniform<number>;
    uRail: IUniform<number>;
    uTail: IUniform<number>;
    uFog: IUniform<number>;
    /** 0..1 share of packets let through; the rest of the tube stays dark. */
    uShare: IUniform<number>;
    /** 0..1 how far along the tube the light has been drawn. */
    uReach: IUniform<number>;
  };
}

/**
 * Light packets running along a tube: a bright head with a tail behind it.
 * Lay it on `tube()` geometry, whose u coordinate runs along the path.
 */
export function createFlowMaterial(time: TimeUniform, options: FlowOptions): FlowMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uPackets;
uniform float uSpeed;
uniform float uRail;
uniform float uTail;
uniform float uFog;
uniform float uShare;
uniform float uReach;
varying vec2 vUv;
varying float vDepth;
float hash(float n) {
  return fract(sin(n * 91.345) * 47453.5453);
}
void main() {
  float lane = vUv.x * uPackets - uTime * uSpeed * uPackets;
  float cell = floor(lane);
  float f = fract(lane);
  // Each packet keeps its identity as it travels, so a falling share thins
  // the stream one whole packet at a time.
  float keep = step(hash(cell), uShare);
  float tail = pow(clamp(f, 0.0, 1.0), uTail);
  float head = smoothstep(0.9, 1.0, f);
  float ends = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x);
  float drawn = 1.0 - smoothstep(uReach - 0.04, uReach, vUv.x);
  float light = (uRail + (tail * 0.7 + head * 1.4) * keep) * ends * drawn;
  float fog = exp(-uFog * uFog * vDepth * vDepth);
  gl_FragColor = vec4(uColor * light * uIntensity * fog, 1.0);
}`,
    uniforms: {
      uTime: time,
      uColor: { value: new Color(options.color) },
      uIntensity: { value: options.intensity },
      uPackets: { value: options.packets },
      uSpeed: { value: options.speed },
      uRail: { value: options.rail ?? 0.06 },
      uTail: { value: options.tail ?? 5 },
      uFog: { value: options.fog ?? 0 },
      uShare: { value: 1 },
      uReach: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }) as FlowMaterial;
}

interface CurtainOptions {
  color: string;
  intensity: number;
  /** Fine vertical lines along the whole strip. */
  pickets: number;
  fog?: number;
}

export interface CurtainMaterial extends ShaderMaterial {
  uniforms: {
    uTime: TimeUniform;
    uColor: IUniform<Color>;
    uIntensity: IUniform<number>;
    uPickets: IUniform<number>;
    uFog: IUniform<number>;
    /** Brightens the whole fence for a moment after something touches it. */
    uFlash: IUniform<number>;
  };
}

/**
 * A fence of light: bright at the foot, fading upward, with a slow rising
 * scan. For upright strips whose u runs along the fence and v up it.
 */
export function createCurtainMaterial(time: TimeUniform, options: CurtainOptions): CurtainMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform float uIntensity;
uniform float uPickets;
uniform float uFog;
uniform float uFlash;
varying vec2 vUv;
varying float vDepth;
void main() {
  // Multisampling can sample a little outside the strip, so keep v in range
  // before it goes into pow().
  float v = clamp(vUv.y, 0.0, 1.0);
  float rise = pow(1.0 - v, 2.2);
  float picket = 0.55 + 0.45 * smoothstep(0.35, 0.5, abs(fract(vUv.x * uPickets) - 0.5));
  float scan = smoothstep(0.06, 0.0, abs(fract(v - uTime * 0.16) - 0.5) - 0.44) * (1.0 - v);
  float foot = smoothstep(0.05, 0.0, v) * 1.6;
  float light = rise * picket * 0.55 + scan * 0.35 + foot;
  light *= 1.0 + uFlash * 2.5;
  // Thin out as the camera flies through it.
  light *= smoothstep(1.0, 7.0, vDepth);
  float fog = exp(-uFog * uFog * vDepth * vDepth);
  gl_FragColor = vec4(uColor * light * uIntensity * fog, 1.0);
}`,
    uniforms: {
      uTime: time,
      uColor: { value: new Color(options.color) },
      uIntensity: { value: options.intensity },
      uPickets: { value: options.pickets },
      uFog: { value: options.fog ?? 0 },
      uFlash: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  }) as CurtainMaterial;
}

interface LatticeOptions {
  /** Colour of the lines. */
  line: string;
  /** Colour of the points where lines meet. */
  node: string;
  /** Brightness of the lines; above 1 blooms. */
  intensity: number;
  /** Half the width of a line, in pixels. */
  width?: number;
  /** Radius, in the mesh's own XY plane, over which the lattice closes from its rim to its centre. */
  radius: number;
  /** How much the lattice hides what lies behind it, when fully drawn. */
  veil?: number;
  /** Brightness of a ring of light at `radius`, which is where the lattice ends. */
  rim?: number;
  fog?: number;
}

export interface LatticeMaterial extends ShaderMaterial {
  uniforms: {
    uTime: TimeUniform;
    uLine: IUniform<Color>;
    uNode: IUniform<Color>;
    uIntensity: IUniform<number>;
    uWidth: IUniform<number>;
    uRadius: IUniform<number>;
    uRim: IUniform<number>;
    uFog: IUniform<number>;
    /** 0..1 how far the lattice has closed: 0 leaves nothing, 1 the whole of it. */
    uSeal: IUniform<number>;
    /** 0..1 how much it hides what is behind it. */
    uVeil: IUniform<number>;
    /** Flares for a moment when something is stopped by it. */
    uFlash: IUniform<number>;
  };
}

/**
 * A seal of light: bright lines along every edge of the mesh, a point at
 * every corner, a slow shimmer across it and a veil between the lines. For
 * geometry prepared with `lattice()`. It blends premultiplied, so the lines
 * add their light while the veil hides what is sealed.
 */
export function createLatticeMaterial(time: TimeUniform, options: LatticeOptions): LatticeMaterial {
  return new ShaderMaterial({
    vertexShader: /* glsl */ `
varying vec2 vUv;
varying vec3 vLocal;
varying float vDepth;
void main() {
  vUv = uv;
  vLocal = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uLine;
uniform vec3 uNode;
uniform float uIntensity;
uniform float uWidth;
uniform float uRadius;
uniform float uRim;
uniform float uFog;
uniform float uSeal;
uniform float uVeil;
uniform float uFlash;
varying vec2 vUv;
varying vec3 vLocal;
varying float vDepth;
void main() {
  // Distance to the nearest edge of this triangle, in pixels.
  vec3 corner = vec3(vUv, 1.0 - vUv.x - vUv.y);
  vec3 across = corner / max(fwidth(corner), vec3(1e-5));
  float nearest = min(min(across.x, across.y), across.z);
  float line = 1.0 - smoothstep(uWidth - 0.75, uWidth + 0.75, nearest);
  float halo = 1.0 - smoothstep(uWidth, uWidth * 5.0 + 2.0, nearest);
  float node = smoothstep(0.82, 0.97, max(corner.x, max(corner.y, corner.z)));
  // The seal closes from its rim to its centre, and opens the other way.
  float reach = length(vLocal.xy) / uRadius;
  float edge = 1.0 - uSeal * 1.25;
  float drawn = smoothstep(edge, edge + 0.25, reach) * (1.0 - smoothstep(0.985, 1.0, reach));
  float front = smoothstep(edge + 0.3, edge, reach) * drawn;
  float ring = smoothstep(0.035, 0.0, abs(reach - 0.965)) * uRim * smoothstep(0.0, 0.2, uSeal);
  float shimmer = 0.72 + 0.28 * sin(dot(vLocal, vec3(3.1, 4.3, 2.3)) / uRadius * 2.4 - uTime * 1.5);
  // Where lines meet, the node's own colour takes over from theirs.
  vec3 light = uLine * (line * shimmer + halo * 0.12 + front * line * 1.6) * (1.0 - node * 0.85)
    + uNode * node * (1.0 + 0.5 * shimmer);
  // The far side of a closed lattice shows through more faintly than the near side.
  light = (light * drawn + uLine * ring) * uIntensity * (1.0 + uFlash * 2.6) * (gl_FrontFacing ? 1.0 : 0.3);
  float veil = clamp(uVeil + uFlash * 0.35, 0.0, 1.0) * drawn;
  float fog = exp(-uFog * uFog * vDepth * vDepth);
  gl_FragColor = vec4((light + uLine * 0.035 * veil) * fog, veil);
}`,
    uniforms: {
      uTime: time,
      uLine: { value: new Color(options.line) },
      uNode: { value: new Color(options.node) },
      uIntensity: { value: options.intensity },
      uWidth: { value: options.width ?? 0.9 },
      uRadius: { value: options.radius },
      uRim: { value: options.rim ?? 0 },
      uFog: { value: options.fog ?? 0 },
      uSeal: { value: 1 },
      uVeil: { value: options.veil ?? 0 },
      uFlash: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  }) as LatticeMaterial;
}

export interface GemMaterial extends ShaderMaterial {
  uniforms: {
    uCore: IUniform<Color>;
    uRim: IUniform<Color>;
    uIntensity: IUniform<number>;
  };
}

/**
 * A cut crystal that glows from within: each facet is brightest where it
 * faces the eye and takes the rim colour as it turns away. For flat-shaded
 * geometry, so that the facets read one by one as the crystal turns.
 */
export function createGemMaterial(core: string, rim: string, intensity: number): GemMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform vec3 uCore;
uniform vec3 uRim;
uniform float uIntensity;
varying vec3 vNormalV;
varying vec3 vViewV;
void main() {
  float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
  vec3 color = mix(uRim, uCore, pow(facing, 1.4)) * (0.55 + 1.25 * pow(facing, 3.0));
  gl_FragColor = vec4(color * uIntensity, 1.0);
}`,
    uniforms: {
      uCore: { value: new Color(core) },
      uRim: { value: new Color(rim) },
      uIntensity: { value: intensity },
    },
  }) as GemMaterial;
}

export interface ScanMaterial extends ShaderMaterial {
  uniforms: {
    uTime: TimeUniform;
    uColor: IUniform<Color>;
    uAlert: IUniform<Color>;
    uIntensity: IUniform<number>;
    /** 1 just after a request was turned away, falling back to 0. */
    uFlash: IUniform<number>;
  };
}

/** The sheet of light inside a scanner arch: a faint field and one line sweeping up and down it. */
export function createScanMaterial(time: TimeUniform, intensity: number): ScanMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uAlert;
uniform float uIntensity;
uniform float uFlash;
varying vec2 vUv;
varying float vDepth;
void main() {
  float sweep = 0.5 + 0.44 * sin(uTime * 1.25);
  float line = smoothstep(0.03, 0.0, abs(vUv.y - sweep));
  float wake = smoothstep(0.22, 0.0, abs(vUv.y - sweep)) * 0.12;
  float field = 0.035 + 0.03 * step(0.94, fract(vUv.x * 16.0)) + 0.03 * step(0.94, fract(vUv.y * 11.0));
  float sides = smoothstep(0.5, 0.47, abs(fract(vUv.x) - 0.5));
  vec3 color = mix(uColor, uAlert, uFlash);
  float light = (field + wake + line * 1.5) * (1.0 + uFlash * 4.0) * sides;
  // Thin out as the camera passes through the gate.
  light *= smoothstep(1.5, 9.0, vDepth);
  gl_FragColor = vec4(color * light * uIntensity, 1.0);
}`,
    uniforms: {
      uTime: time,
      uColor: { value: new Color(MAQUETTE_COLORS.moonlight) },
      uAlert: { value: new Color(MAQUETTE_COLORS.alert) },
      uIntensity: { value: intensity },
      uFlash: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  }) as ScanMaterial;
}

export interface BeamMaterial extends ShaderMaterial {
  uniforms: {
    uColor: IUniform<Color>;
    uIntensity: IUniform<number>;
    uFog: IUniform<number>;
  };
}

/**
 * A soft shaft of light for cone or sheet geometry whose v runs from the far
 * end (0) to the lamp (1). The silhouette fades, so it reads as lit air.
 */
export function createBeamMaterial(hex: string, intensity: number, fog = 0): BeamMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uFog;
varying vec2 vUv;
varying float vDepth;
varying vec3 vNormalV;
varying vec3 vViewV;
void main() {
  float facing = abs(dot(normalize(vNormalV), normalize(vViewV)));
  float body = pow(facing, 1.6);
  float fall = pow(clamp(vUv.y, 0.0, 1.0), 1.7);
  float fog = exp(-uFog * uFog * vDepth * vDepth);
  gl_FragColor = vec4(uColor * body * fall * uIntensity * fog, 1.0);
}`,
    uniforms: {
      uColor: { value: new Color(hex) },
      uIntensity: { value: intensity },
      uFog: { value: fog },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  }) as BeamMaterial;
}

/** A pool of light on the floor around a lit object: geometry's uv runs 0..1 across it. */
export function createGroundGlowMaterial(hex: string, strength: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform vec3 uColor;
uniform float uStrength;
varying vec2 vUv;
void main() {
  float d = length((vUv - 0.5) * 2.0);
  float glow = pow(smoothstep(1.0, 0.0, d), 2.4);
  gl_FragColor = vec4(uColor * glow * uStrength, 1.0);
}`,
    uniforms: { uColor: { value: new Color(hex) }, uStrength: { value: strength } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** A soft dark pool under a hovering mass: geometry's uv runs 0..1 across it. */
export function createContactShadowMaterial(strength = 0.6): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform float uStrength;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float d = length(p);
  float shade = pow(smoothstep(1.0, 0.0, d), 1.8) * uStrength;
  gl_FragColor = vec4(vec3(0.0), shade);
}`,
    uniforms: { uStrength: { value: strength } },
    transparent: true,
    depthWrite: false,
  });
}

export interface SkyMaterial extends ShaderMaterial {
  uniforms: {
    uTime: TimeUniform;
    uTop: IUniform<Color>;
    uHorizon: IUniform<Color>;
    uGlow: IUniform<Color>;
    uMoon: IUniform<Vector3>;
  };
}

/** The night sky for the inside of a large sphere: the clover-green moon of the hero, haze and a few stars. */
export function createSkyMaterial(time: TimeUniform, moon: Vector3): SkyMaterial {
  return new ShaderMaterial({
    vertexShader: /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_Position.z = gl_Position.w * 0.9999;
}`,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec3 uMoon;
varying vec3 vDir;
float hash(vec3 p) {
  return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}
void main() {
  vec3 d = normalize(vDir);
  float up = smoothstep(-0.04, 0.7, d.y);
  vec3 color = mix(uHorizon, uTop, pow(up, 0.5));
  float m = max(dot(d, normalize(uMoon)), 0.0);
  color += uGlow * (smoothstep(0.99962, 0.99975, m) * 2.4 + pow(m, 220.0) * 0.16 + pow(m, 14.0) * 0.035);
  vec3 grid = d * 190.0;
  vec3 cell = floor(grid);
  float n = hash(cell);
  float star = step(0.9972, n) * smoothstep(0.32, 0.0, length(fract(grid) - 0.5));
  float twinkle = 0.6 + 0.4 * sin(uTime * (0.6 + n * 2.0) + n * 60.0);
  color += mix(uGlow, vec3(1.0), 0.6) * star * twinkle * smoothstep(0.06, 0.4, d.y) * 0.55;
  gl_FragColor = vec4(color, 1.0);
}`,
    uniforms: {
      uTime: time,
      uTop: { value: new Color(MAQUETTE_COLORS.abyss) },
      uHorizon: { value: new Color("#0b2f24") },
      uGlow: { value: new Color(MAQUETTE_COLORS.moonlight) },
      uMoon: { value: moon },
    },
    side: BackSide,
    depthWrite: false,
    fog: false,
  }) as SkyMaterial;
}

export interface ScreenMaterial extends ShaderMaterial {
  uniforms: {
    uTime: TimeUniform;
    uColor: IUniform<Color>;
    /** Colour of a sealed feed. */
    uSealed: IUniform<Color>;
    uGround: IUniform<Color>;
    uIntensity: IUniform<number>;
  };
}

/**
 * A wall of live monitors. Each quad picks its picture from the whole part of
 * its u coordinate (0 bars, 1 trace, 2 camera tiles, 3 sweep, 4 log, 5 site
 * plan, 6 a sealed feed: cipher behind a padlock); the fraction and v run
 * across the screen.
 */
export function createScreenMaterial(time: TimeUniform, intensity = 1.6): ScreenMaterial {
  return new ShaderMaterial({
    vertexShader: FADE_VERTEX,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uSealed;
uniform vec3 uGround;
uniform float uIntensity;
varying vec2 vUv;
float hash(float n) {
  return fract(sin(n * 127.1) * 43758.5453);
}
float box(vec2 p, vec2 lo, vec2 hi) {
  vec2 s = step(lo, p) * step(p, hi);
  return s.x * s.y;
}
void main() {
  float kind = floor(vUv.x);
  vec2 p = vec2(fract(vUv.x), vUv.y);
  float t = uTime;
  float ink = 0.0;
  if (kind < 0.5) {
    float column = floor(p.x * 9.0);
    float level = 0.25 + 0.6 * hash(column + floor(t * 0.5 + hash(column) * 4.0));
    float within = step(0.18, fract(p.x * 9.0)) * step(fract(p.x * 9.0), 0.82);
    ink = within * step(0.12, p.y) * step(p.y, 0.12 + level * 0.72);
  } else if (kind < 1.5) {
    float wave = 0.5 + 0.2 * sin(p.x * 9.0 + t * 1.4) + 0.1 * sin(p.x * 23.0 - t * 2.1);
    ink = smoothstep(0.035, 0.0, abs(p.y - wave));
    ink += 0.18 * step(0.96, fract(p.x * 8.0)) + 0.18 * step(0.94, fract(p.y * 5.0));
  } else if (kind < 2.5) {
    vec2 tile = fract(p * vec2(3.0, 2.0));
    vec2 id = floor(p * vec2(3.0, 2.0));
    float frame = box(tile, vec2(0.07), vec2(0.93));
    float picture = 0.2 + 0.3 * tile.y + 0.2 * hash(id.x * 3.0 + id.y * 7.0);
    float live = step(0.5, fract(t * 0.5 + hash(id.x + id.y * 5.0)));
    ink = frame * picture + box(tile, vec2(0.78, 0.78), vec2(0.88, 0.88)) * live;
  } else if (kind < 3.5) {
    vec2 q = p - 0.5;
    q.x *= 1.5;
    float r = length(q);
    float angle = atan(q.y, q.x);
    float sweep = pow(fract((angle + t * 0.9) / 6.2832), 6.0);
    ink = smoothstep(0.012, 0.0, abs(r - 0.2)) + smoothstep(0.012, 0.0, abs(r - 0.36));
    ink += sweep * step(r, 0.36) * 0.9;
  } else if (kind < 4.5) {
    float row = floor(p.y * 8.0 + t * 0.6);
    float length1 = 0.3 + 0.55 * hash(row);
    ink = step(0.25, fract(p.y * 8.0 + t * 0.6)) * step(fract(p.y * 8.0 + t * 0.6), 0.6)
      * step(0.08, p.x) * step(p.x, 0.08 + length1 * 0.84);
    ink *= 0.55 + 0.45 * step(0.8, hash(row + 3.0));
  } else if (kind < 5.5) {
    ink = 0.16 * (step(0.95, fract(p.x * 6.0)) + step(0.93, fract(p.y * 4.0)));
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      vec2 c = vec2(0.18 + 0.16 * fi, 0.3 + 0.4 * hash(fi + 2.0));
      float d = length((p - c) * vec2(1.5, 1.0));
      float ping = fract(t * 0.5 + fi * 0.21);
      ink += smoothstep(0.03, 0.0, d) + smoothstep(0.012, 0.0, abs(d - ping * 0.13)) * (1.0 - ping);
    }
  } else {
    // Nothing to read here: blocks of cipher that keep changing, behind a padlock.
    vec2 cellId = floor(p * vec2(13.0, 8.0));
    float cipher = step(0.52, hash(cellId.x * 7.0 + cellId.y * 13.0 + floor(t * 1.6 + hash(cellId.y) * 3.0)));
    vec2 q = (p - vec2(0.5, 0.42)) * vec2(1.6, 1.0);
    float clear = 1.0 - smoothstep(0.4, 0.47, length(q * vec2(1.0, 0.8)));
    float body = box(q, vec2(-0.24, -0.3), vec2(0.24, 0.08));
    float shackle = smoothstep(0.05, 0.03, abs(length(q - vec2(0.0, 0.08)) - 0.15)) * step(0.08, q.y);
    float keyhole = 1.0 - smoothstep(0.045, 0.06, length(q - vec2(0.0, -0.1)));
    ink = cipher * 0.2 * (1.0 - clear) + max(body * (1.0 - keyhole), shackle) * 1.2;
  }
  float bezel = box(p, vec2(0.03, 0.045), vec2(0.97, 0.955));
  float sealed = step(5.5, kind);
  vec3 color = (mix(uGround, uSealed * 0.045, sealed) + mix(uColor, uSealed, sealed) * ink * uIntensity) * bezel;
  gl_FragColor = vec4(color, 1.0);
}`,
    uniforms: {
      uTime: time,
      uColor: { value: new Color(MAQUETTE_COLORS.moonlight) },
      uSealed: { value: new Color(MAQUETTE_COLORS.gold) },
      uGround: { value: new Color("#0c3a2a") },
      uIntensity: { value: intensity },
    },
  }) as ScreenMaterial;
}

export interface MaquetteMaterials {
  /** Cast architectural concrete: towers, walls, plinths. */
  stone: MeshStandardMaterial;
  /** Darker stone for bases and recesses. */
  stoneDark: MeshStandardMaterial;
  /** Honed paving with a slab module. */
  paving: MeshStandardMaterial;
  /** Dark anodised aluminium: frames, mullions, louvres, chassis. */
  metal: MeshStandardMaterial;
  /** Satin steel that catches the key light: rails, handles, trims. */
  steel: MeshStandardMaterial;
  /** Clear glazing. */
  glass: MeshPhysicalMaterial;
  /** Emerald glass that holds a little light of its own: balustrades, canopies. */
  glassEmerald: MeshPhysicalMaterial;
  /** Frosted glass. */
  glassFrost: MeshPhysicalMaterial;
  /** Planting: hedges and tree crowns. */
  foliage: MeshStandardMaterial;
}

export function createMaquetteMaterials(): MaquetteMaterials {
  return {
    stone: createStoneMaterial({ color: "#2b3b34", roughness: 0.84, course: 3, bay: 4.2 }),
    stoneDark: createStoneMaterial({ color: "#17251f", roughness: 0.72, course: 1.5, bay: 3 }),
    paving: createStoneMaterial({ color: "#1c2b25", roughness: 0.4, course: 3, bay: 4.2, paving: 2.1 }),
    metal: new MeshStandardMaterial({ color: "#121d19", roughness: 0.32, metalness: 0.92 }),
    steel: new MeshStandardMaterial({ color: "#8fa79b", roughness: 0.28, metalness: 0.95 }),
    glass: createGlassMaterial({
      color: "#9fd4bd",
      opacity: 0.1,
      roughness: 0.05,
      clearcoat: 1,
      edge: { color: MAQUETTE_COLORS.moonlight, strength: 0.1 },
    }),
    glassEmerald: createGlassMaterial({
      color: "#1e7a5c",
      opacity: 0.2,
      roughness: 0.1,
      clearcoat: 1,
      edge: { color: MAQUETTE_COLORS.moonlight, strength: 0.22 },
      emissive: { color: MAQUETTE_COLORS.sea, intensity: 0.07 },
    }),
    glassFrost: createGlassMaterial({
      color: "#cfe6da",
      opacity: 0.4,
      roughness: 0.7,
      edge: { color: MAQUETTE_COLORS.foam, strength: 0.08 },
    }),
    foliage: new MeshStandardMaterial({ color: "#0f2f23", roughness: 0.95, metalness: 0 }),
  };
}
