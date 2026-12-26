import { useEffect, useRef } from "react";
import { asset } from "@/lib/asset";
import { lathe } from "@/lib/lathe";
import { layers, toys } from "@/lib/machines";

/** One of the wheels on its own, small, in a line of words. to: how many times round its sign should go */
export function Wheel({ name = "coin", to = 0 }: { name?: "coin" | "net"; to?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), aim = useRef(to), wake = useRef(() => {});
  useEffect(() => { aim.current = to; wake.current(); }, [to]);
  useEffect(() => {
    const c = canvas.current!, ctx = c.getContext("2d")!, i = name === "net" ? 1 : 0, f = layers(name).body, info = toys[name].info, W = info.R * 2 + 44;
    let raf = 0, last = 0, a = aim.current, v = 0, dead = false, paint = () => {};
    const tick = (now: number) => { raf = 0; const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now; v += ((aim.current - a) * 26 - v * 7.5) * dt; a += v * dt; if (Math.abs(v) + Math.abs(aim.current - a) < 0.002) { a = aim.current; v = 0; } paint(); if (!dead && (v || a !== aim.current)) raf = requestAnimationFrame(tick); };
    wake.current = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } if (matchMedia("(prefers-reduced-motion: reduce)").matches) a = aim.current; };
    const size = new ResizeObserver(() => { const q = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2.5)); if (q > 2) { c.width = c.height = q; paint(); } });
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; near.disconnect();
      const pic = async (n: string) => { const m = new Image(); m.src = asset(`/toys/${n}.webp`); await m.decode(); return m; };
      Promise.all([pic(`${name}-body`), pic("parts-ball"), lathe()]).then(([body, ball, tool]) => {
        if (!tool || dead) return;
        paint = () => {
          const k = c.width / W, turn = a * 2 * Math.PI, all = { x: W / 2, y: W / 2 }, b = toys.parts.ball, s = info.r / 13.2, N = Math.floor((2 * Math.PI * info.race) / (info.r * 2.5)); ctx.clearRect(0, 0, c.width, c.height);
          ctx.drawImage(body, (W / 2 - f.w / 2) * k, (W / 2 - f.h / 2) * k, f.w * k, f.h * k);
          for (let q = 0; q < N; q++) { const z = (q / N) * 2 * Math.PI + turn * 0.42; ctx.drawImage(ball, (W / 2 + Math.cos(z) * info.race - (b.w / 2) * s) * k, (W / 2 + Math.sin(z) * info.race - (b.h / 2) * s) * k, b.w * s * k, b.h * s * k); }
          tool.draw(ctx, [{ ...all, kind: "reed", turn, r: i ? 98 : 60, inner: i ? 86 : 49, n: i ? 90 : 56 }, { ...all, kind: i ? "weave" : "barley", turn, r: i ? 86.5 : 49.5 }, { ...all, kind: i ? "at" : "dollar", turn }], k);
        };
        paint(); c.dataset.live = "";
      }, () => {});
    }, { rootMargin: "600px" });
    size.observe(c); near.observe(c);
    return () => { dead = true; cancelAnimationFrame(raf); size.disconnect(); near.disconnect(); };
  }, [name]);
  return <span className="wheel"><img src={asset(`/stills/${name}.webp`)} alt="" /><canvas ref={canvas} width={2} height={2} aria-hidden /></span>;
}
