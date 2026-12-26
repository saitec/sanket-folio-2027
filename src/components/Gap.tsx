import { useEffect, useRef, useState } from "react";
import { play } from "tonette";
import { asset } from "@/lib/asset";
import { rail } from "@/lib/rail";
import { lathe, type Lathe } from "@/lib/lathe";
import { toys } from "@/lib/machines";
import { useCalm } from "@/lib/theme";

/** One coin, two prices. Each float is the price in one place. Send a coin across slowly and the prices meet before it arrives. */
const LOW = -22, HIGH = 92, MEET = 36, SLOW = 5.2, FAST = 0.9, W = 750, H = 420;
const ease = (v: number) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); };
export type GapWords = { low: string; high: string; slow: string; fast: string; ready: string; late: string; made: string; going: string };

export function Gap({ words: t }: { words: GapWords }) {
  const canvas = useRef<HTMLCanvasElement>(null), go = useRef<(fast: boolean, calm: boolean) => void>(() => {}), calm = useCalm();
  const [say, setSay] = useState<"ready" | "going" | "late" | "made">("ready");
  useEffect(() => {
    const c = canvas.current!, ctx = c.getContext("2d")!, info = toys.gap.info, way = info.way as [number, number][], f = toys.gap.body, ball = toys.parts.ball, pics: HTMLImageElement[] = [];
    const at = [0]; for (let i = 1; i < way.length; i++) at.push(at[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
    let tool: Lathe | null = null, raf = 0, last = 0, time = -1, fast = false, dead = false, seen = false; const isDark = () => document.documentElement.dataset.theme === "dark"; let dark = isDark() ? 1 : 0;
    const paint = () => {
      if (pics.length < 3 || c.width < 3) return; const k = c.width / W, T = fast ? FAST : SLOW, went = time < 0 ? 0 : ease(time / T), closed = time < 0 || fast ? 0 : ease(time / (SLOW * 0.72)), draw = (i: HTMLImageElement, w: number, h: number, x: number, y: number) => ctx.drawImage(i, (W / 2 + x - w / 2) * k, (H / 2 - y - h / 2) * k, w * k, h * k);
      ctx.clearRect(0, 0, c.width, c.height); draw(pics[0], f.w, f.h, 0, 0);
      if (dark > 0.01) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.16 * dark; draw(pics[1], f.w, f.h, 0, 0); ctx.restore(); }
      ctx.save(); ctx.setTransform(k, 0, 0, k, (W / 2) * k, (H / 2) * k); rail(ctx, way.map(([x, y]) => [x, -y]), 8); ctx.restore();
      const floats = [[-info.end, LOW + (MEET - LOW) * closed], [info.end, HIGH + (MEET - HIGH) * closed]];
      tool?.draw(ctx, floats.flatMap(([x, y], i) => { const all = { x: W / 2 + x + (i ? -13 : 13), y: H / 2 - y, turn: (y / 26) * (i ? 1 : -1), night: dark }; return [{ ...all, kind: "reed" as const, r: 29, inner: 22, n: 36 }, { ...all, kind: "weave" as const, r: 22.5 }]; }), k);
      const d = went * at[at.length - 1]; let i = 1; while (i < at.length - 1 && at[i] < d) i++; const q = Math.min(1, Math.max(0, (d - at[i - 1]) / (at[i] - at[i - 1]))), s = 1.15;
      draw(pics[2], ball.w * s, ball.h * s, way[i - 1][0] + (way[i][0] - way[i - 1][0]) * q, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * q);
    };
    const tick = (now: number) => {
      raf = 0; const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016), T = fast ? FAST : SLOW; last = now; const to = isDark() ? 1 : 0; dark = Math.abs(to - dark) < 0.01 ? to : dark + (to - dark) * (1 - Math.exp(-dt * 7));
      const moving = time >= 0 && time < T; if (moving) { time = Math.min(T, time + dt); if (time === T) { play(fast ? "success" : "warning"); setSay(fast ? "made" : "late"); } }
      paint(); if (!dead && seen && ((time >= 0 && time < T) || dark !== to)) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf && !dead && seen) { last = 0; raf = requestAnimationFrame(tick); } };
    go.current = (quick, still) => { fast = quick; if (still) { time = quick ? FAST : SLOW; setSay(quick ? "made" : "late"); play(quick ? "success" : "warning"); paint(); } else { time = 0; setSay("going"); play("send"); wake(); } };
    const size = new ResizeObserver(() => { const q = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (q > 2) { c.width = q; c.height = Math.round((q * H) / W); paint(); } });
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; near.disconnect(); const pic = async (n: string) => { const m = new Image(); m.src = asset(`/toys/${n}.webp`); await m.decode(); return m; };
      Promise.all([pic("gap-body"), pic("gap-body-glow"), pic("parts-ball"), lathe()]).then(([a, b, d, l]) => { if (dead) return; pics.push(a, b, d); tool = l; dark = isDark() ? 1 : 0; paint(); c.dataset.live = ""; }, () => {});
    }, { rootMargin: "700px" });
    const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }), theme = new MutationObserver(wake); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    size.observe(c); near.observe(c); view.observe(c);
    return () => { dead = true; cancelAnimationFrame(raf); size.disconnect(); near.disconnect(); view.disconnect(); theme.disconnect(); };
  }, []);
  return (
    <div className="gap">
      <div className="gap-toy"><canvas ref={canvas} width={2} height={2} aria-hidden /><span>{t.low}</span><span>{t.high}</span></div>
      <div className="gap-do"><p role="status" data-say={say}>{t[say]}</p><div>{([[false, t.slow], [true, t.fast]] as const).map(([q, w]) => <button key={w} type="button" className="pill" data-sound="none" aria-disabled={say === "going"} onClick={() => { if (say !== "going") go.current(q, calm); }}>{w}</button>)}</div></div>
    </div>
  );
}
