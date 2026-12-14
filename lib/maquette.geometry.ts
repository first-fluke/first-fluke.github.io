import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Path,
  Shape,
  TubeGeometry,
  Vector2,
  type Material,
  type Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Building parts for the architecture maquettes: chamfered slabs and blocks,
 * extruded profiles, arches, window frames, louvres, tubes, lathe-turned and
 * machined forms, and lattices of light. Scenes collect parts in a
 * `GeometryBatch`, which merges everything of one material into a single draw
 * call.
 */

/** Rounded rectangle on the XY plane, centred on the origin. */
export function roundedRectShape(width: number, height: number, radius: number): Shape {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  const x = -width / 2;
  const y = -height / 2;
  const shape = new Shape();
  if (r === 0) {
    shape.moveTo(x, y);
    shape.lineTo(x + width, y);
    shape.lineTo(x + width, y + height);
    shape.lineTo(x, y + height);
    shape.closePath();
    return shape;
  }
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.absarc(x + width - r, y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x + width, y + height - r);
  shape.absarc(x + width - r, y + height - r, r, 0, Math.PI / 2, false);
  shape.lineTo(x + r, y + height);
  shape.absarc(x + r, y + height - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(x, y + r);
  shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
}

/**
 * A slab lying flat: a rounded-rectangle footprint (width on X, depth on Z)
 * raised to `height`, with every edge chamfered. Its base sits on y = 0.
 */
export function slab(width: number, depth: number, height: number, radius = 0.08, bevel = 0.03): BufferGeometry {
  const b = Math.max(0, Math.min(bevel, height * 0.45, width * 0.45, depth * 0.45));
  const geometry = new ExtrudeGeometry(
    roundedRectShape(width - 2 * b, depth - 2 * b, Math.max(0, radius - b)),
    {
      depth: height - 2 * b,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      curveSegments: 5,
      steps: 1,
    },
  );
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, b, 0);
  return geometry;
}

/** A slab with a rounded-rectangle opening cut through it (a courtyard, a shaft, a roof light). */
export function slabWithOpening(
  width: number,
  depth: number,
  height: number,
  opening: { x: number; z: number; width: number; depth: number; radius?: number },
  radius = 0.08,
  bevel = 0.03,
): BufferGeometry {
  const b = Math.max(0, Math.min(bevel, height * 0.45));
  const shape = roundedRectShape(width - 2 * b, depth - 2 * b, Math.max(0, radius - b));
  const hole = new Path();
  const cut = roundedRectShape(opening.width + 2 * b, opening.depth + 2 * b, (opening.radius ?? 0.05) + b);
  hole.setFromPoints(cut.getPoints(5).map((point) => new Vector2(point.x + opening.x, point.y - opening.z)));
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - 2 * b,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 5,
    steps: 1,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, b, 0);
  return geometry;
}

/**
 * A slab of any outline. The shape is drawn in plan: its x is the slab's x
 * and its y runs towards the back (-z), as in `slabWithOpening`. Sides stay
 * square, so slabs of one outline stack without a seam.
 */
