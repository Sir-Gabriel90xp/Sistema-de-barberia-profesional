import { useEffect, useState } from "react";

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
