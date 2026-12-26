import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";

/* Finance Bento, from the component by @romanvasnev (21st.dev/@romanvasnev/components/finance-bento).
   The lit cards, the dotted number, the stream, the tick gauge and the capsules are ideas from that design. Changed here:
   it shows the world's stablecoins, not one person's savings, every number is real and dated, and it is drawn by React. */

export type Month = readonly [date: string, usdt: number, usdc: number, rest: number, polygon: number];
export interface FinanceBentoProps {
  months: readonly Month[];
  chains: readonly (readonly [name: string, billions: number])[];
  source: { label: string; href: string };
  paid: { big: string; line: string; share: string; label: string; href: string };
}

const INK = { usdt: "#ffffff", usdc: "#d9b4ff", rest: "#9a6bf2" };
const NAMES = { usdt: "Tether", usdc: "USD Coin", rest: "All others" };
type Kind = keyof typeof INK;
const KINDS: Kind[] = ["usdt", "usdc", "rest"];
const pick = (m: Month, k: Kind) => (k === "usdt" ? m[1] : k === "usdc" ? m[2] : m[3]);
const all = (m: Month) => m[1] + m[2] + m[3];
const when = (d: string, long = false) => { const [y, m, day] = d.split("-").map(Number); return `${day !== 1 && long ? day + " " : ""}${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[m - 1]} ${y}`; };
const usd = (b: number) => (b < 1 ? `$${Math.round(b * 1000)}M` : `$${b < 10 ? b.toFixed(1) : Math.round(b)}B`);
const ease = (t: number) => 1 - (1 - t) ** 3;
type P = [number, number];
const curve = (p: P[], begin = "M") => { let d = `${begin}${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`; for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c, k = 0.17; d += `C${[b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (e[0] - b[0]) * k, c[1] - (e[1] - b[1]) * k, c[0], c[1]].map((v) => v.toFixed(1)).join(",")}`; } return d; };

