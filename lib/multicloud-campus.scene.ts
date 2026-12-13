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
  Quaternion,
  Vector2,
  Vector3,
  type BufferGeometry,
} from "three";
import type { CloudTargetId, DeployViewMode } from "@/lib/architecture.constants";
import {
  GeometryBatch,
  at,
  block,
  lathe,
  louvers,
  merge,
  ring,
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
  type FlowMaterial,
  type MaquetteMaterials,
} from "@/lib/maquette.materials";
import { createMaquetteStage } from "@/lib/maquette.stage";
import type { StageCanvas, WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

/**
 * One deployment as a small data campus: an edge gateway in front, two wings
 * of server halls behind it, and a bridge of light from the gateway to each.
 *
 * Zero-downtime rollout: the new wing starts up, passes its health check, and
 * takes the traffic over packet by packet before the old wing stands down.
 * Minimal-cost scaling: halls sink into the deck while traffic is low, leaving
 * one standing, and rise again as traffic returns.
 */

export interface MulticloudCampusScene extends WebGLStageController {
  setCloud(cloud: CloudTargetId): void;
  setMode(mode: DeployViewMode): void;
  /** Send the traffic straight back to the version that was serving. */
  rollback(): void;
  /** A burst of traffic: every hall the target allows comes up at once. */
  surge(): void;
}

const HALLS = 5;
const DECK = 1;
const HALL_HEIGHT = 2.5;
const FOG = 0.019;

/** How each target changes the campus: halls a wing (1, 3 or 5), bridge height, and the tint of its lights. */
const TARGETS: Record<CloudTargetId, { halls: number; lift: number; tint: string }> = {
  aws: { halls: 5, lift: 1, tint: C.moonlight },
  gcp: { halls: 3, lift: 1.12, tint: "#9fe7c4" },
  azure: { halls: 5, lift: 0.88, tint: "#a9e0a0" },
  private: { halls: 1, lift: 0.72, tint: C.warm },
};

/** Order in which halls come up as traffic grows: from the middle of each wing outward. */
const GROWTH = [2, 7, 1, 8, 3, 6, 0, 9, 4, 5];

type Key = keyof MaquetteMaterials | "ground" | "deck";

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function createMulticloudCampusScene(
  canvas: StageCanvas,
  options: WebGLStageOptions,
): MulticloudCampusScene {
  const stage = createMaquetteStage(canvas, {
    ...options,
    fov: 26,
    near: 0.5,
    far: 240,
    fog: FOG,
    exposure: 1.1,
    environment: 0.5,
    bloom: { strength: 0.36, radius: 0.62, threshold: 1.05 },
    shadows: "live",
  });
  const { scene, camera, compact } = stage;
  const materials = createMaquetteMaterials();
  const time = { value: 0 };
  const root = new Group();
  scene.add(root);
  const batch = new GeometryBatch<Key>();
  const ground = new MeshStandardMaterial({ color: "#0a1612", roughness: 0.92 });
  const deck = new MeshStandardMaterial({ color: "#1a2924", roughness: 0.46, metalness: 0.3 });

  // ── Deck: one slab for the whole campus, hovering on a line of light ─────
  batch.add("ground", slab(160, 160, 0.3, 40, 0), 0, -0.3, 0);
  batch.add("stoneDark", slab(13.6, 8.4, 0.16, 0.8, 0.04), 0, 0.34, -0.1);
  batch.add("stone", slab(15.2, 9.8, 0.5, 0.9, 0.09), 0, DECK - 0.5, -0.1);
  batch.add("deck", slab(14.5, 9.1, 0.05, 0.6, 0.015), 0, DECK - 0.02, -0.1);
  const underGlow = createGlowMaterial(C.moonlight, 0.8);
  root.add(new Mesh(
    at(slabWithOpening(14.6, 9.2, 0.03, { x: 0, z: 0, width: 14.2, depth: 8.8, radius: 0.8 }, 0.86, 0), 0, DECK - 0.535, -0.1),
    underGlow,
  ));
  const pool = new Mesh(new CircleGeometry(20, 48), createGroundGlowMaterial(C.sea, 0.17));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.01, -0.3);
  pool.renderOrder = 1;
  root.add(pool);
  const shadow = new Mesh(new CircleGeometry(10.2, 40), createContactShadowMaterial(0.85));
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1, 0.72, 1);
  shadow.position.set(0, 0.02, -0.3);
  shadow.renderOrder = 2;
  root.add(shadow);

  // ── Edge gateway: the one door every request comes in by ─────────────────
  // A ring standing on a low plinth; traffic arrives from the front and passes through it.
  const gateway = new Vector3(0, DECK, 3);
  batch.add("stoneDark", slab(3.4, 1.7, 0.28, 0.5, 0.05), gateway.x, DECK, gateway.z);
  batch.add("metal", slab(2.2, 0.9, 0.16, 0.3, 0.04), gateway.x, DECK + 0.28, gateway.z);
  const upright = (geometry: BufferGeometry) => {
    geometry.rotateX(Math.PI / 2);
    return at(geometry, gateway.x, DECK + 1.62, gateway.z);
  };
  batch.add("metal", upright(ring(0.98, 1.24, 0.42, 56).translate(0, -0.21, 0)));
  batch.add("steel", upright(ring(0.94, 0.985, 0.5, 56).translate(0, -0.25, 0)));
  const gatewayGlow = createGlowMaterial(C.moonlight, 1.6);
  root.add(new Mesh(
    merge([upright(ring(0.9, 0.935, 0.06, 56).translate(0, 0.19, 0)), upright(ring(0.9, 0.935, 0.06, 56).translate(0, -0.25, 0))]),
    gatewayGlow,
  ));
  const inbound = createFlowMaterial(time, { color: C.moonlight, intensity: 1.9, packets: 9, speed: 0.22, rail: 0.1, tail: 4, fog: FOG });
  const inboundMesh = new Mesh(
    tube([new Vector3(0, DECK + 1.2, 22), new Vector3(0, DECK + 1.5, 11), new Vector3(0, DECK + 1.62, 5), new Vector3(0, DECK + 1.62, gateway.z)], 0.045, 80, 6),
    inbound,
  );
  inboundMesh.renderOrder = 3;
  root.add(inboundMesh);

  // ── Two wings of server halls ────────────────────────────────────────────
  const wingCentres = [new Vector3(-3.75, DECK, -1.4), new Vector3(3.75, DECK, -1.4)];
  const wingTurn = [0.24, -0.24];
  wingCentres.forEach((centre, wing) => {
    batch.add("stoneDark", slab(6.3, 3.5, 0.26, 0.4, 0.05), centre.x, DECK, centre.z, wingTurn[wing]);
    batch.add("metal", slab(5.9, 3.1, 0.05, 0.3, 0.015), centre.x, DECK + 0.26, centre.z, wingTurn[wing]);
  });
  // One hall: a tall anodised chassis, finned down both flanks, with a glass slot in its face.
  const hallMetal = new MeshStandardMaterial({ color: "#2b4038", roughness: 0.36, metalness: 0.88 });
  const chassis = merge([
    block(0.82, HALL_HEIGHT, 2.4, 0.09),
    at(louvers(2.1, HALL_HEIGHT - 0.46, 24, 0.09, 0.55, true), 0.42, HALL_HEIGHT / 2 + 0.04, 0, Math.PI / 2),
    at(louvers(2.1, HALL_HEIGHT - 0.46, 24, 0.09, 0.55, true), -0.42, HALL_HEIGHT / 2 + 0.04, 0, -Math.PI / 2),
    at(block(0.9, 0.06, 2.48, 0.02), 0, HALL_HEIGHT, 0),
    at(block(0.34, HALL_HEIGHT - 0.5, 0.05, 0.02), 0, 0.25, 1.2),
  ]);
  const halls = new InstancedMesh(chassis, hallMetal, HALLS * 2);
  halls.castShadow = true;
  halls.receiveShadow = true;
  // Its light bar: a thin line up the slot and along the ridge.
  const bar = merge([
    at(block(0.05, HALL_HEIGHT - 0.74, 0.02, 0), 0, 0.37, 1.232),
    at(block(0.045, 0.02, 2, 0), 0, HALL_HEIGHT + 0.062, 0),
  ]);
  const bars = new InstancedMesh(bar, new MeshBasicMaterial(), HALLS * 2);
  root.add(halls, bars);
  const hallBase: Vector3[] = [];
  const hallTurn: number[] = [];
  for (let wing = 0; wing < 2; wing++) {
    const cos = Math.cos(wingTurn[wing]);
    const sin = Math.sin(wingTurn[wing]);
    for (let i = 0; i < HALLS; i++) {
      const offset = (i - (HALLS - 1) / 2) * 1.12;
      hallBase.push(new Vector3(wingCentres[wing].x + offset * cos, DECK + 0.3, wingCentres[wing].z - offset * sin));
      hallTurn.push(wingTurn[wing]);
    }
  }

  // ── Bridges of light from the gateway to each wing ───────────────────────
  const bridgeFlows: FlowMaterial[] = [];
  const wingLamps: PointLight[] = [];
  const bridgeMeshes: Mesh[] = [];
  const bridgePoints = (wing: number, lift: number) => {
    const end = wingCentres[wing].clone().add(new Vector3(0, HALL_HEIGHT + 0.72, 1.35));
    const start = new Vector3(gateway.x, DECK + 1.62, gateway.z - 0.2);
    const out = start.clone().lerp(end, 0.18);
    out.y = DECK + 1.9 + lift * 0.9;
    const mid = start.clone().lerp(end, 0.56);
    mid.y = DECK + 2.4 + lift * 2.1;
    mid.z += 0.5;
    return [start, out, mid, end];
  };
  for (let wing = 0; wing < 2; wing++) {
    const material = createFlowMaterial(time, {
      color: C.moonlight,
      intensity: 2,
      packets: 8,
      speed: 0.28,
      rail: 0.16,
      tail: 3.4,
      fog: FOG,
    });
    const mesh = new Mesh(tube(bridgePoints(wing, 1), 0.055, 72, 6), material);
    mesh.renderOrder = 3;
    root.add(mesh);
    bridgeFlows.push(material);
    bridgeMeshes.push(mesh);
    const landing = wingCentres[wing].clone().add(new Vector3(0, 0, 1.35));
    batch.add("steel", lathe([[0.06, 0], [0.035, HALL_HEIGHT + 0.44], [0.14, HALL_HEIGHT + 0.56], [0.14, HALL_HEIGHT + 0.62]], 12), landing.x, DECK + 0.26, landing.z);
    wingLamps.push(new PointLight(C.moonlight, 0, 9, 2));
    wingLamps[wing].position.set(wingCentres[wing].x * 0.9, DECK + 2.2, wingCentres[wing].z + 2.2);
    scene.add(wingLamps[wing]);
  }
  // Health check: a frame of light that rises round a wing before it may serve.
  const checkGlow = createGlowMaterial(C.moonlight, 0);
  const check = new Mesh(slabWithOpening(6.5, 3.7, 0.035, { x: 0, z: 0, width: 6.38, depth: 3.58, radius: 0.36 }, 0.42, 0), checkGlow);
  root.add(check);

  const built = batch.build({ ...materials, ground, deck }, ["glass", "glassEmerald", "glassFrost"]);
  root.add(built);

  scene.add(new HemisphereLight("#2c5b49", "#030807", 0.5));
  const key = new DirectionalLight("#dcefe6", 2.6);
  key.position.set(-9, 22, 18);
  key.target.position.set(0, 2, -1);
  key.castShadow = true;
  key.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
  key.shadow.camera.left = -13;
  key.shadow.camera.right = 13;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -10;
  key.shadow.camera.near = 6;
  key.shadow.camera.far = 70;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.06;
  key.shadow.radius = 3;
  scene.add(key, key.target);
  const rim = new DirectionalLight(C.moonlight, 1.5);
  rim.position.set(18, 10, -16);
  scene.add(rim);
  const gatewayLamp = new PointLight(C.moonlight, 10, 10, 2);
  gatewayLamp.position.set(gateway.x, DECK + 1.3, gateway.z + 1.4);
  scene.add(gatewayLamp);

  // ── State ─────────────────────────────────────────────────────────────────
  let cloud: CloudTargetId = "gcp";
  let mode: DeployViewMode = "rollout";
  /** The wing serving traffic at the start of the current rollout. */
  let live = 0;
  let cycleStart = 0;
  let rollbackAt = -100;
  let surgeAt = -100;
  let clock = 0;
  const raise = new Array<number>(HALLS * 2).fill(1);
  const glow = new Array<number>(HALLS * 2).fill(0);
  const share = [1, 0];
  const tint = new Color(TARGETS[cloud].tint);
  const tintTarget = new Color(TARGETS[cloud].tint);
  const alert = new Color(C.alert);
  let lift = TARGETS[cloud].lift;
  let builtLift = 1;
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const position = new Vector3();
  const unit = new Vector3(1, 1, 1);
  const barColor = new Color();
  const look = new Vector3(0, DECK + 1.35, 0.2);

  /** Is this hall part of the campus on the chosen target? The middle ones stay, the outer ones go. */
  const present = (hall: number) => Math.abs((hall % HALLS) - (HALLS - 1) / 2) < TARGETS[cloud].halls / 2;

  stage.onUpdate = (delta, now) => {
    time.value = now;
    clock = now;
    const ease = delta === 0 ? 1 : 1 - Math.exp(-delta * 4.5);
    pointer.lerp(pointerTarget, 1 - Math.exp(-delta * 4));
    tint.lerp(tintTarget, ease);
    lift += (TARGETS[cloud].lift - lift) * ease;

    const raiseTarget = new Array<number>(HALLS * 2).fill(0);
    const glowTarget = new Array<number>(HALLS * 2).fill(0);
    const shareTarget = [0, 0];
    let checking = 0;
    let checkWing = 1 - live;
    let rolledBack = 0;

    if (mode === "rollout") {
      const next = 1 - live;
      let t = now - cycleStart;
      if (t > 11.5) {
        // The new version is now the one serving; the next rollout goes the other way.
        live = next;
        cycleStart = now;
        t = 0;
      }
      const sinceRollback = now - rollbackAt;
      const boot = smooth(1.2, 4, t);
      const handover = smooth(4.4, 7.6, t);
      const standDown = smooth(7.8, 9.6, t);
      checking = smooth(1.4, 2, t) * (1 - smooth(3.8, 4.4, t));
      for (let hall = 0; hall < HALLS * 2; hall++) {
        if (!present(hall)) continue;
        raiseTarget[hall] = 1;
        const wing = Math.floor(hall / HALLS);
        const order = (hall % HALLS) / HALLS;
        glowTarget[hall] = wing === live
          ? 1 - standDown * 0.86
          : smooth(order * 0.6, order * 0.6 + 0.4, boot) * (0.55 + handover * 0.45);
      }
      shareTarget[live] = 1 - handover;
      shareTarget[1 - live] = handover;
      if (sinceRollback < 2.6) {
        // Rolled back: everything returns to the version that was serving.
        rolledBack = 1 - smooth(0.2, 2.4, sinceRollback);
        shareTarget[live] = 1;
        shareTarget[1 - live] = 0;
        for (let hall = 0; hall < HALLS * 2; hall++) {
          if (!present(hall)) continue;
          glowTarget[hall] = Math.floor(hall / HALLS) === live ? 1 : 0.3 * rolledBack;
        }
        checking = 0;
        cycleStart = now - 0.4;
      }
      checkWing = 1 - live;
    } else {
      // Demand breathes; a surge fills the campus at once.
      const wave = 0.5 - 0.5 * Math.cos(now * 0.62);
      const burst = 1 - smooth(1.6, 4.4, now - surgeAt);
      const demand = Math.max(Math.pow(wave, 1.6), burst);
      const capacity = TARGETS[cloud].halls * 2;
      const needed = 1 + Math.round(demand * (capacity - 1));
      let counted = 0;
      for (const hall of GROWTH) {
        if (!present(hall)) continue;
        if (counted < needed) {
          raiseTarget[hall] = 1;
          glowTarget[hall] = counted === 0 ? 0.75 + 0.25 * Math.sin(now * 1.6) : 1;
        }
        counted += 1;
      }
      const flowing = 0.14 + demand * 0.86;
      shareTarget[0] = needed > 1 ? flowing : 0;
      shareTarget[1] = flowing;
    }

    const snap = rolledBack > 0 ? 1 - Math.exp(-delta * 16) : ease;
    for (let wing = 0; wing < 2; wing++) {
      share[wing] += (shareTarget[wing] - share[wing]) * (delta === 0 ? 1 : snap);
      bridgeFlows[wing].uniforms.uShare.value = share[wing];
      bridgeFlows[wing].uniforms.uIntensity.value = 1 + share[wing] * 1.5;
      bridgeFlows[wing].uniforms.uColor.value.copy(tint);
    }
    if (Math.abs(lift - builtLift) > 0.012) {
      // The bridges re-arch to the target's own height.
      builtLift = lift;
      bridgeMeshes.forEach((mesh, wing) => {
        mesh.geometry.dispose();
        mesh.geometry = tube(bridgePoints(wing, lift), 0.055, 72, 6);
      });
    }

    for (let hall = 0; hall < HALLS * 2; hall++) {
      raise[hall] += (raiseTarget[hall] - raise[hall]) * ease;
      glow[hall] += (glowTarget[hall] * raise[hall] - glow[hall]) * (delta === 0 ? 1 : 1 - Math.exp(-delta * 6));
      // A hall folds down into the deck until only its cap shows.
      position.copy(hallBase[hall]);
      position.y += (raise[hall] - 1) * (HALL_HEIGHT - 0.06);
      turn.setFromAxisAngle(up, hallTurn[hall]);
      matrix.compose(position, turn, unit);
      halls.setMatrixAt(hall, matrix);
      bars.setMatrixAt(hall, matrix);
      const wing = Math.floor(hall / HALLS);
      barColor.copy(tint);
      if (rolledBack > 0 && wing !== live) barColor.lerp(alert, rolledBack);
      bars.setColorAt(hall, barColor.multiplyScalar(0.06 + glow[hall] * 2.1));
    }
    for (let wing = 0; wing < 2; wing++) {
      let lit = 0;
      for (let i = 0; i < HALLS; i++) lit += glow[wing * HALLS + i];
      wingLamps[wing].intensity = 1 + lit * 2;
      wingLamps[wing].color.copy(tint);
    }
    inbound.uniforms.uColor.value.copy(tint);
    halls.instanceMatrix.needsUpdate = true;
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;

    // Health check frame sweeps up the wing that is about to serve.
    const sweep = (now * 0.55) % 1;
    check.position.set(wingCentres[checkWing].x, DECK + 0.4 + sweep * (HALL_HEIGHT + 0.2), wingCentres[checkWing].z);
    check.rotation.y = wingTurn[checkWing];
    check.visible = checking > 0.02;
    checkGlow.color.copy(tint).multiplyScalar(checking * (1 - sweep) * 2.2);

    gatewayGlow.color.copy(tint).multiplyScalar(1.3 + Math.sin(now * 2.2) * 0.25);
    underGlow.color.copy(tint).multiplyScalar(0.7 + Math.sin(now * 0.9) * 0.12);
    gatewayLamp.color.copy(tint);

    const half = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(4.1 / half, 7.5 / (half * stage.aspect));
    const azimuth = 0.3 + pointer.x * 0.22 + Math.sin(now * 0.19) * 0.04;
    const elevation = 0.27 - pointer.y * 0.06;
    camera.position.set(
      look.x + Math.sin(azimuth) * Math.cos(elevation) * distance,
      look.y + Math.sin(elevation) * distance,
      look.z + Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    camera.lookAt(look);
  };

  stage.prepare();

  return {
    setCloud(next) {
      cloud = next;
      tintTarget.set(TARGETS[next].tint);
    },
    setMode(next) {
      if (mode === next) return;
      mode = next;
      cycleStart = clock;
      rollbackAt = -100;
      surgeAt = -100;
    },
    rollback() {
      rollbackAt = clock;
    },
    surge() {
      surgeAt = clock;
    },
    resize: (width, height) => stage.resize(width, height),
    setPointer(x, y) {
      pointerTarget.set(x, y);
    },
    pulse() {
      if (mode === "elastic") surgeAt = clock;
    },
    start: () => stage.start(),
    stop: () => stage.stop(),
    dispose: () => stage.dispose(),
  };
}
