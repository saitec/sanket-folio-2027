import { useEffect, useRef, type PointerEvent } from "react";
import { play } from "tonette";
import land from "../../data/land.json";
import { asset } from "@/lib/asset";
import { lathe, type Lathe, type Part } from "@/lib/lathe";
import { layers, toys } from "@/lib/machines";

/** Money turns the internet, and the internet turns the world. One ball chain, three wheels, and it really does.
    Along the row u goes from the coin to the world. On a phone the row stands up. */
const R = [toys.coin.info.R, toys.net.info.R, toys.world.info.R] as const;
const U = [100, 375, 772] as const; // their middles. Each wheel is wide enough to touch the same two straight lines
const LONG = 994, WIDE = R[2] * 2, PAD = 64, BELT = 9, PITCH = 16.2, IDLE = 30;
const B = R.map((r) => r + BELT);

const { sin, cos, PI, hypot, atan2, abs, min, max, exp, acos } = Math;
const clamp = (v: number, a: number, b: number) => min(b, max(a, v));
const RAD = PI / 180;

/** The way round for the chain: along the top, round the world, back underneath, round the coin. */
const lean = acos((B[0] - B[2]) / (U[2] - U[0])), run = (U[2] - U[0]) * sin(lean);
const legs = [run, B[2] * 2 * lean, run, B[0] * 2 * (PI - lean)], LOOP = legs.reduce((a, b) => a + b);
const BEADS = Math.round(LOOP / PITCH), GAP = LOOP / BEADS;
const onBelt = (d: number): [number, number] => {
  d = ((d % LOOP) + LOOP) % LOOP;
  const nx = cos(lean), ny = sin(lean);
  if (d < legs[0]) return [U[0] + nx * B[0] + ny * d, ny * B[0] - nx * d];
  d -= legs[0]; if (d < legs[1]) { const a = lean - d / B[2]; return [U[2] + cos(a) * B[2], sin(a) * B[2]]; }
  d -= legs[1]; if (d < legs[2]) return [U[2] + nx * B[2] - ny * d, -(ny * B[2] + nx * d)];
  d -= legs[2]; const a = -lean - d / B[0]; return [U[0] + cos(a) * B[0], sin(a) * B[0]];
};

type P3 = [number, number, number];
const onGlobe = (lon: number, lat: number): P3 => [cos(lat * RAD) * sin(lon * RAD), sin(lat * RAD), cos(lat * RAD) * cos(lon * RAD)];
const LAND: P3[] = Array.from({ length: land.length / 2 }, (_, i) => onGlobe(land[i * 2], land[i * 2 + 1]));
const CITIES = ([[72.8, 19], [55.3, 25.2], [-0.1, 51.5], [3.4, 6.5], [-74, 40.7], [-46.6, -23.5], [103.8, 1.3], [121, 14.6], [36.8, -1.3], [-99.1, 19.4], [-122.4, 37.8], [106.8, -6.2], [-58.4, -34.6], [29, 41], [151.2, -33.9], [139.7, 35.7]] as const).map(([a, b]) => onGlobe(a, b));
/** The world time ring, as on a watch: twenty four hours turn inside a ring of cities, and each hour sits by the cities where it is that hour. */
const RING = { globe: 146, hours: [151, 170], city: 184 } as const;
const PLACES = [["Dubai", 4], ["Mumbai", 5.5], ["Bangkok", 7], ["Tokyo", 9], ["Sydney", 10.6], ["Auckland", 12.6], ["Honolulu", 14.4], ["Los Angeles", 16.6], ["New York", 19], ["São Paulo", 21], ["London", 24], ["Lagos", 25.2], ["Istanbul", 26.8]] as const;

type Trip = { a: P3; b: P3; w: number; t: number };

