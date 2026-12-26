import type { Part } from "@/lib/lathe";
import { toys, type MachineName } from "@/lib/machines";

/** What a machine is told each step: where the pointer is in its own units (y goes up), and what the page is doing. */
export type World = { mx: number; my: number; near: boolean; held: boolean; over: boolean; on: boolean; dark: number; jolt: number; calm: boolean; time: number };
export type Put = (layer: string, x?: number, y?: number, o?: { turn?: number; sx?: number; sy?: number; alpha?: number; light?: number }) => void;
export type Pen = { put: Put; live: (parts: Part[]) => boolean; rail: (way: number[][], half: number) => void; pin: (x: number, y: number, r: number) => void; /** Darkens what is drawn so far, at night */ dim: (q: number) => void; mix: (a: string, b: string, k: number, size: number, light: number) => void; under: (level: (x: number) => number, paint: () => void) => void };
export type Rig = {
  /** Moves time on. Says whether anything is still going. */
  step(dt: number, w: World): boolean;
  draw(pen: Pen, w: World): void;
  press(w: World): void;
  /** One number that moves when the machine does. The checks read it. */
  p(): number;
  add?(): void;
};

const { sin, cos, atan2, abs, min, max, hypot, PI, sign, exp } = Math;
const clamp = (v: number, a = 0, b = 1) => min(b, max(a, v));

export class Spring {
  v = 0;
  constructor(public x: number, private k: number, private c: number, public to = x) {}
  step(dt: number) { for (let i = 0; i < 4; i++) { this.v += (this.k * (this.to - this.x) - this.c * this.v) * (dt / 4); this.x += this.v * (dt / 4); } return abs(this.v) > 0.004 || abs(this.to - this.x) > 0.002; }
  set(x: number) { this.x = this.to = x; this.v = 0; }
}
/** How bright the lamps are. Low by day, on at night, and they flare when you press. */
export class Lamp {
  flare = 0;
  constructor(private day = 0, private night = 0.85, private fade = 1.6) {}
  step(dt: number) { this.flare *= exp(-dt * this.fade * 2); if (this.flare < 0.004) this.flare = 0; return this.flare > 0; }
  level(w: World) { return this.day + (this.night * 0.5 - this.day) * w.dark + this.flare * (0.55 + 0.35 * w.dark); }
}

/** The light switch: a lamp on a rail and a spring that pushes back. */
function toggle(): Rig {
  const { at, end } = toys.toggle.info, x = new Spring(at[0], 260, 17); let first = true;
  return {
    step(dt, w) { x.to = w.on ? at[1] : at[0]; if (first || w.calm) { x.set(x.to); first = false; } return x.step(dt); },
    press() {},
    draw({ put }, w) { const a = x.x + 27, len = max(8, end - a); put("body", 0, 0, { light: 0.5 * w.dark }); put("spring", a + len / 2, 0, { sx: len / 100 }); put("knob", x.x, 0, { light: w.dark }); },
    p: () => (x.x - at[0]) / (at[1] - at[0]),
  };
}

/** Polygon. Steel balls on a purple road. They roll towards you. */
function polygon(): Rig {
  const { way, r } = toys.polygon.info, at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const track = [cut(way[0], way[1]), ...way.slice(1, -1), cut(way[way.length - 1], way[way.length - 2])];
  const L = at[at.length - 1], START = 8, gap = r * 2 + 0.6, s = Array.from({ length: START }, (_, i) => 60 + i * gap), v: number[] = new Array(START).fill(0), lamp = new Lamp(0, 0.85);
  const seg = (d: number) => { let i = 1; while (i < at.length - 1 && at[i] < d) i++; return i; };
  const spot = (d: number) => { const i = seg(d), k = (d - at[i - 1]) / (at[i] - at[i - 1]); return [way[i - 1][0] + (way[i][0] - way[i - 1][0]) * k, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * k]; };
  let kick = 1, N = START;
  return {
    step(dt, w) {
      lamp.step(dt); if (w.calm) return lamp.flare > 0;
      const a = w.time * 0.55, close = w.near && hypot(w.mx, w.my) < 700, gx = close ? clamp(w.mx / 200, -1, 1) * 620 : cos(a) * 420, gy = close ? clamp(w.my / 200, -1, 1) * 620 : sin(a) * 420, n = 3, q = dt / n;
      for (let z = 0; z < n; z++) {
        for (let i = 0; i < N; i++) { const k = seg(s[i]), l = at[k] - at[k - 1]; v[i] += (((way[k][0] - way[k - 1][0]) * gx + (way[k][1] - way[k - 1][1]) * gy) / l - v[i] * 0.55) * q; s[i] += v[i] * q; }
        for (let i = 0; i < N - 1; i++) { const o = gap - (s[i + 1] - s[i]); if (o > 0) { s[i] -= o / 2; s[i + 1] += o / 2; const d = v[i] - v[i + 1]; if (d > 0) { const c = d * 0.94; v[i] -= c; v[i + 1] += c; } } }
        for (let i = 0; i < N; i++) if (s[i] < r + i * gap) { s[i] = r + i * gap; if (v[i] < 0) v[i] *= -0.35; }
        for (let i = N; i--;) { const e = L - r - (N - 1 - i) * gap; if (s[i] > e) { s[i] = e; if (v[i] > 0) v[i] *= -0.35; } }
      }
      return true;
    },
    press(w) { lamp.flare = 1; if (w.calm) return; kick = s[0] > L - s[N - 1] ? -1 : 1; for (let i = 0; i < N; i++) v[i] += kick * (900 + (kick > 0 ? i : N - i) * 60); },
    draw({ put, rail, dim }, w) { put("body", 0, 0, { light: lamp.level(w) }); dim(0.38 * w.dark * (1 - Math.min(1, lamp.flare))); rail(track, r * 0.62); for (const d of s) { const [x, y] = spot(d); put("ball", x, y); } },
    add() { if (N > START + 2) return; lamp.flare = 1; s.push(min(L - r, s[N - 1] + gap)); v.push(700); N++; },
    p: () => s[0] / 40 + N,
  };
}

