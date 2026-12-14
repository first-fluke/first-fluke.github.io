import {
  BoxGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  Path,
  Shape,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type MeshBasicMaterial,
  type Object3D,
  type ShaderMaterial,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  at,
  block,
  footprint,
  lattice,
  latticeSheet,
  machined,
  merge,
  outward,
  plate,
  roundedRectShape,
  slab,
  tube,
  type LightBatch,
} from "@/lib/maquette.geometry";
import {
  MAQUETTE_COLORS as C,
  createFlowMaterial,
  createGemMaterial,
  createGlowMaterial,
  createGroundGlowMaterial,
  createLatticeMaterial,
  type FlowMaterial,
  type GemMaterial,
  type LatticeMaterial,
  type TimeUniform,
} from "@/lib/maquette.materials";

/**
 * The visitor's own flat in the security walkthrough, hollowed out of block
 * 101 behind the front door: an entry with a step up to a timber hall, and at
 * the end of the hall the vault. A round titanium door with a brass handwheel
 * and eight locking bars sits in a gunmetal body let into the slatted wall.
 * It draws its bars, pulls out of its seat and rolls aside on two brass
 * rails, and behind it a glass capsule holds the data crystal inside a
 * lattice of light. Everything is built once; the moving parts are returned
 * for the scene.
 */

/**
 * Plan of the flat, measured from its front door: x from the door's centre
 * line, y from the gallery floor, z from the face of the block (inward is -z).
 */
export const HOME_FLAT = {
  /** Clear width between the party walls. */
  left: -0.84,
  right: 2.28,
  /** Inner face of the front wall. */
  front: -0.26,
  /** Face of the wall the vault is let into. */
  back: -6.3,
  ceiling: 2.74,
  /** Where the entry floor steps up to the timber floor, and how high that floor lies. */
  step: -1.55,
  floor: 0.12,
} as const;

/** The vault, in the same measure. `x` and `y` centre its chamber, where the round door shuts. */
export const HOME_VAULT = {
  x: 0.1,
  y: 1.42,
  /** Face of the gunmetal body. */
  z: HOME_FLAT.back - 0.035,
  /** Radius of the round door. */
  radius: 0.55,
  /** How far the door rolls aside along its rails. */
  travel: 1.16,
  /** How far it pulls out of its seat before it can roll. */
  pull: 0.21,
} as const;

/** Locking bars round the door. */
const BOLTS = 8;
/** Where the middle of a drawn bar lies, from the door's axis, and how far the bar slides home. */
const BOLT_DRAWN = 0.386;
const BOLT_THROW = 0.09;
/** The hollow in the block: the flat itself and the room the vault's chamber needs behind its wall. */
const HOLLOW = { left: -0.88, right: 2.32, back: -7.4, doorHalf: 0.58, doorHead: 2.3 } as const;
const HALF_PI = Math.PI / 2;

export interface HomeVaultSite {
  /** Centre line of the front door. */
  doorX: number;
  /** Floor of the gallery outside it. */
  floorY: number;
  /** Face of the block the door stands in. */
  frontZ: number;
}

type VaultPart =
  | "paving"
  | "plasterWarm"
  | "timber"
  | "timberDeep"
  | "timberFloor"
  | "timberFloorPale"
  | "brass"
  | "gunmetal";

export interface HomeVaultKit {
  batch: { add(key: VaultPart, geometry: BufferGeometry, x?: number, y?: number, z?: number, rotY?: number): unknown };
  lights: LightBatch;
  root: Group;
  materials: Record<"brass" | "gunmetal" | "titanium" | "glass", Material>;
  time: TimeUniform;
  fog: number;
}