export function Drive() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), m = useRef<ReturnType<typeof start> | null>(null);
  useEffect(() => { const r = (m.current = start(root.current!, canvas.current!)); return () => { r.dispose(); m.current = null; }; }, []);
  const grab = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { if (e.button === 0 && m.current?.grab(e.clientX, e.clientY)) e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: PointerEvent<HTMLElement>) => m.current?.drag(e.clientX, e.clientY),
    onPointerUp: () => m.current?.drop(), onPointerCancel: () => m.current?.drop(),
  };
  return (
    <div ref={root} className="drive">
      <picture><source media="(max-width: 760px)" srcSet={asset("/stills/drive-tall.webp")} /><img src={asset("/stills/drive-wide.webp")} alt="A see-through coin, an @ sign and a globe, joined by one steel chain. Turn the coin and the other two turn." /></picture>
      <canvas ref={canvas} width={2} height={2} aria-hidden />
      <div className="drive-hold" {...grab} />
      <button type="button" className="drive-coin" data-sound="none" aria-label="Turn the coin" {...grab} onClick={(e) => { if (e.detail === 0) m.current?.kick(900); }}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); m.current?.kick(e.key === "ArrowRight" ? 500 : -500); } }} />
    </div>
  );
}

const picture = async (f: string) => { const i = new Image(); i.src = asset(`/toys/${f}.webp`); await i.decode(); return i; };

