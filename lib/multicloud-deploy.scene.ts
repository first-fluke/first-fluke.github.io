import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  PointLight,
  RingGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { CloudTargetId, DeployViewMode } from "@/lib/architecture.constants";
import type { WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

export interface MulticloudDeployScene extends WebGLStageController {
  setCloud(cloud: CloudTargetId): void;
  setMode(mode: DeployViewMode): void;
  setRolloutPulse(pulse: number): void;
}

interface CloudNodeRig {
  id: CloudTargetId;
  angle: number;
  mesh: Mesh;
  material: MeshStandardMaterial;
  ring: Mesh;
  ringMaterial: MeshBasicMaterial;
}

interface ElasticColumnRig {
  mesh: Mesh;
  material: MeshStandardMaterial;
  isWarmCore: boolean;
  threshold: number;
  maxHeight: number;
}

const CLOUD_ORDER: CloudTargetId[] = ["aws", "gcp", "azure", "oci", "minimal"];

const PALETTE = {
  deep: new Color("#0a2a20"),
  deepRaised: new Color("#0f3528"),
  deepLine: new Color("#1d4a3a"),
  forest: new Color("#0f4c3a"),
  sea: new Color("#2f9a72"),
  clover: new Color("#7ab94c"),
  moonlight: new Color("#b8e986"),
};

/**
 * 3D Diagram B: Multi-Cloud Zero-Downtime & Cost-Elastic Switcher.
 * A central Terraform IaC deck surrounded by 5 verified cloud target nodes
 * (AWS, GCP, Azure, OCI, VM/Freemium). Switches smoothly between:
 *  - Zero-Downtime Rollout (v1 -> health-checked v2 traffic arc shift)
 *  - Cost-Elastic Scaling (warm API core + scale-to-zero burst columns)
 */
export function createMulticloudDeployScene(
  canvas: HTMLCanvasElement,
  options: WebGLStageOptions,
): MulticloudDeployScene {
  const { compact, onFirstFrame } = options;

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !compact,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 60);

  scene.add(new AmbientLight("#29614e", 1.15));
  const key = new DirectionalLight("#eef4ec", 1.45);
  key.position.set(5, 8, 6);
  scene.add(key);

  const glowLight = new PointLight("#b8e986", 3.8, 20, 1.4);
  glowLight.position.set(0, 3.8, 2.2);
  scene.add(glowLight);

  const seaLight = new PointLight("#2f9a72", 2.6, 18, 1.5);
  seaLight.position.set(-4, -2.5, -3);
  scene.add(seaLight);

  const root = new Group();
  scene.add(root);

  // Base Terraform IaC orbital deck.
  const deckGeo = new CylinderGeometry(2.65, 2.85, 0.18, 48);
  const deckMat = new MeshStandardMaterial({
    color: PALETTE.deep,
    emissive: PALETTE.forest,
    emissiveIntensity: 0.24,
    roughness: 0.42,
    metalness: 0.45,
  });
  const deck = new Mesh(deckGeo, deckMat);
  deck.position.y = -1.05;
  root.add(deck);

  const deckEdges = new LineSegments(
    new EdgesGeometry(deckGeo),
    new LineBasicMaterial({ color: "#1d4a3a", transparent: true, opacity: 0.8 }),
  );
  deckEdges.position.y = -1.05;
  root.add(deckEdges);

  const iacRing = new Mesh(
    new TorusGeometry(3.25, 0.032, 12, 64),
    new MeshBasicMaterial({
      color: "#2f9a72",
      transparent: true,
      opacity: 0.55,
    }),
  );
  iacRing.rotation.x = Math.PI / 2;
  iacRing.position.y = -1.02;
  root.add(iacRing);

  // Orbital constellation of 5 cloud target nodes around the Terraform ring.
  const orbitGroup = new Group();
  orbitGroup.position.y = -0.96;
  root.add(orbitGroup);

  const cloudNodes: CloudNodeRig[] = CLOUD_ORDER.map((id, idx) => {
    const angle = (idx / CLOUD_ORDER.length) * Math.PI * 2;
    const radius = 3.25;
    const mat = new MeshStandardMaterial({
      color: PALETTE.deepRaised.clone(),
      emissive: PALETTE.forest.clone(),
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.55,
    });
    const mesh = new Mesh(new OctahedronGeometry(0.24, 0), mat);
    mesh.position.set(Math.sin(angle) * radius, 0.14, Math.cos(angle) * radius);
    orbitGroup.add(mesh);

    const ringMaterial = new MeshBasicMaterial({
      color: PALETTE.moonlight.clone(),
      transparent: true,
      opacity: 0.14,
      side: DoubleSide,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const ring = new Mesh(new RingGeometry(0.32, 0.38, 24), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(mesh.position.x, -0.02, mesh.position.z);
    orbitGroup.add(ring);

    return { id, angle, mesh, material: mat, ring, ringMaterial };
  });

  // === MODE 1: ZERO-DOWNTIME ROLLOUT GROUP ===
  const rolloutGroup = new Group();
  root.add(rolloutGroup);

  // Edge Router / Ingress Gateway above both revisions.
  const gatewayMat = new MeshStandardMaterial({
    color: "#1a6b50",
    emissive: "#b8e986",
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.5,
  });
  const gateway = new Mesh(new CylinderGeometry(0.38, 0.44, 0.24, 8), gatewayMat);
  gateway.position.set(0, 1.85, 0);
  rolloutGroup.add(gateway);

  // Revision v1 cluster (left) and Revision v2 cluster (right).
  const makeRevisionCluster = (x: number, colorHex: string, emissiveHex: string) => {
    const cluster = new Group();
    cluster.position.set(x, -0.42, 0);
    const base = new Mesh(
      new BoxGeometry(1.42, 0.14, 1.32),
      new MeshStandardMaterial({
        color: PALETTE.deepRaised,
        emissive: PALETTE.forest,
        emissiveIntensity: 0.25,
        roughness: 0.4,
        metalness: 0.45,
      }),
    );
    cluster.add(base);

    const podMat = new MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.5,
    });

    const pods: Mesh[] = [];
    const offsets: [number, number][] = [
      [-0.36, -0.26],
      [0.36, -0.26],
      [0, 0.3],
    ];
    for (const [px, pz] of offsets) {
      const pod = new Mesh(new BoxGeometry(0.38, 0.68, 0.38), podMat);
      pod.position.set(px, 0.42, pz);
      cluster.add(pod);
      pods.push(pod);
    }

    rolloutGroup.add(cluster);
    return { cluster, podMat, pods };
  };

  const revA = makeRevisionCluster(-1.22, "#19634b", "#2f9a72");
  const revB = makeRevisionCluster(1.22, "#2f8554", "#b8e986");

  // Health-check scanning ring sweeping Revision v2 before traffic shifts.
  const healthRingMat = new MeshBasicMaterial({
    color: PALETTE.moonlight,
    transparent: true,
    opacity: 0.85,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const healthRing = new Mesh(new TorusGeometry(0.84, 0.028, 10, 40), healthRingMat);
  healthRing.rotation.x = Math.PI / 2;
  healthRing.position.set(1.22, 0, 0);
  rolloutGroup.add(healthRing);

  // Traffic arcs from Gateway -> v1 and Gateway -> v2, plus rollback standby link.
  const curveA = new CatmullRomCurve3([
    new Vector3(0, 1.75, 0),
    new Vector3(-0.78, 1.12, 0.22),
    new Vector3(-1.22, 0.34, 0),
  ]);
  const curveB = new CatmullRomCurve3([
    new Vector3(0, 1.75, 0),
    new Vector3(0.78, 1.12, 0.22),
    new Vector3(1.22, 0.34, 0),
  ]);
  const rollbackCurve = new CatmullRomCurve3([
    new Vector3(1.1, -0.25, -0.42),
    new Vector3(0, -0.05, -0.82),
    new Vector3(-1.1, -0.25, -0.42),
  ]);

  const arcAMat = new LineBasicMaterial({ color: "#2f9a72", transparent: true, opacity: 0.5 });
  const arcBMat = new LineBasicMaterial({ color: "#b8e986", transparent: true, opacity: 0.7 });
  const rollbackMat = new LineBasicMaterial({ color: "#7ab94c", transparent: true, opacity: 0.35 });

  rolloutGroup.add(new Line(new BufferGeometry().setFromPoints(curveA.getPoints(36)), arcAMat));
  rolloutGroup.add(new Line(new BufferGeometry().setFromPoints(curveB.getPoints(36)), arcBMat));
  rolloutGroup.add(new Line(new BufferGeometry().setFromPoints(rollbackCurve.getPoints(28)), rollbackMat));

  const packetCount = compact ? 14 : 22;
  const trafficGeo = new SphereGeometry(0.062, 10, 10);
  const trafficMat = new MeshBasicMaterial({
    color: PALETTE.moonlight,
    blending: AdditiveBlending,
    transparent: true,
    opacity: 0.95,
  });
  const trafficOrbs: Mesh[] = [];
  for (let i = 0; i < packetCount; i++) {
    const orb = new Mesh(trafficGeo, trafficMat);
    rolloutGroup.add(orb);
    trafficOrbs.push(orb);
  }

  // === MODE 2: COST-ELASTIC SCALING GROUP ===
  const elasticGroup = new Group();
  elasticGroup.visible = false;
  root.add(elasticGroup);

  const columns: ElasticColumnRig[] = [];
  const colGeo = new BoxGeometry(0.44, 1, 0.44);
  for (let gx = 0; gx < 4; gx++) {
    for (let gz = 0; gz < 3; gz++) {
      const idx = gx * 3 + gz;
      const isWarmCore = gx === 1 && gz === 1;
      const mat = new MeshStandardMaterial({
        color: isWarmCore ? "#227556" : "#124232",
        emissive: isWarmCore ? "#b8e986" : "#7ab94c",
        emissiveIntensity: isWarmCore ? 0.72 : 0.25,
        roughness: 0.3,
        metalness: 0.5,
      });
      const mesh = new Mesh(colGeo, mat);
      const x = (gx - 1.5) * 0.78;
      const z = (gz - 1) * 0.78;
      mesh.position.set(x, -0.88, z);
      elasticGroup.add(mesh);

      const distFromCore = Math.hypot(gx - 1.5, gz - 1);
      columns.push({
        mesh,
        material: mat,
        isWarmCore,
        threshold: Math.min(0.72, distFromCore * 0.3 + (idx % 3) * 0.06),
        maxHeight: isWarmCore ? 1.55 : 0.85 + ((idx * 37) % 10) * 0.1,
      });
    }
  }

  // Cost-envelope ring floating around the active compute footprint.
  const envelopeRing = new Mesh(
    new TorusGeometry(1.95, 0.028, 10, 48),
    new MeshBasicMaterial({
      color: "#b8e986",
      transparent: true,
      opacity: 0.52,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  envelopeRing.rotation.x = Math.PI / 2;
  elasticGroup.add(envelopeRing);

  let selectedCloud: CloudTargetId = "gcp";
  let mode: DeployViewMode = "rollout";
  let orbitAngle = -CLOUD_ORDER.indexOf(selectedCloud) * ((Math.PI * 2) / CLOUD_ORDER.length);
  let rolloutSeed = 0;
  let lastRolloutPulse = 0;
  let scrollTarget = 0.5;
  let scroll = 0.5;
  const pointerTarget = new Vector2(0, 0);
  const pointer = new Vector2(0, 0);
  let aspect = 1.2;
  let pulseAt = -10;
  let running = false;
  let firstFrame = true;
  const startTime = performance.now();

  const elapsed = () => (performance.now() - startTime) / 1000;

  const render = () => {
    const t = firstFrame ? 0 : elapsed();
    scroll += (scrollTarget - scroll) * 0.08;
    pointer.lerp(pointerTarget, 0.07);

    const pulseAge = t - pulseAt;
    const kick = pulseAge < 1.4 ? Math.sin(pulseAge * 8) * Math.exp(-pulseAge * 3) : 0;

    // Rotate the 5-cloud orbital ring so the selected cloud glides front-and-center.
    const selectedIdx = CLOUD_ORDER.indexOf(selectedCloud);
    const targetOrbit = -selectedIdx * ((Math.PI * 2) / CLOUD_ORDER.length);
    const delta = Math.atan2(Math.sin(targetOrbit - orbitAngle), Math.cos(targetOrbit - orbitAngle));
    orbitAngle += delta * 0.09;
    orbitGroup.rotation.y = orbitAngle;

    for (const node of cloudNodes) {
      const active = node.id === selectedCloud;
      const targetScale = active ? 1.45 : 0.85;
      node.mesh.scale.setScalar(node.mesh.scale.x + (targetScale - node.mesh.scale.x) * 0.12);
      node.mesh.rotation.y = t * (active ? 1.2 : 0.45);
      node.material.emissive.lerp(active ? PALETTE.moonlight : PALETTE.forest, 0.12);
      node.material.emissiveIntensity += ((active ? 0.92 : 0.25) - node.material.emissiveIntensity) * 0.12;
      node.ringMaterial.opacity += ((active ? 0.6 : 0.08) - node.ringMaterial.opacity) * 0.12;
    }

    root.rotation.y = pointer.x * 0.36 + Math.sin(t * 0.28) * 0.16 + kick * 0.12;
    root.rotation.x = 0.06 + pointer.y * 0.12 + (scroll - 0.5) * 0.08;

    rolloutGroup.visible = mode === "rollout";
    elasticGroup.visible = mode === "elastic";

    if (mode === "rollout") {
      // Smooth 7-second blue/green rollout cycle:
      // 0..0.32 health probe on v2, 0.32..0.72 traffic migrates v1->v2, 0.72..1 steady v2.
      const cycle = ((t - rolloutSeed) * 0.145) % 1;
      const normalizedCycle = cycle < 0 ? cycle + 1 : cycle;
      const shift = Math.min(1, Math.max(0, (normalizedCycle - 0.28) / 0.42));
      const easedShift = shift * shift * (3 - 2 * shift);

      // Health scan sweeps up Revision v2 during probe phase.
      const probeY = -0.35 + Math.sin(t * 3.2) * 0.52;
      healthRing.position.y = probeY;
      healthRingMat.opacity = normalizedCycle < 0.45 ? 0.82 : 0.28;
      healthRing.scale.setScalar(1 + Math.sin(t * 4) * 0.04);

      revA.podMat.emissiveIntensity = 0.25 + (1 - easedShift) * 0.55;
      revB.podMat.emissiveIntensity = 0.35 + easedShift * 0.65;
      arcAMat.opacity = 0.18 + (1 - easedShift) * 0.58;
      arcBMat.opacity = 0.22 + easedShift * 0.68;

      gateway.rotation.y = t * 0.6;

      for (let i = 0; i < trafficOrbs.length; i++) {
        const orb = trafficOrbs[i];
        const u = (t * 0.42 + i / trafficOrbs.length) % 1;
        // Fraction of orbs routed to Revision v2 smoothly rises from 0% -> 100%.
        const ratio = (i + 0.5) / trafficOrbs.length;
        const targetCurve = ratio <= easedShift ? curveB : curveA;
        targetCurve.getPointAt(u, orb.position);
      }
    } else {
      // Cost-elastic breathing wave: stays low (minimal idle cost), rises cleanly under burst load, scales back to 0.
      const wave = 0.5 - 0.5 * Math.cos(t * 0.82);
      const demand = Math.pow(wave, 1.55);

      let maxActiveHeight = 0.4;
      for (const col of columns) {
        const activeLoad = col.isWarmCore
          ? 0.42 + demand * 0.58
          : Math.max(0.06, Math.min(1, (demand - col.threshold * 0.55) / (1 - col.threshold * 0.55)));
        const h = col.maxHeight * activeLoad;
        col.mesh.scale.y += (h - col.mesh.scale.y) * 0.12;
        col.mesh.position.y = -0.95 + col.mesh.scale.y * 0.5;
        col.material.emissiveIntensity += ((col.isWarmCore ? 0.78 : 0.14 + activeLoad * 0.72) - col.material.emissiveIntensity) * 0.12;
        if (col.mesh.scale.y > maxActiveHeight) maxActiveHeight = col.mesh.scale.y;
      }

      envelopeRing.position.y = -0.95 + maxActiveHeight * 0.85;
      envelopeRing.scale.setScalar(0.86 + demand * 0.22);
    }

    const halfV = Math.tan(((camera.fov * Math.PI) / 180) * 0.5);
    const minHalf = halfV * Math.min(1, aspect);
    const dist = Math.max(10.8, 4.05 / minHalf);
    camera.position.set(pointer.x * 0.5, dist * 0.3 - pointer.y * 0.28, dist);
    camera.lookAt(0, -0.1, 0);

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  };

  return {
    setCloud(cloud: CloudTargetId) {
      selectedCloud = cloud;
      pulseAt = elapsed();
      if (!running) render();
    },
    setMode(nextMode: DeployViewMode) {
      mode = nextMode;
      pulseAt = elapsed();
      if (!running) render();
    },
    setRolloutPulse(pulse: number) {
      if (pulse === lastRolloutPulse) return;
      lastRolloutPulse = pulse;
      rolloutSeed = elapsed();
      pulseAt = elapsed();
      if (!running) render();
    },
    resize(nextWidth: number, nextHeight: number) {
      const width = Math.max(1, nextWidth);
      const height = Math.max(1, nextHeight);
      aspect = width / height;
      camera.aspect = aspect;
      camera.fov = aspect < 0.9 ? 41 : 35;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (!running) render();
    },
    setPointer(x: number, y: number) {
      pointerTarget.set(x, y);
    },
    pulse() {
      pulseAt = elapsed();
    },
    setScroll(progress: number) {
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
        if (
          object instanceof Mesh ||
          object instanceof Line ||
          object instanceof LineSegments
        ) {
          object.geometry.dispose();
          const mat = object.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
