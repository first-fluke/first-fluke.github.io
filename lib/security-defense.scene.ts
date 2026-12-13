import {
  AdditiveBlending,
  AmbientLight,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  RingGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  WebGLRenderer,
} from "three";
import type { WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

export interface SecurityDefenseScene extends WebGLStageController {
  setActivePillar(index: number): void;
}

interface DefenseRingRig {
  group: Group;
  material: MeshStandardMaterial;
  glowMaterial: MeshBasicMaterial;
  baseRadius: number;
  tiltX: number;
  tiltZ: number;
  speed: number;
}

interface ThreatProbeRig {
  mesh: Mesh;
  angle: number;
  elevation: number;
  speed: number;
  phase: number;
}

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
 * 3D Diagram C: Six-Layer Concentric Defense-in-Depth Shield.
 * Represents HTTPS, WAF, Firewall, Access Control, Authorization, and
 * Observability as 6 concentric 3D rings shielding a luminous data core.
 */
export function createSecurityDefenseScene(
  canvas: HTMLCanvasElement,
  options: WebGLStageOptions,
): SecurityDefenseScene {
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

  scene.add(new AmbientLight("#2b6652", 1.2));
  const key = new DirectionalLight("#eef4ec", 1.4);
  key.position.set(5, 7, 6);
  scene.add(key);

  const coreLight = new PointLight("#b8e986", 4.5, 16, 1.4);
  coreLight.position.set(0, 0.4, 0.4);
  scene.add(coreLight);

  const root = new Group();
  scene.add(root);

  // Protected Data & Secrets Core.
  const coreMat = new MeshStandardMaterial({
    color: "#7ab94c",
    emissive: "#b8e986",
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.5,
  });
  const core = new Mesh(new IcosahedronGeometry(0.56, 1), coreMat);
  root.add(core);

  const coreShell = new Mesh(
    new IcosahedronGeometry(0.72, 1),
    new MeshBasicMaterial({
      color: "#b8e986",
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    }),
  );
  root.add(coreShell);

  // 6 concentric architectural defense rings:
  // 0: HTTPS, 1: WAF, 2: Firewall, 3: Access, 4: Authorization, 5: Observability scanner.
  const ringConfigs = [
    { radius: 2.75, tube: 0.048, segs: 64, tiltX: 0.35, tiltZ: 0.12, speed: 0.24 },
    { radius: 2.38, tube: 0.056, segs: 12, tiltX: -0.22, tiltZ: 0.26, speed: -0.28 },
    { radius: 2.0, tube: 0.064, segs: 8, tiltX: 0.44, tiltZ: -0.18, speed: 0.2 },
    { radius: 1.62, tube: 0.052, segs: 24, tiltX: -0.36, tiltZ: -0.22, speed: -0.35 },
    { radius: 1.24, tube: 0.054, segs: 6, tiltX: 0.28, tiltZ: 0.32, speed: 0.3 },
    { radius: 3.12, tube: 0.036, segs: 72, tiltX: 0.85, tiltZ: -0.34, speed: 0.52 },
  ];

  const rings: DefenseRingRig[] = ringConfigs.map((cfg, idx) => {
    const group = new Group();
    group.rotation.set(cfg.tiltX, 0, cfg.tiltZ);
    root.add(group);

    const material = new MeshStandardMaterial({
      color: PALETTE.deepRaised.clone(),
      emissive: PALETTE.forest.clone(),
      emissiveIntensity: 0.32,
      roughness: 0.3,
      metalness: 0.55,
    });
    const torus = new Mesh(new TorusGeometry(cfg.radius, cfg.tube, 12, cfg.segs), material);
    torus.rotation.x = Math.PI / 2;
    group.add(torus);

    const glowMaterial = new MeshBasicMaterial({
      color: PALETTE.moonlight.clone(),
      transparent: true,
      opacity: 0.08,
      side: DoubleSide,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const halo = new Mesh(new RingGeometry(cfg.radius - 0.08, cfg.radius + 0.08, 48), glowMaterial);
    halo.rotation.x = -Math.PI / 2;
    group.add(halo);

    // Add orbital sentinel nodes along each defense ring.
    const nodeCount = idx === 5 ? 3 : 4;
    const nodeGeo = new SphereGeometry(idx === 5 ? 0.095 : 0.065, 10, 10);
    for (let n = 0; n < nodeCount; n++) {
      const a = (n / nodeCount) * Math.PI * 2;
      const sentinel = new Mesh(nodeGeo, material);
      sentinel.position.set(Math.cos(a) * cfg.radius, 0, Math.sin(a) * cfg.radius);
      group.add(sentinel);
    }

    return {
      group,
      material,
      glowMaterial,
      baseRadius: cfg.radius,
      tiltX: cfg.tiltX,
      tiltZ: cfg.tiltZ,
      speed: cfg.speed,
    };
  });

  // External probes deflecting cleanly off the outer WAF/HTTPS barrier.
  const probeGeo = new SphereGeometry(0.052, 8, 8);
  const probeMat = new MeshBasicMaterial({
    color: "#9fb8ab",
    transparent: true,
    opacity: 0.72,
  });
  const probes: ThreatProbeRig[] = [];
  const probeCount = compact ? 7 : 12;
  for (let i = 0; i < probeCount; i++) {
    const mesh = new Mesh(probeGeo, probeMat);
    root.add(mesh);
    probes.push({
      mesh,
      angle: (i / probeCount) * Math.PI * 2,
      elevation: ((i % 5) - 2) * 0.28,
      speed: 0.36 + (i % 4) * 0.08,
      phase: i * 0.27,
    });
  }

  let activePillar = 0;
  let scrollTarget = 0.5;
  let scroll = 0.5;
  const pointerTarget = new Vector2(0, 0);
  const pointer = new Vector2(0, 0);
  let aspect = 1.1;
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
    const kick = pulseAge < 1.5 ? Math.sin(pulseAge * 7) * Math.exp(-pulseAge * 2.8) : 0;

    root.rotation.y = pointer.x * 0.45 + Math.sin(t * 0.3) * 0.2 + kick * 0.14;
    root.rotation.x = 0.14 + pointer.y * 0.2 + (scroll - 0.5) * 0.12;

    core.rotation.y = t * 0.45;
    core.rotation.x = t * 0.25;
    coreShell.rotation.y = -t * 0.28;
    const breathe = 1 + Math.sin(t * 2.1) * 0.04;
    core.scale.setScalar(breathe);

    for (let i = 0; i < rings.length; i++) {
      const rig = rings[i];
      const selected = i === activePillar;
      rig.group.rotation.y = t * rig.speed * (selected ? 1.5 : 1);
      const targetScale = selected ? 1.045 : 0.985;
      const nextScale = rig.group.scale.x + (targetScale - rig.group.scale.x) * 0.12;
      rig.group.scale.setScalar(nextScale);

      rig.material.color.lerp(selected ? PALETTE.clover : PALETTE.deepRaised, 0.12);
      rig.material.emissive.lerp(selected ? PALETTE.moonlight : PALETTE.forest, 0.12);
      rig.material.emissiveIntensity += ((selected ? 0.92 : 0.24) - rig.material.emissiveIntensity) * 0.12;
      rig.glowMaterial.opacity += ((selected ? 0.42 : 0.06) - rig.glowMaterial.opacity) * 0.12;
    }

    for (const p of probes) {
      const cycle = (t * p.speed + p.phase) % 1;
      // Moves inward toward radius 2.55 (WAF barrier) then deflects outward.
      const r = cycle < 0.52
        ? 4.1 - (cycle / 0.52) * 1.52
        : 2.58 + ((cycle - 0.52) / 0.48) * 1.65;
      const a = p.angle + t * 0.18 + (cycle >= 0.52 ? (cycle - 0.52) * 0.7 : 0);
      p.mesh.position.set(
        Math.cos(a) * r,
        p.elevation * r * 0.35 + (cycle >= 0.52 ? (cycle - 0.52) * 0.65 : 0),
        Math.sin(a) * r,
      );
    }

    const halfV = Math.tan(((camera.fov * Math.PI) / 180) * 0.5);
    const minHalf = halfV * Math.min(1, aspect);
    const dist = Math.max(10.8, 3.85 / minHalf);
    camera.position.set(pointer.x * 0.4, 1.5 - pointer.y * 0.25, dist);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  };

  return {
    setActivePillar(index: number) {
      activePillar = Math.max(0, Math.min(rings.length - 1, index));
      pulseAt = elapsed();
      if (!running) render();
    },
    resize(nextWidth: number, nextHeight: number) {
      const width = Math.max(1, nextWidth);
      const height = Math.max(1, nextHeight);
      aspect = width / height;
      camera.aspect = aspect;
      camera.fov = aspect < 0.9 ? 40 : 35;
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
        if (object instanceof Mesh) {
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
