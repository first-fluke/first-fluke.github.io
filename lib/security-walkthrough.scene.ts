import {
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  HemisphereLight,
  PointLight,
  Vector2,
  Vector3,
} from "three";
import { MAQUETTE_COLORS as C, createMaquetteMaterials } from "@/lib/maquette.materials";
import { createMaquetteStage } from "@/lib/maquette.stage";
import {
  ESTATE_FOG,
  FLOOR,
  FLOORS,
  HOME_FLOOR,
  VAULT_AT,
  buildSecurityEstate,
} from "@/lib/security-estate.geometry";
import { securityJourneyAt } from "@/lib/security-journey.constants";
import { HOME_VAULT } from "@/lib/security-vault.geometry";
import type { StageCanvas, WebGLStageController, WebGLStageOptions } from "@/lib/webgl-stage.types";

/**
 * The security walkthrough: scrolling carries the camera from outside an
 * apartment estate to the visitor's own front door, in to the vault at the
 * end of the hall, then out and up over the control room. Each stop stands for
 * one layer of protection:
 * HTTPS (the sealed approach), WAF (the main gate), firewall (the perimeter
 * wall), access control (the lobby doors), authorization (the lift and the
 * front door), end-to-end encryption (the vault only the owner's key opens)
 * and monitoring (the management office).
 */

export interface SecurityWalkthroughScene extends WebGLStageController {
  /** 0..1 scroll progress across the pinned track. */
  setProgress(progress: number): void;
}

type Triple = [number, number, number];

/** Eye height above the lift car's floor while the camera rides it. */
const EYE = 1.65;
const HOME_Y = HOME_FLOOR * FLOOR;
const GROUND_Y = 0.14;
const RISE = HOME_Y - GROUND_Y;

/** Camera position and what it looks at; `stop` marks the seven rests of the route. */
const ROUTE: Array<{ eye: Triple; look: Triple; stop?: true }> = [
  { eye: [4.6, 6.4, 100], look: [0, 5, 52], stop: true },
  { eye: [2.2, 3.3, 78], look: [0, 2.9, 40] },
  { eye: [0.5, 2.75, 60], look: [0, 2.5, 22] },
  { eye: [-0.6, 2.7, 44], look: [0.8, 2.4, 16] },
  { eye: [-2.7, 2.6, 33.4], look: [1.9, 2.3, 15], stop: true },
  { eye: [-0.3, 2.2, 22], look: [0, 2.3, 6] },
  { eye: [-2.4, 6, 9], look: [14, 2.6, 6] },
  { eye: [-8, 20, -6], look: [34, 1, 11], stop: true },
  { eye: [1.5, 9.5, 13], look: [1, 3.4, -6] },
  { eye: [4.6, 2.7, 6.2], look: [-0.2, 2.9, -8], stop: true },
  { eye: [0.5, 1.95, -5.4], look: [0, 1.95, -12] },
  { eye: [0, 1.85, -10.4], look: [0.6, 1.9, -16] },
  { eye: [0, 1.8, -13.5], look: [3.4, 1.9, -16.4] },
  // In the lift: turn to the glass and watch the estate fall away.
  { eye: [0, GROUND_Y + EYE, -14.8], look: [6, 2.2, -14.4] },
  { eye: [0, GROUND_Y + RISE / 3 + EYE, -14.8], look: [7, 4.5, 2] },
  { eye: [0, GROUND_Y + (RISE * 2) / 3 + EYE, -14.8], look: [6, 9, 8] },
  { eye: [0, HOME_Y + EYE, -14.8], look: [9, HOME_Y + 0.9, -17.6] },
  { eye: [0.9, HOME_Y + 1.7, -17.15], look: [7.2, HOME_Y + 1.3, -19.7] },
  { eye: [4.8, HOME_Y + 2.2, -15.9], look: [7.8, HOME_Y + 1.25, -20] },
  { eye: [8.9, HOME_Y + 1.95, -16.1], look: [7.8, HOME_Y + 1.12, -20], stop: true },
  // Over the gallery rail, through the open front door and down the hall to the vault.
  { eye: [8.35, HOME_Y + 1.78, -17.7], look: [7.85, HOME_Y + 1.25, -22.5] },
  { eye: [7.82, HOME_Y + 1.52, -19.5], look: [7.88, HOME_Y + 1.36, -25] },
  { eye: [7.84, HOME_Y + 1.5, -20.7], look: [VAULT_AT.x + 0.05, VAULT_AT.y - 0.04, VAULT_AT.z] },
  { eye: [8.2, HOME_Y + 1.5, -21.35], look: [VAULT_AT.x + 0.25, VAULT_AT.y - 0.04, VAULT_AT.z] },
  { eye: [8.85, HOME_Y + 1.5, -21.75], look: [VAULT_AT.x + 0.5, VAULT_AT.y - 0.04, VAULT_AT.z], stop: true },
  // Back out the way it came while the vault seals itself, then up over the estate.
  { eye: [8.3, HOME_Y + 1.52, -21.2], look: [VAULT_AT.x + 0.2, VAULT_AT.y - 0.04, VAULT_AT.z] },
  { eye: [7.82, HOME_Y + 1.55, -19.2], look: [7.9, HOME_Y + 1.38, -26] },
  { eye: [8.6, HOME_Y + 2.6, -15.5], look: [7.8, HOME_Y + 1.4, -20.5] },
  { eye: [9, 35, 8], look: [2, 21, -18] },
  { eye: [-24, 31, 36], look: [-6, 11, -8] },
  { eye: [-51, 18.5, 37], look: [-0.5, 10, -2], stop: true },
];

