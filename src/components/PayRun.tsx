import { useEffect, useRef, useState, type ReactNode } from "react";
import { play } from "tonette";
import { asset } from "@/lib/asset";
import { rail } from "@/lib/rail";
import { lathe, type Lathe, type Part } from "@/lib/lathe";
import { toys, type ToyName } from "@/lib/machines";
import { useCalm } from "@/lib/theme";
import { Cursors } from "./cursors/Cursors";
import { Machine, type MachineHandle } from "./Machine";

/** Two payments set off together. The one by card stops at three desks, waits a day at each and leaves a little there.
    The other one just goes. Ten steel balls each. A day takes a second and a half. */
const N = 10, R = 10, YES = 0.8, LEG = 0.95, DAY = 1.5, SHAVE = 0.62;
const LEAVE = [YES, YES + LEG + DAY * 0.75, YES + LEG * 2 + DAY * 1.6, YES + LEG * 3 + DAY * 2.45], DONE = LEAVE[3] + LEG + N * 0.05, CHAIN = [0.25, 1.75] as const;
type P2 = [number, number];
type Board = { name: ToyName; x: number; y: number; way: P2[]; at: number[]; marks: number[]; stops: P2[] };
const { hypot, min, max, sin, cos, PI, exp } = Math;
const ease = (v: number) => { const q = min(1, max(0, v)); return q * q * (3 - 2 * q); };

const plan = (tall: boolean) => {
  const board = (name: "paycard" | "paychain" | "paycardtall" | "paychaintall", x: number, y: number): Board => {
    const t = toys[name].info, way = t.way as P2[], at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
    const stops = t.stops as P2[], near = (p: P2) => at[way.reduce((b, q, i) => (hypot(q[0] - p[0], q[1] - p[1]) < hypot(way[b][0] - p[0], way[b][1] - p[1]) ? i : b), 0)];
    return { name, x, y, way, at, stops, marks: [0, ...stops.map(near), at[at.length - 1]] };
  };
  return tall ? { w: 460, h: 880, boards: [board("paycardtall", -112, 0), board("paychaintall", 102, 0)] } : { w: 1180, h: 520, boards: [board("paycard", 0, -128), board("paychain", 0, 146)] };
};
const along = (b: Board, d: number): P2 => { let i = 1; while (i < b.at.length - 1 && b.at[i] < d) i++; const k = min(1, max(0, (d - b.at[i - 1]) / (b.at[i] - b.at[i - 1]))), p = b.way[i - 1], q = b.way[i]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
/** Where ball i sits while it waits: in a heap at the ends, in a ring round the dial at a desk */
const heap = (i: number, turn = 0): P2 => { const inner = i < 3, a = (inner ? (i / 3) * 2 * PI : ((i - 3) / 7) * 2 * PI) + turn, r = inner ? 12 : 33; return [cos(a) * r, sin(a) * r]; };
const round = (i: number, turn = 0): P2 => { const a = (i / N) * 2 * PI + turn; return [cos(a) * 52, sin(a) * 52]; };

export type PayWords = { you: string; shop: string; desks: readonly string[]; card: string; chain: string; press: string; pay: string; again: string; ready: string; note: string };

export function PayRun({ words: t, children }: { words: PayWords; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), view = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), m = useRef<ReturnType<typeof run> | null>(null), card = useRef<MachineHandle>(null), calm = useCalm();
  const [step, setStep] = useState(-1), going = step >= 0 && step < 7; // yes, onchain paid, day 1, day 2, day 3, paid
  useEffect(() => { const r = (m.current = run(box.current!, canvas.current!, setStep)); return () => { r.dispose(); m.current = null; }; }, []);
  const pay = () => {
    if (going) return; // the whole run has to be in sight before anything sets off
    const r = view.current!.getBoundingClientRect(), end = view.current!.querySelector(".credit")!.getBoundingClientRect().top + 14, off = r.top < 0 || end > innerHeight; if (off) scrollBy({ top: r.top < 0 ? r.top - 8 : Math.min(r.top - 8, end - innerHeight), behavior: calm ? "instant" : "smooth" });
    if (calm) { play("success"); m.current?.end(); setStep(7); return; }
    setStep(0); setTimeout(() => m.current?.go(), off ? 750 : 0);
  };
  const day = step >= 5 ? 3 : step >= 4 ? 2 : step >= 3 ? 1 : 0;
  return (
    <div className="payrun">
      <div className="payrun-head">{children}<div className="payrun-top">
        <Machine ref={card} name="card" label={t.press} sound="none" onPress={pay} />
        <button type="button" className="pill" aria-disabled={going} data-sound="none" onClick={() => { if (going) return; card.current?.tap(); pay(); }}>{step === 7 ? t.again : t.pay}</button>
        <Cursors only={5} className="sandglass" play={Math.max(0, step)} />
      </div></div>
      <div className="payrun-view" ref={view}>
      <div className="payrun-board" ref={box}>
        <canvas ref={canvas} width={2} height={2} aria-hidden />
        <div className="payrun-card" data-day={day}><h4>{t.card}</h4><span className="is-you">{t.you}</span>{t.desks.map((d, i) => <span key={d} className="is-desk" data-i={i} data-now={day === i + 1 || (step === 7 && i === 2)}>{d}<i>day {i + 1}</i></span>)}<span className="is-shop">{t.shop}</span></div>
        <div className="payrun-chain"><h4>{t.chain}</h4><span className="is-you">{t.you}</span><span className="is-shop">{t.shop}</span></div>
      </div>
      <div className="payrun-say" role="status">
        <p><b>{t.card}</b> <span data-done={step === 7}>{step < 0 ? t.ready : step < 1 ? "Asking" : step < 3 ? "Approved. The money has not moved" : step < 7 ? `Day ${day}. The shop is waiting` : "Paid, up to three days later"}</span></p>
        <p><b>{t.chain}</b> <span data-done={step >= 2}>{step < 0 ? t.ready : step < 2 ? "Sending" : "Paid, in seconds"}</span></p>
      </div>
      <p className="credit">{t.note}</p>
      </div>
    </div>
  );
}

