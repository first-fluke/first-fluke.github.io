import {
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import { ARCHITECTURE_LAYER_IDS } from "@/lib/architecture.constants";
import {
  GeometryBatch,
  LightBatch,
  arch,
  at,
  block,
  lathe,
  louvers,
  merge,
  mullions,
  ring,
  screen,
  slab,
  slabWithOpening,
  tube,
} from "@/lib/maquette.geometry";
import {
  MAQUETTE_COLORS as C,
  createContactShadowMaterial,
  createFlowMaterial,
  createGlowMaterial,
  createGroundGlowMaterial,
  createMaquetteMaterials,
  createPaneMaterial,
  createScreenMaterial,
  type FlowMaterial,
  type MaquetteMaterials,
} from "@/lib/maquette.materials";
import { createMaquetteStage } from "@/lib/maquette.stage";
import type { StageCanvas, WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

/**
 * fullstack-starter as a cutaway pavilion: four floors on one plinth, each
 * doing one job (web and mobile, API, background jobs, data), joined by a
 * spine of light that carries requests between them. The near corner is cut
 * away so every floor can be seen at once.
 */

export interface ArchitecturePavilionScene extends WebGLStageController {
  /** Light one floor and bring the camera to it; 0 is the top floor. */
  setActiveLayer(index: number): void;
}

const FLOORS = ARCHITECTURE_LAYER_IDS.length;
const STOREY = 1.78;
const BASE = 0.95;
const WIDTH = 7.2;
const DEPTH = 5.2;
const SPINE = { x: -1.35, z: -0.75 };
const FOG = 0.019;

type Key = keyof MaquetteMaterials | "ground" | "deck" | "fitting";

/** Level of a floor's walking surface; floor 0 is the top one. */
const floorLevel = (index: number) => BASE + (FLOORS - 1 - index) * STOREY;

export function createArchitecturePavilionScene(
  canvas: StageCanvas,
  options: WebGLStageOptions,
): ArchitecturePavilionScene {
  const stage = createMaquetteStage(canvas, {
    ...options,
    fov: 26,
    near: 0.5,
    far: 220,
    fog: FOG,
    exposure: 1.1,
    environment: 0.5,
    bloom: { strength: 0.36, radius: 0.62, threshold: 1.05 },
    shadows: "static",
  });
  const { scene, camera, compact } = stage;
  const materials = createMaquetteMaterials();
  const time = { value: 0 };
  const root = new Group();
  scene.add(root);
  const batch = new GeometryBatch<Key>();
  const ground = new MeshStandardMaterial({ color: "#0a1612", roughness: 0.92, metalness: 0 });
  // Honed dark stone for the floor plates: it keeps a reflection of the studio lights.
  const deck = new MeshStandardMaterial({ color: "#1a2924", roughness: 0.24, metalness: 0.35 });
  // Satin metal for the equipment, a tone lighter than the frame so it reads on the dark floors.
  const fitting = new MeshStandardMaterial({ color: "#41564d", roughness: 0.36, metalness: 0.85 });
  const top = BASE + FLOORS * STOREY;

  // ── Ground, plinth and the gap of light it hovers on ─────────────────────
  batch.add("ground", slab(140, 140, 0.3, 40, 0), 0, -0.3, 0);
  batch.add("stoneDark", slab(8.3, 6.3, 0.16, 0.5, 0.04), 0, 0.3, 0);
  batch.add("stone", slab(9.5, 7.5, 0.5, 0.55, 0.09), 0, BASE - 0.5, 0);
  batch.add("deck", slab(WIDTH + 0.5, DEPTH + 0.5, 0.05, 0.2, 0.015), 0, BASE - 0.02, 0);
  const underGlow = createGlowMaterial(C.moonlight, 0.8);
  root.add(new Mesh(
    merge([at(slabWithOpening(8.9, 6.9, 0.03, { x: 0, z: 0, width: 8.5, depth: 6.5, radius: 0.5 }, 0.52, 0), 0, BASE - 0.535, 0)]),
    underGlow,
  ));
  // Light spills from the gap onto the floor, and the mass above shades its middle.
  const pool = new Mesh(new CircleGeometry(15, 48), createGroundGlowMaterial(C.sea, 0.12));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.01;
  pool.renderOrder = 1;
  root.add(pool);
  const shadow = new Mesh(new CircleGeometry(7.2, 40), createContactShadowMaterial(0.85));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  shadow.renderOrder = 2;
  root.add(shadow);

  // ── Frame: floor plates, columns, ribs and the glazed back walls ──────────
  const roofOpening = { x: 0.95, z: 0.75, width: 5.3, depth: 3.5, radius: 0.3 };
  for (let i = 0; i < FLOORS - 1; i++) {
    batch.add(
      "deck",
      slabWithOpening(WIDTH + 0.4, DEPTH + 0.4, 0.16, { x: SPINE.x, z: SPINE.z, width: 0.84, depth: 0.84, radius: 0.42 }, 0.12, 0.03),
      0,
      floorLevel(i) - 0.16,
      0,
    );
    batch.add("metal", slab(WIDTH + 0.46, DEPTH + 0.46, 0.05, 0.14, 0.012), 0, floorLevel(i) - 0.22, 0);
  }
  batch.add("stoneDark", slabWithOpening(WIDTH + 0.8, DEPTH + 0.8, 0.22, roofOpening, 0.2, 0.04), 0, top - 0.02, 0);
  batch.add("metal", slabWithOpening(WIDTH + 0.9, DEPTH + 0.9, 0.06, { ...roofOpening, width: 5.5, depth: 3.7 }, 0.22, 0.015), 0, top + 0.2, 0);
  const hw = WIDTH / 2;
  const hd = DEPTH / 2;
  for (const [x, z] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd], [0.4, -hd], [-hw, 0.2]] as const) {
    batch.add("steel", lathe([[0.1, 0], [0.075, 0.1], [0.075, top - BASE - 0.1], [0.1, top - BASE]], 12), x, BASE, z);
  }
  const height = top - BASE;
  for (let i = 0; i <= 8; i++) {
    batch.add("metal", block(0.1, height + 0.5, 0.46, 0.04), -hw + (i * WIDTH) / 8, BASE - 0.2, -hd - 0.34);
  }
  for (let i = 0; i <= 6; i++) {
    batch.add("metal", block(0.46, height + 0.5, 0.1, 0.04), -hw - 0.34, BASE - 0.2, -hd + (i * DEPTH) / 6);
  }
  const panes: BufferGeometry[] = [];
  for (let i = 0; i < FLOORS; i++) {
    const y = floorLevel(i);
    panes.push(at(block(WIDTH, STOREY - 0.2, 0.03, 0), 0, y + 0.02, -hd - 0.06));
    panes.push(at(block(0.03, STOREY - 0.2, DEPTH, 0), -hw - 0.06, y + 0.02, 0));
    batch.add("metal", mullions(WIDTH, STOREY - 0.16, 8, 1, 0.05, 0.07), 0, y + (STOREY - 0.16) / 2, -hd - 0.06);
    batch.add("metal", mullions(DEPTH, STOREY - 0.16, 6, 1, 0.05, 0.07), -hw - 0.06, y + (STOREY - 0.16) / 2, 0, Math.PI / 2);
  }
  const glass = new Mesh(merge(panes), materials.glassEmerald);
  glass.renderOrder = 2;
  root.add(glass);

  // ── The spine: a glass shaft with light running up and down it ───────────
  const spine = new Mesh(
    at(lathe([[0.36, BASE + 0.02], [0.36, top + 0.6]], 28), SPINE.x, 0, SPINE.z),
    createPaneMaterial("#b6e7cf", 0.05),
  );
  spine.renderOrder = 2;
  root.add(spine);
  batch.add("steel", ring(0.38, 0.52, 0.1, 32), SPINE.x, BASE, SPINE.z);
  batch.add("steel", ring(0.38, 0.5, 0.08, 32), SPINE.x, top + 0.56, SPINE.z);
  for (let i = 0; i < FLOORS - 1; i++) batch.add("steel", ring(0.42, 0.56, 0.07, 32), SPINE.x, floorLevel(i), SPINE.z);
  const flows: FlowMaterial[] = [];
  const flow = (points: Vector3[], radius: number, packets: number, speed: number, intensity: number) => {
    const material = createFlowMaterial(time, { color: C.moonlight, intensity, packets, speed, rail: 0.16, tail: 4, fog: FOG });
    const mesh = new Mesh(tube(points, radius, Math.max(24, points.length * 14), 6), material);
    mesh.renderOrder = 3;
    root.add(mesh);
    flows.push(material);
    return material;
  };
  root.add(new Mesh(
    at(lathe([[0.05, BASE + 0.05], [0.05, top + 0.55]], 10), SPINE.x, 0, SPINE.z),
    createGlowMaterial(C.moonlight, 2.4),
  ));
  const spineFlows = [
    flow([new Vector3(SPINE.x - 0.14, BASE + 0.1, SPINE.z), new Vector3(SPINE.x - 0.14, top + 0.5, SPINE.z)], 0.05, 7, -0.16, 2.4),
    flow([new Vector3(SPINE.x + 0.14, BASE + 0.1, SPINE.z + 0.08), new Vector3(SPINE.x + 0.14, top + 0.5, SPINE.z + 0.08)], 0.05, 6, 0.13, 2.4),
  ];

  // ── Each floor's own work, with its own lights so it can be picked out ───
  const screens: BufferGeometry[] = [];
  let apiRing: Mesh | null = null;
  let drumBands: Mesh | null = null;
  const floorLights = Array.from({ length: FLOORS }, () => new LightBatch());
  const branches: FlowMaterial[] = [];
  /** A conduit from the spine out to a piece of equipment on floor `index`. */
  const branch = (index: number, to: Vector3) => {
    const from = new Vector3(SPINE.x, floorLevel(index) + 0.22, SPINE.z);
    const mid = from.clone().lerp(to, 0.5);
    mid.y = floorLevel(index) + 0.12;
    branches[index] = flow([from, mid, to], 0.036, 3, 0.42, 2);
  };
  const stand = (x: number, y: number, z: number, heightOf: number) => {
    batch.add("steel", lathe([[0.22, 0], [0.22, 0.03], [0.035, 0.08], [0.035, heightOf]], 14), x, y, z);
  };

  // Web and mobile: the screens people use.
  {
    const y = floorLevel(0);
    const turn = 0.52;
    stand(0.75, y, -0.1, 0.5);
    batch.add("fitting", block(2.9, 1.42, 0.09, 0.06), 0.75, y + 0.26, -0.1, turn);
    screens.push(at(at(screen(2.7, 1.24, 2), 0, 0, 0.052, turn), 0.75, y + 0.97, -0.1));
    stand(2.75, y, 1.35, 0.36);
    batch.add("fitting", block(0.74, 1.36, 0.08, 0.08), 2.75, y + 0.2, 1.35, turn);
    screens.push(at(at(screen(0.6, 1.18, 4), 0, 0, 0.047, turn), 2.75, y + 0.88, 1.35));
    batch.add("fitting", slab(1.7, 0.56, 0.32, 0.2, 0.04), -1.6, y, 1.5);
    floorLights[0].addFlat(-1.6, y + 0.325, 1.5, 1.3, 0.05, C.moonlight, 1.4);
    branch(0, new Vector3(0.75, y + 0.1, -0.1));
  }
  // API: one ring-shaped desk round the spine, with a port for every caller.
  {
    const y = floorLevel(1);
    batch.add("fitting", ring(1, 1.36, 0.52, 44), SPINE.x, y, SPINE.z);
    batch.add("steel", ring(0.96, 1.42, 0.05, 44), SPINE.x, y + 0.52, SPINE.z);
    apiRing = new Mesh(at(ring(1.37, 1.4, 0.03, 44), SPINE.x, y + 0.44, SPINE.z), createGlowMaterial(C.moonlight, 1));
    root.add(apiRing);
    for (let port = 0; port < 8; port++) {
      const angle = (port / 8) * Math.PI * 2 + 0.3;
      const x = SPINE.x + Math.cos(angle) * 1.19;
      const z = SPINE.z + Math.sin(angle) * 1.19;
      floorLights[1].addFlat(x, y + 0.575, z, 0.16, 0.16, C.moonlight, 1.9);
    }
    // A checkpoint every request walks through on its way in.
    batch.add("metal", arch(0.62, 0.5, 0.09, 0.34, 0.72), 1.9, y, 0.9, 0.52);
    const gate = new Vector3(1.9, y + 0.7, 0.9);
    floorLights[1].add(gate.x, gate.y - 0.1, gate.z, 0.9, 0.05, 0.52, C.moonlight, 1.8);
    batch.add("fitting", slab(1.4, 0.5, 0.3, 0.2, 0.04), 2.3, y, -1.5);
    branch(1, new Vector3(1.9, y + 0.1, 0.9));
  }
  // Background jobs: work queues along a rail while the screens stay free.
  const jobs = new InstancedMesh(block(0.46, 0.46, 0.46, 0.1), fitting, 5);
  const jobLamps = new InstancedMesh(block(0.36, 0.05, 0.36, 0), new MeshBasicMaterial(), 5);
  const jobRail = { from: -0.2, to: 3.3, z: 1.25, y: floorLevel(2) };
  {
    const y = floorLevel(2);
    const length = jobRail.to - jobRail.from + 0.8;
    const centre = (jobRail.from + jobRail.to) / 2;
    for (const dz of [-0.2, 0.2]) batch.add("steel", block(length, 0.05, 0.06, 0), centre, y + 0.2, jobRail.z + dz);
    for (const x of [jobRail.from - 0.2, centre, jobRail.to + 0.2]) {
      batch.add("metal", block(0.1, 0.2, 0.56, 0.02), x, y, jobRail.z);
    }
    batch.add("metal", arch(0.5, 0.42, 0.08, 0.5, 0.62), centre + 0.2, y, jobRail.z, Math.PI / 2);
    floorLights[2].add(centre + 0.2, y + 0.98, jobRail.z + 0.27, 0.06, 0.6, 0, C.moonlight, 1.7);
    batch.add("fitting", block(1.5, 1.05, 0.9, 0.12), 1.6, y, -1.5);
    batch.add("metal", louvers(1.3, 0.72, 9, 0.12, 0.5), 1.6, y + 0.55, -1.04);
    floorLights[2].add(1.6, y + 0.98, -1.045, 1.3, 0.04, 0, C.moonlight, 1.5);
    jobs.castShadow = false;
    root.add(jobs, jobLamps);
    branch(2, new Vector3(jobRail.from, y + 0.1, jobRail.z));
  }
  // Data: drums for the database, a vault for files, a quick store beside them.
  {
    const y = floorLevel(3);
    const drum = () => lathe([
      [0, 0], [0.56, 0], [0.56, 0.26], [0.5, 0.29], [0.5, 0.35], [0.56, 0.38], [0.56, 0.64],
      [0.5, 0.67], [0.5, 0.73], [0.56, 0.76], [0.56, 1.02], [0.48, 1.1], [0, 1.1],
    ], 30);
    const bands: BufferGeometry[] = [];
    for (const [x, z] of [[1.3, 1.25], [2.55, 0.55], [2.75, -0.85]] as const) {
      batch.add("fitting", drum(), x, y, z);
      for (const band of [0.32, 0.7]) bands.push(at(ring(0.5, 0.572, 0.035, 30), x, y + band, z));
    }
    drumBands = new Mesh(merge(bands), createGlowMaterial(C.moonlight, 1));
    root.add(drumBands);
    batch.add("fitting", block(1.9, 1.25, 1, 0.12), 0.9, y, -1.75);
    batch.add("metal", louvers(1.65, 0.85, 11, 0.12, 0.5), 0.9, y + 0.64, -1.24);
    floorLights[3].add(0.9, y + 1.16, -1.245, 1.65, 0.04, 0, C.moonlight, 1.6);
    for (let layer = 0; layer < 3; layer++) batch.add("steel", slab(1.15, 0.8, 0.1, 0.12, 0.02), -0.2, y + layer * 0.15, 1.55);
    floorLights[3].addFlat(-0.2, y + 0.405, 1.55, 0.75, 0.05, C.moonlight, 1.5);
    branch(3, new Vector3(1.3, y + 0.1, 0.7));
  }
  // A lit ceiling over the back of every floor, and a line of light along its two cut edges.
  floorLights.forEach((lights, index) => {
    lights.addFlat(-1.1, floorLevel(index) + STOREY - 0.235, -1.2, 4.2, 2, C.foam, 0.62, true);
    const y = floorLevel(index) - (index === FLOORS - 1 ? 0.03 : 0.08);
    lights.add(0.2, y, hd + (index === FLOORS - 1 ? 0.26 : 0.205), WIDTH - 0.2, 0.035, 0, C.moonlight, 1.5);
    lights.add(hw + (index === FLOORS - 1 ? 0.26 : 0.205), y, 0.2, DEPTH - 0.2, 0.035, Math.PI / 2, C.moonlight, 1.5);
  });
  // An outline of the next floor up: the frame is ready to take another.
  const ghost = new LightBatch();
  const ghostY = top + STOREY * 0.82;
  ghost.addFlat(0, ghostY, hd, WIDTH, 0.03, C.moonlight, 1);
  ghost.addFlat(0, ghostY, -hd, WIDTH, 0.03, C.moonlight, 1);
  ghost.addFlat(hw, ghostY, 0, 0.03, DEPTH, C.moonlight, 1);
  ghost.addFlat(-hw, ghostY, 0, 0.03, DEPTH, C.moonlight, 1);
  ghost.add(0, ghostY, hd, WIDTH, 0.03, 0, C.moonlight, 1);
  ghost.add(hw, ghostY, 0, DEPTH, 0.03, Math.PI / 2, C.moonlight, 1);
  const ghostMesh = ghost.build();
  root.add(ghostMesh);
  const ghostGlow = ghostMesh.material as MeshBasicMaterial;
  for (const [x, z] of [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]] as const) {
    batch.add("steel", block(0.03, STOREY * 0.82, 0.03, 0), x, top, z);
  }
  const floorGlow = floorLights.map((lights) => {
    const mesh = lights.build();
    root.add(mesh);
    return mesh.material as MeshBasicMaterial;
  });
  const screenMaterial = createScreenMaterial(time, 1.25);
  root.add(new Mesh(merge(screens), screenMaterial));

  const built = batch.build({ ...materials, ground, deck, fitting }, ["glass", "glassEmerald", "glassFrost"]);
  root.add(built);

  // ── Light: a cool key with shadows, a green rim, and one lamp that follows
  // the chosen floor ───────────────────────────────────────────────────────
  scene.add(new HemisphereLight("#2c5b49", "#030807", 0.44));
  const key = new DirectionalLight("#dcefe6", 2);
  key.position.set(12, 20, 18);
  key.target.position.set(0, 4, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
  key.shadow.camera.left = -11;
  key.shadow.camera.right = 11;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -8;
  key.shadow.camera.near = 6;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.06;
  key.shadow.radius = 3;
  scene.add(key, key.target);
  const rim = new DirectionalLight(C.moonlight, 0.9);
  rim.position.set(-16, 10, -14);
  scene.add(rim);
  const floorLamp = new PointLight("#f1f6dc", 11, 9, 2);
  scene.add(floorLamp);

  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  const look = new Vector3(0, floorLevel(0) + 0.5, 0);
  const jobMatrix = new Matrix4();
  const jobColor = new Color();
  let active = 0;
  let focus = 0;
  let surge = 0;
  const levels = floorGlow.map(() => 0.4);

  stage.onUpdate = (delta, now) => {
    time.value = now;
    const ease = 1 - Math.exp(-delta * 5);
    focus += (active - focus) * (delta === 0 ? 1 : ease);
    pointer.lerp(pointerTarget, 1 - Math.exp(-delta * 4));
    surge *= Math.exp(-delta * 2.4);

    for (let i = 0; i < FLOORS; i++) {
      const target = i === active ? 1 : 0.26;
      levels[i] += (target - levels[i]) * (delta === 0 ? 1 : ease);
      floorGlow[i].color.setScalar(levels[i]);
      branches[i].uniforms.uIntensity.value = 0.5 + levels[i] * 1.7;
      branches[i].uniforms.uShare.value = 0.25 + levels[i] * 0.75;
    }
    spineFlows.forEach((material) => {
      material.uniforms.uIntensity.value = 1.8 + surge * 2.4;
    });
    underGlow.color.set(C.moonlight).multiplyScalar(0.7 + Math.sin(now * 0.9) * 0.12 + surge * 0.6);
    ghostGlow.color.setScalar(0.5 + Math.sin(now * 1.1) * 0.14 + surge * 1.4);
    if (apiRing) (apiRing.material as MeshBasicMaterial).color.set(C.moonlight).multiplyScalar(0.3 + levels[1] * 1.3);
    if (drumBands) (drumBands.material as MeshBasicMaterial).color.set(C.moonlight).multiplyScalar(0.25 + levels[3] * 1.5);

    // Jobs travel down the rail, light up as they are worked on, and go round again.
    const span = jobRail.to - jobRail.from;
    for (let job = 0; job < 5; job++) {
      const along = (now * 0.11 + job / 5) % 1;
      const working = Math.max(0, 1 - Math.abs(along - 0.56) * 9);
      jobMatrix.makeTranslation(jobRail.from + along * span, jobRail.y + 0.23, jobRail.z);
      jobs.setMatrixAt(job, jobMatrix);
      jobMatrix.makeTranslation(jobRail.from + along * span, jobRail.y + 0.695, jobRail.z);
      jobLamps.setMatrixAt(job, jobMatrix);
      jobLamps.setColorAt(job, jobColor.set(C.moonlight).multiplyScalar((0.5 + working * 2.4) * (0.35 + levels[2] * 0.9)));
    }
    jobs.instanceMatrix.needsUpdate = true;
    jobLamps.instanceMatrix.needsUpdate = true;
    if (jobLamps.instanceColor) jobLamps.instanceColor.needsUpdate = true;

    // The lamp and the camera settle on the chosen floor.
    const level = BASE + (FLOORS - 1 - focus) * STOREY;
    floorLamp.position.set(0.9, level + 1.25, 0.9);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(5.6 / half, 6.9 / (half * stage.aspect));
    const azimuth = 0.66 + pointer.x * 0.2 + Math.sin(now * 0.21) * 0.035;
    // Look down into the upper floors and level with the lower ones.
    const elevation = 0.13 + (1.5 - focus) * 0.04 - pointer.y * 0.07;
    const centre = BASE + height * 0.55;
    look.set(0.2, centre + (level + 0.7 - centre) * 0.2, 0.1);
    camera.position.set(
      look.x + Math.sin(azimuth) * Math.cos(elevation) * distance,
      look.y + Math.sin(elevation) * distance,
      look.z + Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    camera.lookAt(look);
  };

  stage.prepare();

  return {
    setActiveLayer(index) {
      active = Math.max(0, Math.min(FLOORS - 1, index));
      surge = 1;
    },
    resize: (width, heightPx) => stage.resize(width, heightPx),
    setPointer(x, y) {
      pointerTarget.set(x, y);
    },
    pulse() {
      surge = 1;
    },
    start: () => stage.start(),
    stop: () => stage.stop(),
    dispose: () => stage.dispose(),
  };
}