export function footprint(outline: Shape, height: number): BufferGeometry {
  const geometry = new ExtrudeGeometry(outline, { depth: height, bevelEnabled: false, curveSegments: 5, steps: 1 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/**
 * A plate cut from an outline drawn on the XY plane, holes and all: its back
 * lies on z = 0 and its chamfered face looks down +Z.
 */
export function plate(outline: Shape, thickness: number, bevel = 0, curveSegments = 12): BufferGeometry {
  const b = Math.max(0, Math.min(bevel, thickness * 0.45));
  const geometry = new ExtrudeGeometry(outline, {
    depth: thickness - 2 * b,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 1,
    curveSegments,
    steps: 1,
  });
  geometry.translate(0, 0, b);
  return geometry;
}

/**
 * A chamfered block standing on y = 0. Members too thin for a chamfer to show
 * (mullions, rails) are plain prisms, which keeps a facade to a few thousand
 * triangles.
 */
export function block(width: number, height: number, depth: number, radius = 0.04): BufferGeometry {
  const r = Math.min(radius, width / 2, height / 2, depth / 2);
  const geometry = r < 0.012
    ? new BoxGeometry(width, height, depth)
    : new RoundedBoxGeometry(width, height, depth, 2, r);
  geometry.translate(0, height / 2, 0);
  return geometry;
}

/** A closed profile drawn on the XY plane, extruded along Z and centred on it. */
export function profile(points: Array<[number, number]>, depth: number, bevel = 0): BufferGeometry {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const b = Math.max(0, Math.min(bevel, depth * 0.45));
  const geometry = new ExtrudeGeometry(shape, {
    depth: depth - 2 * b,
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: 4,
    steps: 1,
  });
  geometry.translate(0, 0, -(depth - 2 * b) / 2);
  return geometry;
}

/**
 * An arch standing on y = 0 in the XY plane: two legs and a half-ellipse over
 * them, `thickness` wide in section and `depth` deep along Z.
 */
export function arch(halfWidth: number, rise: number, thickness: number, depth: number, leg = 0): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(-halfWidth, 0);
  shape.lineTo(-halfWidth, leg);
  shape.absellipse(0, leg, halfWidth, rise, Math.PI, 0, true);
  shape.lineTo(halfWidth, 0);
  shape.lineTo(halfWidth - thickness, 0);
  shape.lineTo(halfWidth - thickness, leg);
  shape.absellipse(0, leg, halfWidth - thickness, rise - thickness, 0, Math.PI, false);
  shape.lineTo(-halfWidth + thickness, 0);
  shape.closePath();
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 20,
    steps: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

/** A half-cylinder shell over the Z axis: the glass of a vaulted canopy. */
export function vault(halfWidth: number, rise: number, length: number, leg = 0, segments = 24): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const ring: Array<[number, number, number, number]> = [];
  for (let i = 0; i <= segments; i++) {
    const angle = Math.PI - (i / segments) * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const nx = cos / halfWidth;
    const ny = sin / rise;
    const length2 = Math.hypot(nx, ny) || 1;
    ring.push([cos * halfWidth, leg + sin * rise, nx / length2, ny / length2]);
  }
  const profilePoints: Array<[number, number, number, number]> = leg > 0
    ? [[-halfWidth, 0, -1, 0], ...ring, [halfWidth, 0, 1, 0]]
    : ring;
  const count = profilePoints.length - 1;
  for (let i = 0; i < count; i++) {
    const [x0, y0, nx0, ny0] = profilePoints[i];
    const [x1, y1, nx1, ny1] = profilePoints[i + 1];
    const u0 = i / count;
    const u1 = (i + 1) / count;
    const z0 = -length / 2;
    const z1 = length / 2;
    positions.push(x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y0, z1);
    normals.push(nx0, ny0, 0, nx1, ny1, 0, nx1, ny1, 0, nx0, ny0, 0, nx1, ny1, 0, nx0, ny0, 0);
    uvs.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  return geometry;
}

/** A window frame with mullions on the XY plane, centred, `depth` deep on Z. */
export function mullions(
  width: number,
  height: number,
  columns: number,
  rows: number,
  bar = 0.06,
  depth = 0.08,
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const upright = (x: number, thickness: number) =>
    parts.push(new BoxGeometry(thickness, height, depth).translate(x, 0, 0));
  const rail = (y: number, thickness: number) =>
    parts.push(new BoxGeometry(width, thickness, depth).translate(0, y, 0));
  upright(-width / 2 + bar / 2, bar);
  upright(width / 2 - bar / 2, bar);
  rail(-height / 2 + bar / 2, bar);
  rail(height / 2 - bar / 2, bar);
  for (let c = 1; c < columns; c++) upright(-width / 2 + (width * c) / columns, bar * 0.7);
  for (let r = 1; r < rows; r++) rail(-height / 2 + (height * r) / rows, bar * 0.7);
  return merge(parts);
}

/**
 * A bank of slats on the XY plane, centred: horizontal slats stacked on Y, or
 * vertical fins spaced on X. Each slat is tilted like a cooling louvre.
 */
export function louvers(
  width: number,
  height: number,
  count: number,
  slat = 0.16,
  tilt = 0.5,
  vertical = false,
): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    if (vertical) {
      const fin = new BoxGeometry(0.022, height, slat);
      fin.rotateY(tilt);
      fin.translate(-width / 2 + t * width, 0, 0);
      parts.push(fin);
    } else {
      const blade = new BoxGeometry(width, 0.022, slat);
      blade.rotateX(tilt);
      blade.translate(0, -height / 2 + t * height, 0);
      parts.push(blade);
    }
  }
  return merge(parts);
}

/** A round tube through the points, as a smooth centripetal spline. */
export function tube(
  points: Vector3[],
  radius: number,
  segments = 64,
  radial = 6,
  closed = false,
): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points, closed, "centripetal"), segments, radius, radial, closed);
}