const picture = async (f: string) => { const i = new Image(); i.src = asset(`/toys/${f}.webp`); await i.decode(); return i; };
function run(box: HTMLElement, canvas: HTMLCanvasElement, tell: (n: number) => void) {
  const ctx = canvas.getContext("2d")!, calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 760px)"), isDark = () => document.documentElement.dataset.theme === "dark";
  let P = plan(narrow.matches), pics: Record<string, HTMLImageElement> = {}, tool: Lathe | null = null, k = 1, raf = 0, last = 0, t = -1, clock = 0, cue = 0, dark = isDark() ? 1 : 0, seen = false, dead = false, asked = false;
  const swing = [0, 0, 0];
  const CUES = [[YES, "accept"], [CHAIN[1] + 0.35, "receive"], [LEAVE[0] + LEG, "count"], [LEAVE[1] + LEG, "count"], [LEAVE[2] + LEG, "count"], [LEAVE[3], "disconnect"], [DONE, "complete"]] as const;
  const load = async () => {
    const mine = P; asked = true;
    try { await Promise.all([...P.boards.flatMap((b) => [`${b.name}-body`, `${b.name}-body-glow`]), "parts-ball"].map(async (f) => { pics[f] ??= await picture(f); })); tool ??= await lathe(); } catch { return; }
    if (!dead && mine === P) { paint(); canvas.dataset.live = ""; wake(); }
  };
  const spring = (x: number, y: number, a: number, night: number) => { // the hairspring breathes: its inner end turns with the wheel, its outer end is pinned
    for (const [dx, dy, col, w] of [[1.1, 1.5, "rgba(10,0,30,.45)", 1.5], [0, 0, night > 0.5 ? "#d9c3ff" : "#5a2bb8", 1.05]] as const) {
      ctx.strokeStyle = col; ctx.lineWidth = w * k; ctx.beginPath();
      for (let i = 0; i <= 130; i++) { const q = i / 130, r = 5 + q * 19, z = q * 5.2 * 2 * PI + a * (1 - q); ctx[i ? "lineTo" : "moveTo"]((x + dx + cos(z) * r) * k, (y + dy + sin(z) * r) * k); }
      ctx.stroke();
    }
  };
  const ball = (x: number, y: number, r: number) => { const f = toys.parts.ball, s = r / 13.2; ctx.drawImage(pics["parts-ball"], (x - (f.w / 2) * s) * k, (y - (f.h / 2) * s) * k, f.w * s * k, f.h * s * k); };
  const paint = () => {
    if (P.boards.some((b) => !pics[`${b.name}-body`]) || !pics["parts-ball"] || canvas.width < 3) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); k = canvas.width / P.w; const now = t < 0 ? 0 : t, lit: Part[] = [];
    P.boards.forEach((b, n) => {
      const X = P.w / 2 + b.x, Y = P.h / 2 + b.y, f = toys[b.name as "paycard"].body, g = pics[`${b.name}-body-glow`];
      ctx.drawImage(pics[`${b.name}-body`], (X - f.w / 2) * k, (Y - f.h / 2) * k, f.w * k, f.h * k);
      const burn = 0.14 * dark + (n ? exp(-(max(0, now - CHAIN[1]) ** 2) * 2) * (now > CHAIN[1] ? 0.5 : 0) : 0); if (burn > 0.01 && g) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = min(1, burn); ctx.drawImage(g, (X - f.w / 2) * k, (Y - f.h / 2) * k, f.w * k, f.h * k); ctx.restore(); }
      if (n) { const e = b.marks[1]; ctx.save(); ctx.setTransform(k, 0, 0, k, X * k, Y * k); rail(ctx, [along(b, 52), along(b, e - 52)].map(([x, y]) => [x, -y]), 7); ctx.restore(); }
      [b.way[0], b.way[b.way.length - 1]].forEach(([x, y]) => lit.push({ kind: "reed", x: X + x, y: Y - y, turn: 0, r: 62, inner: 55, n: 84, night: dark }));
      b.stops.forEach(([x, y], i) => { lit.push({ kind: "rose", x: X + x, y: Y - y, turn: 0, r: 29, night: dark }); lit.push({ kind: "balance", x: X + x, y: Y - y, turn: swing[i], night: dark, s: 1.2 }); });
    });
    tool?.draw(ctx, lit, k);
    P.boards[0].stops.forEach(([x, y], i) => spring(P.w / 2 + P.boards[0].x + x, P.h / 2 + P.boards[0].y - y, swing[i], dark));
    P.boards.forEach((b, n) => {
      const X = P.w / 2 + b.x, Y = P.h / 2 + b.y, leave: readonly number[] = n ? [CHAIN[0]] : LEAVE, leg = n ? CHAIN[1] - CHAIN[0] : LEG, last_ = b.marks.length - 1;
      if (!n) b.stops.forEach(([x, y], s) => { for (let i = 0; i < N; i++) { const q = ease((now - leave[s + 1] - i * 0.05) / 0.3); if (q > 0.02) { const [a, c] = round(i, 0.3); ball(X + x + a, Y - y - c, 3.7 * q); } } }); // what stays behind
      const spot = (s: number, i: number): P2 => { const c = along(b, b.marks[s]), o = s === 0 ? heap(i) : s === last_ ? heap(i, 0.5) : round(i, 0.3); return [c[0] + o[0], c[1] + o[1]]; };
      for (let i = N; i--;) {
        const own = now - i * (n ? 0.055 : 0.05); let s = 0; while (s < last_ && own >= leave[s]) s++;
        const r = R - (n ? 0 : SHAVE * max(0, s - 1)); let p: P2;
        if (s === 0) p = spot(0, i); else { const q = (own - leave[s - 1]) / leg; if (q >= 1) p = spot(s, i); else { const e = ease(q), c = along(b, b.marks[s - 1] + (b.marks[s] - b.marks[s - 1]) * e), a = spot(s - 1, i), z = spot(s, i), a0 = along(b, b.marks[s - 1]), z0 = along(b, b.marks[s]), u = 1 - ease(q * 4), w = ease((q - 0.72) / 0.28); p = [c[0] + (a[0] - a0[0]) * u + (z[0] - z0[0]) * w, c[1] + (a[1] - a0[1]) * u + (z[1] - z0[1]) * w]; if (!n) b.stops.forEach(([x, y]) => { // the road divides round a wheel
          const dx = p[0] - x, dy = p[1] - y, tall = P.w < 600, far = tall ? dy : dx, side = tall ? dx : dy; if (hypot(dx, dy) < 50) { const out = Math.sqrt(50 * 50 - far * far) * (Math.abs(side) > 9 ? Math.sign(side) : i % 2 ? 1 : -1); if (tall) p[0] = x + out; else p[1] = y + out; } }); } }
        ball(X + p[0], Y - p[1], r);
      }
    });
  };
  const tick = (at: number) => {
    raf = 0; const dt = min(0.034, last ? (at - last) / 1000 : 0.016); last = at; clock += dt;
    if (t >= 0 && t < DONE) { t = min(DONE, t + dt); while (cue < CUES.length && t >= CUES[cue][0]) { play(CUES[cue][1]); tell(++cue); } }
    for (let i = 0; i < 3; i++) { const busy = t >= LEAVE[i] + LEG * 0.7 && t < LEAVE[i + 1] + 0.3, amp = busy ? 2.3 : 0.5; swing[i] += (sin(clock * (busy ? 13 : 5) + i) * amp - swing[i]) * min(1, dt * 16); }
    const to = isDark() ? 1 : 0; dark = calm.matches || Math.abs(to - dark) < 0.01 ? to : dark + (to - dark) * (1 - exp(-dt * 7)); paint();
    if (seen && !dead && (!calm.matches || dark !== to)) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (seen && !raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } };
  const fit = () => { if (narrow.matches !== (P.w < 600)) { P = plan(narrow.matches); if (asked) load(); } const q = Math.round(box.clientWidth * min(devicePixelRatio || 1, 2)); if (q > 2) { canvas.width = q; canvas.height = Math.round((q * P.h) / P.w); paint(); } };
  const size = new ResizeObserver(fit); size.observe(box); fit();
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { load(); near.disconnect(); } }, { rootMargin: "900px" }); near.observe(box);
  const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); view.observe(box);
  const theme = new MutationObserver(wake); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return {
    go() { t = 0; cue = 0; wake(); }, end() { t = DONE; paint(); },
    dispose() { dead = true; cancelAnimationFrame(raf); size.disconnect(); near.disconnect(); view.disconnect(); theme.disconnect(); },
  };
}