export interface HomeVault {
  /** The round door: at `seat` when shut; it pulls out along +Z, then rolls along +X. */
  door: Group;
  /** Where the door stands when it is shut. */
  seat: Vector3;
  /** Handwheel, dial and key: they turn together about the door's axis. */
  wheel: Group;
  /** Throw the eight locking bars: 0 drawn back into the door, 1 home in its keeper. */
  throwBolts(thrown: (index: number) => number): void;
  /** The owner's key in the dial. */
  keyGlyph: MeshBasicMaterial;
  /** The seal over the shut door. */
  doorSeal: LatticeMaterial;
  /** The seal round the capsule: it clears for the owner's key alone. */
  aura: LatticeMaterial;
  crystal: Object3D;
  gem: GemMaterial;
  /** Light at the back of the chamber. */
  chamberGlow: MeshBasicMaterial;
  /** The chamber's light on the floor in front of it; set `uStrength`. */
  spill: ShaderMaterial;
  /** The seal across the flat's own bay of the facade, seen from the estate. */
  baySeal: LatticeMaterial;
  /** A look from outside that the seals stop. */
  gaze: FlowMaterial;
  /** How far along its path that look gets: to the seal on the door, or to the one round the capsule. */
  gazeReach: { door: number; capsule: number };
  /** World positions the scene hangs its lamps on. */
  anchors: { entry: Vector3; hall: Vector3; capsule: Vector3 };
}

/** A rounded rectangle with a rounded rectangular opening in its middle, for `plate()`. */
function frameShape(
  width: number,
  height: number,
  radius: number,
  opening: { width: number; height: number; radius: number },
): Shape {
  const shape = roundedRectShape(width, height, radius);
  shape.holes.push(new Path(roundedRectShape(opening.width, opening.height, opening.radius).getPoints(10)));
  return shape;
}

/**
 * The body of the block with the flat hollowed out of it: four slabs of one
 * outline, stacked without a seam. Below and above the flat they are solid.
 * At door height the outline turns in through the doorway and round the
 * hollow; between the door head and the floor above, the hollow is closed.
 * `width` and `depth` are the block's, centred on `x`, standing on `base` and
 * rising to `top`; the parts come centred on the block in plan.
 */
export function blockAroundFlat(
  site: HomeVaultSite,
  tower: { x: number; width: number; depth: number; base: number; top: number; storey: number; radius: number },
): BufferGeometry[] {
  const hw = tower.width / 2;
  const hd = tower.depth / 2;
  const r = tower.radius;
  const doorX = site.doorX - tower.x;
  const doorLeft = doorX - HOLLOW.doorHalf;
  const doorRight = doorX + HOLLOW.doorHalf;
  const left = doorX + HOLLOW.left;
  const right = doorX + HOLLOW.right;
  // In plan the front of the block is the outline's lower edge.
  const inner = -hd - HOME_FLAT.front;
  const back = -hd - HOLLOW.back;
  const outline = (doorway: boolean) => {
    const shape = new Shape();
    shape.moveTo(-hw + r, -hd);
    // Every slab has the doorway's two corners on its front edge, so the edges of stacked slabs meet point for point.
    shape.lineTo(doorLeft, -hd);
    if (doorway) {
      shape.lineTo(doorLeft, inner);
      shape.lineTo(left, inner);
      shape.lineTo(left, back);
      shape.lineTo(right, back);
      shape.lineTo(right, inner);
      shape.lineTo(doorRight, inner);
    }
    shape.lineTo(doorRight, -hd);
    shape.lineTo(hw - r, -hd);
    shape.absarc(hw - r, -hd + r, r, -HALF_PI, 0, false);
    shape.lineTo(hw, hd - r);
    shape.absarc(hw - r, hd - r, r, 0, HALF_PI, false);
    shape.lineTo(-hw + r, hd);
    shape.absarc(-hw + r, hd - r, r, HALF_PI, Math.PI, false);
    shape.lineTo(-hw, -hd + r);
    shape.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false);
    return shape;
  };
  const closed = outline(false);
  const hollow = new Path();
  hollow.moveTo(left, inner);
  hollow.lineTo(right, inner);
  hollow.lineTo(right, back);
  hollow.lineTo(left, back);
  hollow.closePath();
  closed.holes.push(hollow);

  const head = site.floorY + HOLLOW.doorHead;
  const above = site.floorY + tower.storey;
  return [
    at(footprint(outline(false), site.floorY - tower.base), 0, tower.base, 0),
    at(footprint(outline(true), head - site.floorY), 0, site.floorY, 0),
    at(footprint(closed, above - head), 0, head, 0),
    at(footprint(outline(false), tower.top - above), 0, above, 0),
  ];
}

