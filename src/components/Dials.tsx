import { useEffect, useRef } from "react";
import { lathe, type Part } from "@/lib/lathe";
import { layers, type ToyName } from "@/lib/machines";

import { around, pin, strokes } from "@/lib/rail";
import plans from "../../data/plans.json";

/** An engraved border just inside the wall: how far in, the middle of the shape, and how many pins */
const INLAY: Partial<Record<ToyName, readonly [number, number, number]>> = { rules: [0.86, 0, 24], privacy: [0.88, 0, 28], company: [0.84, -37, 24] };
/** The engraved dials on the small things: centre, radius, and whether a dollar stands on it */
const DIALS: Partial<Record<ToyName, readonly [number, number, number, boolean]>> = { app: [0, -34, 24, false], purse: [0, -14, 26, true], sides: [-54, 0, 25, false], credit: [0, -36, 32, true], earns: [-14, 8, 27, true] };
export function Dials({ name }: { name: ToyName }) {
  const canvas = useRef<HTMLCanvasElement>(null), at = DIALS[name], inlay = INLAY[name];
  useEffect(() => {
    const c = canvas.current; if (!c || !(at || inlay)) return; const ctx = c.getContext("2d")!, body = layers(name).body as { w: number; h: number }, [x, y, r, sign] = at ?? [0, 0, 0, false]; let dead = false, paint = () => {};
    const size = new ResizeObserver(() => { const q = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2.5)); if (q > 2) { c.width = q; c.height = Math.round((q * body.h) / body.w); paint(); } });
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; near.disconnect(); lathe().then((tool) => {
        if (!tool || dead) return; paint = () => { const all = { x: body.w / 2 + x, y: body.h / 2 - y, turn: 0, night: document.documentElement.dataset.theme === "dark" ? 1 : 0 }, parts: Part[] = [{ ...all, kind: sign ? "barley" : "weave", r }]; if (sign) parts.push({ ...all, kind: "dollar", s: r / 49.5 }); ctx.clearRect(0, 0, c.width, c.height);
          if (inlay) { const [k, my, n] = inlay, line = plans[name as keyof typeof plans][1].split("M")[1].replace("Z", "").split("L").map((p) => p.split(" ").map(Number)); ctx.save(); ctx.scale(c.width / body.w, c.width / body.w); ctx.translate(body.w / 2, body.h / 2 - my); const edge = line.map(([a, b]) => [a * k, (b + my) * k]); strokes(ctx, [...edge, edge[0], edge[1]], 1.5); for (const [a, b] of around(edge, n)) pin(ctx, a, b, 2.5); ctx.restore(); }
          if (at) tool.draw(ctx, parts, c.width / body.w); }; paint();
      }, () => {});
    }, { rootMargin: "500px" });
    const theme = new MutationObserver(() => paint()); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); size.observe(c); near.observe(c);
    return () => { dead = true; size.disconnect(); near.disconnect(); theme.disconnect(); };
  }, [name, at, inlay]);
  return at || inlay ? <canvas ref={canvas} width={2} height={2} aria-hidden /> : null;
}