/** A form turned on a lathe around the Y axis from `[radius, y]` pairs. */
export function lathe(points: Array<[number, number]>, segments = 28): BufferGeometry {
  return new LatheGeometry(points.map(([radius, y]) => new Vector2(radius, y)), segments);
}

/**
 * A form machined on a lathe around the Y axis from `[radius, y]` pairs. Unlike
 * `lathe`, every band keeps its own flat shading, so steps and chamfers stay
 * crisp. A band faces outward when the profile climbs and inward when it
 * descends; a level band faces up when the profile runs towards the axis and
 * down when it runs away from it.
 */
export function machined(points: Array<[number, number]>, segments = 48): BufferGeometry {
  const bands: BufferGeometry[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [r0, y0] = points[i];
    const [r1, y1] = points[i + 1];
    bands.push(new LatheGeometry([new Vector2(r0, y0), new Vector2(r1, y1)], segments));
  }
  return merge(bands);
}

/** Lay a part made around the Y axis on its side, so that axis points out of a wall, along +Z. */
export function outward(geometry: BufferGeometry): BufferGeometry {
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

/** A flat ring (annulus) lying on the XZ plane, `height` tall, base on y = 0. */
export function ring(inner: number, outer: number, height: number, segments = 48): BufferGeometry {
  const shape = new Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: segments, steps: 1 });
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** Digits for a block number, as solid extruded numerals standing on the XY plane. */
export function numerals(text: string, height: number, depth: number): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const stroke = height * 0.17;
  const advance = height * 0.66;
  let cursor = 0;
  for (const char of text) {
    let shape: Shape;
    let glyphWidth = advance * 0.72;
    if (char === "1") {
      glyphWidth = stroke * 2.1;
      shape = new Shape([
        new Vector2(glyphWidth - stroke, 0),
        new Vector2(glyphWidth, 0),
        new Vector2(glyphWidth, height),
        new Vector2(glyphWidth - stroke * 0.9, height),
        new Vector2(0, height * 0.8),
        new Vector2(0, height * 0.64),
        new Vector2(glyphWidth - stroke, height * 0.76),
      ]);
    } else {
      const shift = (point: Vector2) => new Vector2(point.x + glyphWidth / 2, point.y + height / 2);
      const counter = glyphWidth - stroke * 2;
      shape = new Shape(roundedRectShape(glyphWidth, height, glyphWidth * 0.48).getPoints(6).map(shift));
      shape.holes.push(
        new Path(roundedRectShape(counter, height - stroke * 2, counter * 0.48).getPoints(6).map(shift).reverse()),
      );
    }
    const glyph = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6, steps: 1 });
    glyph.translate(cursor, 0, 0);
    parts.push(glyph);
    cursor += glyphWidth + stroke * 0.9;
  }
  const geometry = merge(parts);
  geometry.translate(-(cursor - stroke * 0.9) / 2, 0, -depth / 2);
  return geometry;
}

/**
 * An upright strip of light from (x0, z0) to (x1, z1), `height` tall from `y`.
 * Its u runs along the strip in world units and v up it, for the fence shader.
 */
export function fence(x0: number, z0: number, x1: number, z1: number, y: number, height: number): BufferGeometry {
  const length = Math.hypot(x1 - x0, z1 - z0) || 1;
  const nx = (z1 - z0) / length;
  const nz = -(x1 - x0) / length;
  const top = y + height;
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([x0, y, z0, x1, y, z1, x1, top, z1, x0, y, z0, x1, top, z1, x0, top, z0], 3),
  );
  geometry.setAttribute("normal", new Float32BufferAttribute(Array.from({ length: 6 }, () => [nx, 0, nz]).flat(), 3));
  geometry.setAttribute("uv", new Float32BufferAttribute([0, 0, length, 0, length, 1, 0, 0, length, 1, 0, 1], 2));
  return geometry;
}

