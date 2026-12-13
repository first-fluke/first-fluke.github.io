import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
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
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

export interface ArchitectureTopologyScene extends WebGLStageController {
  setActiveLayer(index: number): void;
}

interface LayerRig {
  group: Group;
  baseY: number;
  slabMaterial: MeshStandardMaterial;
  edgeMaterial: LineBasicMaterial;
  haloMaterial: MeshBasicMaterial;
  accentMaterials: MeshStandardMaterial[];
  haloMesh: Mesh;
}

interface PacketRig {
  mesh: Mesh;
  curve: CatmullRomCurve3;
  speed: number;
  offset: number;
}

interface ProbeRig {
  mesh: Mesh;
  angle: number;
  speed: number;
  phase: number;
}

const PALETTE = {
  abyss: new Color("#04140f"),
  deep: new Color("#0a2a20"),
  deepRaised: new Color("#0f3528"),
  deepLine: new Color("#1d4a3a"),
  forest: new Color("#0f4c3a"),
  sea: new Color("#2f9a72"),
  clover: new Color("#7ab94c"),
  moonlight: new Color("#b8e986"),
  foam: new Color("#eef4ec"),
};

/**
 * 3D Diagram A: Layered Fullstack & Defense-in-Depth Topology.
 * Five floating architectural planes (Edge, Clients, API & Auth, Worker & Data,
 * Observability & Terraform IaC) connected by live packet streams and edge probe
 * deflection. Loaded dynamically with `import()` when scrolled near viewport.
 */
