import { useEffect, useImperativeHandle, useRef, type CSSProperties, type Ref } from "react";
import { asset } from "@/lib/asset";
import { frame, layers, type MachineName } from "@/lib/machines";
import { pin, rail } from "@/lib/rail";
import { lathe, type Lathe } from "@/lib/lathe";
import { rigs, type Pen, type World } from "./rigs";

export type MachineHandle = { press(): void; release(): void; tap(): void; add(): void };
type Props = {
  name: MachineName; label: string; className?: string; style?: CSSProperties;
  on?: boolean; eager?: boolean; sound?: string; ref?: Ref<MachineHandle>; onPress?: (e: { x: number; y: number }) => void;
};

/** One see-through machine: a pile of baked pictures, moved about by its rig. The page shows through the plastic by itself. */
export function Machine({ name, label, className = "", style, on, eager, sound, ref, onPress }: Props) {
  const root = useRef<HTMLButtonElement>(null), canvas = useRef<HTMLCanvasElement>(null), m = useRef<ReturnType<typeof run> | null>(null);
  const { w, h } = frame(name);
  useEffect(() => { const r = (m.current = run(name, canvas.current!, root.current!)); return () => { r.dispose(); m.current = null; }; }, [name]);
  useEffect(() => { m.current?.turn(!!on); }, [on]);
  const act = { press: () => m.current?.press(), release: () => m.current?.release(), tap: () => m.current?.tap(), add: () => m.current?.add() };
  useImperativeHandle(ref, () => act);

  return (
    <button
      ref={root} type="button" aria-label={label} {...(on === undefined ? {} : { role: "switch", "aria-checked": on })} data-sound={sound} className={`machine ${className}`} style={{ aspectRatio: `${w} / ${h}`, ...style }} data-machine={name}
      onPointerDown={(e) => { if (e.button === 0) { act.press(); onPress?.({ x: e.clientX, y: e.clientY }); } }}
      onPointerUp={act.release} onPointerCancel={act.release}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") m.current?.over(true); }} onPointerLeave={() => { m.current?.over(false); act.release(); }}
      onClick={(e) => { if (e.detail === 0) { act.tap(); const b = e.currentTarget.getBoundingClientRect(); onPress?.({ x: b.left + b.width / 2, y: b.top + b.height / 2 }); } }}
    >
      <img src={asset(`/stills/${name}.webp`)} alt="" draggable={false} width={w} height={h} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
      <canvas ref={canvas} width={2} height={2} aria-hidden />
    </button>
  );
}

const mouse = { x: 0, y: 0, here: false };
if (typeof window !== "undefined") {
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.here = e.pointerType !== "touch"; }, { passive: true });
  addEventListener("pointerdown", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
}
const picture = async (file: string) => { const i = new Image(); i.src = asset(`/toys/${file}.webp`); await i.decode(); return i; };

