import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import {
  MapPin,
  Pizza,
  Coffee,
  Droplets,
  Wrench,
  Zap,
  Shirt,
  Music,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Diorama } from "./Diorama";
import { icons } from "./Local";

const City = dynamic(() => import("./City"), { ssr: false });
const details: Record<string, LucideIcon> = {
  Pizzería: Pizza,
  Cafetería: Coffee,
  "Planta de agua": Droplets,
  Taller: Wrench,
  Electricidad: Zap,
  Ropa: Shirt,
  Eventos: Music,
  Maquillaje: Sparkles,
};

export function useEffects() {
  const [mode, setMode] = useState<"lite" | "full" | "still">("lite");
  useEffect(() => {
    const device = navigator as Navigator & {
      deviceMemory?: number;
      connection?: EventTarget & { saveData?: boolean };
    };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = matchMedia("(min-width: 900px) and (pointer: fine)");
    function update() {
      if (reduced.matches) return setMode("still");
      const capable =
        desktop.matches &&
        !device.connection?.saveData &&
        (device.deviceMemory ?? 4) >= 4 &&
        device.hardwareConcurrency >= 4;
      setMode(capable ? "full" : "lite");
    }
    update();
    const sources = [desktop, reduced, device.connection];
    sources.forEach((s) => s?.addEventListener("change", update));
    return () =>
      sources.forEach((s) => s?.removeEventListener("change", update));
  }, []);
  return mode;
}

class SceneBoundary extends Component<{
  children: ReactNode;
  fallback: ReactNode;
}> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Artwork({
  world,
  type,
  accent,
  full,
  paused,
  barber,
}: {
  world: string;
  type: string;
  accent: string;
  full: boolean;
  paused: boolean;
  barber: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    let visible = false;
    function update() {
      const active = visible && !document.hidden;
      if (active && full && window.WebGL2RenderingContext) setReady(true);
      setRunning(active);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [full]);
  const Icon =
    details[type] || (world === "all" ? MapPin : icons[world]) || MapPin;

  const useCanvas = full && ready && !paused;
  const illustrated = world !== "all" && !barber;
  const subject = (
    <div className="medallion" key={world + type}>
      <Diorama world={barber ? "barber" : world} />
    </div>
  );
  const satellites =
    world === "all" ? [Pizza, Music, Shirt] : [Icon, Sparkles, MapPin];
  return (
    <div
      ref={ref}
      className="art"
      aria-hidden="true"
      data-running={running && !paused}
    >
      <div className="orbit" key={"orbit-" + world + type}>
        <i />
        <i />
        <i />
      </div>
      <div className="sparkField" key={"stars-" + world + type}>
        {satellites.map((Glyph, i) => (
          <span key={i}>
            <Glyph size="55%" strokeWidth={2.4} />
          </span>
        ))}
      </div>
      {useCanvas && (
        <SceneBoundary fallback={illustrated ? null : subject}>
          <City
            destination={world + type}
            accent={accent}
            barber={barber}
            platform={illustrated}
            running={running}
          />
        </SceneBoundary>
      )}
      {(!useCanvas || illustrated) && subject}
    </div>
  );
}