export function createArchitectureTopologyScene(
  canvas: HTMLCanvasElement,
  options: WebGLStageOptions,
): ArchitectureTopologyScene {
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
  const camera = new PerspectiveCamera(36, 1, 0.1, 60);

  // Deep-water lighting rig: cool ambient sea + moonlight rim + forest key.
  scene.add(new AmbientLight("#2b6652", 1.15));
  const keyLight = new DirectionalLight("#eef4ec", 1.45);
  keyLight.position.set(5.5, 8.5, 6.5);
  scene.add(keyLight);

  const rimLight = new PointLight("#b8e986", 4.2, 22, 1.4);
  rimLight.position.set(-4.5, 4.2, -3.5);
  scene.add(rimLight);

  const bottomLight = new PointLight("#2f9a72", 2.8, 18, 1.5);
  bottomLight.position.set(3.2, -4.5, 3.0);
  scene.add(bottomLight);

  const root = new Group();
  scene.add(root);

  const layerYs = [2.2, 1.1, 0, -1.1, -2.2];
  const layerSizes: [number, number][] = [
    [2.75, 2.75],
    [3.05, 2.55],
    [3.2, 2.7],
    [3.45, 2.9],
    [3.9, 3.3],
  ];

  const layers: LayerRig[] = [];

  for (let i = 0; i < 5; i++) {
    const group = new Group();
    group.position.y = layerYs[i];
    root.add(group);

    const [w, d] = layerSizes[i];
    const slabGeo = new BoxGeometry(w, 0.12, d);
    const slabMaterial = new MeshStandardMaterial({
      color: PALETTE.deep.clone(),
      emissive: PALETTE.forest.clone(),
      emissiveIntensity: 0.25,
      roughness: 0.38,
      metalness: 0.42,
      transparent: true,
      opacity: 0.9,
    });
    const slab = new Mesh(slabGeo, slabMaterial);
    group.add(slab);

    const edgeMaterial = new LineBasicMaterial({
      color: PALETTE.deepLine.clone(),
      transparent: true,
      opacity: 0.9,
    });
    const edges = new LineSegments(new EdgesGeometry(slabGeo), edgeMaterial);
    group.add(edges);

    const haloMaterial = new MeshBasicMaterial({
      color: PALETTE.moonlight.clone(),
      transparent: true,
      opacity: 0.12,
      side: DoubleSide,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const haloMesh = new Mesh(new RingGeometry(Math.max(w, d) * 0.56, Math.max(w, d) * 0.595, 48), haloMaterial);
    haloMesh.rotation.x = -Math.PI / 2;
    haloMesh.position.y = -0.04;
    group.add(haloMesh);

    const accentMaterials: MeshStandardMaterial[] = [];
    const makeAccent = (baseHex: string, emissiveHex: string, intensity = 0.45) => {
      const mat = new MeshStandardMaterial({
        color: baseHex,
        emissive: emissiveHex,
        emissiveIntensity: intensity,
        roughness: 0.28,
        metalness: 0.5,
      });
      accentMaterials.push(mat);
      return mat;
    };

    if (i === 0) {
      // Edge & Perimeter: TLS dome ring + WAF octagonal barrier.
      const shieldRing = new Mesh(
        new TorusGeometry(0.95, 0.045, 14, 32),
        makeAccent("#1d4a3a", "#7ab94c", 0.55),
      );
      shieldRing.rotation.x = Math.PI / 2;
      shieldRing.position.y = 0.22;
      group.add(shieldRing);

      const coreNode = new Mesh(
        new OctahedronGeometry(0.28, 0),
        makeAccent("#7ab94c", "#b8e986", 0.7),
      );
      coreNode.position.y = 0.34;
      group.add(coreNode);
    } else if (i === 1) {
      // Client Tier: Web slab (Next.js) + Mobile slab (Flutter) + contract bridge.
      const webBox = new Mesh(
        new BoxGeometry(1.1, 0.22, 0.72),
        makeAccent("#175943", "#2f9a72", 0.48),
      );
      webBox.position.set(-0.62, 0.18, 0.08);
      group.add(webBox);

      const mobileBox = new Mesh(
        new BoxGeometry(0.46, 0.26, 0.78),
        makeAccent("#175943", "#7ab94c", 0.52),
      );
      mobileBox.position.set(0.74, 0.2, -0.05);
      group.add(mobileBox);

      const bridge = new Mesh(
        new BoxGeometry(0.68, 0.05, 0.12),
        makeAccent("#7ab94c", "#b8e986", 0.7),
      );
      bridge.position.set(0.14, 0.16, 0.02);
      group.add(bridge);
    } else if (i === 2) {
      // API & Guard Tier: Central Litestar/msgspec hexagonal prism + 4 Auth/RBAC pillars.
      const apiCore = new Mesh(
        new CylinderGeometry(0.46, 0.46, 0.36, 6),
        makeAccent("#1a6b50", "#b8e986", 0.65),
      );
      apiCore.position.y = 0.25;
      group.add(apiCore);

      const pillarOffsets: [number, number][] = [
        [-0.95, -0.62],
        [0.95, -0.62],
        [-0.95, 0.62],
        [0.95, 0.62],
      ];
      for (const [px, pz] of pillarOffsets) {
        const pillar = new Mesh(
          new BoxGeometry(0.24, 0.3, 0.24),
          makeAccent("#134c39", "#7ab94c", 0.45),
        );
        pillar.position.set(px, 0.21, pz);
        group.add(pillar);
      }
    } else if (i === 3) {
      // Worker & Data Tier: PostgreSQL cylinder, Redis torus, Worker stack, Storage cube.
      const dbCylinder = new Mesh(
        new CylinderGeometry(0.32, 0.32, 0.42, 20),
        makeAccent("#1a6b50", "#2f9a72", 0.5),
      );
      dbCylinder.position.set(-0.98, 0.27, 0.2);
      group.add(dbCylinder);

      const redisRing = new Mesh(
        new TorusGeometry(0.26, 0.08, 12, 24),
        makeAccent("#1d4a3a", "#b8e986", 0.58),
      );
      redisRing.rotation.x = Math.PI / 2;
      redisRing.position.set(-0.18, 0.22, -0.42);
      group.add(redisRing);

      for (let q = 0; q < 3; q++) {
        const workerSlice = new Mesh(
          new BoxGeometry(0.56, 0.08, 0.44),
          makeAccent("#14523d", "#7ab94c", 0.52),
        );
        workerSlice.position.set(0.54, 0.14 + q * 0.12, 0.28);
        group.add(workerSlice);
      }

      const storageCube = new Mesh(
        new BoxGeometry(0.46, 0.32, 0.46),
        makeAccent("#134c39", "#2f9a72", 0.42),
      );
      storageCube.position.set(1.06, 0.22, -0.45);
      group.add(storageCube);
    } else {
      // Observability & Terraform IaC Base: lattice bars + beacon torus.
      const baseRing = new Mesh(
        new TorusGeometry(1.25, 0.03, 10, 48),
        makeAccent("#1d4a3a", "#7ab94c", 0.45),
      );
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.12;
      group.add(baseRing);

      for (let g = -2; g <= 2; g++) {
        const bar = new Mesh(
          new BoxGeometry(3.2, 0.025, 0.03),
          makeAccent("#144233", "#2f9a72", 0.35),
        );
        bar.position.set(0, 0.09, g * 0.56);
        group.add(bar);
      }
    }

    layers.push({
      group,
      baseY: layerYs[i],
      slabMaterial,
      edgeMaterial,
      haloMaterial,
      accentMaterials,
      haloMesh,
    });
  }

  // Vertical luminous conduit paths connecting the 5 layers.
  const conduitPoints: Vector3[][] = [
    [
      new Vector3(0, 2.55, 0),
      new Vector3(-0.62, 1.32, 0.08),
      new Vector3(-0.22, 0.28, 0.12),
      new Vector3(-0.98, -0.82, 0.2),
      new Vector3(-0.85, -2.06, 0.15),
    ],
    [
      new Vector3(0.2, 2.52, -0.1),
      new Vector3(0.74, 1.32, -0.05),
      new Vector3(0.24, 0.26, -0.08),
      new Vector3(0.54, -0.85, 0.28),
      new Vector3(0.65, -2.06, 0.2),
    ],
    [
      new Vector3(-0.35, 2.48, 0.22),
      new Vector3(-0.1, 1.3, -0.15),
      new Vector3(0, 0.3, 0),
      new Vector3(-0.18, -0.9, -0.42),
      new Vector3(0, -2.08, -0.3),
    ],
  ];

  const packets: PacketRig[] = [];
  const packetGeo = new SphereGeometry(0.068, 12, 12);
  const packetMat = new MeshBasicMaterial({
    color: PALETTE.moonlight,
    blending: AdditiveBlending,
    transparent: true,
    opacity: 0.95,
  });

  for (let c = 0; c < conduitPoints.length; c++) {
    const curve = new CatmullRomCurve3(conduitPoints[c]);
    const sampled = curve.getPoints(48);
    const lineGeo = new BufferGeometry().setFromPoints(sampled);
    const lineMat = new LineBasicMaterial({
      color: "#2f9a72",
      transparent: true,
      opacity: 0.34,
    });
    root.add(new Line(lineGeo, lineMat));

    const perCurve = compact ? 3 : 5;
    for (let p = 0; p < perCurve; p++) {
      const mesh = new Mesh(packetGeo, packetMat);
      root.add(mesh);
      packets.push({
        mesh,
        curve,
        speed: 0.16 + c * 0.03,
        offset: p / perCurve + c * 0.19,
      });
    }
  }

  // Edge probe particles that approach the top WAF ring and deflect away.
  const probes: ProbeRig[] = [];
  const probeGeo = new SphereGeometry(0.045, 8, 8);
  const probeMat = new MeshBasicMaterial({
    color: "#9fb8ab",
    transparent: true,
    opacity: 0.72,
  });
  const probeCount = compact ? 6 : 10;
  for (let i = 0; i < probeCount; i++) {
    const mesh = new Mesh(probeGeo, probeMat);
    root.add(mesh);
    probes.push({
      mesh,
      angle: (i / probeCount) * Math.PI * 2,
      speed: 0.42 + (i % 3) * 0.11,
      phase: i * 0.31,
    });
  }

  // Ambient deep-water dust particles.
  const dustCount = compact ? 55 : 110;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const seed = (i + 1) * 1.6180339;
    dustPositions[i * 3] = (Math.sin(seed * 13.7) * 0.5) * 9.5;
    dustPositions[i * 3 + 1] = (Math.cos(seed * 7.3) * 0.5) * 7.5;
    dustPositions[i * 3 + 2] = (Math.sin(seed * 23.1) * 0.5) * 9.5;
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute("position", new BufferAttribute(dustPositions, 3));
  const dustMat = new PointsMaterial({
    color: "#7ab94c",
    size: compact ? 0.055 : 0.048,
    transparent: true,
    opacity: 0.45,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const dust = new Points(dustGeo, dustMat);
  root.add(dust);

  let activeLayer = 0;
  let scrollTarget = 0.5;
  let scroll = 0.5;
  const pointerTarget = new Vector2(0, 0);
  const pointer = new Vector2(0, 0);
  const lookTarget = new Vector3(0, 0.2, 0);
  const lookCurrent = new Vector3(0, 0.2, 0);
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
    const kick = pulseAge < 1.6 ? Math.sin(pulseAge * 7.5) * Math.exp(-pulseAge * 2.8) : 0;

    // Gentle orbital buoyancy + pointer inspection tilt.
    root.rotation.y = -0.52 + Math.sin(t * 0.34) * 0.24 + pointer.x * 0.42 + kick * 0.14;
    root.rotation.x = 0.08 + pointer.y * 0.14;

    // Scroll gently breathes the exploded vertical spacing between tiers.
    const spread = 0.92 + scroll * 0.22;

    for (let i = 0; i < layers.length; i++) {
      const rig = layers[i];
      const isSelected = i === activeLayer;
      const targetY = rig.baseY * spread + Math.sin(t * 1.15 + i * 0.75) * 0.045;
      rig.group.position.y += (targetY - rig.group.position.y) * 0.1;

      const targetScale = isSelected ? 1.055 : 0.98;
      rig.group.scale.x += (targetScale - rig.group.scale.x) * 0.1;
      rig.group.scale.z += (targetScale - rig.group.scale.z) * 0.1;

      rig.slabMaterial.color.lerp(isSelected ? PALETTE.deepRaised : PALETTE.deep, 0.1);
      rig.slabMaterial.emissive.lerp(isSelected ? PALETTE.clover : PALETTE.forest, 0.1);
      rig.slabMaterial.emissiveIntensity += ((isSelected ? 0.52 : 0.18) - rig.slabMaterial.emissiveIntensity) * 0.1;
      rig.edgeMaterial.color.lerp(isSelected ? PALETTE.moonlight : PALETTE.deepLine, 0.12);
      rig.haloMaterial.opacity += ((isSelected ? 0.34 : 0.05) - rig.haloMaterial.opacity) * 0.1;
      rig.haloMesh.rotation.z = t * (isSelected ? 0.4 : 0.14);

      for (const mat of rig.accentMaterials) {
        mat.emissiveIntensity += ((isSelected ? 0.82 : 0.32) - mat.emissiveIntensity) * 0.1;
      }
    }

    // Animate request/telemetry packets flowing down the stack.
    for (const p of packets) {
      const u = (t * p.speed + p.offset) % 1;
      p.curve.getPointAt(u, p.mesh.position);
      p.mesh.position.y *= spread;
    }

    // Animate deflected edge probes near Layer 0.
    const topY = layers[0].group.position.y + 0.24;
    for (const probe of probes) {
      const cycle = (t * probe.speed + probe.phase) % 1;
      // Approaches from outer radius 2.55 to 1.25 then deflects up and out.
      const radius = cycle < 0.55
        ? 2.6 - (cycle / 0.55) * 1.32
        : 1.28 + ((cycle - 0.55) / 0.45) * 1.45;
      const bounceY = cycle < 0.55 ? 0 : Math.sin(((cycle - 0.55) / 0.45) * Math.PI) * 0.52;
      const a = probe.angle + t * 0.22;
      probe.mesh.position.set(Math.cos(a) * radius, topY + bounceY, Math.sin(a) * radius);
    }

    dust.rotation.y = t * 0.04;

    // Frame gracefully for both widescreen and portrait phone viewports.
    const dist = aspect < 0.9 ? 11.4 : aspect < 1.15 ? 10.2 : 9.1;
    const selectedY = layers[activeLayer].baseY * spread * 0.26;
    lookTarget.set(0, selectedY, 0);
    lookCurrent.lerp(lookTarget, 0.08);
    camera.position.set(
      pointer.x * 0.55,
      2.65 + selectedY * 0.65 - pointer.y * 0.3,
      dist,
    );
    camera.lookAt(lookCurrent);

    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onFirstFrame?.();
    }
  };

  return {
    setActiveLayer(index: number) {
      activeLayer = Math.max(0, Math.min(layers.length - 1, index));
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
        if (
          object instanceof Mesh ||
          object instanceof Line ||
          object instanceof LineSegments ||
          object instanceof Points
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
