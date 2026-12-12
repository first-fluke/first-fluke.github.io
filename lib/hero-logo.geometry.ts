import { BufferAttribute, BufferGeometry, Shape, Vector2 } from "three";

// Cubics fitted to the 50% alpha contour of public/logo.png (1254 × 1254).
// Clockwise from the long upper-right leaf, all four paths meet at (628, 690).
const LEAVES = [
  [
    [707, 552, 740, 496, 781, 360],
    [816, 245, 849, 119, 930, 51],
    [1058, -48, 1164, 81, 1106, 229],
    [1067, 336, 991, 426, 917, 498],
    [840, 564, 760, 643, 628, 690],
  ],
  [
    [759, 723, 831, 762, 901, 816],
    [965, 872, 1018, 954, 1041, 1052],
    [1072, 1174, 989, 1285, 881, 1214],
    [814, 1164, 773, 1064, 741, 978],
    [706, 866, 688, 819, 628, 690],
  ],
  [
    [597, 842, 610, 935, 567, 1038],
    [534, 1117, 453, 1200, 342, 1201],
    [237, 1197, 158, 1109, 149, 1008],
    [140, 888, 212, 800, 290, 763],
    [389, 717, 479, 727, 628, 690],
  ],
  [
    [491, 668, 419, 624, 333, 584],
    [255, 541, 165, 491, 138, 399],
    [107, 282, 193, 183, 311, 222],
    [398, 254, 446, 347, 490, 423],
    [539, 513, 575, 563, 628, 690],
  ],
];

// Fraction of the outline and depth in logo pixels. The widest rings form
// the straight side wall. The bevel rolls into a gently convex polished face.
const PROFILE = [
  [0, 99], [0.25, 97], [0.5, 91], [0.72, 82], [0.87, 73],
  [0.93, 68], [0.965, 62], [0.985, 55], [0.997, 46], [1, 36],
];

export function createLogoGeometry() {
  const positions: number[] = [];
  const indices: number[] = [];
  const profile = [...PROFILE, ...PROFILE.slice().reverse().map(([r, z]) => [r, -z])];

  for (const leaf of LEAVES) {
    const path = new Shape();
    path.moveTo(628, 690);
    for (const [x1, y1, x2, y2, x, y] of leaf) path.bezierCurveTo(x1, y1, x2, y2, x, y);
    const outline = path.getPoints(18);
    outline.pop(); // Closing point duplicates the start.
    const center = outline.reduce((sum, p) => sum.add(p), new Vector2()).divideScalar(outline.length);
    let previous = positions.length / 3;
    for (const [radius, depth] of profile) {
      const start = positions.length / 3;
      if (radius === 0) {
        positions.push(center.x, -center.y, depth);
      } else {
        for (const point of outline) {
          const p = center.clone().lerp(point, radius);
          positions.push(p.x, -p.y, depth);
        }
      }
      if (start !== previous) {
        for (let i = 0; i < outline.length; i++) {
          const j = (i + 1) % outline.length;
          if (start === previous + 1) indices.push(previous, start + j, start + i);
          else if (radius === 0) indices.push(previous + i, previous + j, start);
          else indices.push(previous + i, previous + j, start + i, start + i, previous + j, start + j);
        }
      }
      previous = start;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(indices);
  geometry.translate(-627, 627, 0);
  geometry.scale(0.002, 0.002, 0.002);
  geometry.computeVertexNormals();
  return geometry;
}
