import { Volume2, VolumeX } from "lucide-react";
import { useMuted } from "tonette";
import { site } from "@/content";
import { setTheme, useTheme } from "@/lib/theme";
import { Machine } from "./Machine";

export function Header() {
  const theme = useTheme(), [muted, setMuted] = useMuted();
  /** The new theme spreads out from the switch. */
  const swap = ({ x, y }: { x: number; y: number }) => {
    const next = theme === "dark" ? "light" : "dark";
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    document.startViewTransition(() => setTheme(next)).ready.then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 650, easing: "cubic-bezier(.6,0,.2,1)", pseudoElement: "::view-transition-new(root)" });
    }, () => {});
  };
  return (
    <header className="top">
      <a href="#top" className="me">{site.name}</a>
      <nav aria-label="Main">{site.nav.map(([n, h]) => <a key={h} href={h}>{n}</a>)}</nav>
      <button type="button" className="quiet" role="switch" aria-checked={!muted} aria-label="Sound" onClick={() => setMuted(!muted)}>{muted ? <VolumeX aria-hidden strokeWidth={1.6} /> : <Volume2 aria-hidden strokeWidth={1.6} />}</button>
      <Machine name="toggle" eager on={theme === "dark"} onPress={swap} label="Dark mode" className="swap" />
    </header>
  );
}