/**
 * A monitor face on the XY plane, centred, looking down +Z. The whole part of
 * its u coordinate tells the screen shader which picture to draw.
 */
export function screen(width: number, height: number, kind: number): BufferGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const u0 = kind + 0.002;
  const u1 = kind + 0.998;
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([-hw, -hh, 0, hw, -hh, 0, hw, hh, 0, -hw, -hh, 0, hw, hh, 0, -hw, hh, 0], 3),
  );
  geometry.setAttribute("normal", new Float32BufferAttribute(Array.from({ length: 6 }, () => [0, 0, 1]).flat(), 3));
  geometry.setAttribute("uv", new Float32BufferAttribute([u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1], 2));
  return geometry;
}

/** An open cone of lit air hanging from a lamp at y = 0 down to `height` below; v is 1 at the lamp. */
export function lightCone(lampRadius: number, floorRadius: number, height: number, segments = 20): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const slope = (floorRadius - lampRadius) / height;
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;
    const corners: Array<[number, number]> = [[a0, 0], [a1, 0], [a1, 1], [a0, 0], [a1, 1], [a0, 1]];
    for (const [angle, v] of corners) {
      const radius = v === 1 ? lampRadius : floorRadius;
      positions.push(Math.cos(angle) * radius, v === 1 ? 0 : -height, Math.sin(angle) * radius);
      const length = Math.hypot(1, slope);
      normals.push(Math.cos(angle) / length, slope / length, Math.sin(angle) / length);
      uvs.push(i / segments, v);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  return geometry;
}

/**
 * Prepare a mesh for the lattice shader, which draws light along the edges of
 * every triangle: each corner is named in `uv`. `keep` drops the triangles
 * whose centre it rejects (to cut a dome from a sphere, say).
 */
export function lattice(
  source: BufferGeometry,
  keep?: (x: number, y: number, z: number) => boolean,
): BufferGeometry {
  const flat = source.index ? source.toNonIndexed() : source;
  const from = flat.getAttribute("position");
  const positions: number[] = [];
  const corners: number[] = [];
  for (let i = 0; i + 2 < from.count; i += 3) {
    const cx = (from.getX(i) + from.getX(i + 1) + from.getX(i + 2)) / 3;
    const cy = (from.getY(i) + from.getY(i + 1) + from.getY(i + 2)) / 3;
    const cz = (from.getZ(i) + from.getZ(i + 1) + from.getZ(i + 2)) / 3;
    if (keep && !keep(cx, cy, cz)) continue;
    for (let corner = 0; corner < 3; corner++) {
      positions.push(from.getX(i + corner), from.getY(i + corner), from.getZ(i + corner));
    }
    corners.push(1, 0, 0, 1, 0, 0);
  }
  if (flat !== source) flat.dispose();
  source.dispose();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(corners, 2));
  return geometry;
}

/** A flat sheet of near-equilateral triangles on the XY plane, centred, for the lattice shader. */
export function latticeSheet(width: number, height: number, columns: number): BufferGeometry {
  const cell = width / columns;
  const rows = Math.max(1, Math.round(height / (cell * 0.866)));
  const rise = height / rows;
  const positions: number[] = [];
  // Points stand a cell apart, every other row shifted by half a cell; a point
  // that would fall outside the sheet is held on its side, which stays straight.
  const point = (x: number, row: number) => {
    positions.push(Math.min(columns, Math.max(0, x)) * cell - width / 2, row * rise - height / 2, 0);
  };
  for (let row = 0; row < rows; row++) {
    const shifted = row % 2 === 1;
    for (let column = 0; column <= columns; column++) {
      if (shifted) {
        point(column - 0.5, row);
        point(column + 0.5, row);
        point(column, row + 1);
        if (column < columns) {
          point(column + 0.5, row);
          point(column + 1, row + 1);
          point(column, row + 1);
        }
      } else {
        if (column < columns) {
          point(column, row);
          point(column + 1, row);
          point(column + 0.5, row + 1);
        }
        point(column, row);
        point(column + 0.5, row + 1);
        point(column - 0.5, row + 1);
      }
    }
  }
  const sheet = new BufferGeometry();
  sheet.setAttribute("position", new Float32BufferAttribute(positions, 3));
  return lattice(sheet);
}

