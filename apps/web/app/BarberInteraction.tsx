import dynamic from "next/dynamic";
import { Scissors } from "lucide-react";
import { useEffect } from "react";
import { useEffects } from "./useEffects";

const ElectricLogo = dynamic(() => import("./ElectricLogo"), { ssr: false });
const scissors =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 12 12M8 16 20 4"/></svg>',
  );

export function BarberMark() {
  const mode = useEffects();
  return (
    <i aria-hidden="true" className="barber-mark">
      <Scissors />
      {mode === "full" && (
        <ElectricLogo
          src={scissors}
          color="#ffffff"
          glowColor="#d5d5d5"
          scale={0.55}
          strands={2}
          thickness={0.65}
          speed={1.4}
          bend={0.25}
          arcs={1}
          interactive
        />
      )}
    </i>
  );
}

export function BarberClicks() {
  useEffect(() => {
    const root = document.documentElement;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let reopen: number;
    function press(event: PointerEvent) {
      if (event.button !== 0) return;
      if (event.pointerType === "mouse") {
        clearTimeout(reopen);
        root.dataset.snip = "true";
        reopen = window.setTimeout(() => delete root.dataset.snip, 160);
      }
      if (still.matches || !(event.target instanceof Element)) return;
      const button = event.target.closest("button:enabled, a[href]");
      button?.animate(
        [
          { scale: "1" },
          { scale: "0.94", offset: 0.35 },
          { scale: "1.025", offset: 0.75 },
          { scale: "1" },
        ],
        { duration: 250, easing: "ease-out" },
      );
    }
    document.addEventListener("pointerdown", press, true);
    return () => {
      document.removeEventListener("pointerdown", press, true);
      clearTimeout(reopen);
      delete root.dataset.snip;
    };
  }, []);
  return null;
}
