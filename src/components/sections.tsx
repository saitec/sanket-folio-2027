import { Check, Copy, ArrowUpRight } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { play } from "tonette";
import plans from "../../data/plans.json";
import toys from "../../lib/toys.json";
import data from "../../data/stablecoins.json";
import { site } from "@/content";
import { asset } from "@/lib/asset";
import { Drive } from "./Drive";
import { layers, type ToyName } from "@/lib/machines";
import { Dials } from "./Dials";
import { Gap } from "./Gap";
import { PayRun } from "./PayRun";
import { Machine, type MachineHandle } from "./Machine";
import { FinanceBento, type Month } from "./ui/finance-bento";
import { Wheel } from "./Wheel";

const out = { target: "_blank", rel: "noreferrer" };
const Still = ({ name }: { name: string }) => <img className="still" src={asset(`/stills/${name}.webp`)} alt="" />;

/** A small baked thing that stays put. At night its own light comes on */
const Thing = ({ name, box = 1.12 }: { name: ToyName; box?: number }) => { const { w, h } = layers(name).body; return <span className="thing" aria-hidden><span style={{ aspectRatio: `${w} / ${h}`, width: `${Math.min(1, w / h / box) * 100}%` }}><img src={asset(`/toys/${name}-body.webp`)} alt="" loading="lazy" /><img className="lit" src={asset(`/toys/${name}-body-glow.webp`)} alt="" loading="lazy" /><Dials name={name} /></span></span>; };

export function Hero() {
  const t = site.hero;
  return (
    <section className="hero" id="top">
      <h1>{t.title.map((l) => <span key={l}>{l} </span>)}</h1>
      <p className="lead">{t.line}</p>
      <div className="drive-box"><Drive /><p className="hint">{t.hint}</p></div>
    </section>
  );
}

/** One chapter's words: a heading and a column wide enough to read */
const Words = ({ title, children }: { title: string; children: ReactNode }) => <div className="prose"><h2>{title}</h2>{children}</div>;
const Said = ({ words, by, href }: { words: string; by: string; href: string }) => <figure className="said"><blockquote>“{words}”</blockquote><figcaption><a href={href} {...out}>{by}</a></figcaption></figure>;

export function Me() {
  return (
    <section className="me-row">
      <p className="about">I joined <span className="tie"><Still name="polygon" /> Polygon</span> as an intern and became its head of strategy. Now I am head of investment at <span className="tie"><Still name="polaris" /> Polaris Fund</span>. What holds my attention is where <span className="tie"><Still name="card" /> payments</span> meet <span className="tie"><Still name="coin" /> stablecoins</span>.</p>
      <figure className="portrait"><img src={asset("/pictures/sanket.webp")} width={1200} height={1192} alt="A drawing of Sanket Shah in glasses and a lilac jacket, holding up a Polygon coin" /><figcaption><a href={site.polygon.said} {...out}>{site.me.portrait}</a></figcaption></figure>
    </section>
  );
}

/** The figures that need the whole width. The beads step aside for them */
const WIDE = ".gap-toy, .payrun-board, .payrun-say, .bento, .polygon-toy, .said, .photo, .backed, .gaps ol, .gaps ul";
/** The chapters, as beads on a chain down the side. The one you are in is lit. */
export function Rail() {
  const [now, set] = useState(-1), t = site.chapters, nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const f = () => { const line = innerHeight * 0.45; let k = -1; t.forEach(([id], i) => { if (document.getElementById(id)!.getBoundingClientRect().top < line) k = i; }); if (document.querySelector(".asked")!.getBoundingClientRect().top < line) k = -1; const box = nav.current!.getBoundingClientRect(); if ([...document.querySelectorAll(WIDE)].some((e) => { const r = e.getBoundingClientRect(); return r.top < box.bottom + 16 && r.bottom > box.top - 16; })) k = -1; set(k); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, [t]);
  return <nav ref={nav} className="rail" aria-label="Chapters" data-on={now >= 0}><ol>{t.map(([id, n], i) => <li key={id}><a href={`#${id}`} aria-current={i === now ? "true" : undefined} data-past={i < now} tabIndex={now < 0 ? -1 : undefined}><i /><span>{n}</span></a></li>)}</ol></nav>;
}