function run(name: MachineName, canvas: HTMLCanvasElement, root: HTMLElement) {
  const rig = rigs[name](), sheet = layers(name), { w: W, h: H } = frame(name), ctx = canvas.getContext("2d")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), isDark = () => document.documentElement.dataset.theme === "dark";
  const pics: Record<string, HTMLImageElement> = {}, lights: Record<string, HTMLImageElement> = {};
  const w: World = { mx: 0, my: 0, near: false, held: false, over: false, on: false, dark: isDark() ? 1 : 0, jolt: 0, calm: calm.matches, time: 0 };
  let ready = false, lit = false, raf = 0, last = 0, top = NaN, seen = false, shown = false, dead = false, down = 0, k = 1;
  let tool: Lathe | null = null;
  const timers = new Set<number>();
  const later = (f: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };

  let loading = false;
  const load = async () => {
    if (loading) return; loading = true;
    try { await Promise.all(Object.entries(sheet).filter(([, l]) => l.glow !== 2).map(async ([n]) => { pics[n] = await picture(`${name}-${n}`); })); } catch { return; } // the plain picture stays up
    if (name === "polaris") tool = await lathe();
    if (dead) return;
    ready = true; paint(); canvas.dataset.live = ""; wake(); light();
  };
  const light = async () => { // the lamps are pictures of their own, and come second
    if (lit) return; lit = true;
    await Promise.all(Object.entries(sheet).filter(([, l]) => l.glow).map(async ([n]) => { try { lights[n] = await picture(`${name}-${n}-glow`); } catch {} }));
    if (!dead) { paint(); wake(); }
  };

  const pen: Pen = {
    dim(q) { if (q < 0.01) return; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = `rgba(12,8,22,${q})`; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore(); },
    pin(x, y, r) { ctx.save(); ctx.setTransform(k, 0, 0, k, (W / 2) * k, (H / 2) * k); pin(ctx, x, -y, r); ctx.restore(); },
    rail(way, half) { ctx.save(); ctx.setTransform(k, 0, 0, k, (W / 2) * k, (H / 2) * k); rail(ctx, way.map(([x, y]) => [x, -y]), half); ctx.restore(); },
    live(parts) { tool?.draw(ctx, parts.map((p) => ({ ...p, x: W / 2 + p.x, y: H / 2 - p.y })), k); return !!tool; },
    put(layer, x = 0, y = 0, o = {}) {
      const l = sheet[layer], sx = o.sx ?? 1, sy = o.sy ?? 1;
      ctx.save(); ctx.translate((W / 2 + x) * k, (H / 2 - y) * k); if (o.turn) ctx.rotate(-o.turn); ctx.scale(k * sx, k * sy);
      if (pics[layer]) { ctx.globalAlpha = o.alpha ?? 1; ctx.drawImage(pics[layer], -l.w / 2, -l.h / 2, l.w, l.h); }
      if (lights[layer] && o.light && o.light > 0.01) shine(lights[layer], l.w, l.h, o.light);
      ctx.restore();
    },
    mix(a, b, t, size, bright) { // from one picture to the other, with no dip in the middle
      const l = sheet[a]; ctx.save(); ctx.translate((W / 2) * k, (H / 2) * k); ctx.scale(k * size, k * size); ctx.globalCompositeOperation = "lighter";
      for (const [n, q] of [[a, 1 - t], [b, t]] as const) if (q > 0.003) { ctx.globalAlpha = q; ctx.drawImage(pics[n], -l.w / 2, -l.h / 2, l.w, l.h); }
      for (const [n, q] of [[a, 1 - t], [b, t]] as const) if (q * bright > 0.01 && lights[n]) shine(lights[n], l.w, l.h, q * bright);
      ctx.restore();
    },
    under(level, paintIt) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(-9, H * k + 9);
      for (let i = 0; i <= 90; i++) { const x = (i / 90) * W; ctx.lineTo(x * k, (H / 2 - level(x - W / 2)) * k); }
      ctx.lineTo(W * k + 9, H * k + 9); ctx.clip(); paintIt(); ctx.restore();
    },
  };
  const shine = (i: HTMLImageElement, lw: number, lh: number, a: number) => { ctx.globalCompositeOperation = "lighter"; for (let q = a; q > 0.01; q -= 1) { ctx.globalAlpha = Math.min(1, q); ctx.drawImage(i, -lw / 2, -lh / 2, lw, lh); } };
  const paint = () => {
    if (!ready || canvas.width < 3) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); k = canvas.width / W; rig.draw(pen, w); root.dataset.p = rig.p().toFixed(3);
  };
  const tick = (now: number) => {
    raf = 0; const dt = Math.min(0.034, last ? (now - last) / 1000 : 0.016); last = now;
    const b = root.getBoundingClientRect(), s = W / b.width; w.near = mouse.here; w.mx = (mouse.x - b.left) * s - W / 2; w.my = H / 2 - (mouse.y - b.top) * s;
    const moved = Number.isNaN(top) ? 0 : b.top - top; top = b.top; w.jolt += ((Math.abs(moved) < 300 ? moved : 0) - w.jolt) * 0.5; // scrolling shakes them
    if (getComputedStyle(root).position === "fixed") w.jolt = 0;
    const to = isDark() ? 1 : 0, fading = Math.abs(to - w.dark) > 0.004; w.dark = w.calm || !fading ? to : w.dark + (to - w.dark) * (1 - Math.exp(-dt * 7)); w.time += w.calm ? 0 : dt;
    const busy = rig.step(dt, w); paint();
    if ((busy || fading) && seen && !dead) raf = requestAnimationFrame(tick);
  };
  const wake = () => { if (ready && seen && !raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } };

  const size = new ResizeObserver(() => { const q = Math.min(2.4 * W, Math.round(root.clientWidth * Math.min(devicePixelRatio || 1, 2.5))); if (q > 2 && q !== canvas.width) { canvas.width = q; canvas.height = Math.round((q * H) / W); paint(); } });
  size.observe(root);
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { load(); near.disconnect(); } }, { rootMargin: "900px" }); near.observe(root);
  const view = new IntersectionObserver(([e]) => {
    seen = e.isIntersecting; top = NaN; wake();
    if (e.intersectionRatio > 0.6 && !shown && !w.calm && (name === "polygon" || name === "polaris")) { shown = true; later(() => { if (!w.held && !w.over) act.tap(); }, 700); } // it shows what it does, once
  }, { threshold: [0, 0.65] }); view.observe(root);
  const theme = new MutationObserver(() => { light(); wake(); }); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const still = () => { w.calm = calm.matches; wake(); }; calm.addEventListener("change", still);

  const act = {
    turn(v: boolean) { w.on = v; wake(); },
    over(v: boolean) { w.over = v; wake(); },
    press() { w.held = true; down = performance.now(); rig.press(w); wake(); },
    release() { if (w.held) later(() => { w.held = false; wake(); }, Math.max(0, 120 - (performance.now() - down))); },
    add() { rig.add?.(); wake(); },
    tap() { act.press(); later(() => act.release(), 150); },
    dispose() { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); size.disconnect(); near.disconnect(); view.disconnect(); theme.disconnect(); calm.removeEventListener("change", still); },
  };
  return act;
}
