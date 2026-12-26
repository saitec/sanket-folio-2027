/** Two steel rails along a road, for balls to run on. The light comes from the top left, as everywhere else. */
export function rail(ctx: CanvasRenderingContext2D, way: readonly (readonly number[])[], half: number, w = 2.2) {
  const side = (o: number) => way.map((p, i) => {
    const a = way[Math.max(0, i - 1)], b = way[Math.min(way.length - 1, i + 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(u[0], u[1]) || 1, lv = Math.hypot(v[0], v[1]) || 1;
    const n = [-(u[1] / (i ? lu : 1)) - v[1] / (i < way.length - 1 ? lv : 1), u[0] / (i ? lu : 1) + v[0] / (i < way.length - 1 ? lv : 1)], l = Math.hypot(n[0], n[1]) || 1, m = (o * (i && i < way.length - 1 ? 2 / l : 1)) / l; return [p[0] + n[0] * m, p[1] + n[1] * m];
  });
  for (const o of half ? [-half, half] : [0]) strokes(ctx, side(o), w);
}
/** A small steel pin, set in */
export function pin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.05, x, y, r); g.addColorStop(0, "#fff"); g.addColorStop(0.4, "#cfccd6"); g.addColorStop(0.85, "#5d5966"); g.addColorStop(1, "#8f8b99");
  ctx.fillStyle = "rgba(24,0,62,.4)"; ctx.beginPath(); ctx.arc(x + r * 0.35, y + r * 0.5, r * 1.12, 0, 7); ctx.fill();
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
/** Evenly spaced points along a closed line */
export function around(s: number[][], n: number) {
  const l = s.map((p, i) => { const q = s[(i + 1) % s.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), all = l.reduce((a, b) => a + b, 0);
  return Array.from({ length: n }, (_, j) => { let d = (all * j) / n, i = 0; while (d > l[i] && i < l.length - 1) d -= l[i++]; const p = s[i], q = s[(i + 1) % s.length], t = l[i] ? d / l[i] : 0; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; });
}
/** One steel line, lit from the top left */
export function strokes(ctx: CanvasRenderingContext2D, s: number[][], w: number) {
  ctx.save(); ctx.lineJoin = ctx.lineCap = "round";
  for (const [dx, dy, c, q] of [[1.6, 2.2, "rgba(24,0,62,.34)", 1.5], [0, 0, "#77727f", 1], [-0.25, -0.3, "#d9d6df", 0.62], [-0.45, -0.55, "#fff", 0.26]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w * q; ctx.beginPath(); s.forEach(([x, y], i) => ctx[i ? "lineTo" : "moveTo"](x + dx, y + dy)); ctx.stroke(); }
  ctx.restore();
}