export function Start() {
  const t = site.start;
  return <section className="start" id="start"><Words title={t.title}>{t.body.slice(0, 2).map((p) => <p key={p}>{p}</p>)}</Words><Gap words={t.gap} /><div className="prose">{t.body.slice(2).map((p) => <p key={p}>{p}</p>)}</div></section>;
}

export function Payment() {
  const t = site.payment;
  return <section className="payment" id="payment"><PayRun words={t.run}><Words title={t.title}>{t.body.map((p) => <p key={p}>{p}</p>)}</Words></PayRun></section>;
}

const months = (data.months as unknown as Month[]).filter((m) => m[0] >= "2021-01-01");
const chains = data.chains.filter(([n]) => n !== "Polygon").slice(0, 5) as [string, number][];
export function Dollars() {
  const t = site.dollars;
  return (
    <section className="dollars" id="dollars">
      <Words title={t.title}>{t.body.map((p) => <p key={p}>{p}</p>)}</Words>
      <FinanceBento months={months} chains={chains} source={{ label: "DefiLlama", href: data.source }}
        paid={{ big: "$390B", line: "a year, by the latest count, from December 2025", share: "0.02%", label: "McKinsey and Artemis", href: "https://www.mckinsey.com/industries/financial-services/our-insights/stablecoins-in-payments-what-the-raw-transaction-numbers-miss" }} />
    </section>
  );
}

export function Polygon() {
  const t = site.polygon, m = useRef<MachineHandle>(null), [inside, setInside] = useState<number[]>([]);
  const drop = (i: number) => {
    if (inside.includes(i)) return; const n = inside.length + 1;
    setInside([...inside, i]); m.current?.add(); play(n === 3 ? "achievement" : "drop", { transpose: n === 3 ? 0 : n * 2 });
  };
  return (
    <section className="polygon" id="polygon">
      <Words title={t.title}><p>{t.intro}</p><dl>{t.lessons.map(([pic, a, b]) => <div key={a} className="lesson"><Thing name={pic} /><dt>{a}</dt><dd>{b}</dd></div>)}</dl></Words>
      <div className="polygon-toy">
        <Machine ref={m} name="polygon" label="Roll the balls through the Polygon logo" sound="swipe" />
        <div className="teams">
          <p className="teams-ask" aria-live="polite">{inside.length === 3 ? t.done : t.ask}</p>
          {t.teams.map(([n, d], i) => <button key={n} type="button" data-sound="none" data-plays="drop achievement" aria-pressed={inside.includes(i)} onClick={() => drop(i)}><i /><b>{n}</b><span>{d}</span></button>)}
        </div>
      </div>
      <figure className="photo"><img src={asset("/pictures/paris.webp")} width={1280} height={960} loading="lazy" alt="A full hall in Paris facing a purple stage with the Polygon logo and five people on it" /><figcaption><a href={t.paris[1]} {...out}>{t.paris[0]}</a><a href={t.afterLink} {...out}>{t.after}</a></figcaption></figure>
    </section>
  );
}

export function Investing() {
  const t = site.investing, b = site.backed;
  return (
    <section className="polaris" id="investing">
      <div className="polaris-top"><Words title={t.title}><p>{t.intro}</p><dl>{t.asks.map(([a, c]) => <div key={a}><dt>{a}</dt><dd>{c}</dd></div>)}</dl></Words><Machine name="polaris" label="Spin the needle in the Polaris star" sound="swipe" /></div>
      <Said words={t.said} by={t.saidBy} href={t.saidLink} />
      <h3 className="mid">{b.title}</h3>
      <div className="backed">{b.groups.map(([pic, name, list]) => <div key={name} className="group">
        <h4><Still name={pic} />{name}</h4>
        <ul>{list.map(([n, d, href, tags]) => <li key={n}><a href={href} {...out}><b>{n}</b><span>{d}</span><em>{tags.map((x) => <i key={x}>{x}</i>)}</em></a></li>)}</ul>
      </div>)}</div>
      <p className="credit">{b.note}</p>
    </section>
  );
}