/** A payment card. Press it and the lamp says yes. */
function card(): Rig {
  const lamp = new Lamp(0, 0.4, 0.5), down = new Spring(0, 420, 20), tx = new Spring(0, 90, 13), ty = new Spring(0, 90, 13);
  return {
    step(dt, w) {
      down.to = w.held ? 1 : 0; const near = w.over && !w.calm; tx.to = near ? clamp(w.mx / 180, -1, 1) : 0; ty.to = near ? clamp(w.my / 110, -1, 1) : 0;
      if (w.calm) { down.set(0); return lamp.step(dt); } const a = [lamp.step(dt), down.step(dt), tx.step(dt), ty.step(dt)]; return a.some(Boolean);
    },
    press() { lamp.flare = 1.4; },
    draw({ put }, w) { const s = 1 - 0.035 * down.x; put("body", tx.x * 5, ty.x * 4, { sx: s, sy: s, light: lamp.level(w) }); },
    p: () => down.x + lamp.flare,
  };
}

/** Polaris. The north star, with a needle that would rather point at you. */
/** The rails stop short of the wall at an open end */
const cut = (a: number[], b: number[]) => { const l = hypot(b[0] - a[0], b[1] - a[1]), q = Math.min(0.9, 15 / l); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };

function polaris(): Rig {
  const { hub, tips } = toys.polaris.info, lamp = new Lamp(0, 0.2, 0.8), size = new Spring(0, 260, 12); let a = PI / 2, v = 0;
  return {
    step(dt, w) {
      const x = lamp.step(dt), y = size.step(dt); if (w.calm) return x || y;
      const to = w.near ? atan2(w.my - hub[1], w.mx - hub[0]) : PI / 2 + 0.16 * sin(w.time * 0.9);
      let d = (to - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI;
      v += (d * 46 - v * 3.4 + w.jolt * 0.6) * dt; a += v * dt; return true;
    },
    press() { lamp.flare = 1.2; v += 26; size.v -= 1.6; },
    draw({ put, live, rail, pin, dim }, w) { const l = lamp.level(w), s = 1 + 0.4 * size.x, all = { x: hub[0] * s, y: hub[1] * s, night: w.dark, lit: lamp.flare * 0.6 }; put("body", 0, 0, { light: l, sx: s, sy: s }); dim(0.42 * w.dark * (1 - Math.min(1, lamp.flare)));
      for (const [x, y] of tips) { const far = hypot(x - hub[0], y - hub[1]), at = (q: number) => [(hub[0] + ((x - hub[0]) * q) / far) * s, (hub[1] + ((y - hub[1]) * q) / far) * s]; if (far > 90) { rail([at(50), at(far - 30)], 0); for (let q = 62, r = 4.4; q < far - 34; q += 17, r *= 0.9) pin(...(at(q) as [number, number]), r); } } // an engraved line down each arm
      if (!live([{ ...all, kind: "reed", turn: 0, r: 41, inner: 32, n: 48 }, { ...all, kind: "rose", turn: -a * 0.25, r: 32.5 }, { ...all, kind: "needle", turn: -a, s: 0.86 }])) put("needle", hub[0] * s, hub[1] * s, { turn: a, light: l }); },
    p: () => a + size.x,
  };
}

export const rigs: Record<MachineName, () => Rig> = { toggle, polygon, card, polaris };
