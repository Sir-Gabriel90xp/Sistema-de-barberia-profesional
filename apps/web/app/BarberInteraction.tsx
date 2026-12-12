import { useEffect } from "react";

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