const STOP_INDEX = ROUTE.flatMap((point, index) => (point.stop ? [index] : []));
/** Route points between which the camera stands in the lift car. */
const RIDE = { from: 13, to: 16 };
/** Route points between which it is inside the visitor's flat. */
const INDOORS = { from: 21, to: 26 };
/** Strength of the studio reflections: over the estate, and inside the flat. */
const STUDIO = 0.42;
const STUDIO_INDOORS = 0.85;

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function createSecurityWalkthroughScene(
  canvas: StageCanvas,
  options: WebGLStageOptions,
): SecurityWalkthroughScene {
  const stage = createMaquetteStage(canvas, {
    ...options,
    fov: 38,
    near: 0.25,
    far: 900,
    fog: ESTATE_FOG,
    exposure: 1.05,
    environment: STUDIO,
    bloom: { strength: 0.36, radius: 0.62, threshold: 1.1 },
    shadows: "static",
  });
  const { scene, camera, compact } = stage;
  const time = { value: 0 };
  const estate = buildSecurityEstate(createMaquetteMaterials(), time);
  scene.add(estate.root);

  // Moonlight from the front left with the estate's one shadow map, a green
  // rim from behind, and a lamp at every place the route stops.
  const skylight = new HemisphereLight("#274f40", "#030807", 0.4);
  scene.add(skylight);
  const moon = new DirectionalLight("#cfe6dc", 1.9);
  moon.position.set(-90, 80, 40);
  moon.target.position.set(0, 0, -12);
  moon.castShadow = true;
  moon.shadow.mapSize.set(compact ? 2048 : 4096, compact ? 2048 : 4096);
  moon.shadow.camera.left = -96;
  moon.shadow.camera.right = 96;
  moon.shadow.camera.top = 96;
  moon.shadow.camera.bottom = -96;
  moon.shadow.camera.near = 20;
  moon.shadow.camera.far = 330;
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.3;
  moon.shadow.radius = 2.5;
  scene.add(moon, moon.target);
  const rim = new DirectionalLight(C.moonlight, 0.75);
  rim.position.set(70, 50, -80);
  scene.add(rim);

  const lampAt = (position: Vector3, hex: string, intensity: number, distance: number) => {
    const lamp = new PointLight(hex, intensity, distance, 2);
    lamp.position.copy(position);
    scene.add(lamp);
    return lamp;
  };
  const canopyLamp = lampAt(estate.anchors.canopy, C.moonlight, 7, 26);
  const guardLamp = lampAt(estate.anchors.guardHouse, C.warm, 14, 12);
  lampAt(estate.anchors.scanner, C.moonlight, 16, 16);
  lampAt(estate.anchors.compound, "#bfe8c9", 120, 30);
  lampAt(estate.anchors.lobby, C.warm, 34, 18);
  lampAt(estate.anchors.entrance, C.warm, 7, 12);
  lampAt(estate.anchors.controlRoom, C.moonlight, 22, 20);
  const homeLamp = lampAt(estate.anchors.home, C.warm, 0, 12);

  // The flat needs two lamps of its own while the camera is in it. The estate
  // lends them: the approach and the guard house cannot be seen from indoors,
  // so their lamps dim where they stand, move, and come up again in the flat.
  const { vault } = estate;
  interface LampSetting {
    position: Vector3;
    color: Color;
    intensity: number;
    distance: number;
  }
  const setting = (lamp: PointLight): LampSetting => ({
    position: lamp.position.clone(),
    color: lamp.color.clone(),
    intensity: lamp.intensity,
    distance: lamp.distance,
  });
  const lend = (lamp: PointLight, home: LampSetting, away: LampSetting, amount: number, level = 1) => {
    const there = amount >= 0.5;
    const to = there ? away : home;
    lamp.position.copy(to.position);
    lamp.color.copy(to.color);
    lamp.distance = to.distance;
    lamp.intensity = to.intensity * (there ? smooth(0.5, 1, amount) * level : 1 - smooth(0, 0.5, amount));
  };
  const canopyHome = setting(canopyLamp);
  const guardHome = setting(guardLamp);
  const entryLight: LampSetting = { position: vault.anchors.entry, color: new Color(C.warm), intensity: 16, distance: 9 };
  const capsuleLight: LampSetting = { position: vault.anchors.capsule, color: new Color("#c8f4ff"), intensity: 0.1, distance: 2.4 };
  // Lattice lines keep their width on dense screens.
  const lineScale = 0.5 + Math.min(options.pixelRatio, 2) * 0.5;
  for (const seal of [vault.doorSeal, vault.aura, vault.baySeal]) seal.uniforms.uWidth.value *= lineScale;

  const eyes = new CatmullRomCurve3(ROUTE.map((point) => new Vector3(...point.eye)), false, "centripetal");
  const looks = new CatmullRomCurve3(ROUTE.map((point) => new Vector3(...point.look)), false, "centripetal");
  const last = ROUTE.length - 1;
  /** Route index (with fraction) for a journey value of stop number plus fraction. */
  const routeIndex = (journey: number) => {
    const leg = Math.min(STOP_INDEX.length - 2, Math.floor(journey));
    return STOP_INDEX[leg] + (journey - leg) * (STOP_INDEX[leg + 1] - STOP_INDEX[leg]);
  };

  const eye = new Vector3();
  const look = new Vector3();
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  let journeyTarget = 0;
  let journey = 0;
  let placed = false;

  const lockedAmber = new Color(C.alert);
  const openGreen = new Color(C.moonlight);
  const lampOff = new Color(C.alert).multiplyScalar(0.28);
  const lampHome = new Color(C.moonlight).multiplyScalar(2.8);
  const lampCar = new Color(C.foam).multiplyScalar(1.5);
  const flashes = { canopy: 0, gate: 0, wall: 0, compound: 0, doorSeal: 0, aura: 0 };
  const probeHeads = estate.probes.map(() => 0);
  const keyDim = new Color(C.gold).multiplyScalar(0.55);
  const keyLit = new Color(C.gold).multiplyScalar(1.9);
  const chamberLit = new Color(C.cyan).multiplyScalar(0.5);
  let gazeHead = 0;
  let boltsDrawn = -1;
  const { admission } = estate;
  /**
   * How far something stands open for the visitors arriving at `arrival`: 1
   * while one is within `lead` seconds of it, coming or going, easing shut
   * over `swing` seconds either side.
   */
  const openFor = (now: number, arrival: number, lead: number, swing: number) => {
    const since = (((now - arrival) % admission.period) + admission.period) % admission.period;
    const until = admission.period - since;
    return Math.max(1 - smooth(lead, lead + swing, since), 1 - smooth(lead, lead + swing, until));
  };
  const baseCanopy = estate.canopyGlow.color.clone();
  const basePerimeter = estate.perimeterFence.uniforms.uIntensity.value;
  let carFloor = -1;

  stage.onResize = (aspect) => {
    // Hold the horizontal view steady as the canvas narrows, so a phone sees
    // the same width of each stop as a desktop does.
    const halfWidth = Math.tan((38 * Math.PI) / 360) * 1.15;
    const fov = (Math.atan(halfWidth / Math.min(aspect, 1.15)) * 360) / Math.PI;
    camera.fov = Math.min(56, Math.max(38, fov));
  };

  stage.onUpdate = (delta, now) => {
    time.value = now;
    if (!placed) {
      journey = journeyTarget;
      placed = true;
    } else {
      journey += (journeyTarget - journey) * (1 - Math.exp(-delta * 6));
    }
    pointer.lerp(pointerTarget, 1 - Math.exp(-delta * 4));
    const j = journey;
    const index = routeIndex(j);

    // Camera along the route, with a slow breath and a little pointer parallax.
    eyes.getPoint(index / last, eye);
    looks.getPoint(index / last, look);
    const riding = smooth(RIDE.from - 1.2, RIDE.from - 0.2, index) * (1 - smooth(RIDE.to + 0.3, RIDE.to + 1.6, index));
    // Indoors the walls are close: the camera sways half as far.
    const indoors = smooth(INDOORS.from - 0.5, INDOORS.from + 0.2, index) * (1 - smooth(INDOORS.to - 0.2, INDOORS.to + 0.5, index));
    const sway = (1 - riding * 0.85) * (1 - indoors * 0.5);
    // Indoors the sky and the rim light have no business, and the studio's
    // softboxes take over, as on a model photographed on a table.
    scene.environmentIntensity = STUDIO + indoors * (STUDIO_INDOORS - STUDIO);
    skylight.intensity = 0.4 - indoors * 0.28;
    rim.intensity = 0.75 * (1 - indoors);
    camera.position.set(
      eye.x + Math.sin(now * 0.31) * 0.07 * sway,
      eye.y + Math.sin(now * 0.43 + 1.3) * 0.05 * sway,
      eye.z + Math.cos(now * 0.27) * 0.05 * sway,
    );
    camera.lookAt(look);
    camera.translateX(pointer.x * 0.32 * sway);
    camera.translateY(pointer.y * 0.18 * sway);
    camera.lookAt(look);

    // Probes: each one's flash fires as its head meets the barrier.
    estate.probes.forEach((item, i) => {
      const head = (now * item.material.uniforms.uSpeed.value) % 1;
      if (probeHeads[i] < item.impact && head >= item.impact) flashes[item.target] = 1;
      probeHeads[i] = head;
    });
    const decay = Math.exp(-delta * 3.2);
    flashes.canopy *= decay;
    flashes.gate *= decay;
    flashes.wall *= decay;
    flashes.compound *= decay;
    estate.canopyGlow.color.copy(baseCanopy).multiplyScalar(1 + flashes.canopy * 1.4);
    estate.scanner.uniforms.uFlash.value = flashes.gate;
    estate.perimeterFence.uniforms.uFlash.value = flashes.wall;
    estate.perimeterFence.uniforms.uIntensity.value = basePerimeter * (1 + smooth(1.5, 2, j) * (1 - smooth(2.2, 2.9, j)) * 2.2);
    estate.compoundFence.uniforms.uFlash.value = flashes.compound;

    // WAF: the barrier lifts as each admitted visitor reaches it, and for the camera.
    const gatePass = smooth(1.02, 1.14, j) * (1 - smooth(1.6, 1.85, j));
    estate.barrierArm.rotation.z = -Math.max(openFor(now, admission.gate, 1.1, 0.7), gatePass) * 1.26;

    // Access control: the reader turns green, then the doors slide apart for the visitor.
    const nearLobby = smooth(2.5, 2.85, j);
    const lobbyOpen = Math.max(openFor(now, admission.lobby, 0.9, 0.7) * nearLobby, smooth(3.02, 3.1, j));
    const verified = Math.max(openFor(now, admission.lobby, 1.5, 0.5) * nearLobby, smooth(3, 3.06, j));
    estate.cardReader.color.lerpColors(lockedAmber, openGreen, verified).multiplyScalar(1.5 + verified * 1.6);
    estate.lobbyDoors[0].position.x = -(0.66 + lobbyOpen * 1.33);
    estate.lobbyDoors[1].position.x = 0.66 + lobbyOpen * 1.33;

    // Authorization: the lift carries the camera to one floor only.
    const idle = 1 - smooth(2.3, 2.8, j) + smooth(5.5, 5.85, j);
    const idleY = GROUND_Y + HOME_Y * (0.5 - 0.5 * Math.cos(now * 0.22));
    const rideY = index <= RIDE.from
      ? GROUND_Y
      : index >= RIDE.to
        ? HOME_Y
        : Math.min(HOME_Y, Math.max(GROUND_Y, eye.y - EYE));
    const carY = rideY + (idleY - rideY) * Math.min(1, idle);
    estate.liftCar.position.y = carY;
    const floor = Math.min(FLOORS - 1, Math.max(0, Math.round((carY - GROUND_Y) / FLOOR)));
    if (floor !== carFloor) {
      carFloor = floor;
      for (let f = 0; f < FLOORS; f++) {
        estate.floorLamps.setColorAt(f, f === HOME_FLOOR ? lampHome : f === floor ? lampCar : lampOff);
      }
      if (estate.floorLamps.instanceColor) estate.floorLamps.instanceColor.needsUpdate = true;
    }
    const arrived = smooth(RIDE.to - 0.25, RIDE.to + 0.1, index);
    estate.landingDoors[0].position.x = -(0.395 + arrived * 0.8);
    estate.landingDoors[1].position.x = 0.395 + arrived * 0.8;

    // The front door opens for its owner, swings wide as they step in, and
    // shuts and locks again behind them on the way out.
    const shut = smooth(5.38, 5.5, j);
    const unlocked = smooth(3.74, 3.9, j) * (1 - smooth(5.46, 5.56, j));
    const welcome = smooth(3.84, 4, j) * (1 - shut);
    const wide = smooth(4.02, 4.28, j) * (1 - shut);
    estate.homeLock.color.lerpColors(lockedAmber, openGreen, unlocked).multiplyScalar(1.1 + unlocked * 2.4);
    estate.homeDoor.rotation.y = -(welcome * 0.82 + wide * 0.96);
    estate.homeGlow.color.set("#ffc57a").multiplyScalar(0.3 + welcome * 0.8);
    estate.homeGalleryLamps.color.setScalar(0.45 + smooth(3.5, 3.9, j) * 1.1);
    // The lamp over the door follows the camera in and lights the hall, and is
    // back over the door before the camera comes out again: it never stands
    // beyond the door frame while the camera looks through it.
    const inHall = smooth(4.42, 4.66, j) * (1 - smooth(5.06, 5.3, j));
    homeLamp.position.lerpVectors(estate.anchors.home, vault.anchors.hall, inHall);
    homeLamp.intensity = 2 + welcome * 15 - inHall * 9;
    const lent = smooth(3.82, 3.96, j) * (1 - smooth(5.46, 5.6, j));

    // End-to-end encryption: the vault answers to its owner's key alone. As
    // the camera comes down the hall the key turns in the dial, the seal over
    // the door opens, the bars draw back one after another, and the door pulls
    // out of its seat and rolls aside. Leaving, all of it runs back and seals.
    const opening = (j - 4.46) / 0.54;
    const closing = (j - 5) / 0.4;
    const step = (open: [number, number], close: [number, number]) =>
      smooth(open[0], open[1], opening) * (1 - smooth(close[0], close[1], closing));
    const keyTurn = step([0, 0.34], [0.46, 0.7]);
    const unsealed = step([0.04, 0.4], [0.58, 0.9]);
    const drawn = step([0.26, 0.52], [0.44, 0.66]);
    const pulled = step([0.5, 0.62], [0.34, 0.46]);
    const rolled = step([0.6, 0.9], [0.04, 0.36]);
    const revealed = step([0.76, 1], [0, 0.15]);
    vault.wheel.rotation.z = -keyTurn * Math.PI * 1.5 + Math.sin(now * 0.7) * 0.05 * revealed;
    vault.keyGlyph.color.lerpColors(keyDim, keyLit, keyTurn * (0.82 + 0.18 * Math.sin(now * 2.1)));
    if (drawn !== boltsDrawn) {
      boltsDrawn = drawn;
      vault.throwBolts((bolt) => 1 - smooth(bolt * 0.0625, bolt * 0.0625 + 0.5, drawn));
    }
    vault.door.position.set(
      vault.seat.x + rolled * HOME_VAULT.travel,
      vault.seat.y,
      vault.seat.z + pulled * HOME_VAULT.pull,
    );
    vault.door.rotation.z = (-rolled * HOME_VAULT.travel) / HOME_VAULT.radius;
    vault.crystal.rotation.y = now * 0.5;
    vault.gem.uniforms.uIntensity.value = 0.35 + revealed * 0.75;
    vault.chamberGlow.color.copy(chamberLit).multiplyScalar(0.1 + revealed * 0.9);
    vault.spill.uniforms.uStrength.value = revealed * 0.12;
    lend(canopyLamp, canopyHome, entryLight, lent);
    lend(guardLamp, guardHome, capsuleLight, lent, 0.12 + revealed * 0.88);

    // A look from outside comes down the hall now and then. It stops at the
    // seal over the door or, with the door open, at the one round the
    // capsule, which closes over the crystal for a moment.
    const sealed = 1 - unsealed;
    const reach = sealed > 0.5 ? vault.gazeReach.door : vault.gazeReach.capsule;
    vault.gaze.uniforms.uReach.value = reach;
    const head = (now * vault.gaze.uniforms.uSpeed.value) % 1;
    if (gazeHead < reach - 0.05 && head >= reach - 0.05) {
      if (sealed > 0.5) flashes.doorSeal = 1;
      else flashes.aura = 1;
    }
    gazeHead = head;
    flashes.doorSeal *= decay;
    flashes.aura *= decay;
    vault.doorSeal.uniforms.uSeal.value = sealed;
    vault.doorSeal.uniforms.uFlash.value = flashes.doorSeal * 0.7;
    vault.aura.uniforms.uVeil.value = 0.9 - revealed * 0.84 + flashes.aura * 0.55;
    vault.aura.uniforms.uFlash.value = flashes.aura * 0.45;
    // From the estate, the flat's own bay of the facade shows the same seal.
    vault.baySeal.uniforms.uSeal.value = smooth(5.5, 5.66, j);

    // Monitoring: sightlines reach out from the control room one after another.
    const watching = smooth(5.45, 5.94, j);
    estate.sightlines.forEach((line, i) => {
      line.uniforms.uReach.value = Math.min(1, Math.max(0, watching * 1.7 - i * 0.1));
    });
    estate.beacon.color.set(C.moonlight).multiplyScalar(1.4 + watching * (1 + Math.sin(now * 3) * 0.5));
    estate.markers.color.set(C.moonlight).multiplyScalar(watching * 1.8);
  };

  stage.prepare();

  return {
    setProgress(progress) {
      journeyTarget = securityJourneyAt(progress);
    },
    resize: (width, height) => stage.resize(width, height),
    setPointer(x, y) {
      pointerTarget.set(x, y);
    },
    pulse() {
      // A tap tests every barrier at once.
      flashes.canopy = flashes.gate = flashes.wall = flashes.compound = flashes.doorSeal = flashes.aura = 0.7;
    },
    start: () => stage.start(),
    stop: () => stage.stop(),
    dispose: () => stage.dispose(),
  };
}
