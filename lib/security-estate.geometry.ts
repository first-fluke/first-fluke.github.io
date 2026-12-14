import {
  CatmullRomCurve3,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import {
  GeometryBatch,
  LightBatch,
  arch,
  at,
  block,
  fence,
  lathe,
  lightCone,
  louvers,
  merge,
  mullions,
  numerals,
  profile,
  ring,
  screen,
  slab,
  slabWithOpening,
  tube,
  vault,
} from "@/lib/maquette.geometry";
import {
  MAQUETTE_COLORS as C,
  createBeamMaterial,
  createCurtainMaterial,
  createFlowMaterial,
  createGlassMaterial,
  createGlowMaterial,
  createPaneMaterial,
  createScanMaterial,
  createScreenMaterial,
  createSkyMaterial,
  type CurtainMaterial,
  type FlowMaterial,
  type MaquetteMaterials,
  type ScanMaterial,
  type TimeUniform,
} from "@/lib/maquette.materials";
import { HOME_VAULT, blockAroundFlat, buildHomeVault, type HomeVault } from "@/lib/security-vault.geometry";

/**
 * The apartment estate of the security walkthrough, as a night-time maquette:
 * a glass-vaulted approach, the main gate with its guard house and barrier,
 * the perimeter wall and a sealed plant compound, block 101 with its glass
 * lobby, lift and open galleries, the visitor's own flat with its vault, the
 * neighbouring blocks, and the management office with its control room.
 * Everything is built once; the moving parts are returned for the scene to
 * animate.
 */

/** Storey height. */
export const FLOOR = 3;
/** Storeys of block 101. */
export const FLOORS = 12;
/** The visitor's own floor, counted from 0. */
export const HOME_FLOOR = 8;
/** Where the visitor's front door stands along the gallery. */
export const HOME_DOOR_X = 7.8;
/** The face of block 101 that its front doors stand in. */
const BLOCK_FRONT = -20;
/** Centre of the vault's round door when it is shut, on the face of the vault's body. */
export const VAULT_AT = {
  x: HOME_DOOR_X + HOME_VAULT.x,
  y: HOME_FLOOR * FLOOR + HOME_VAULT.y,
  z: BLOCK_FRONT + HOME_VAULT.z,
} as const;
/** The lift car's centre line through block 101's glass core. */
export const LIFT = { x: 0, z: -14.8 } as const;
/** Fog density shared by the stage and the light shaders. */
export const ESTATE_FOG = 0.0085;

const TOWER_HEIGHT = FLOOR * FLOORS;
const CORE_TOP = TOWER_HEIGHT + 3.4;
const DOOR_XS = [-11.2, -7.8, -4.4, 4.4, 7.8, 11.2] as const;
const WALL_X = 42;
const WALL_NORTH = -64;
const GATE_Z = 14;
const BARRIER_Z = 16.4;
const LOBBY_DOOR_Z = -7.5;
/** Where the admitted visitors' path starts, far down the approach road. */
const ADMITTED_FROM = 126;
const HALF_PI = Math.PI / 2;

type Key =
  | keyof MaquetteMaterials
  | "ground"
  | "asphalt"
  | "lawn"
  | "pane"
  | "water"
  | "door"
  | "plaster"
  | "plasterWarm"
  | "timber"
  | "timberDeep"
  | "timberFloor"
  | "timberFloorPale"
  | "brass"
  | "gunmetal"
  | "titanium";

export interface EstateProbe {
  material: FlowMaterial;
  /** Where along its path (0..1) the probe meets the barrier that turns it away. */
  impact: number;
  /** Which barrier flashes when it does. */
  target: "canopy" | "gate" | "wall" | "compound";
}

export interface SecurityEstate {
  root: Group;
  /** Turns up about its pivot to let a visitor through. */
  barrierArm: Object3D;
  scanner: ScanMaterial;
  /** Light of the vaulted approach; brightens when something slides off it. */
  canopyGlow: MeshBasicMaterial;
  perimeterFence: CurtainMaterial;
  compoundFence: CurtainMaterial;
  /** Left and right leaves of the lobby's sliding doors. */
  lobbyDoors: [Object3D, Object3D];
  cardReader: MeshBasicMaterial;
  liftCar: Group;
  /** One lamp per floor on the lift core; set a colour per instance. */
  floorLamps: InstancedMesh;
  /** Landing doors of the visitor's floor. */
  landingDoors: [Object3D, Object3D];
  homeDoor: Object3D;
  homeLock: MeshBasicMaterial;
  /** The lamp over the visitor's door. */
  homeGlow: MeshBasicMaterial;
  /** The vault at the end of the visitor's hall, and its seals. */
  vault: HomeVault;
  /** Lamps along the visitor's own gallery. */
  homeGalleryLamps: MeshBasicMaterial;
  beacon: MeshBasicMaterial;
  /** Dots where the control room's sightlines land. */
  markers: MeshBasicMaterial;
  sightlines: FlowMaterial[];
  probes: EstateProbe[];
  /**
   * When admitted visitors arrive: one every `period` seconds, reaching the
   * barrier at `gate` and the lobby doors at `lobby` (seconds, then every period).
   */
  admission: { period: number; gate: number; lobby: number };
  /** World positions the scene hangs its lamps on. */
  anchors: {
    canopy: Vector3;
    guardHouse: Vector3;
    scanner: Vector3;
    compound: Vector3;
    lobby: Vector3;
    entrance: Vector3;
    home: Vector3;
    controlRoom: Vector3;
  };
}

/** Deterministic random numbers, so the estate is the same on every visit. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSecurityEstate(materials: MaquetteMaterials, time: TimeUniform): SecurityEstate {
  const root = new Group();
  const batch = new GeometryBatch<Key>();
  const lights = new LightBatch();
  const random = seeded(20260314);
  const extras: Record<Exclude<Key, keyof MaquetteMaterials>, Material> = {
    ground: new MeshStandardMaterial({ color: "#0a1814", roughness: 0.96 }),
    asphalt: new MeshStandardMaterial({ color: "#111c18", roughness: 0.56, metalness: 0.1 }),
    lawn: new MeshStandardMaterial({ color: "#0b2219", roughness: 1 }),
    pane: new MeshStandardMaterial({ color: "#07130f", roughness: 0.07, metalness: 0.88 }),
    water: new MeshStandardMaterial({ color: "#06241b", roughness: 0.03, metalness: 0.92 }),
    door: new MeshStandardMaterial({ color: "#22362e", roughness: 0.46, metalness: 0.35 }),
    // Pale interior walls that take the lamp light of the lobby and the gallery.
    plaster: new MeshStandardMaterial({ color: "#6f6a58", roughness: 0.86 }),
    // The visitor's flat: lime plaster, walnut for the door, the slats and the
    // cupboards, a darker cut behind them, oiled boards underfoot.
    plasterWarm: new MeshStandardMaterial({ color: "#8f7e66", roughness: 0.9 }),
    timber: new MeshStandardMaterial({ color: "#5a4630", roughness: 0.5, metalness: 0.1 }),
    timberDeep: new MeshStandardMaterial({ color: "#2b2018", roughness: 0.74 }),
    timberFloor: new MeshStandardMaterial({ color: "#46341f", roughness: 0.36, metalness: 0.06 }),
    timberFloorPale: new MeshStandardMaterial({ color: "#503c25", roughness: 0.4, metalness: 0.06 }),
    // The vault: brushed brass against bead-blasted gunmetal.
    brass: new MeshStandardMaterial({ color: "#c9a25a", roughness: 0.48, metalness: 1 }),
    gunmetal: new MeshStandardMaterial({ color: "#3b454d", roughness: 0.44, metalness: 0.8 }),
    // The round door itself is a shade lighter, so it reads against its body.
    titanium: new MeshStandardMaterial({ color: "#5f6a72", roughness: 0.5, metalness: 0.82 }),
  };
  const flow = (points: Array<[number, number, number]>, radius: number, segments: number, material: FlowMaterial) => {
    const mesh = new Mesh(tube(points.map(([x, y, z]) => new Vector3(x, y, z)), radius, segments, 6), material);
    mesh.renderOrder = 3;
    mesh.frustumCulled = false;
    root.add(mesh);
    return material;
  };
  /** A lamp or other moving light: its own material, so the scene can dim it. */
  const lamp = (geometry: BufferGeometry, hex: string, intensity: number, parent: Object3D = root) => {
    const material = createGlowMaterial(hex, intensity);
    parent.add(new Mesh(geometry, material));
    return material;
  };
  /** Places parts in a building's own frame: its facade looks down local +Z. */
  const placer = (cx: number, cz: number, rotY: number) => {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    return {
      part(key: Key, geometry: BufferGeometry, x: number, y: number, z: number, turn = 0) {
        batch.add(key, geometry, cx + x * cos + z * sin, y, cz - x * sin + z * cos, rotY + turn);
      },
      light(x: number, y: number, z: number, width: number, height: number, hex: string, intensity: number, turn = 0) {
        lights.add(cx + x * cos + z * sin, y, cz - x * sin + z * cos, width, height, rotY + turn, hex, intensity);
      },
    };
  };
  /** A lit window never glows evenly: one side sits behind a curtain. */
  const litWindow = (
    place: ReturnType<typeof placer>,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    level: number,
  ) => {
    const tone = random();
    const hex = tone < 0.56 ? C.warm : tone < 0.86 ? C.foam : C.moonlight;
    const split = 0.35 + random() * 0.3;
    const curtain = 0.35 + random() * 0.4;
    const left = width * split;
    place.light(x - width / 2 + left / 2, y, z, left - 0.04, height, hex, level);
    place.light(x + left / 2, y, z, width - left - 0.04, height, hex, level * curtain);
  };

  // ── Ground, road and courtyard ────────────────────────────────────────────
  batch.add("ground", slab(620, 620, 0.4, 140, 0), 0, -0.4, 0);
  batch.add("asphalt", slab(6, 114, 0.05, 0.02, 0), 0, 0, GATE_Z + 57);
  batch.add("paving", slab(30, 34, 0.07, 1.4, 0.02), 0, 0, -3);
  batch.add("lawn", slab(25, 76, 0.1, 3, 0.03), -28.6, 0, -24.5);
  batch.add("lawn", slab(25, 76, 0.1, 3, 0.03), 28.6, 0, -24.5);
  batch.add("lawn", slab(30, 42, 0.09, 3, 0.03), 0, 0, -42);
  batch.add("lawn", slab(34, 96, 0.08, 4, 0.03), -21, 0, 70);
  batch.add("lawn", slab(34, 96, 0.08, 4, 0.03), 21, 0, 70);
  for (const side of [-1, 1]) {
    lights.addFlat(side * 2.78, 0.06, GATE_Z + 57, 0.05, 114, C.moonlight, 0.32);
  }
  // Low lamps lead the eye down the approach.
  for (let z = 76; z <= 124; z += 8) {
    for (const side of [-1, 1]) {
      batch.add("steel", lathe([[0.1, 0], [0.1, 0.04], [0.04, 0.09], [0.04, 0.62], [0.09, 0.66], [0.09, 0.72], [0, 0.72]], 10), side * 3.5, 0, z);
      lights.addFlat(side * 3.5, 0.725, z, 0.13, 0.13, C.moonlight, 1.9);
    }
  }
  // Reflecting pool and planting beds either side of the walk to the lobby.
  batch.add("stoneDark", slabWithOpening(7.2, 14.6, 0.3, { x: 0, z: 0, width: 6.4, depth: 13.8, radius: 0.5 }, 0.9), -8.6, 0.07, 1.4);
  batch.add("water", slab(6.5, 13.9, 0.12, 0.5, 0), -8.6, 0.1, 1.4);
  batch.add("stoneDark", slabWithOpening(6.4, 14.6, 0.36, { x: 0, z: 0, width: 5.6, depth: 13.8, radius: 0.5 }, 0.9), 8.4, 0.07, 1.4);
  batch.add("foliage", slab(5.5, 13.7, 0.62, 0.6, 0.18), 8.4, 0.1, 1.4);
  for (let z = -4; z <= 8; z += 4) {
    for (const x of [-4.2, 4.2]) {
      batch.add("steel", lathe([[0.11, 0], [0.11, 0.05], [0.045, 0.1], [0.045, 0.78], [0.1, 0.82], [0.1, 0.9], [0, 0.9]], 12), x, 0.07, z);
      lights.addFlat(x, 0.9, z, 0.14, 0.14, C.warm, 1.8, true);
    }
  }

  // ── HTTPS: the vaulted glass approach ────────────────────────────────────
  const tunnel = { from: 34, to: 70, half: 3.9, leg: 1.5, rise: 3 };
  const tunnelLength = tunnel.to - tunnel.from;
  const tunnelMid = (tunnel.from + tunnel.to) / 2;
  for (let z = tunnel.from; z <= tunnel.to; z += 4) {
    batch.add("metal", arch(tunnel.half, tunnel.rise, 0.2, 0.24, tunnel.leg), 0, 0, z);
  }
  for (const z of [tunnel.to + 0.45, tunnel.from - 0.45]) {
    batch.add("stoneDark", arch(tunnel.half + 0.45, tunnel.rise + 0.45, 0.62, 0.9, tunnel.leg), 0, 0, z);
  }
  const canopyGlow = lamp(
    merge([
      at(arch(tunnel.half - 0.16, tunnel.rise - 0.16, 0.045, 0.4, tunnel.leg), 0, 0, tunnel.to + 0.5),
      at(arch(tunnel.half - 0.16, tunnel.rise - 0.16, 0.045, 0.4, tunnel.leg), 0, 0, tunnel.from - 0.5),
    ]),
    C.moonlight,
    1.05,
  );
  // Satin glass: lit from within, yet nothing inside can be made out from the road.
  const canopyGlass = new Mesh(
    at(vault(tunnel.half - 0.06, tunnel.rise - 0.06, tunnelLength, tunnel.leg, 28), 0, 0, tunnelMid),
    createGlassMaterial({
      color: "#1e7a5c",
      opacity: 0.2,
      roughness: 0.34,
      edge: { color: C.moonlight, strength: 0.07 },
      emissive: { color: C.sea, intensity: 0.04 },
      grazing: 0.1,
    }),
  );
  canopyGlass.renderOrder = 1;
  root.add(canopyGlass);
  for (const [x, y] of [[0, tunnel.leg + tunnel.rise - 0.08], [-2.72, 3.6], [2.72, 3.6]] as const) {
    batch.add("steel", block(0.07, 0.07, tunnelLength, 0), x, y, tunnelMid);
  }
  for (const side of [-1, 1]) {
    batch.add("stoneDark", slab(0.7, tunnelLength + 0.6, 0.5, 0.1, 0.04), side * tunnel.half, 0, tunnelMid);
    lights.addFlat(side * (tunnel.half - 0.31), 0.505, tunnelMid, 0.05, tunnelLength, C.moonlight, 1.05);
  }
  // Three strands braided round one another: what travels here is sealed.
  for (let strand = 0; strand < 3; strand++) {
    const points: Array<[number, number, number]> = [];
    for (let z = 78; z >= 30.5; z -= 2.5) {
      const phase = z * 0.21 + strand * ((Math.PI * 2) / 3);
      const gather = Math.min(1, Math.max(0, (z - 30.5) / 8));
      points.push([Math.sin(phase) * 1.05 * gather, 1.3 + Math.cos(phase) * 0.55 * gather - (1 - gather) * 0.85, z]);
    }
    flow(points, 0.026, 150, createFlowMaterial(time, {
      color: C.moonlight,
      intensity: 1.7,
      packets: 10,
      speed: 0.085 + strand * 0.012,
      rail: 0.09,
      tail: 4,
      fog: ESTATE_FOG,
    }));
  }
  // The one admitted path: along the road, through the gate, to the lift.
  // Visitors arrive one at a time, so the barrier and the lobby doors can open for each.
  const admitted: Array<[number, number, number]> = [
    [0, 0.42, ADMITTED_FROM], [0, 0.42, 96], [0, 0.42, 70], [0, 0.42, 34], [0, 0.42, 19], [0, 0.42, 13],
    [0, 0.4, 3], [0, 0.4, -6], [0, 0.5, -9.5], [0, 0.5, -13.2],
  ];
  const visitors = { packets: 9, speed: 0.02 };
  flow(admitted, 0.03, 260, createFlowMaterial(time, {
    color: C.moonlight,
    intensity: 1.6,
    packets: visitors.packets,
    speed: visitors.speed,
    rail: 0.06,
    tail: 5,
    fog: ESTATE_FOG,
  }));
  // The path runs straight down the road, so distance along it is distance in z.
  const admittedLength = new CatmullRomCurve3(admitted.map(([x, y, z]) => new Vector3(x, y, z)), false, "centripetal").getLength();
  const arrivalAt = (z: number) => (ADMITTED_FROM - z) / admittedLength / visitors.speed;

  const probes: EstateProbe[] = [];
  const probe = (
    points: Array<[number, number, number]>,
    impact: number,
    target: EstateProbe["target"],
    speed: number,
    hex: string = C.alert,
  ) => {
    const material = flow(points, 0.036, 90, createFlowMaterial(time, {
      color: hex,
      intensity: hex === C.alert ? 2.4 : 1.3,
      packets: 1,
      speed,
      rail: 0,
      tail: 9,
      fog: ESTATE_FOG,
    }));
    probes.push({ material, impact, target });
  };
  // Outside eyes slide off the vault without seeing in.
  probe([[11, 9, 66], [6, 6.4, 63], [3.1, 4.25, 61], [3.9, 3, 59.6], [5.6, 1.2, 58.6], [9.5, 0.4, 57]], 0.42, "canopy", 0.21);
  probe([[-12, 8, 55], [-6.5, 6, 52], [-3.2, 4.2, 50.2], [-4, 2.9, 48.8], [-5.8, 1.1, 47.6], [-10, 0.4, 46]], 0.42, "canopy", 0.17);
  probe([[10, 10, 46], [5.5, 6.6, 43.4], [2.4, 4.4, 41.6], [3.8, 3.1, 40.2], [5.4, 1.2, 39], [9, 0.4, 37.6]], 0.42, "canopy", 0.24);

  // ── WAF: the main gate, its guard house and barrier ──────────────────────
  // The gate is the scanner: light slots in both piers and a sheet of light between them.
  for (const side of [-1, 1]) {
    batch.add("stone", block(1.3, 5.7, 1.8, 0.1), side * 4.25, 0, GATE_Z);
    batch.add("stoneDark", slab(1.6, 2.1, 0.24, 0.1, 0.04), side * 4.25, 5.7, GATE_Z);
    lights.add(side * 3.585, 2.65, GATE_Z, 0.09, 4.5, -side * HALF_PI, C.moonlight, 1.7);
    lights.add(side * 4.25, 3.3, GATE_Z + 0.905, 0.09, 3.4, 0, C.moonlight, 1.1);
  }
  batch.add("metal", block(7.3, 0.3, 0.7, 0.08), 0, 5.12, GATE_Z);
  lights.addFlat(0, 5.115, GATE_Z, 6.7, 0.07, C.moonlight, 1.7, true);
  const scanner = createScanMaterial(time, 0.5);
  const scanSheet = new Mesh(at(screen(7.18, 5, 0), 0, 2.58, GATE_Z), scanner);
  scanSheet.renderOrder = 2;
  root.add(scanSheet);

  // Barrier: a cabinet with a lit collar and a boom that lifts about its pivot.
  batch.add("metal", block(0.62, 1.18, 0.62, 0.12), 3.5, 0, BARRIER_Z);
  batch.add("steel", ring(0.33, 0.39, 0.05, 28), 3.5, 1.2, BARRIER_Z);
  lights.addFlat(3.5, 1.262, BARRIER_Z, 0.36, 0.36, C.moonlight, 1.6);
  batch.add("steel", lathe([[0.1, 0], [0.1, 0.04], [0.05, 0.1], [0.05, 0.9], [0.09, 0.96], [0.09, 1.02], [0, 1.02]], 12), -3.3, 0, BARRIER_Z);
  // The boom reaches across the road from its pivot beside the guard house.
  const barrierArm = new Group();
  barrierArm.position.set(3.5, 1.02, BARRIER_Z + 0.34);
  const boom = new Mesh(
    merge([
      profile([[0.5, -0.11], [0.5, 0.11], [-6.85, 0.055], [-6.85, -0.055]], 0.1, 0.015),
      at(block(0.42, 0.26, 0.14, 0.04), 0.62, -0.13, 0),
    ]),
    materials.steel,
  );
  barrierArm.add(boom);
  const boomLights = new LightBatch();
  for (let i = 0; i < 7; i++) boomLights.add(-0.55 - i * 0.95, 0, 0.056, 0.5, 0.05, 0, C.moonlight, 1.7);
  barrierArm.add(boomLights.build());
  root.add(barrierArm);

  // Guard house: a round-cornered glass pavilion under a floating roof.
  const guard = { x: 7.15, z: 16 };
  batch.add("stoneDark", slab(5, 6.1, 0.3, 0.7, 0.05), guard.x, 0, guard.z);
  batch.add("stone", slab(4.5, 5.6, 1, 0.62, 0.04), guard.x, 0.3, guard.z);
  const guardGlass = new Mesh(
    at(slabWithOpening(4.4, 5.5, 1.62, { x: 0, z: 0, width: 4.3, depth: 5.4, radius: 0.57 }, 0.62, 0), guard.x, 1.3, guard.z),
    materials.glass,
  );
  guardGlass.renderOrder = 1;
  root.add(guardGlass);
  batch.add("metal", slabWithOpening(4.52, 5.62, 0.07, { x: 0, z: 0, width: 4.26, depth: 5.36, radius: 0.55 }, 0.64, 0), guard.x, 1.27, guard.z);
  batch.add("metal", slabWithOpening(4.52, 5.62, 0.1, { x: 0, z: 0, width: 4.2, depth: 5.3, radius: 0.55 }, 0.64, 0), guard.x, 2.9, guard.z);
  for (const [dx, dz] of [[-1.6, 2.75], [0, 2.75], [1.6, 2.75], [-1.6, -2.75], [0, -2.75], [1.6, -2.75], [2.2, -1.4], [2.2, 0], [2.2, 1.4], [-2.2, -1.4], [-2.2, 0], [-2.2, 1.4]] as const) {
    batch.add("metal", block(0.06, 1.62, 0.06, 0), guard.x + dx, 1.3, guard.z + dz);
  }
  batch.add("stoneDark", slab(6.3, 7.4, 0.24, 1, 0.06), guard.x, 3, guard.z);
  batch.add("metal", slab(5.2, 6.3, 0.1, 0.8, 0.03), guard.x, 3.24, guard.z);
  lights.addFlat(guard.x, 2.995, guard.z, 2.6, 3.6, C.warm, 1.05, true);
  lights.addFlat(guard.x - 2.75, 2.995, guard.z, 0.06, 6, C.moonlight, 1.4, true);
  batch.add("stoneDark", slab(1.1, 3.2, 0.95, 0.2, 0.04), guard.x - 1.1, 0.3, guard.z);
  batch.add("steel", slab(1.25, 3.36, 0.05, 0.2, 0.02), guard.x - 1.1, 1.25, guard.z);
  // The guard's monitors, seen through the glass from the road.
  const guardScreens = new Mesh(
    merge([
      at(at(screen(1.5, 0.86, 2), 0, 0, 0, -HALF_PI), guard.x + 1.86, 2.02, guard.z - 0.95),
      at(at(screen(1.5, 0.86, 5), 0, 0, 0, -HALF_PI), guard.x + 1.86, 2.02, guard.z + 0.95),
    ]),
    createScreenMaterial(time, 1.2),
  );
  root.add(guardScreens);
  batch.add("stoneDark", block(0.12, 1.5, 3.9, 0.03), guard.x + 1.95, 1.3, guard.z);
  batch.add("steel", lathe([[0.05, 0], [0.035, 2.1], [0.09, 2.16], [0.09, 2.3], [0, 2.3]], 10), guard.x + 1.4, 3.34, guard.z - 1.8);
  lights.add(guard.x + 1.4, 5.58, guard.z - 1.7, 0.14, 0.14, 0, C.moonlight, 2);

  // Requests that fail the check are turned away at the gate.
  probe([[-15, 6, 42], [-8, 4, 28], [-2.3, 2.5, 16.6], [-1.7, 2.3, 14.4], [-4.8, 5.6, 17.6], [-11, 10.5, 24], [-20, 15, 32]], 0.47, "gate", 0.2);
  probe([[14, 5, 40], [8, 3.6, 27], [2.5, 2.1, 16.4], [1.8, 2, 14.4], [5, 5, 17.8], [10.5, 9.5, 24.5], [18, 14, 33]], 0.47, "gate", 0.16);
  probe([[5, 13, 44], [2.6, 8.5, 29], [0.5, 4, 17], [0.2, 3.5, 14.4], [1.4, 7.6, 18], [3.6, 13, 25], [6, 19, 34]], 0.47, "gate", 0.13);

  // ── Firewall: the perimeter wall and the sealed plant compound ───────────
  const wallSection: Array<[number, number]> = [
    [-0.5, 0], [0.5, 0], [0.5, 0.5], [0.4, 0.6], [0.4, 3.1], [0.56, 3.2], [0.56, 3.42],
    [-0.56, 3.42], [-0.56, 3.2], [-0.4, 3.1], [-0.4, 0.6], [-0.5, 0.5],
  ];
  const fences: BufferGeometry[] = [];
  const washes: BufferGeometry[] = [];
  const wallRun = (x0: number, z0: number, x1: number, z1: number) => {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    batch.add("stone", profile(wallSection, length), (x0 + x1) / 2, 0, (z0 + z1) / 2, alongX ? HALF_PI : 0);
    if (alongX) lights.addFlat((x0 + x1) / 2, 3.425, (z0 + z1) / 2, length, 0.08, C.moonlight, 1.2);
    else lights.addFlat((x0 + x1) / 2, 3.425, (z0 + z1) / 2, 0.08, length, C.moonlight, 1.2);
    fences.push(fence(x0, z0, x1, z1, 3.42, 2.5));
    // Lamps wash the inner face of the wall every few paces.
    const inward = alongX ? (z0 > 0 ? -1 : 1) : (x0 > 0 ? -1 : 1);
    const count = Math.max(1, Math.round(length / 7));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = x0 + (x1 - x0) * t + (alongX ? 0 : inward * 0.42);
      const z = z0 + (z1 - z0) * t + (alongX ? inward * 0.42 : 0);
      const turn = alongX ? (inward > 0 ? 0 : Math.PI) : inward * HALF_PI;
      lights.add(x, 2.96, z, 0.5, 0.06, turn, C.moonlight, 1.5);
      washes.push(at(at(screen(2.6, 2.7, 0), 0, 0, 0, turn), x + (alongX ? 0 : inward * 0.02), 1.62, z + (alongX ? inward * 0.02 : 0)));
    }
  };
  wallRun(-WALL_X, GATE_Z, -4.8, GATE_Z);
  wallRun(4.8, GATE_Z, WALL_X, GATE_Z);
  wallRun(WALL_X, GATE_Z, WALL_X, WALL_NORTH);
  wallRun(-WALL_X, GATE_Z, -WALL_X, WALL_NORTH);
  wallRun(-WALL_X, WALL_NORTH, WALL_X, WALL_NORTH);
  for (const [x, z] of [[-WALL_X, GATE_Z], [WALL_X, GATE_Z], [-WALL_X, WALL_NORTH], [WALL_X, WALL_NORTH]] as const) {
    batch.add("stone", block(1.5, 4, 1.5, 0.1), x, 0, z);
    batch.add("stoneDark", slab(1.8, 1.8, 0.2, 0.1, 0.04), x, 4, z);
    lights.addFlat(x, 4.205, z, 0.6, 0.6, C.moonlight, 1.5);
  }
  const perimeterFence = createCurtainMaterial(time, { color: "#7fd69a", intensity: 0.2, pickets: 1.4, fog: ESTATE_FOG });
  const perimeterMesh = new Mesh(merge(fences), perimeterFence);
  perimeterMesh.renderOrder = 2;
  root.add(perimeterMesh);
  const washMesh = new Mesh(merge(washes), createBeamMaterial(C.moonlight, 0.11, ESTATE_FOG));
  washMesh.renderOrder = 4;
  root.add(washMesh);
  probe([[60, 7, 26], [50, 5.4, 12], [43.4, 4.6, 5], [42.7, 4.3, 3.6], [46.5, 2.4, 0.6], [53, 0.8, -3], [62, 0.4, -8]], 0.47, "wall", 0.15);
  probe([[30, 8, 34], [27, 6, 24], [24.6, 4.8, 15.6], [24.2, 4.4, 14.6], [25.6, 2.6, 18.4], [28, 0.9, 24], [31, 0.4, 32]], 0.47, "wall", 0.19);
  probe([[62, 9, -22], [52, 6.2, -17], [43.6, 4.8, -13.4], [42.7, 4.4, -13], [46.8, 2.6, -15.8], [54, 0.9, -19], [63, 0.4, -24]], 0.47, "wall", 0.12);

  // Plant compound: walled on every side, with no door to the courtyard.
  const compound = { x: 26, z: 0, size: 18 };
  batch.add("paving", slab(compound.size + 0.6, compound.size + 0.6, 0.14, 1.3, 0.03), compound.x, 0, compound.z);
  batch.add("stone", slabWithOpening(compound.size, compound.size, 2.5, { x: 0, z: 0, width: compound.size - 1, depth: compound.size - 1, radius: 0.7 }, 1.2, 0.04), compound.x, 0.1, compound.z);
  batch.add("metal", slabWithOpening(compound.size + 0.3, compound.size + 0.3, 0.16, { x: 0, z: 0, width: compound.size - 1.3, depth: compound.size - 1.3, radius: 0.6 }, 1.3, 0.03), compound.x, 2.6, compound.z);
  const half = compound.size / 2 - 0.25;
  const compoundFence = createCurtainMaterial(time, { color: "#8fdc9f", intensity: 0.26, pickets: 2.2, fog: ESTATE_FOG });
  const compoundMesh = new Mesh(
    merge([
      fence(compound.x - half, compound.z + half, compound.x + half, compound.z + half, 2.76, 2.6),
      fence(compound.x + half, compound.z + half, compound.x + half, compound.z - half, 2.76, 2.6),
      fence(compound.x + half, compound.z - half, compound.x - half, compound.z - half, 2.76, 2.6),
      fence(compound.x - half, compound.z - half, compound.x - half, compound.z + half, 2.76, 2.6),
    ]),
    compoundFence,
  );
  compoundMesh.renderOrder = 2;
  root.add(compoundMesh);
  for (const [dx, dz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]] as const) {
    lights.addFlat(compound.x + dx * half, 2.77, compound.z + dz * half, 0.4, 0.4, C.moonlight, 1.7);
  }
  // Machine hall: fins down both long sides, chillers and pipework on the roof.
  const hall = { x: compound.x - 1.6, z: compound.z - 1.4 };
  batch.add("stoneDark", slab(9.8, 7.8, 0.35, 0.3, 0.05), hall.x, 0.14, hall.z);
  batch.add("stone", block(9.2, 4.3, 7.2, 0.2), hall.x, 0.49, hall.z);
  // Lit from behind its fins: the hall glows, but shows nothing of what is inside.
  for (const side of [-1, 1]) {
    const turn = side > 0 ? 0 : Math.PI;
    batch.add("metal", louvers(8.4, 3.1, 44, 0.34, 0.55, true), hall.x, 2.5, hall.z + side * 3.7, turn);
    lights.add(hall.x, 2.5, hall.z + side * 3.612, 8.3, 3, turn, C.sea, 0.7);
    lights.add(hall.x, 4.36, hall.z + side * 3.615, 8.2, 0.06, turn, C.moonlight, 1.5);
    batch.add("metal", louvers(6.4, 3.1, 34, 0.34, 0.55, true), hall.x + side * 4.7, 2.5, hall.z, side * HALF_PI);
    lights.add(hall.x + side * 4.612, 2.5, hall.z, 6.3, 3, side * HALF_PI, C.sea, 0.7);
  }
  for (const dx of [-2.8, 0, 2.8]) {
    batch.add("metal", block(1.8, 0.95, 1.8, 0.16), hall.x + dx, 4.79, hall.z - 1.2);
    batch.add("steel", ring(0.5, 0.68, 0.1, 24), hall.x + dx, 5.74, hall.z - 1.2);
    lights.addFlat(hall.x + dx, 5.76, hall.z - 1.2, 0.5, 0.5, C.sea, 1.2);
  }
  batch.add("steel", tube([new Vector3(hall.x - 3.8, 4.95, hall.z + 1.9), new Vector3(hall.x, 4.95, hall.z + 1.9), new Vector3(hall.x + 3.8, 4.95, hall.z + 1.9), new Vector3(hall.x + 5.4, 3.6, hall.z + 2.6), new Vector3(hall.x + 6.3, 3.5, hall.z + 4.6)], 0.13, 40, 8));
  // Substation with exhaust stacks.
  const station = { x: compound.x + 5.3, z: compound.z + 4.4 };
  batch.add("stone", block(4.4, 3.3, 5.2, 0.16), station.x, 0.14, station.z);
  batch.add("metal", louvers(4.2, 1.5, 9, 0.2, 0.5), station.x - 2.23, 2.3, station.z, -HALF_PI);
  batch.add("stoneDark", slab(4.8, 5.6, 0.18, 0.2, 0.04), station.x, 3.44, station.z);
  for (const dz of [-1.2, 0.6]) {
    batch.add("steel", lathe([[0.36, 0], [0.3, 0.3], [0.26, 5.4], [0.32, 5.5], [0.32, 5.7], [0.22, 5.7]], 16), station.x + 0.9, 3.62, station.z + dz);
    lights.addFlat(station.x + 0.9, 9.33, station.z + dz, 0.26, 0.26, C.moonlight, 1.6);
  }
  // A visitor who strays toward the compound meets its fence and turns back.
  probe([[1.6, 0.5, 9], [8, 0.6, 6.2], [14.4, 0.9, 3], [16.8, 1.2, 1.8], [14, 0.8, -2.6], [8, 0.6, -5.4], [2, 0.5, -7]], 0.5, "compound", 0.11, C.moonlight);

  // ── Block 101: galleries, front doors and the glass lift core ────────────
  const front = BLOCK_FRONT;
  const gallery = -17.9;
  const homeY = HOME_FLOOR * FLOOR;
  const flat = { doorX: HOME_DOOR_X, floorY: homeY, frontZ: front };
  batch.add("stoneDark", block(26.5, 3.2, 10.5, 0.1), 0, 0, -25);
  // The block's body, with the visitor's flat hollowed out of it behind the front door.
  for (const part of blockAroundFlat(flat, { x: 0, width: 26, depth: 10, base: 3.1, top: TOWER_HEIGHT, storey: FLOOR, radius: 0.14 })) {
    batch.add("stone", part, 0, 0, -25);
  }
  batch.add("stoneDark", slabWithOpening(26.4, 10.4, 0.55, { x: 0, z: 0, width: 25.3, depth: 9.3, radius: 0.1 }, 0.16), 0, TOWER_HEIGHT, -25);
  batch.add("stone", block(6.4, 2.7, 5, 0.12), -6.4, TOWER_HEIGHT, -25.4);
  batch.add("steel", lathe([[0, 0], [1.3, 0], [1.3, 2], [1.12, 2.24], [0, 2.24]], 22), 6.2, TOWER_HEIGHT, -26);
  lights.add(-6.4, TOWER_HEIGHT + 2.4, -22.88, 5.4, 0.07, 0, C.moonlight, 1.3);
  for (const side of [-1, 1]) {
    batch.add("stoneDark", block(0.75, TOWER_HEIGHT + 0.7, 2.7, 0.1), side * 13.3, 0, -19.2);
  }
  // Ground floor: an arcade of piers in front of dark shopfronts.
  for (const x of [-12.5, -8.4, -4.3, 4.3, 8.4, 12.5]) {
    batch.add("stoneDark", block(0.5, 2.78, 0.5, 0.08), x, 0, gallery - 0.25);
  }
  for (const x of [-10.45, -6.35, 6.35, 10.45]) {
    batch.add("pane", block(3.3, 2.3, 0.06, 0), x, 0.25, front + 0.05);
    batch.add("metal", mullions(3.4, 2.4, 3, 1, 0.06, 0.1), x, 1.4, front + 0.08);
    if (random() < 0.5) litWindow(placer(0, 0, 0), x, 1.4, front + 0.1, 3.1, 2.1, 0.6);
  }

  const homeLampBatch = new LightBatch();
  const landingGlass: BufferGeometry[] = [];
  for (let f = 1; f < FLOORS; f++) {
    const y = f * FLOOR;
    const home = f === HOME_FLOOR;
    batch.add("paving", slab(26, 2.1, 0.22, 0.04, 0.03), 0, y - 0.22, front + 1.05);
    batch.add("metal", block(26, 0.26, 0.06, 0), 0, y - 0.24, gallery);
    for (const side of [-1, 1]) {
      batch.add("glassEmerald", block(10.35, 1, 0.03, 0), side * 7.675, y + 0.03, gallery - 0.06);
      batch.add("steel", block(10.35, 0.05, 0.07, 0), side * 7.675, y + 1.04, gallery - 0.06);
      for (let post = 0; post <= 5; post++) {
        batch.add("metal", block(0.045, 1.05, 0.06, 0), side * (2.5 + post * 2.07), y, gallery - 0.06);
      }
    }
    for (const x of DOOR_XS) {
      const mine = home && x === HOME_DOOR_X;
      batch.add("metal", mullions(1.26, 2.36, 1, 1, 0.1, 0.16), x, y + 1.18, front + 0.04);
      batch.add("stone", block(0.2, 2.78, 0.34, 0.04), x + 2.42, y, front + 0.17);
      batch.add("pane", block(0.95, 0.76, 0.05, 0), x + 1.55, y + 1.3, front + 0.03);
      batch.add("metal", mullions(1.03, 0.84, 2, 1, 0.045, 0.09), x + 1.55, y + 1.68, front + 0.05);
      if (!mine) {
        batch.add("door", block(1.06, 2.16, 0.06, 0), x, y + 0.02, front + 0.07);
        batch.add("steel", block(0.035, 0.34, 0.05, 0), x + 0.38, y + 0.92, front + 0.12);
        lights.add(x + 0.38, y + 1.4, front + 0.105, 0.06, 0.06, 0, C.alert, 0.9);
        if (random() < 0.34) lights.add(x + 1.55, y + 1.68, front + 0.065, 0.86, 0.68, 0, random() < 0.7 ? C.warm : C.foam, 0.4 + random() * 0.55);
      } else {
        lights.add(x + 1.55, y + 1.68, front + 0.065, 0.86, 0.68, 0, C.warm, 0.85);
      }
      // A lamp under the slab above, in front of every door.
      if (home) homeLampBatch.addFlat(x, y + 2.775, front + 0.9, 0.26, 0.26, C.foam, 1, true);
      else lights.addFlat(x, y + 2.775, front + 0.9, 0.26, 0.26, C.foam, 0.38, true);
    }
    // Lift landing in front of the gallery, railed on both sides.
    batch.add("paving", slab(4.8, 2, 0.22, 0.04, 0.03), 0, y - 0.22, -16.95);
    for (const side of [-1, 1]) {
      batch.add("glassEmerald", block(0.03, 1, 1.86, 0), side * 2.36, y + 0.03, -16.95);
      batch.add("steel", block(0.06, 0.05, 1.9, 0), side * 2.36, y + 1.04, -16.95);
    }
    batch.add("metal", mullions(1.76, 2.36, 1, 1, 0.09, 0.14), 0, y + 1.18, -16);
    if (!home) {
      landingGlass.push(at(block(1.58, 2.18, 0.03, 0), 0, y + 0.09, -16.02));
      lights.add(0, y + 2.52, -15.9, 0.5, 0.07, 0, C.alert, 0.9);
      lights.add(0, y + 2.52, -16.1, 0.5, 0.07, Math.PI, C.alert, 0.9);
    }
    // Seen from inside the lift: every floor it passes stays locked, bar one.
    lights.add(1.25, y - 0.11, -13.83, 0.3, 0.035, Math.PI, home ? C.moonlight : C.alert, home ? 1.9 : 0.8);
  }
  const homeGalleryLamps = new MeshBasicMaterial({ vertexColors: true });
  const homeLampMesh = homeLampBatch.build();
  (homeLampMesh.material as Material).dispose();
  homeLampMesh.material = homeGalleryLamps;
  root.add(homeLampMesh);

  // The lift core: a steel frame, glazed on three sides, with a lit crown.
  for (const [x, z] of [[-2.33, -13.67], [2.33, -13.67], [-2.33, -15.95], [2.33, -15.95]] as const) {
    batch.add("metal", block(0.13, CORE_TOP, 0.13, 0.02), x, 0, z);
  }
  // Glass the visitor looks out through on the way up.
  const liftGlass = createPaneMaterial("#b6e7cf");
  for (let f = 1; f <= FLOORS; f++) {
    batch.add("metal", slabWithOpening(4.8, 2.42, 0.18, { x: 0, z: 0, width: 4.44, depth: 2.06, radius: 0.02 }, 0.03, 0), 0, f * FLOOR - 0.2, -14.81);
  }
  const coreGlassParts = [
    ...landingGlass,
    at(block(4.4, CORE_TOP - 3.9, 0.03, 0), 0, 3.9, -13.62),
    at(block(0.03, CORE_TOP - 3.9, 2.2, 0), -2.38, 3.9, -14.81),
    at(block(0.03, CORE_TOP - 3.9, 2.2, 0), 2.38, 3.9, -14.81),
    at(block(1.45, CORE_TOP - 3, 0.03, 0), -1.6, 3, -16),
    at(block(1.45, CORE_TOP - 3, 0.03, 0), 1.6, 3, -16),
  ];
  const coreGlass = new Mesh(merge(coreGlassParts), liftGlass);
  coreGlass.renderOrder = 1;
  root.add(coreGlass);
  for (const x of [-1.16, 1.16]) batch.add("steel", block(0.06, CORE_TOP - 0.2, 0.09, 0), x, 0.1, -15.75);
  batch.add("plaster", block(4.5, 2.9, 0.12, 0.02), 0, 0.14, -16.06);
  lights.add(0, 2.62, -15.99, 2.4, 0.05, 0, C.warm, 1.3);
  batch.add("stoneDark", block(5.1, 1.7, 2.7, 0.12), 0, CORE_TOP, -14.81);
  lights.add(0, CORE_TOP + 0.16, -13.45, 4.3, 0.07, 0, C.moonlight, 1.6);
  const blockNumber = new Mesh(at(numerals("101", 0.92, 0.1), 0, CORE_TOP + 0.44, -13.41), createGlowMaterial(C.foam, 1.4));
  root.add(blockNumber);

  const floorLamps = new InstancedMesh(block(0.1, 0.36, 0.05, 0), new MeshBasicMaterial(), FLOORS);
  floorLamps.instanceMatrix.setUsage(DynamicDrawUsage);
  const lampMatrix = new Matrix4();
  for (let f = 0; f < FLOORS; f++) {
    lampMatrix.makeTranslation(2.56, f * FLOOR + 1.25, -13.62);
    floorLamps.setMatrixAt(f, lampMatrix);
    floorLamps.setColorAt(f, new Color(C.deepLine));
  }
  root.add(floorLamps);

  // Lift car: glass sides, a lit ceiling, open to the lobby in front and the landings behind.
  const liftCar = new Group();
  liftCar.position.set(LIFT.x, 0.14, LIFT.z);
  const carFrame = new Mesh(
    merge([
      at(slab(2.02, 2.02, 0.1, 0.08, 0.02), 0, -0.1, 0),
      at(slab(2.02, 2.02, 0.12, 0.08, 0.02), 0, 2.46, 0),
      ...([[-0.96, -0.96], [0.96, -0.96]] as const).map(([x, z]) => at(block(0.06, 2.46, 0.06, 0), x, 0, z)),
      at(block(0.04, 0.04, 1.7, 0), -0.9, 0.95, 0),
      at(block(0.04, 0.04, 1.7, 0), 0.9, 0.95, 0),
    ]),
    materials.steel,
  );
  liftCar.add(carFrame);
  const carGlass = new Mesh(merge([at(block(0.02, 2.3, 1.86, 0), -0.98, 0.08, 0), at(block(0.02, 2.3, 1.86, 0), 0.98, 0.08, 0)]), liftGlass);
  carGlass.renderOrder = 1;
  liftCar.add(carGlass);
  const carLights = new LightBatch();
  carLights.addFlat(0, 2.455, 0, 1.3, 1.3, C.warm, 1.15, true);
  carLights.addFlat(0, 2.585, 0, 1.5, 1.5, C.warm, 1);
  liftCar.add(carLights.build());
  root.add(liftCar);

  // Landing doors on the visitor's floor slide apart when the lift arrives.
  const landingLeaf = (side: number): Object3D => {
    const panel = new Mesh(block(0.79, 2.18, 0.03, 0), materials.glassFrost);
    panel.position.set(side * 0.395, homeY + 0.09, -16.02);
    panel.renderOrder = 1;
    root.add(panel);
    return panel;
  };
  const landingDoors: [Object3D, Object3D] = [landingLeaf(-1), landingLeaf(1)];
  lights.add(0, homeY + 2.52, -15.9, 0.5, 0.07, 0, C.moonlight, 2);
  lights.add(0, homeY + 2.52, -16.1, 0.5, 0.07, Math.PI, C.moonlight, 2);

  // The visitor's own front door: it opens outward onto the gallery, as Korean
  // front doors do, with a smart lock on it and the hall of the flat behind.
  const homeDoor = new Group();
  homeDoor.position.set(HOME_DOOR_X - 0.53, homeY + 0.02, front + 0.1);
  // A warmer timber than the neighbours' doors: this one is home.
  const leaf = new Mesh(at(block(1.06, 2.16, 0.06, 0.012), 0.53, 0, 0), extras.timber);
  homeDoor.add(leaf);
  homeDoor.add(new Mesh(
    merge([at(block(0.04, 0.42, 0.06, 0.012), 0.92, 0.78, 0.07), at(block(0.16, 0.38, 0.03, 0.012), 0.9, 1.22, 0.03)]),
    materials.steel,
  ));
  const homeLock = lamp(at(block(0.1, 0.1, 0.02, 0), 0.9, 1.44, 0.062), C.alert, 1.1, homeDoor);
  root.add(homeDoor);
  // A lamp over the door.
  const homeGlow = lamp(at(block(0.9, 0.035, 0.05, 0), HOME_DOOR_X, homeY + 2.42, front + 0.2), C.warm, 0);
  batch.add("stoneDark", slab(0.9, 0.5, 0.025, 0.04, 0.008), HOME_DOOR_X, homeY, front + 0.55);
  batch.add("steel", block(0.2, 0.09, 0.012, 0), HOME_DOOR_X - 0.86, homeY + 1.62, front + 0.02);
  // Keypad beside the door, with the same lamp as the lock.
  batch.add("metal", block(0.17, 0.34, 0.03, 0.012), HOME_DOOR_X + 0.84, homeY + 1.08, front + 0.02);
  root.add(new Mesh(at(block(0.09, 0.09, 0.012, 0), HOME_DOOR_X + 0.84, homeY + 1.3, front + 0.052), homeLock));

  // ── End-to-end encryption: the flat behind that door, and its vault ──────
  const homeVault = buildHomeVault(flat, { batch, lights, root, materials: { ...materials, ...extras }, time, fog: ESTATE_FOG });

  // ── Access control: the glass lobby and its sliding doors ────────────────
  const lobbyFront = LOBBY_DOOR_Z;
  const lobbyBack = -13.6;
  const lobbyHeight = 3.6;
  const lobbyMid = (lobbyFront + lobbyBack) / 2;
  batch.add("paving", slab(12.2, 6.4, 0.14, 0.1, 0.03), 0, 0, lobbyMid);
  batch.add("stoneDark", slab(13.4, 9.6, 0.3, 0.3, 0.06), 0, lobbyHeight, lobbyMid + 1.5);
  batch.add("stoneDark", slab(13.1, 9.3, 0.06, 0.25, 0.02), 0, lobbyHeight - 0.05, lobbyMid + 1.5);
  lights.addFlat(0, lobbyHeight - 0.065, lobbyMid, 7.6, 3, C.warm, 0.5, true);
  for (const x of [-4.7, 4.7]) {
    batch.add("steel", lathe([[0.16, 0], [0.16, 0.06], [0.09, 0.14], [0.09, lobbyHeight - 0.2], [0.14, lobbyHeight - 0.1], [0.14, lobbyHeight - 0.05]], 14), x, 0.07, -4.9);
  }
  const beams: BufferGeometry[] = [];
  for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) {
    lights.addFlat(x, lobbyHeight - 0.06, -5.8, 0.24, 0.24, C.warm, 2.1, true);
    beams.push(at(lightCone(0.14, 0.95, lobbyHeight - 0.2), x, lobbyHeight - 0.08, -5.8));
  }
  const beamMesh = new Mesh(merge(beams), createBeamMaterial(C.warm, 0.12, ESTATE_FOG));
  beamMesh.renderOrder = 4;
  root.add(beamMesh);
  // Glazing: fixed panes either side of the doorway and down both flanks.
  const lobbyGlass: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    lobbyGlass.push(at(block(4.66, lobbyHeight - 0.28, 0.03, 0), side * 3.67, 0.14, lobbyFront));
    batch.add("metal", mullions(4.7, lobbyHeight - 0.24, 3, 2, 0.07, 0.1), side * 3.67, 0.14 + (lobbyHeight - 0.24) / 2, lobbyFront);
    lobbyGlass.push(at(block(0.03, lobbyHeight - 0.28, 6.04, 0), side * 6, 0.14, lobbyMid));
    batch.add("metal", mullions(6.1, lobbyHeight - 0.24, 4, 2, 0.07, 0.1), side * 6, 0.14 + (lobbyHeight - 0.24) / 2, lobbyMid, HALF_PI);
    // The lobby's back wall, either side of the lift.
    batch.add("plaster", block(4.5, lobbyHeight - 0.2, 0.26, 0.03), side * 3.7, 0.14, lobbyBack - 0.02);
  }
  const lobbyGlassMesh = new Mesh(merge(lobbyGlass), materials.glass);
  lobbyGlassMesh.renderOrder = 1;
  root.add(lobbyGlassMesh);
  batch.add("metal", block(2.9, 0.52, 0.24, 0.05), 0, 2.94, lobbyFront);
  lights.add(0, 2.97, lobbyFront + 0.125, 2.2, 0.045, 0, C.moonlight, 1.8);
  batch.add("steel", block(5.4, 0.02, 0.07, 0), 0, 0.14, lobbyFront);
  // Frosted leaves that hold the lobby's lamp light.
  const doorGlass = createGlassMaterial({
    color: "#f1e4cb",
    opacity: 0.4,
    roughness: 0.7,
    edge: { color: C.foam, strength: 0.08 },
    emissive: { color: C.warm, intensity: 0.1 },
  });
  const lobbyLeaf = (side: number): Object3D => {
    const door = new Group();
    door.position.set(side * 0.66, 0.16, lobbyFront);
    const pane = new Mesh(block(1.3, 2.76, 0.035, 0), doorGlass);
    pane.renderOrder = 1;
    door.add(pane);
    door.add(new Mesh(
      merge([at(mullions(1.32, 2.78, 1, 1, 0.045, 0.06), 0, 1.39, 0), at(block(0.04, 1.1, 0.07, 0.012), -side * 0.5, 0.8, 0.05)]),
      materials.steel,
    ));
    root.add(door);
    return door;
  };
  const lobbyDoors: [Object3D, Object3D] = [lobbyLeaf(-1), lobbyLeaf(1)];
  // Inside: a lit ceiling cove, the reception desk, the letter boxes and the lift portal.
  for (const [x, z, w, d] of [[0, lobbyMid - 1.9, 8.4, 0.2], [0, lobbyMid + 1.9, 8.4, 0.2], [-4.2, lobbyMid, 0.2, 3.6], [4.2, lobbyMid, 0.2, 3.6]] as const) {
    lights.addFlat(x, lobbyHeight - 0.06, z, w, d, C.warm, 1.35, true);
  }
  for (const x of [-2.4, 0, 2.4]) lights.addFlat(x, lobbyHeight - 0.06, lobbyMid, 0.22, 0.22, C.warm, 1.9, true);
  batch.add("stoneDark", slab(2.7, 0.95, 1.02, 0.36, 0.04), -3.6, 0.14, lobbyMid - 0.6);
  batch.add("steel", slab(2.86, 1.08, 0.05, 0.36, 0.02), -3.6, 1.16, lobbyMid - 0.6);
  lights.add(-3.6, 0.3, lobbyMid - 0.1, 2.3, 0.045, 0, C.warm, 1.5);
  batch.add("metal", block(0.3, 2.3, 3.7, 0.04), 5.55, 0.14, lobbyMid - 0.3);
  batch.add("steel", mullions(3.5, 2.05, 9, 5, 0.03, 0.05), 5.38, 1.32, lobbyMid - 0.3, -HALF_PI);
  batch.add("steel", mullions(2, 2.62, 1, 1, 0.1, 0.18), 0, 1.45, lobbyBack + 0.02);
  lights.add(0, 2.96, lobbyBack + 0.13, 0.5, 0.08, 0, C.moonlight, 1.9);
  batch.add("stoneDark", lathe([[0.42, 0], [0.5, 0.5], [0.44, 0.56], [0, 0.56]], 18), 3.9, 0.14, -8.7);
  // Card reader on a turned pedestal beside the doors.
  batch.add("steel", lathe([[0.2, 0], [0.2, 0.05], [0.09, 0.13], [0.07, 1], [0.12, 1.08], [0.12, 1.14], [0, 1.14]], 16), 2.25, 0.07, -5.5);
  batch.add("metal", block(0.3, 0.42, 0.11, 0.04), 2.25, 1.02, -5.5);
  const cardReader = lamp(at(screen(0.17, 0.23, 0), 2.25, 1.26, -5.44), C.alert, 1.6);

  // ── The neighbouring blocks, with emerald balconies and lit windows ──────
  const residential = (cx: number, cz: number, rotY: number, width: number, depth: number, floors: number, lit: number) => {
    const p = placer(cx, cz, rotY);
    const height = floors * FLOOR;
    const face = depth / 2;
    p.part("stoneDark", block(width + 0.5, 3.3, depth + 0.5, 0.1), 0, 0, 0);
    p.part("stone", block(width, height - 3.2, depth, 0.14), 0, 3.2, 0);
    p.part("stoneDark", slabWithOpening(width + 0.3, depth + 0.3, 0.55, { x: 0, z: 0, width: width - 0.9, depth: depth - 0.9, radius: 0.1 }, 0.16), 0, height, 0);
    p.part("stone", block(width * 0.26, 2.6, depth * 0.5, 0.1), -width * 0.2, height, 0);
    p.part("steel", lathe([[0, 0], [1.15, 0], [1.15, 1.9], [1, 2.1], [0, 2.1]], 18), width * 0.22, height, -depth * 0.1);
    p.light(-width * 0.2, height + 2.3, depth * 0.25 + 0.03, width * 0.2, 0.07, C.moonlight, 1.25);
    const cells = Math.max(4, Math.round(width / 2.9));
    const cell = (width - 0.8) / cells;
    for (let c = 0; c <= cells; c++) {
      p.part("metal", block(0.16, height - 3.3, 0.55, 0), -width / 2 + 0.4 + c * cell, 3.3, face + 0.27);
    }
    for (let f = 1; f < floors; f++) {
      const y = f * FLOOR;
      p.part("paving", block(width - 0.6, 0.2, 1.15, 0.03), 0, y - 0.2, face + 0.58);
      p.part("glassEmerald", block(width - 0.7, 1, 0.03, 0), 0, y + 0.02, face + 1.12);
      p.part("steel", block(width - 0.7, 0.045, 0.06, 0), 0, y + 1.02, face + 1.12);
      for (let c = 0; c < cells; c++) {
        const x = -width / 2 + 0.4 + (c + 0.5) * cell;
        p.part("pane", block(cell - 0.5, 2.15, 0.05, 0), x, y + 0.45, face + 0.02);
        if (random() < lit) litWindow(p, x, y + 1.52, face + 0.06, cell - 0.6, 2, 0.35 + random() * 0.95);
      }
    }
    // Stair windows up one end wall.
    for (let f = 1; f < floors; f += 1) {
      if (random() < 0.5) p.light(width / 2 + 0.02, f * FLOOR + 1.6, -depth * 0.18, 0.7, 1.1, C.foam, 0.35 + random() * 0.5, HALF_PI);
    }
  };
  residential(-29, -33, HALF_PI, 26, 11, 14, 0.4);
  residential(28, -40, -HALF_PI, 26, 11, 15, 0.36);
  residential(-13, -52, 0, 24, 10, 17, 0.34);
  residential(11, -57, 0, 22, 10, 19, 0.32);

  // ── Monitoring: the management office and its control room ──────────────
  const office = { x: -26, z: 5, deck: 5.28 };
  batch.add("stoneDark", slab(16.6, 14.6, 0.3, 0.5, 0.05), office.x, 0, office.z);
  batch.add("stone", slab(16, 14, 4.7, 0.45, 0.06), office.x, 0.3, office.z);
  batch.add("metal", louvers(10.5, 1.1, 8, 0.2, 0.5), office.x, 4, office.z + 7.06);
  batch.add("stoneDark", slab(4.4, 2.2, 0.16, 0.2, 0.04), office.x + 8.9, 2.95, office.z + 1.5);
  batch.add("pane", block(0.06, 2.5, 3.2, 0), office.x + 8.02, 0.35, office.z + 1.5);
  batch.add("metal", mullions(3.3, 2.6, 2, 1, 0.06, 0.1), office.x + 8.05, 1.6, office.z + 1.5, HALF_PI);
  lights.addFlat(office.x + 9.1, 2.94, office.z + 1.5, 0.1, 2.4, C.warm, 1.6, true);
  const officeFace = placer(office.x, office.z, 0);
  for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) {
    batch.add("pane", block(1.7, 1.3, 0.05, 0), office.x + x, 1.5, office.z + 7.02);
    if (random() < 0.6) litWindow(officeFace, x, 2.15, 7.06, 1.6, 1.2, 0.5 + random() * 0.6);
  }
  for (const z of [-4.8, -2.4, 4.4]) {
    batch.add("pane", block(0.05, 1.3, 1.7, 0), office.x + 8.02, 1.5, office.z + z);
    if (random() < 0.6) lights.add(office.x + 8.06, 2.15, office.z + z, 1.6, 1.2, HALF_PI, C.warm, 0.5 + random() * 0.5);
  }
  batch.add("stoneDark", slab(16.9, 14.9, 0.28, 0.55, 0.05), office.x, 5, office.z);
  // Screen walls on the two far sides; the near sides stay open, as in a cutaway model.
  batch.add("stoneDark", block(13.4, 3.7, 0.3, 0.05), office.x, office.deck, office.z - 6.15);
  batch.add("stoneDark", block(0.3, 3.7, 11.6, 0.05), office.x + 6.85, office.deck, office.z + 0.05);
  const screens: BufferGeometry[] = [];
  // One feed the office cannot read: the vault's shows only cipher behind a padlock.
  const northKinds = [2, 0, 5, 6, 4];
  northKinds.forEach((kind, index) => {
    const x = office.x - 4.6 + index * 2.3;
    screens.push(at(screen(2.14, 1.3, kind), x, office.deck + 1.75, office.z - 5.97));
    screens.push(at(screen(2.14, 0.72, (kind + 3) % 6), x, office.deck + 2.92, office.z - 5.97));
  });
  [3, 2, 0, 1].forEach((kind, index) => {
    const z = office.z - 3.3 + index * 2.3;
    screens.push(at(at(screen(2.14, 1.3, kind), 0, 0, 0, -HALF_PI), office.x + 6.67, office.deck + 1.75, z));
    screens.push(at(at(screen(2.14, 0.72, (kind + 2) % 6), 0, 0, 0, -HALF_PI), office.x + 6.67, office.deck + 2.92, z));
  });
  const deskScreens: Array<[number, number, number, number]> = [];
  // Two consoles facing the screen walls, each with its own monitors.
  batch.add("stoneDark", slab(5.4, 1.05, 0.86, 0.36, 0.04), office.x - 0.6, office.deck, office.z - 2.2);
  batch.add("steel", slab(5.56, 1.18, 0.05, 0.36, 0.02), office.x - 0.6, office.deck + 0.86, office.z - 2.2);
  for (const dx of [-1.7, 0, 1.7]) deskScreens.push([office.x - 0.6 + dx, office.deck + 1.24, office.z - 2.42, 0]);
  batch.add("stoneDark", slab(1.05, 4.6, 0.86, 0.36, 0.04), office.x + 3.3, office.deck, office.z + 2.6);
  batch.add("steel", slab(1.18, 4.76, 0.05, 0.36, 0.02), office.x + 3.3, office.deck + 0.86, office.z + 2.6);
  for (const dz of [-1.3, 0.4]) deskScreens.push([office.x + 3.52, office.deck + 1.24, office.z + 2.6 + dz, -HALF_PI]);
  deskScreens.forEach(([x, y, z, rot], index) => {
    screens.push(at(at(screen(1.1, 0.62, (index * 2 + 1) % 6), 0, 0, 0, rot), x, y, z));
    batch.add("metal", block(0.06, 0.34, 0.06, 0), x, y - 0.4, z);
  });
  const screenMesh = new Mesh(merge(screens), createScreenMaterial(time, 1.3));
  root.add(screenMesh);
  for (const [x, z] of [[-1.9, -0.9], [0.4, -0.9], [2.1, 1.9], [2.1, 3.7]] as const) {
    batch.add("metal", lathe([[0.26, 0], [0.26, 0.04], [0.05, 0.1], [0.05, 0.42], [0.24, 0.48], [0.26, 0.6], [0, 0.6]], 14), office.x + x, office.deck, office.z + z);
  }
  for (const [dx, dz] of [[-7.6, 6.6], [-7.6, -6.6], [7.6, 6.6]] as const) {
    batch.add("steel", lathe([[0.13, 0], [0.09, 0.12], [0.09, 4], [0.13, 4.12]], 12), office.x + dx, office.deck, office.z + dz);
  }
  batch.add("stoneDark", slabWithOpening(15.4, 13.4, 0.3, { x: -2.3, z: 2.1, width: 10.2, depth: 8.6, radius: 0.4 }, 0.5, 0.05), office.x, office.deck + 4.12, office.z);
  lights.addFlat(office.x, office.deck + 4.11, office.z - 5.7, 12.6, 0.1, C.moonlight, 1.5, true);
  lights.addFlat(office.x + 6.4, office.deck + 4.11, office.z + 0.2, 0.1, 10.6, C.moonlight, 1.5, true);
  for (const side of [0, 1]) {
    const rail = side === 0
      ? block(15.2, 1.05, 0.03, 0)
      : block(0.03, 1.05, 13.2, 0);
    batch.add("glass", rail, side === 0 ? office.x : office.x - 7.6, office.deck, side === 0 ? office.z + 6.6 : office.z);
    const capRail = side === 0 ? block(15.2, 0.05, 0.07, 0) : block(0.07, 0.05, 13.2, 0);
    batch.add("steel", capRail, side === 0 ? office.x : office.x - 7.6, office.deck + 1.05, side === 0 ? office.z + 6.6 : office.z);
  }
  // Mast and beacon: every sightline of the estate ends here.
  const beaconAt = new Vector3(office.x + 6.2, office.deck + 9.9, office.z - 5.6);
  batch.add("steel", lathe([[0.2, 0], [0.12, 0.2], [0.06, 0.5], [0.04, 5.2], [0.1, 5.28], [0.1, 5.36]], 12), beaconAt.x, office.deck + 4.42, beaconAt.z);
  for (const y of [1.6, 2.9, 4.1]) batch.add("steel", ring(0.12, 0.3, 0.04, 20), beaconAt.x, office.deck + 4.42 + y, beaconAt.z);
  const beaconMesh = new Mesh(new SphereGeometry(0.16, 16, 12), createGlowMaterial(C.moonlight, 2));
  beaconMesh.position.copy(beaconAt);
  root.add(beaconMesh);
  const beacon = beaconMesh.material as MeshBasicMaterial;

  const markers = createGlowMaterial(C.moonlight, 0);
  const watched: Array<[number, number, number]> = [
    [0, tunnel.leg + tunnel.rise + 0.5, tunnel.from - 0.5],
    [0, 5.5, GATE_Z],
    [WALL_X, 4.3, GATE_Z],
    [compound.x, 6.4, compound.z],
    [0, lobbyHeight + 0.4, -4.6],
    [0, CORE_TOP + 1.8, -14.8],
    [HOME_DOOR_X, homeY + 2.9, gallery],
  ];
  const sightlines = watched.map(([x, y, z], index) => {
    const from = new Vector3(x, y, z);
    const mid = from.clone().lerp(beaconAt, 0.5);
    mid.y += 2 + from.distanceTo(beaconAt) * 0.06;
    const marker = new Mesh(new SphereGeometry(0.1, 12, 10), markers);
    marker.position.copy(from);
    root.add(marker);
    return flow(
      [[beaconAt.x, beaconAt.y, beaconAt.z], [mid.x, mid.y, mid.z], [x, y, z]],
      0.03,
      72,
      createFlowMaterial(time, {
        color: C.moonlight,
        intensity: 1.25,
        packets: 5 + (index % 3),
        speed: -0.16,
        rail: 0.2,
        tail: 3.5,
        fog: ESTATE_FOG * 0.5,
      }),
    );
  });

  // ── Planting ──────────────────────────────────────────────────────────────
  // Two model-maker's trees: a tall columnar one and a round-headed one.
  const columnar: Array<[number, number, number]> = [];
  const rounded: Array<[number, number, number]> = [];
  for (let z = -3; z <= 9; z += 4) {
    columnar.push([-13, z, 0.84], [13.6, z, 0.6]);
  }
  for (const [x, z, scale] of [
    [8.4, -3.4, 0.5], [8.4, 1.4, 0.56], [8.4, 6.2, 0.5],
    [-18, -14, 1], [-20, -6.5, 0.9], [-15.4, 11.6, 0.8], [-37, 9.5, 0.95], [-38.4, -4, 1.1], [-37, -18, 1],
    [17, -14, 1], [19.2, 11.4, 0.8], [37.4, 11, 0.95], [38.4, -14, 1.05], [36.4, -24, 0.95], [15, -22, 0.85],
    [-16, -24, 0.9], [-8, -40, 1], [4, -38, 1.1], [18, -34, 0.95], [-20, -57, 1], [26, -59, 1.1], [0, -46, 0.95],
  ] as const) rounded.push([x, z, scale]);
  for (let z = 30; z <= 122; z += 9) {
    for (const side of [-1, 1]) {
      const near = side * (9.6 + random() * 1.6);
      // Keep the opening view of the approach clear.
      if (z < 62) columnar.push([near, z + random() * 3, 0.8 + random() * 0.3]);
      rounded.push([side * (19 + random() * 10), z + random() * 5, 0.95 + random() * 0.6]);
      columnar.push([side * (33 + random() * 12), z + random() * 6, 1 + random() * 0.5]);
    }
  }
  for (let i = 0; i < 30; i++) {
    const angle = random() * Math.PI * 2;
    const radius = 64 + random() * 64;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius - 20;
    if (Math.abs(x) < WALL_X + 4 && z < GATE_Z + 4 && z > WALL_NORTH - 4) continue;
    if (Math.abs(x) < 14) continue;
    (i % 2 === 0 ? rounded : columnar).push([x, z, 1.1 + random() * 0.8]);
  }
  const trunkGeometry = lathe([[0.1, 0], [0.06, 2.2]], 8);
  const plant = (list: Array<[number, number, number]>, crown: BufferGeometry) => {
    const crowns = new InstancedMesh(crown, materials.foliage, list.length);
    const trunks = new InstancedMesh(trunkGeometry, extras.door, list.length);
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const up = new Vector3(0, 1, 0);
    list.forEach(([x, z, scale], index) => {
      turn.setFromAxisAngle(up, random() * Math.PI);
      const wide = scale * (0.92 + random() * 0.18);
      matrix.compose(new Vector3(x, 0.08, z), turn, new Vector3(wide, scale * (0.94 + random() * 0.16), wide));
      crowns.setMatrixAt(index, matrix);
      trunks.setMatrixAt(index, matrix);
    });
    crowns.castShadow = true;
    crowns.receiveShadow = true;
    trunks.castShadow = true;
    root.add(crowns, trunks);
  };
  plant(columnar, lathe([[0, 1.3], [0.42, 1.62], [0.7, 2.5], [0.78, 3.7], [0.68, 4.9], [0.42, 5.9], [0.16, 6.5], [0, 6.66]], 20));
  plant(rounded, lathe([[0, 1.8], [0.62, 1.94], [1.18, 2.5], [1.46, 3.3], [1.4, 4.1], [1.02, 4.8], [0.46, 5.16], [0, 5.24]], 22));

  // ── Night sky ─────────────────────────────────────────────────────────────
  const sky = new Mesh(new SphereGeometry(520, 32, 16), createSkyMaterial(time, new Vector3(-0.41, 0.225, -0.885)));
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  root.add(sky);

  const built = batch.build({ ...materials, ...extras }, ["glass", "glassEmerald", "glassFrost"]);
  built.traverse((object) => {
    if (object.name.startsWith("glass")) object.renderOrder = 1;
  });
  root.add(built);
  root.add(lights.build());

  return {
    root,
    barrierArm,
    scanner,
    canopyGlow,
    perimeterFence,
    compoundFence,
    lobbyDoors,
    cardReader,
    liftCar,
    floorLamps,
    landingDoors,
    homeDoor,
    homeLock,
    homeGlow,
    vault: homeVault,
    homeGalleryLamps,
    beacon,
    markers,
    sightlines,
    probes,
    admission: {
      period: 1 / (visitors.packets * visitors.speed),
      gate: arrivalAt(BARRIER_Z),
      lobby: arrivalAt(LOBBY_DOOR_Z),
    },
    anchors: {
      canopy: new Vector3(0, 3.9, tunnelMid),
      guardHouse: new Vector3(guard.x, 2.3, guard.z),
      scanner: new Vector3(0, 4.3, GATE_Z + 1.2),
      compound: new Vector3(compound.x + 3.6, 7.5, compound.z - 5.4),
      lobby: new Vector3(0, 2.9, lobbyMid),
      entrance: new Vector3(0, 3, -5.6),
      home: new Vector3(HOME_DOOR_X + 0.1, homeY + 2.5, front + 0.6),
      controlRoom: new Vector3(office.x + 1, office.deck + 2.6, office.z - 1.5),
    },
  };
}
