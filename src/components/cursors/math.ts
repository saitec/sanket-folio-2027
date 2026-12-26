export type Vec2 = [number, number];
/** x' = a x + c y + e,  y' = b x + d y + f */
export type Affine = [number, number, number, number, number, number];
export type Rect = [number, number, number, number];

export const ID: Affine = [1, 0, 0, 1, 0, 0];
export const move = (x: number, y: number): Affine => [1, 0, 0, 1, x, y];
export const mul = (m: Affine, n: Affine): Affine => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
export const invert = (m: Affine): Affine => {
  const k = 1 / (m[0] * m[3] - m[1] * m[2]);
  return [
    m[3] * k,
    -m[1] * k,
    -m[2] * k,
    m[0] * k,
    (m[2] * m[5] - m[3] * m[4]) * k,
    (m[1] * m[4] - m[0] * m[5]) * k,
  ];
};
export const apply = (m: Affine, [x, y]: Vec2): Vec2 => [
  m[0] * x + m[2] * y + m[4],
  m[1] * x + m[3] * y + m[5],
];
const about = ([x, y]: Vec2, m: Affine) => mul(move(x, y), mul(m, move(-x, -y)));
export const rotate = (c: Vec2, a: number, s = 1): Affine =>
  about(c, [Math.cos(a) * s, Math.sin(a) * s, -Math.sin(a) * s, Math.cos(a) * s, 0, 0]);

export const scale = (c: Vec2, x: number, y: number): Affine => about(c, [x, 0, 0, y, 0, 0]);

/** Maps segment from→pin onto to→pin, stretching along its axis and keeping its width. */
export const stretch = (from: Vec2, to: Vec2, pin: Vec2): Affine => {
  const v0: Vec2 = [from[0] - pin[0], from[1] - pin[1]];
  const v1: Vec2 = [to[0] - pin[0], to[1] - pin[1]];
  const l0 = Math.hypot(...v0);
  const l1 = Math.hypot(...v1);
  const c0 = v0[0] / l0, s0 = v0[1] / l0, c1 = v1[0] / l1, s1 = v1[1] / l1;
  const k = l1 / l0;
  return about(pin, mul([c1, s1, -s1, c1, 0, 0], mul([k, 0, 0, 1, 0, 0], [c0, -s0, s0, c0, 0, 0])));
};

export const bounds = (r: Rect, m: Affine): Rect => {
  const p = [
    apply(m, [r[0], r[1]]),
    apply(m, [r[2], r[1]]),
    apply(m, [r[0], r[3]]),
    apply(m, [r[2], r[3]]),
  ];
  const x = p.map((q) => q[0]);
  const y = p.map((q) => q[1]);
  return [Math.min(...x) - 1, Math.min(...y) - 1, Math.max(...x) + 1, Math.max(...y) + 1];
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export class Spring {
  v = 0;
  target: number;
  constructor(public x: number, private k: number, private c: number) {
    this.target = x;
  }
  step(h: number) {
    this.v += ((this.target - this.x) * this.k - this.v * this.c) * h;
    this.x += this.v * h;
  }
}