const still = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** 0 to 1 when `key` changes, once it is on screen. Starts finished, so the page without scripts has it all. */
function useGrow(on: boolean, key: unknown, ms = 1100) {
  const [t, set] = useState(1), first = useRef(true);
  useEffect(() => {
    if (!on || still()) return set(1);
    let raf = 0; const t0 = performance.now(), slow = first.current ? ms : ms * 0.6; first.current = false;
    const f = (now: number) => { const q = Math.min(1, (now - t0) / slow); set(ease(q)); if (q < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf);
  }, [on, key, ms]);
  return t;
}
function useWidth<T extends HTMLElement>(start: number) {
  const ref = useRef<T>(null), [w, set] = useState(start);
  useEffect(() => { const o = new ResizeObserver(([e]) => set(Math.round(e.contentRect.width))); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return [ref, w] as const;
}

const DOTS: Record<string, string> = { 0: "0E11131519110E", 1: "040C040404040E", 2: "0E11010204081F", 3: "1F02040201110E", 4: "02060A121F0202", 5: "1F101E0101110E", 6: "0608101E11110E", 7: "1F010204080808", 8: "0E11110E11110E", 9: "0E11110F01020C", $: "040F140E051E04", B: "1E11111E11111E" };
/** A number made of little lamps, like the original's. */
function DotNumber({ text }: { text: string }) {
  const p = 7, cells = useMemo(() => [...text].flatMap((c, i) => Array.from({ length: 35 }, (_, q) => { const r = Math.floor(q / 5), x = q % 5; return { x: i * 6 + x, r, on: !!((parseInt(DOTS[c].slice(r * 2, r * 2 + 2), 16) >> (4 - x)) & 1) }; })), [text]);
  const w = (text.length * 6 - 1) * p;
  return <svg className="bento-dots" viewBox={`0 0 ${w} ${7 * p}`} width={w} role="img" aria-label={text}>{cells.map((c) => <circle key={`${c.x}-${c.r}`} cx={c.x * p + p / 2} cy={c.r * p + p / 2} r={p * 0.37} fill="#fff" opacity={c.on ? 1 : 0.13} />)}</svg>;
}

function Card({ tone, className, label, children }: { tone: string; className: string; label: string; children: ReactNode }) {
  return <section className={`bento-card ${className}`} data-tone={tone} aria-label={label}><div className="bento-core" /><div className="bento-in">{children}</div></section>;
}

const RANGES = [["Since 2021", 0], ["3 years", 36], ["1 year", 12]] as const;

function Stream({ months, on }: { months: readonly Month[]; on: boolean }) {
  const [range, setRange] = useState(0), [at, setAt] = useState<number | null>(null), [ref, W] = useWidth<HTMLDivElement>(760);
  const n0 = RANGES[range][1], D = n0 ? months.slice(-n0 - 1) : months, n = D.length, g = useGrow(on, range), H = 236, mid = H / 2, top = Math.max(...months.map(all));
  const X = (i: number) => -14 + (i / (n - 1)) * (W + 28), k = ((H - 44) / top) * g;
  const edge = (upTo: number) => { const h = D.map((m) => (KINDS.slice(0, upTo).reduce((s, q) => s + pick(m, q), 0) * k) / 2); return curve(D.map((_, i) => [X(i), mid - h[i]])) + curve(D.map((_, i): P => [X(i), mid + h[i]]).reverse(), "L") + "Z"; };
  const cur = at === null ? D[n - 1] : D[at], change = all(D[n - 1]) / all(D[0]);
  const aim = (e: PointerEvent<HTMLElement>) => { const b = e.currentTarget.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left + 14) / (b.width + 28)) * (n - 1))))); };
  return (
    <Card tone="violet" className="is-stream" label="How many stablecoins there are">
      <div className="bento-row"><h3>Stablecoins in the world</h3>
        <div className="bento-seg" role="radiogroup" aria-label="Period">{RANGES.map(([l], i) => <button key={l} type="button" role="radio" aria-checked={i === range} onClick={() => { setRange(i); setAt(null); }}>{l}</button>)}</div></div>
      <div className="bento-now"><DotNumber text={`$${Math.round(all(cur))}B`} />
        <p><b>{when(cur[0], true)}</b><span>{at === null ? (change > 2 ? `${change.toFixed(0)} times as many as in ${when(D[0][0])}` : `${change >= 1 ? "Up" : "Down"} ${Math.abs((change - 1) * 100).toFixed(0)}% since ${when(D[0][0])}`) : `${usd(cur[1])} Tether, ${usd(cur[2])} USD Coin`}</span></p></div>
      <div ref={ref} className="bento-stream" tabIndex={0} role="slider" aria-label="Month" aria-valuemin={0} aria-valuemax={n - 1} aria-valuenow={at ?? n - 1} aria-valuetext={`${when(cur[0])}, ${usd(all(cur))}`} data-sound="none"
        onPointerMove={aim} onPointerDown={aim} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); setAt(Math.max(0, Math.min(n - 1, (at ?? n - 1) + d))); } }}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden>
          {[3, 2, 1].map((q) => <path key={q} d={edge(q)} fill={INK[KINDS[q - 1]]} />)}
          {at !== null && <line x1={X(at)} x2={X(at)} y1={mid - (all(cur) * k) / 2 - 12} y2={mid + (all(cur) * k) / 2 + 12} stroke="#14071f" strokeWidth="2" strokeLinecap="round" />}
        </svg></div>
      <ul className="bento-key">{KINDS.map((q) => <li key={q}><i style={{ background: INK[q] }} />{NAMES[q]}</li>)}</ul>
    </Card>
  );
}