/** Move a part into place: optional turn about Y first, then the offset. */
export function at(geometry: BufferGeometry, x: number, y: number, z: number, rotY = 0): BufferGeometry {
  if (rotY !== 0) geometry.rotateY(rotY);
  geometry.translate(x, y, z);
  return geometry;
}

/** Merge parts into one geometry (position, normal and uv only) and free the parts. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const prepared = parts.map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    for (const name of Object.keys(flat.attributes)) {
      if (name !== "position" && name !== "normal" && name !== "uv") flat.deleteAttribute(name);
    }
    if (flat !== part) part.dispose();
    return flat;
  });
  const merged = mergeGeometries(prepared, false);
  prepared.forEach((part) => part.dispose());
  if (!merged) throw new Error("maquette: could not merge geometries");
  return merged;
}

/**
 * Collects parts by material name and builds one mesh for each, so a whole
 * building costs a handful of draw calls.
 */
export class GeometryBatch<Key extends string> {
  private readonly parts = new Map<Key, BufferGeometry[]>();

  add(key: Key, geometry: BufferGeometry, x = 0, y = 0, z = 0, rotY = 0): this {
    if (rotY !== 0) geometry.rotateY(rotY);
    if (x !== 0 || y !== 0 || z !== 0) geometry.translate(x, y, z);
    const list = this.parts.get(key);
    if (list) list.push(geometry);
    else this.parts.set(key, [geometry]);
    return this;
  }

  /** `flat` names the materials that neither cast nor receive shadows (glass, lights). */
  build(materials: Record<Key, Material>, flat: readonly Key[] = []): Group {
    const group = new Group();
    for (const [key, list] of this.parts) {
      const mesh = new Mesh(merge(list), materials[key]);
      const lit = !flat.includes(key);
      mesh.castShadow = lit;
      mesh.receiveShadow = lit;
      mesh.name = key;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

/**
 * Small lit rectangles (windows, lamps, screens' glow) merged into one mesh.
 * Each keeps its own colour and brightness, above 1 so that it blooms.
 */
export class LightBatch {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  private readonly scratch = new Color();

  /** A rectangle centred on (x, y, z), facing +Z before the turn about Y. */
  add(x: number, y: number, z: number, width: number, height: number, rotY: number, hex: string, intensity: number): this {
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const hw = width / 2;
    const hh = height / 2;
    const corner = (dx: number, dy: number) => {
      this.positions.push(x + dx * cos, y + dy, z - dx * sin);
    };
    corner(-hw, -hh);
    corner(hw, -hh);
    corner(hw, hh);
    corner(-hw, -hh);
    corner(hw, hh);
    corner(-hw, hh);
    this.scratch.set(hex).multiplyScalar(intensity);
    for (let i = 0; i < 6; i++) this.colors.push(this.scratch.r, this.scratch.g, this.scratch.b);
    return this;
  }

  /** A rectangle lying flat, facing up (a lit ceiling seen from below needs `down`). */
  addFlat(x: number, y: number, z: number, width: number, depth: number, hex: string, intensity: number, down = false): this {
    const hw = width / 2;
    const hd = depth / 2;
    const quad: Array<[number, number]> = down
      ? [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, -hd], [hw, hd], [-hw, hd]]
      : [[-hw, hd], [hw, hd], [hw, -hd], [-hw, hd], [hw, -hd], [-hw, -hd]];
    for (const [dx, dz] of quad) this.positions.push(x + dx, y, z + dz);
    this.scratch.set(hex).multiplyScalar(intensity);
    for (let i = 0; i < 6; i++) this.colors.push(this.scratch.r, this.scratch.g, this.scratch.b);
    return this;
  }

  build(): Mesh {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
    mesh.name = "lights";
    return mesh;
  }
}
