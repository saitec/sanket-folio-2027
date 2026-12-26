
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { asset } from "@/lib/asset";
import { useCalm, useTheme } from "@/lib/theme";
import { Stage, layout } from "./stage";

export const TOYS = ["Arrow", "Pointing hand", "Text caret", "Zoom", "Move", "Hourglass"] as const;

/** All six toys, or just one of them (`only`). Same engine, same timing. */
export function Cursors({ only, className = "", style, play = 0 }: { only?: number; className?: string; style?: CSSProperties; play?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<Stage | null>(null);
  const [state, setState] = useState<"loading" | "live" | "still">("loading");
  const theme = useTheme(), calm = useCalm();
  const toys = only === undefined ? TOYS.map((_, i) => i) : [only];

  useEffect(() => {
    const abort = new AbortController(), el = root.current!;
    let seen = false, asked = false;
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (only === undefined) layout(w, h).forEach((b, i) => {
        const e = buttons.current[i];
        if (e) Object.assign(e.style, { left: `${b.x - b.w / 2}px`, top: `${b.y - b.h / 2}px`, width: `${b.w}px`, height: `${b.h}px` });
      });
      stage.current?.resize(w, h);
    };
    const size = new ResizeObserver(fit);
    size.observe(el);
    const near = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && !asked) {
        asked = true;
        Stage.create(canvas.current!, abort.signal, matchMedia("(prefers-reduced-motion: reduce)").matches, only).then((s) => {
          if (!s) return;
          stage.current = s;
          s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
          s.dark = document.documentElement.dataset.theme === "dark" ? 1 : 0;
          fit();
          if (seen) s.start();
          setState("live");
        }, (e) => { if (!abort.signal.aborted) { console.warn("cursors:", e); setState("still"); } });
      }
      if (seen) stage.current?.start(); else stage.current?.stop();
    }, { rootMargin: "120px" });
    near.observe(el);
    return () => { abort.abort(); size.disconnect(); near.disconnect(); stage.current?.dispose(); stage.current = null; };
  }, [only]);

  useEffect(() => { if (stage.current) stage.current.calm = calm; }, [calm, state]);
  useEffect(() => { if (stage.current) stage.current.dark = theme === "dark" ? 1 : 0; }, [theme, state]);
  useEffect(() => { if (play) stage.current?.rigs[0]?.play(); }, [play]);

  const rig = (i: number) => stage.current?.rigs[i];
  return (
    <div ref={root} className={`cursors ${className}`} style={style} data-state={state} data-only={only}>
      {state === "still" && only === undefined && <img src={asset("/craft/cursors/still.webp")} alt="" />}
      <canvas ref={canvas} aria-hidden />
      {toys.map((t, i) => (
        <button
          key={t} type="button" aria-label={`Play the ${TOYS[t].toLowerCase()}`} className="toy"
          style={only !== undefined ? { inset: 0 } : undefined}
          ref={(el) => { buttons.current[i] = el; }}
          onPointerEnter={(e) => { const r = rig(i); if (r && e.pointerType !== "touch") r.hover = true; }}
          onPointerMove={(e) => { const b = root.current!.getBoundingClientRect(); stage.current?.aim(i, e.clientX - b.left, e.clientY - b.top); }}
          onPointerLeave={() => { const r = rig(i); if (r) { r.hover = false; if (r.held) r.release(); } }}
          onPointerDown={(e) => { if (e.button === 0) rig(i)?.press(); }}
          onPointerUp={() => { const r = rig(i); if (r?.held) r.release(); }}
          onPointerCancel={() => { const r = rig(i); if (r?.held) r.release(); }}
          onClick={(e) => { if (e.detail === 0) rig(i)?.play(); }}
        />
      ))}
    </div>
  );
}