export function buildHomeVault(site: HomeVaultSite, kit: HomeVaultKit): HomeVault {
  const { batch, lights, root, materials, time } = kit;
  const F = HOME_FLAT;
  const V = HOME_VAULT;
  const x0 = site.doorX + F.left;
  const x1 = site.doorX + F.right;
  const width = x1 - x0;
  const cx = (x0 + x1) / 2;
  const y0 = site.floorY;
  const zFront = site.frontZ + F.front;
  const zBack = site.frontZ + F.back;
  const zStep = site.frontZ + F.step;
  const depth = zFront - zBack;
  const zMid = (zFront + zBack) / 2;
  const floorTop = y0 + F.floor;
  const ceiling = y0 + F.ceiling;
  const hall = zStep - zBack;

  /** Lit meshes of the flat stay in the block's shadow: the moon must not reach in through the walls. */
  const indoors = <T extends Object3D>(object: T, parent: Object3D = root): T => {
    object.receiveShadow = true;
    parent.add(object);
    return object;
  };
  /** Lamps of the flat that are solid forms, merged into one glowing mesh. */
  const practicals: BufferGeometry[] = [];

  // ── The doorway through the front wall ───────────────────────────────────
  for (const side of [-1, 1]) {
    batch.add("timber", block(0.03, 2.27, -F.front, 0), site.doorX + side * 0.565, y0, site.frontZ + F.front / 2);
  }
  batch.add("timber", block(1.1, 0.03, -F.front, 0), site.doorX, y0 + 2.27, site.frontZ + F.front / 2);
  batch.add("paving", block(HOLLOW.doorHalf * 2, 0.03, -F.front + 0.02, 0), site.doorX, y0, site.frontZ + F.front / 2 - 0.01);

  // ── Entry and hall ───────────────────────────────────────────────────────
  // Honed stone inside the door, then a step up to the timber floor, with a line of light under its nosing.
  batch.add("paving", slab(width, zFront - zStep, 0.03, 0, 0), cx, y0, (zFront + zStep) / 2);
  batch.add("timberDeep", block(width, F.floor - 0.025, hall - 0.03, 0), cx, y0, zBack + (hall - 0.03) / 2);
  lights.add(cx, y0 + 0.078, zStep - 0.029, width - 0.24, 0.022, 0, C.warm, 2.2);
  // Boards run towards the vault, in two tones and with staggered joints.
  const boards = 24;
  const pitch = width / boards;
  for (let i = 0; i < boards; i++) {
    const first = 0.75 + ((i * 7) % 5) * 0.34;
    const joints = [0, first, Math.min(hall, first + 1.95), hall];
    for (let piece = 0; piece < 3; piece++) {
      const from = joints[piece];
      const length = joints[piece + 1] - from;
      if (length < 0.05) continue;
      batch.add(
        (i * 5 + piece * 3) % 4 === 0 ? "timberFloorPale" : "timberFloor",
        block(pitch - 0.005, 0.025, length - 0.005, 0),
        x0 + (i + 0.5) * pitch,
        floorTop - 0.025,
        zStep - from - length / 2,
      );
    }
  }
  // Plaster walls and ceiling; a slot of light in the ceiling leads to the vault.
  batch.add("plasterWarm", block(0.04, F.ceiling, depth, 0), x0 - 0.02, y0, zMid);
  batch.add("plasterWarm", block(0.04, F.ceiling, depth, 0), x1 + 0.02, y0, zMid);
  batch.add("plasterWarm", block(width, 0.04, depth, 0), cx, ceiling, zMid);
  batch.add("timber", block(0.012, 0.08, hall, 0), x0 + 0.006, floorTop, zBack + hall / 2);
  const vaultX = site.doorX + V.x;
  const slotFrom = zFront - 0.42;
  const slotTo = zBack + 0.62;
  lights.addFlat(vaultX, ceiling - 0.002, (slotFrom + slotTo) / 2, 0.06, slotFrom - slotTo, C.warm, 1.6, true);
  lights.addFlat(cx, ceiling - 0.002, zBack + 0.16, width - 0.3, 0.07, C.warm, 1.8, true);
  // Two wall lamps on the left: a brass plate and a tube of light.
  for (const z of [site.frontZ - 3.05, site.frontZ - 4.85]) {
    batch.add("brass", block(0.016, 0.5, 0.06, 0), x0 + 0.008, y0 + 1.33, z);
    practicals.push(at(new CylinderGeometry(0.014, 0.014, 0.42, 10), x0 + 0.042, y0 + 1.58, z));
  }
  // A wall of flush timber doors along the right, floating above a wash of light.
  const cupboards = 7;
  const cupboardFrom = zFront - 0.14;
  for (let i = 0; i < cupboards; i++) {
    batch.add("timber", block(0.3, 2.2, 0.588, 0.012), x1 - 0.15, y0 + 0.36, cupboardFrom - 0.3 - i * 0.6);
  }
  lights.add(x1 - 0.004, y0 + 0.25, cupboardFrom - cupboards * 0.3, cupboards * 0.6 - 0.1, 0.14, -HALF_PI, C.warm, 1.2);

  // ── The wall the vault is let into ───────────────────────────────────────
  const seatX = vaultX;
  const seatY = y0 + V.y;
  const parkX = seatX + V.travel;
  const bodyX = seatX + V.travel / 2;
  const face = site.frontZ + V.z;
  const seatRadius = V.radius + 0.025;
  const body = { width: V.travel + seatRadius * 2 + 0.29, height: seatRadius * 2 + 0.29 };
  // Dark backing with the body's opening in it, and slats of timber in front.
  const backing = new Shape();
  backing.moveTo(x0 - bodyX, floorTop - seatY);
  backing.lineTo(x1 - bodyX, floorTop - seatY);
  backing.lineTo(x1 - bodyX, ceiling - seatY);
  backing.lineTo(x0 - bodyX, ceiling - seatY);
  backing.closePath();
  backing.holes.push(new Path(roundedRectShape(body.width + 0.02, body.height + 0.02, 0.12).getPoints(8)));
  batch.add("timberDeep", plate(backing, 0.04), bodyX, seatY, zBack - 0.04);
  const frame = { width: body.width + 0.18, height: body.height + 0.18 };
  const slats = 30;
  const slatPitch = width / slats;
  for (let i = 0; i < slats; i++) {
    const x = x0 + (i + 0.5) * slatPitch;
    const spans: Array<[number, number]> = Math.abs(x - bodyX) < frame.width / 2 + 0.04
      ? [[floorTop, seatY - frame.height / 2], [seatY + frame.height / 2, ceiling]]
      : [[floorTop, ceiling]];
    for (const [from, to] of spans) batch.add("timber", block(0.064, to - from, 0.03, 0.012), x, from, zBack + 0.015);
  }
  // A timber surround lines the opening; a line of brass divides it from the gunmetal.
  batch.add(
    "timber",
    plate(frameShape(frame.width, frame.height, 0.17, { width: body.width + 0.06, height: body.height + 0.06, radius: 0.125 }), 0.08, 0.008),
    bodyX,
    seatY,
    zBack - 0.035,
  );
  batch.add(
    "brass",
    plate(frameShape(body.width + 0.046, body.height + 0.046, 0.12, { width: body.width + 0.012, height: body.height + 0.012, radius: 0.112 }), 0.05, 0.006),
    bodyX,
    seatY,
    zBack - 0.05,
  );
  // Between the two, a recessed line of light runs round the whole body.
  practicals.push(at(
    plate(frameShape(body.width + 0.06, body.height + 0.06, 0.125, { width: body.width + 0.046, height: body.height + 0.046, radius: 0.12 }), 0.02),
    bodyX,
    seatY,
    zBack - 0.045,
  ));
  // Its light, and the lamps', pool on the boards in front of the wall.
  const pool = new Mesh(new CircleGeometry(1, 40).rotateX(-HALF_PI), createGroundGlowMaterial(C.warm, 0.2));
  pool.position.set(bodyX, floorTop + 0.003, zBack + 0.72);
  pool.scale.set(1.75, 1, 1.05);
  pool.renderOrder = 2;
  root.add(pool);

  // ── The vault's body: fascia, seat, chamber and rails ────────────────────
  const fascia = roundedRectShape(body.width, body.height, 0.11);
  const seatHole = new Path();
  seatHole.absarc(seatX - bodyX, 0, seatRadius, 0, Math.PI * 2, true);
  fascia.holes.push(seatHole);
  batch.add("gunmetal", plate(fascia, 0.17, 0.014, 72), bodyX, seatY, face - 0.17);
  const seatDepth = 0.16;
  batch.add(
    "gunmetal",
    outward(merge([
      // The seat's wall and floor, turned true, and the chamber behind them.
      machined([[seatRadius + 0.013, 0], [seatRadius - 0.001, -0.014], [seatRadius - 0.001, -seatDepth]], 96),
      machined([[seatRadius, -seatDepth], [0.435, -seatDepth]], 96),
      machined([[0.4, -seatDepth], [0.4, -seatDepth - 0.64], [0, -seatDepth - 0.64]], 72),
    ])),
    seatX,
    seatY,
    face,
  );
  const ribs = [0.16, 0.34, 0.52].map((back) =>
    machined([[0.4, -seatDepth - back + 0.009], [0.384, -seatDepth - back + 0.009], [0.384, -seatDepth - back - 0.009]], 72));
  batch.add(
    "brass",
    outward(merge([
      // A brass lip round the chamber's mouth, and three ribs inside it.
      machined([[0.435, -seatDepth], [0.435, -seatDepth + 0.014], [0.4, -seatDepth + 0.014], [0.4, -seatDepth - 0.02]], 72),
      ...ribs,
      // Where the door comes to rest when it has rolled aside.
      at(machined([[0.572, 0], [0.568, 0.004], [0.552, 0.004], [0.548, 0]], 72), V.travel, 0, 0),
    ])),
    seatX,
    seatY,
    face,
  );
  // Two brass rails carry the door once it is out of its seat; a lip on each keeps it there.
  const railFrom = seatX - 0.6;
  const railTo = parkX + 0.68;
  const railX = (railFrom + railTo) / 2;
  const railLength = railTo - railFrom;
  for (const side of [-1, 1]) {
    const railY = side < 0 ? seatY - V.radius - 0.055 : seatY + V.radius + 0.005;
    batch.add("brass", block(railLength, 0.05, 0.21, 0.012), railX, railY, face + 0.155);
    batch.add("brass", block(railLength, 0.022, 0.02, 0), railX, side < 0 ? railY + 0.05 : railY - 0.022, face + 0.25);
    for (const x of [seatX - 0.36, seatX + 0.36, parkX - 0.3, parkX + 0.42]) {
      batch.add("gunmetal", block(0.07, 0.05, 0.05, 0), x, railY, face + 0.025);
    }
  }
  // Keepers round the seat: each locking bar slides home between two cheeks.
  const keepers: BufferGeometry[] = [];
  for (let bolt = 0; bolt < BOLTS; bolt++) {
    const keeper = merge([
      new BoxGeometry(0.09, 0.016, 0.045).translate(0.632, 0.033, 0.0225),
      new BoxGeometry(0.09, 0.016, 0.045).translate(0.632, -0.033, 0.0225),
      new BoxGeometry(0.014, 0.082, 0.045).translate(0.684, 0, 0.0225),
    ]);
    keepers.push(keeper.rotateZ((bolt * Math.PI * 2) / BOLTS));
  }
  batch.add("brass", merge(keepers), seatX, seatY, face);

  // ── The round door ───────────────────────────────────────────────────────
  // Local z runs from its back (0) to its rim (0.16); shut, the rim sits flush with the fascia.
  const seat = new Vector3(seatX, seatY, face - 0.155);
  const door = new Group();
  door.position.copy(seat);
  root.add(door);
  indoors(
    new Mesh(
      outward(merge([
        machined([[0, 0], [0.544, 0], [0.55, 0.006], [0.55, 0.148], [0.538, 0.16]], 96),
        machined([[0.49, 0.15], [0.24, 0.15], [0.228, 0.166], [0.118, 0.166], [0.108, 0.14], [0, 0.14]], 96),
      ])),
      materials.titanium,
    ),
    door,
  );
  // A band of brass on its rim.
  indoors(new Mesh(outward(machined([[0.538, 0.16], [0.5, 0.16], [0.49, 0.15]], 96)), materials.brass), door);
  // Each bar runs under two straps; the straps stay, the bar slides. Between
  // the bars the face is held down by cap screws.
  const fixings: BufferGeometry[] = [];
  for (let bolt = 0; bolt < BOLTS; bolt++) {
    const turn = (bolt * Math.PI * 2) / BOLTS;
    for (const radius of [0.345, 0.47]) {
      fixings.push(new BoxGeometry(0.024, 0.078, 0.05).translate(radius, 0, 0.175).rotateZ(turn));
    }
    fixings.push(
      outward(new CylinderGeometry(0.017, 0.017, 0.012, 14)).translate(0.43, 0, 0.156).rotateZ(turn + Math.PI / BOLTS),
    );
  }
  indoors(new Mesh(merge(fixings), materials.gunmetal), door);
  // Marks round the dial stay with the door, so the dial is seen to turn against them.
  const marks: BufferGeometry[] = [];
  for (let mark = 0; mark < 24; mark++) {
    const long = mark % 6 === 0;
    marks.push(
      new BoxGeometry(long ? 0.03 : 0.016, 0.005, 0.004)
        .translate(long ? 0.146 : 0.139, 0, 0.168)
        .rotateZ((mark * Math.PI * 2) / 24),
    );
  }
  indoors(new Mesh(merge(marks), materials.brass), door);
  const bolts = indoors(
    new InstancedMesh(new RoundedBoxGeometry(0.3, 0.044, 0.03, 2, 0.007).translate(0, 0, 0.177), materials.brass, BOLTS),
    door,
  );
  bolts.instanceMatrix.setUsage(DynamicDrawUsage);
  const boltMatrix = new Matrix4();
  const boltTurn = new Matrix4();
  const throwBolts = (thrown: (index: number) => number) => {
    for (let bolt = 0; bolt < BOLTS; bolt++) {
      const reach = BOLT_DRAWN + Math.min(1, Math.max(0, thrown(bolt))) * BOLT_THROW;
      boltMatrix.makeTranslation(reach, 0, 0).premultiply(boltTurn.makeRotationZ((bolt * Math.PI * 2) / BOLTS));
      bolts.setMatrixAt(bolt, boltMatrix);
    }
    bolts.instanceMatrix.needsUpdate = true;
  };
  throwBolts(() => 1);

  // Handwheel, dial and key turn as one.
  const wheel = new Group();
  door.add(wheel);
  const spokes: BufferGeometry[] = [];
  for (let spoke = 0; spoke < 5; spoke++) {
    spokes.push(
      new CylinderGeometry(0.009, 0.009, 0.092, 8)
        .rotateX(Math.atan2(0.027, 0.087))
        .translate(0, 0.1615, 0.1865)
        .rotateZ((spoke * Math.PI * 2) / 5),
    );
  }
  indoors(
    new Mesh(
      merge([
        outward(machined([[0.118, 0.166], [0.118, 0.18], [0.1, 0.18], [0.1, 0.143]], 64)),
        new TorusGeometry(0.205, 0.0125, 10, 64).translate(0, 0, 0.2),
        ...spokes,
      ]),
      materials.brass,
    ),
    wheel,
  );
  // The owner's key, as a sign of light in the dial: a ring bow, a stem and two bits.
  const bow = new Shape();
  bow.absarc(0, 0.034, 0.032, 0, Math.PI * 2, false);
  const eye = new Path();
  eye.absarc(0, 0.034, 0.016, 0, Math.PI * 2, true);
  bow.holes.push(eye);
  const bar = (left: number, bottom: number, right: number, top: number) => {
    const shape = new Shape();
    shape.moveTo(left, bottom);
    shape.lineTo(right, bottom);
    shape.lineTo(right, top);
    shape.lineTo(left, top);
    shape.closePath();
    return shape;
  };
  const keyShapes = [bow, bar(-0.0075, -0.062, 0.0075, 0.008), bar(0.0075, -0.062, 0.03, -0.047), bar(0.0075, -0.037, 0.024, -0.024)];
  const keyMesh = new Mesh(
    new ExtrudeGeometry(keyShapes, { depth: 0.006, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, 0.142),
    createGlowMaterial(C.gold, 1.2),
  );
  wheel.add(keyMesh);

  // ── The chamber's capsule ────────────────────────────────────────────────
  const capsuleZ = face - seatDepth - 0.32;
  batch.add(
    "brass",
    merge([
      machined([[0.03, -0.4], [0.03, -0.262], [0.115, -0.262], [0.115, -0.215], [0.1, -0.21], [0, -0.21]], 40),
      machined([[0, 0.21], [0.1, 0.21], [0.115, 0.215], [0.115, 0.262], [0.03, 0.262], [0.03, 0.4]], 40),
    ]),
    seatX,
    seatY,
    capsuleZ,
  );
  const capsuleGlass = new Mesh(new CylinderGeometry(0.1, 0.1, 0.42, 40, 1, true), materials.glass);
  capsuleGlass.position.set(seatX, seatY, capsuleZ);
  capsuleGlass.renderOrder = 1;
  root.add(capsuleGlass);
  // The data crystal: a six-sided point, cut flat so every facet reads as it turns.
  const gem = createGemMaterial("#c9f6ff", "#2fc3ff", 1);
  const cut = merge([
    new ConeGeometry(0.07, 0.125, 6, 1, true).translate(0, 0.0875, 0),
    new CylinderGeometry(0.07, 0.07, 0.05, 6, 1, true),
    new ConeGeometry(0.07, 0.125, 6, 1, true).rotateX(Math.PI).translate(0, -0.0875, 0),
  ]);
  cut.computeVertexNormals();
  const crystal = new Mesh(cut, gem);
  crystal.position.set(seatX, seatY, capsuleZ);
  root.add(crystal);
  const chamberGlow = createGlowMaterial(C.cyan, 0);
  const halo = new Mesh(outward(machined([[0.3, -seatDepth - 0.632], [0.265, -seatDepth - 0.632]], 64)), chamberGlow);
  halo.position.set(seatX, seatY, face);
  root.add(halo);
  // When the door is open, the chamber's light falls on the floor below it.
  const spill = createGroundGlowMaterial("#2fc3ff", 0);
  const spillMesh = new Mesh(new CircleGeometry(1, 40).rotateX(-HALF_PI), spill);
  spillMesh.position.set(seatX, floorTop + 0.004, zBack + 0.5);
  spillMesh.scale.set(0.8, 1, 0.6);
  spillMesh.renderOrder = 2;
  root.add(spillMesh);

  // ── The seals ────────────────────────────────────────────────────────────
  // Round the capsule: a lattice that hides the crystal from everyone but its owner.
  const aura = createLatticeMaterial(time, { line: C.gold, node: C.cyan, intensity: 0.85, width: 0.7, radius: 0.3, veil: 0.9, rim: 0.5 });
  const auraMesh = new Mesh(lattice(new IcosahedronGeometry(0.3, 2)), aura);
  auraMesh.position.set(seatX, seatY, capsuleZ);
  auraMesh.scale.set(1, 1.14, 1);
  auraMesh.renderOrder = 3;
  root.add(auraMesh);
  // Over the shut door: the cap of a wide sphere, resting on the door's rim.
  const domeRise = 0.16;
  const domeRadius = (V.radius * V.radius + domeRise * domeRise) / (2 * domeRise);
  const doorSeal = createLatticeMaterial(time, { line: C.gold, node: C.cyan, intensity: 0.8, radius: V.radius, veil: 0.28, rim: 1 });
  const dome = new Mesh(
    lattice(new IcosahedronGeometry(domeRadius, 5), (x, y, z) => z > 0 && Math.hypot(x, y) < V.radius + 0.09),
    doorSeal,
  );
  dome.position.set(seatX, seatY, face + 0.012 - (domeRadius - domeRise));
  dome.renderOrder = 3;
  root.add(dome);
  // Across the flat's bay of the facade, between its piers: what the estate sees of it.
  const bay = { width: 3.2, height: 2.72 };
  const baySeal = createLatticeMaterial(time, {
    line: C.gold,
    node: C.cyan,
    intensity: 1.1,
    radius: Math.hypot(bay.width, bay.height) / 2,
    veil: 0.16,
    fog: kit.fog,
  });
  baySeal.uniforms.uSeal.value = 0;
  const bayMesh = new Mesh(latticeSheet(bay.width, bay.height, 12), baySeal);
  bayMesh.position.set(cx, y0 + 0.03 + bay.height / 2, site.frontZ + 0.37);
  bayMesh.renderOrder = 2;
  root.add(bayMesh);

  // A look from outside comes down the hall and stops at whichever seal it meets first.
  const sight = [
    new Vector3(cx - 0.2, ceiling - 0.22, zFront - 0.5),
    new Vector3(cx - 0.3, ceiling - 0.3, zBack + 2.6),
    new Vector3(seatX + 0.16, seatY + 0.72, zBack + 0.9),
    new Vector3(seatX, seatY + 0.1, face + 0.19),
    new Vector3(seatX, seatY + 0.04, capsuleZ + 0.3),
  ];
  const gaze = createFlowMaterial(time, { color: C.moonlight, intensity: 1.3, packets: 1, speed: 0.15, rail: 0, tail: 7 });
  const gazeMesh = new Mesh(tube(sight, 0.011, 80, 6), gaze);
  gazeMesh.renderOrder = 3;
  gazeMesh.frustumCulled = false;
  root.add(gazeMesh);
  const along = (points: Vector3[]) => new CatmullRomCurve3(points, false, "centripetal").getLength();
  const toDoor = along(sight.slice(0, -1)) / along(sight);

  root.add(new Mesh(merge(practicals), createGlowMaterial(C.warm, 1.5)));

  return {
    door,
    seat,
    wheel,
    throwBolts,
    keyGlyph: keyMesh.material,
    doorSeal,
    aura,
    crystal,
    gem,
    chamberGlow,
    spill,
    baySeal,
    gaze,
    gazeReach: { door: toDoor, capsule: 1 },
    anchors: {
      // Lamps hang clear of every surface, or the nearest one would burn out,
      // and well back from the front door, whose frame would catch their glare.
      entry: new Vector3(cx, y0 + 1.7, zFront - 2.2),
      hall: new Vector3(cx, y0 + 1.5, zBack + 2.8),
      capsule: new Vector3(seatX, seatY + 0.02, capsuleZ + 0.1),
    },
  };
}
