import type { Vec2 } from "./math";

// Inner wall of the glass, traced on the photo.
const GLASS: Vec2[] = [
  [1161, 607], [1357, 607], [1357.5, 628], [1350, 645], [1340, 658], [1326, 669], [1312, 680],
  [1297, 692], [1282, 705], [1270.5, 717], [1265.5, 727], [1263.5, 740], [1266, 752], [1280, 763],
  [1300, 776], [1325, 795], [1344, 815], [1354, 835], [1357, 858], [1356, 880.5], [1161, 880.5],
  [1160, 858], [1163, 835], [1172, 815], [1192, 794], [1217, 776], [1237, 763], [1250, 752],
  [1252.5, 740], [1249.5, 727], [1244, 717], [1229, 705], [1212.5, 692], [1198, 680], [1186.5, 669],
  [1173, 658], [1166, 645], [1160.5, 628],
];
export const NECK: Vec2 = [1259.5, 743];
const CELL = 2;
export const CONE = 0.62;

const hit = (x: number, y: number) => {
  let r = false;
  for (let i = 0, j = GLASS.length - 1; i < GLASS.length; j = i++) {
    const [xi, yi] = GLASS[i], [xj, yj] = GLASS[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
};

/** One bulb: finds the surface height that encloses a given amount of sand at any tilt. */
export class Bulb {
  private pts: Float32Array;
  private hist = new Float32Array(400);
  constructor(upper: boolean) {
    const p: number[] = [];
    for (let y = 606; y < 882; y += CELL)
      for (let x = 1158; x < 1360; x += CELL)
        if (y < NECK[1] === upper && hit(x + 1, y + 1)) p.push(x + 1 - NECK[0], y + 1 - NECK[1]);
    this.pts = new Float32Array(p);
  }
  private key(i: number, gx: number, gy: number, slope: number) {
    const x = this.pts[i], y = this.pts[i + 1];
    const t = x * gy - y * gx;
    return x * gx + y * gy - slope * (Math.sqrt(t * t + 16) - 4);
  }
  area(level: number, slope: number) {
    let n = 0;
    for (let i = 0; i < this.pts.length; i += 2) if (this.key(i, 0, 1, slope) > level) n++;
    return n * CELL * CELL;
  }
  level(area: number, gx: number, gy: number, slope: number) {
    const h = this.hist.fill(0);
    for (let i = 0; i < this.pts.length; i += 2) {
      // split each sample over two bins so the level moves continuously
      const k = this.key(i, gx, gy, slope) + 200;
      const b = Math.min(398, Math.max(0, Math.floor(k)));
      const f = k - b;
      h[b] += (1 - f) * CELL * CELL;
      h[b + 1] += f * CELL * CELL;
    }
    let acc = 0;
    for (let b = 399; b >= 0; b--) {
      if (acc + h[b] >= area && h[b] > 0) return b + 0.5 - (area - acc) / h[b] + 0.5 - 200;
      acc += h[b];
    }
    return -200;
  }
}

/** Half width of the glass at height y, for the elliptical rim of the funnel. */
export const halfWidth = (y: number) => {
  let w = 0;
  while (w < 110 && hit(NECK[0] + w, y)) w += 1;
  return Math.max(3, w);
};