function Gauge({ now, on }: { now: Month; on: boolean }) {
  const t = all(now), share = KINDS.map((q) => pick(now, q) / t), g = useGrow(on, 0), N = 56;
  return (
    <Card tone="graph" className="is-gauge" label="Who makes them">
      <h3>Two companies make most of them</h3>
      <svg viewBox="-150 -146 300 160" className="bento-gauge" aria-hidden>
        {Array.from({ length: N + 1 }, (_, i) => { const f = i / N, a = Math.PI * (1 + f), c = KINDS[f <= share[0] ? 0 : f <= share[0] + share[1] ? 1 : 2], q = i % 7 ? 118 : 111; return <line key={i} x1={(Math.cos(a) * 138).toFixed(2)} y1={(Math.sin(a) * 138).toFixed(2)} x2={(Math.cos(a) * q).toFixed(2)} y2={(Math.sin(a) * q).toFixed(2)} stroke={INK[c]} strokeWidth="3.4" strokeLinecap="round" opacity={f <= g ? 1 : 0.12} />; })}
        <text y="-16" textAnchor="middle" className="bento-huge">{Math.round((share[0] + share[1]) * 100)}%</text>
      </svg>
      <ul className="bento-list">{KINDS.map((q, i) => <li key={q}><i style={{ background: INK[q] }} /><span>{NAMES[q]}</span><b>{usd(pick(now, q))}</b><em>{Math.round(share[i] * 100)}%</em></li>)}</ul>
    </Card>
  );
}

function Chains({ chains, on }: { chains: FinanceBentoProps["chains"]; on: boolean }) {
  const g = useGrow(on, 0, 1300), top = chains[0][1];
  return (
    <Card tone="ink" className="is-chains" label="Where they live">
      <h3>Most live on two chains</h3>
      <ul className="bento-caps">{chains.map(([n, v], i) => <li key={n}><b>{usd(v)}</b><span><i style={{ height: `max(${(v / top) * 100 * Math.max(0, Math.min(1, g * 1.5 - i * 0.07))}%, 3px)` }} /></span>{n.replace(" L1", "")}</li>)}</ul>
    </Card>
  );
}

function OnPolygon({ months, on }: { months: readonly Month[]; on: boolean }) {
  const [ref, W] = useWidth<HTMLDivElement>(340), g = useGrow(on, 0, 1400), H = 120, top = Math.max(...months.map((m) => m[4])), n = months.length, now = months[n - 1];
  const p: P[] = months.map((m, i) => [(i / (n - 1)) * (W - 10) + 2, H - 8 - (m[4] / top) * (H - 20)]), d = curve(p);
  return (
    <Card tone="orchid" className="is-polygon" label="Stablecoins on Polygon">
      <h3>And some on Polygon</h3><p className="bento-big">{usd(now[4])}</p><p className="bento-sub">It was {usd(months[0][4])} at the start of 2021</p>
      <div ref={ref} className="bento-line"><svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden>
        <defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff" stopOpacity=".3" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient><clipPath id="so-far"><rect width={Math.max(0, W * g)} height={H} /></clipPath></defs>
        <g clipPath="url(#so-far)"><path d={`${d}L${p[n - 1][0]},${H}L2,${H}Z`} fill="url(#wash)" /><path d={d} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" /></g><circle cx={p[n - 1][0]} cy={p[n - 1][1]} r="5" fill="#fff" opacity={g > 0.96 ? 1 : 0} /></svg></div>
    </Card>
  );
}

export function FinanceBento({ months, chains, source, paid }: FinanceBentoProps) {
  const ref = useRef<HTMLDivElement>(null), [on, setOn] = useState(false), now = months[months.length - 1];
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); o.disconnect(); } }, { rootMargin: "-18% 0px" }); o.observe(ref.current!); return () => o.disconnect(); }, []);
  return (
    <div ref={ref} className="bento">
      <Stream months={months} on={on} /><Gauge now={now} on={on} /><Chains chains={chains} on={on} /><OnPolygon months={months} on={on} />
      <Card tone="paper" className="is-paid" label="How much of it is real payments">
        <h3>But we have barely started paying with them</h3><p className="bento-big">{paid.big}</p><p className="bento-sub">{paid.line}</p><p className="bento-share"><b>{paid.share}</b> of the world's payments</p><a href={paid.href} target="_blank" rel="noreferrer">{paid.label}</a>
      </Card>
      <p className="bento-from">Supply on {when(now[0], true)}, from <a href={source.href} target="_blank" rel="noreferrer">{source.label}</a>.</p>
    </div>
  );
}