/** A thing that is only a plan until it is pressed. The lines are cut from the same shapes as the machine, so they meet exactly. */
function Plan({ name, built }: { name: keyof typeof plans; built: boolean }) {
  const { w, h } = toys[name].body;
  return (
    <span className="plan" data-built={built} style={{ aspectRatio: `${w} / ${h}` }}>
      <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} aria-hidden>{plans[name].map((d, i) => <path key={i} d={d} pathLength={100} />)}</svg>
      <img src={asset(`/toys/${name}-body.webp`)} alt="" loading="lazy" /><img className="lit" src={asset(`/toys/${name}-body-glow.webp`)} alt="" loading="lazy" /><Dials name={name} />
    </span>
  );
}
export function Gaps() {
  const t = site.gaps, [built, set] = useState<string[]>([]), list = useRef<HTMLUListElement>(null), all = built.length === t.list.length;
  const press = (n: string) => {
    if (built.includes(n)) { play("remove"); set((b) => b.filter((x) => x !== n)); setTimeout(() => { play("add"); set((b) => (b.includes(n) ? b : [...b, n])); }, 520); return; } // taken apart, and put back
    const k = built.length + 1; set((b) => [...b, n]); play(k === t.list.length ? "achievement" : "add", { transpose: k === t.list.length ? 0 : k * 2 });
  };
  useEffect(() => { // the first three build themselves as they come into view
    const timers: number[] = [], io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); t.list.slice(0, 3).forEach(([k], i) => timers.push(window.setTimeout(() => set((b) => (b.includes(k) ? b : [...b, k])), 250 + i * 480))); }, { threshold: 0.2 });
    io.observe(list.current!); return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, [t]);
  return (
    <section className="gaps" id="gaps">
      <div className="gaps-top"><h2>{t.title}</h2><div><p>{t.body}</p><p className="credit"><a href={t.credit[1]} {...out}>{t.credit[0]}</a></p></div></div>
      <ul ref={list}>{t.list.map(([k, n, d]) => <li key={k}><button type="button" data-sound="none" data-plays="add remove achievement" aria-pressed={built.includes(k)} onClick={() => press(k)}><Plan name={k} built={built.includes(k)} /><b>{n}</b><span>{d}</span></button></li>)}</ul>
      <p className="gaps-done" role="status">{all && <>{t.done} <a href="#contact">{t.write}</a></>}</p>
    </section>
  );
}

const Links = ({ list }: { list: readonly (readonly [string, string, string])[] }) => <ul className="links">{list.map(([n, d, h]) => <li key={h + n}><a href={h} {...out}><b>{n}</b><span>{d}</span><ArrowUpRight aria-hidden strokeWidth={1.5} /></a></li>)}</ul>;
export function Talks() {
  const t = site.asked, m = site.more, [n, h] = m.first;
  return (
    <section className="asked">
      <div className="asked-top"><div><h2>{t.title}</h2><a className="pill" href={h} {...out}>{n} <ArrowUpRight aria-hidden strokeWidth={1.8} /></a></div><Thing name="mic" box={164 / 306} /></div>
      <dl>{t.list.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl><p className="credit"><a href={t.from[1]} {...out}>{t.from[0]}</a></p>
      <Links list={m.list} />
    </section>
  );
}

export function Contact() {
  const t = site.contact, [state, set] = useState<"" | "yes" | "no">(""), [over, setOver] = useState(false);
  const copy = async () => {
    let ok = false; try { await navigator.clipboard.writeText(t.mail); ok = true; } catch {}
    play(ok ? "copy" : "failure"); set(ok ? "yes" : "no"); setTimeout(() => set(""), 2400);
  };
  return (
    <section className="contact" id="contact" data-dark>
      <h2 aria-label={t.title} onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)}>{t.title.split(" ").map((w, i) => <Fragment key={i}>{i > 0 && " "}<span aria-hidden>{w.split("o").flatMap((x, k) => k ? [<Wheel key={k} to={state === "yes" || over ? 2 : 0} />, x] : [x])}</span></Fragment>)}</h2><p>{t.body}</p>
      <button type="button" className="mail" data-sound="none" data-plays="copy failure" onClick={copy}><span>{t.mail}</span>{state === "yes" ? <Check aria-hidden /> : <Copy aria-hidden />}</button>
      <p className="copied" role="status">{state === "yes" ? "Copied" : state === "no" ? "Could not copy it. Select the address instead" : ""}</p>
      <nav aria-label="Elsewhere">{t.links.map(([n, h]) => <a key={n} href={h} {...out}>{n}</a>)}</nav>
      <footer>{site.foot}</footer>
    </section>
  );
}