function start(root: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!, sheets = { coin: layers("coin"), net: layers("net"), world: layers("world"), parts: layers("parts") };
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), isDark = () => document.documentElement.dataset.theme === "dark";
  const pics: Record<string, HTMLImageElement> = {}, glow: Record<string, HTMLImageElement> = {};
  let tall = false, k = 1, W = 1, H = 1, ready = false, seen = false, dead = false, raf = 0, last = 0, dark = isDark() ? 1 : 0;
  let s = 0, v = 0, flare = 0, byHand = false, notch = 0, rung = 0, sent = 0, wait = 0.6, turn = 0;
  let held = -1, was = 0, moved = 0;
  const trips: Trip[] = [], face = [0, 0], spun = [0, 0]; let tool: Lathe | null = null, dial: HTMLCanvasElement | null = null, dialKey = "";

  const load = async () => {
    const day: Promise<void>[] = [], night: (() => Promise<void>)[] = [];
    for (const [n, sheet] of Object.entries(sheets)) for (const [l, i] of Object.entries(sheet)) {
      const f = `${n}-${l}`;
      if (i.glow !== 2) day.push(picture(f).then((p) => { pics[f] = p; }));
      if (i.glow) night.push(() => picture(f + "-glow").then((p) => { glow[f] = p; }, () => {}));
    }
    try { await Promise.all(day); } catch { return; } tool = await lathe(); // the still stays up
    if (dead) return; ready = true; paint(); canvas.dataset.live = ""; wake();
    await Promise.all(night.map((f) => f())); if (!dead) { paint(); wake(); }
  };

  /** From along-the-row to the picture: across on a wide page, downwards on a phone. */
  const at = (u: number, q: number): [number, number] => (tall ? [q, u - LONG / 2] : [u - LONG / 2, -q]);
  const put = (name: string, x: number, y: number, light = 0, a = 0) => {
    const [n, l] = name.split("-") as [keyof typeof sheets, string], f = sheets[n][l];
    ctx.save(); ctx.translate((W / 2 + x) * k, (H / 2 + y) * k); if (a) ctx.rotate(a); ctx.scale(k, k);
    if (pics[name]) ctx.drawImage(pics[name], -f.w / 2, -f.h / 2, f.w, f.h);
    if (light > 0.01 && glow[name]) { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = min(1, light); ctx.drawImage(glow[name], -f.w / 2, -f.h / 2, f.w, f.h); }
    ctx.restore();
  };

  const TILT = 16 * RAD, ct = cos(TILT), st = sin(TILT);
  const see = ([x, y, z]: P3, r: number): P3 => { const c = cos(turn), q = sin(turn), X = x * c + z * q, Z = z * c - x * q; return [X * r, (y * ct - Z * st) * r, y * st + Z * ct]; };
  const globe = () => {
    const [cx, cy] = at(U[2], 0), r = RING.globe;
    ctx.save(); ctx.translate((W / 2 + cx) * k, (H / 2 + cy) * k); ctx.scale(k, k);
    const seenDots = LAND.map((p) => see(p, r));
    const far = `rgba(200,170,255,0.2)`;
    ctx.fillStyle = far; ctx.beginPath(); for (const [x, y, z] of seenDots) if (z < -0.05) { ctx.moveTo(x + 1.6, -y); ctx.arc(x, -y, 1.6, 0, 7); } ctx.fill();
    for (let b = 0; b < 4; b++) { // near the edge they turn away from you
      const lo = b / 4, hi = lo + 0.25, size = 1.7 + b * 0.95;
      if (dark < 0.5) { ctx.fillStyle = "rgba(10,0,30,.4)"; ctx.beginPath(); for (const [x, y, z] of seenDots) if (z >= lo && z < hi) { ctx.moveTo(x + 1.6 + size, -y + 2.2); ctx.arc(x + 1.6, -y + 2.2, size, 0, 7); } ctx.fill(); }
      ctx.fillStyle = `rgba(255,255,255,${0.5 + b * 0.17})`; ctx.beginPath(); for (const [x, y, z] of seenDots) if (z >= lo && (z < hi || b === 3)) { ctx.moveTo(x + size, -y); ctx.arc(x, -y, size, 0, 7); } ctx.fill();
    }
    for (const t of trips) for (let i = 0; i < 26; i++) { // a payment and its tail
      const q = t.t - i * 0.02; if (q < 0 || q > 1) continue;
      const a = sin((1 - q) * t.w) / sin(t.w), b = sin(q * t.w) / sin(t.w), up = 1 + 0.13 * sin(q * PI) * min(1.4, t.w), [x, y, z] = see([t.a[0] * a + t.b[0] * b, t.a[1] * a + t.b[1] * b, t.a[2] * a + t.b[2] * b], r * up);
      if (z < 0.02) continue; const f = 1 - i / 26;
      ctx.fillStyle = `rgba(${i ? "190,110,255" : "245,225,255"},${f * min(1, z * 5)})`; ctx.beginPath(); ctx.arc(x, -y, i ? 1 + 3.1 * f : 5.4, 0, 7); ctx.fill();
    }
    ctx.restore();
  };
  const worldTime = () => {
    const now = new Date(), utc = now.getUTCHours() + now.getUTCMinutes() / 60, size = Math.ceil(404 * k), key = `${size} ${now.getUTCMinutes()} ${dark > 0.5}`;
    if (key !== dialKey) {
      dialKey = key; dial ??= document.createElement("canvas"); dial.width = dial.height = size; const c = dial.getContext("2d")!; c.setTransform(k, 0, 0, k, size / 2, size / 2); const step = 15 * RAD, [h0, h1] = RING.hours, mid = (h0 + h1) / 2;
      c.textAlign = "center"; c.textBaseline = "middle"; c.lineCap = "butt";
      for (let h = 0; h < 24; h++) { // day is pale, night is dark, dawn and dusk between
        const a = (h - utc - 4) * step - PI / 2, day = clamp((cos(((h - 13) / 12) * PI) + 0.35) * 1.6, 0, 1), mixed = [34 + 190 * day, 24 + 178 * day, 62 + 188 * day].map(Math.round);
        c.strokeStyle = `rgb(${mixed})`; c.lineWidth = h1 - h0; c.beginPath(); c.arc(0, 0, mid, a - step / 2 - 0.004, a + step / 2 + 0.004); c.stroke();
        c.save(); c.rotate(a + PI / 2); c.translate(0, -mid); c.fillStyle = day > 0.5 ? "#1c0f33" : "#d9c8ff"; if (h % 2 === 0) { c.font = '500 11px "DM Mono", monospace'; c.fillText(String(h || 24), 0, 0.8); } else { c.beginPath(); c.arc(0, 0, 1.6, 0, 7); c.fill(); } c.restore();
      }
      c.lineWidth = 1; for (const [q, col] of [[h0, "#0a0514aa"], [h1, "#0a0514cc"], [h1 + 1.2, "#ffffff2e"]] as const) { c.strokeStyle = col; c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }
      c.font = '500 9.6px "DM Mono", monospace';
      for (const [name, off] of PLACES) { // each letter stands on the ring by itself
        const home = off === 4; c.fillStyle = home ? "#ebc0ff" : "#ffffffb8"; const wide = 6.1 / RING.city, a0 = (off - 4) * step - ((name.length - 1) / 2) * wide;
        [...name.toUpperCase()].forEach((ch, i) => { c.save(); c.rotate(a0 + i * wide); c.fillText(ch, 0, -RING.city); c.restore(); });
        c.save(); c.rotate((off - 4) * step); c.fillStyle = home ? "#ebc0ff" : "#ffffff90"; c.beginPath(); c.moveTo(0, -h1 - 1.5); c.lineTo(-2.4, -h1 - 6); c.lineTo(2.4, -h1 - 6); if (home) c.fill(); c.restore();
      }
    }
    const [cx, cy] = at(U[2], 0); ctx.drawImage(dial!, (W / 2 + cx) * k - size / 2, (H / 2 + cy) * k - size / 2);
  };
  const paint = () => {
    if (!ready || canvas.width < 3) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); k = canvas.width / W;
    const lit: Part[] = [], night = 0.42 * dark, spin = (i: number) => s / B[i]; // clockwise
    put("world-body", ...at(U[2], 0), night + flare * 0.25); worldTime(); globe(); put("world-lens", ...at(U[2], 0));
    for (const [i, n] of [[1, "net"], [0, "coin"]] as const) {
      const [x, y] = at(U[i], 0), { race, r } = toys[n].info; put(`${n}-body`, x, y, night + flare * (0.45 - 0.15 * i));
      const N = Math.floor((2 * PI * race) / (r * 2.5)), size = r / 13.2, f = sheets.parts.ball; // it runs on ball bearings
      for (let q = 0; q < N; q++) { const a = (q / N) * 2 * PI + spin(i) * 0.42, bx = x + cos(a) * race, by = y + sin(a) * race; ctx.drawImage(pics["parts-ball"], (W / 2 + bx - (f.w / 2) * size) * k, (H / 2 + by - (f.h / 2) * size) * k, f.w * size * k, f.h * size * k); }
      if (!tool) put(`${n}-mark`, x, y, 0.5 * dark + flare * 0.4, spin(i));
      else { // cut steel and enamel, lit as they turn
        const X = W / 2 + x, Y = H / 2 + y, all = { x: X, y: Y, night: dark, lit: flare * 0.8 };
        lit.push({ ...all, kind: "reed", turn: spin(i), r: i ? 98 : 60, inner: i ? 86 : 49, n: i ? 90 : 56 }, { ...all, kind: i ? "weave" : "barley", turn: spin(i), r: i ? 86.5 : 49.5 }, { ...all, kind: i ? "at" : "dollar", turn: face[i] });
      }
    }
    if (tool) tool.draw(ctx, lit, k);
    const f = sheets.parts.bead, p = pics["parts-bead"];
    ctx.strokeStyle = dark > 0.5 ? "#8b8b90" : "#a3a3a8"; ctx.lineWidth = 1.7 * k; ctx.beginPath();
    const beads = Array.from({ length: BEADS }, (_, i) => at(...onBelt(i * GAP + (((s % GAP) + GAP) % GAP))));
    beads.forEach(([x, y], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, (W / 2 + x) * k, (H / 2 + y) * k)); ctx.closePath(); ctx.stroke();
    for (const [x, y] of beads) ctx.drawImage(p, (W / 2 + x - f.w / 2) * k, (H / 2 + y - f.h / 2) * k, f.w * k, f.h * k);
    root.dataset.p = s.toFixed(1);
  };

  const send = (fast: boolean) => {
    const near = CITIES.map((c, i) => [i, see(c, 1)[2]] as const).filter(([, z]) => z > 0.15).map(([i]) => i); if (near.length < 2) return;
    const a = CITIES[near[sent % near.length]], b = CITIES[near[(sent * 3 + 1 + (sent % 2)) % near.length]]; sent++; if (a === b) return;
    trips.push({ a, b, w: acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), t: fast ? 0.06 : 0 });
  };
  const travel = (d: number) => {
    s += d; turn += d / B[2] / 1.6; if (byHand) for (const i of [0, 1]) { face[i] += d / B[i]; spun[i] = clamp(v / B[i], -9, 9); }
    if (!byHand) return;
    notch += abs(d); const now = performance.now();
    if (notch > 46) { notch %= 46; if (now - rung > 48) { rung = now; play("tick", { transpose: clamp(abs(v) / 110, 0, 12) - 3, gain: 0.7 }); } send(true); }
  };
  const tick = (now: number) => {
    raf = 0; const dt = min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
    if (held >= 0) { v += (moved / dt - v) * 0.35; moved = 0; }
    else { const to = calm.matches ? 0 : IDLE; v = to + (v - to) * exp(-dt * 0.95); if (abs(v - to) < 40) byHand = false; travel(v * dt); }
    if (!byHand) for (const i of [0, 1]) { const to = Math.round((face[i] + spun[i] * 0.16) / (2 * PI)) * 2 * PI; spun[i] += ((to - face[i]) * 15 - spun[i] * 4.2) * dt; face[i] += spun[i] * dt; if (calm.matches) face[i] = to; } // left alone, the signs come round to be read
    flare += (clamp((abs(v) - 60) / 900, 0, 1) - flare) * min(1, dt * 6);
    if (!calm.matches && (wait -= dt) < 0) { wait = 1.5; send(false); }
    for (let i = trips.length; i--;) { trips[i].t += dt * (0.55 + flare); if (trips[i].t > 1.5) trips.splice(i, 1); } if (trips.length > 14) trips.splice(0, trips.length - 14);
    const to = isDark() ? 1 : 0; dark = calm.matches || abs(to - dark) < 0.01 ? to : dark + (to - dark) * (1 - exp(-dt * 7));
    paint();
    if (seen && !dead && (!calm.matches || held >= 0 || abs(v) > 2 || trips.length || dark !== to)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (ready && seen && !raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } };

  const fit = () => {
    tall = matchMedia("(max-width: 760px)").matches; W = (tall ? WIDE : LONG) + PAD * 2; H = (tall ? LONG : WIDE) + PAD * 2;
    const q = Math.round(root.clientWidth * min(devicePixelRatio || 1, 2)); if (q > 2) { canvas.width = q; canvas.height = Math.round((q * H) / W); paint(); }
  };
  const size = new ResizeObserver(fit); size.observe(root); fit();
  const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: "80px" }); view.observe(root);
  const theme = new MutationObserver(wake); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  calm.addEventListener("change", wake); load();

  const spot = (X: number, Y: number) => { const b = root.getBoundingClientRect(), z = W / b.width; return [(X - b.left) * z - W / 2, (Y - b.top) * z - H / 2] as const; };
  const read = (X: number, Y: number) => { const [x, y] = spot(X, Y); if (held === 2) return x; const [cx, cy] = at(U[held], 0); return atan2(y - cy, x - cx); };
  return {
    grab(X: number, Y: number) {
      const [x, y] = spot(X, Y); held = U.findIndex((u, i) => { const [cx, cy] = at(u, 0); return hypot(x - cx, y - cy) < R[i] + 16; });
      if (held < 0) return false; was = read(X, Y); moved = 0; byHand = true; wake(); return true;
    },
    drag(X: number, Y: number) {
      if (held < 0) return; const now = read(X, Y); let d = now - was; was = now;
      if (held < 2) { if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; d *= B[held]; } else d *= 1.6;
      moved += d; travel(d); wake();
    },
    drop() { if (held < 0) return; held = -1; v = clamp(v, -2400, 2400); if (abs(v) < 60) { v = 420; } wake(); }, // a tap gives it a push
    kick(f: number) { byHand = true; if (calm.matches) { travel(f / 6); paint(); return; } v = clamp(v + f, -2400, 2400); wake(); },
    dispose() { dead = true; cancelAnimationFrame(raf); size.disconnect(); view.disconnect(); theme.disconnect(); calm.removeEventListener("change", wake); },
  };
}
