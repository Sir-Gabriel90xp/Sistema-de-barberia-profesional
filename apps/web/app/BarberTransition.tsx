import { useEffect, useRef, useState } from "react";

// Only crossing the boundary matters. Moving from the barber list into a
// barber shop stays in the same section and must not play the intro twice.
export function BarberTransition({ inside }: { inside: boolean }) {
  const previous = useRef(false);
  const [direction, setDirection] = useState<"enter" | "exit" | null>(null);
  useEffect(() => {
    if (previous.current === inside) return;
    previous.current = inside;
    setDirection(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? null
        : inside
          ? "enter"
          : "exit",
    );
  }, [inside]);
  if (!direction) return null;
  return (
    <Clip
      key={direction}
      direction={direction}
      dismiss={() => setDirection(null)}
    />
  );
}

function Clip({
  direction,
  dismiss,
}: {
  direction: string;
  dismiss: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, show] = useState(false);
  const close = useRef(dismiss);
  useEffect(() => {
    const video = ref.current!;
    let active = true;
    const end = () => {
      if (active) close.current();
    };
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    // A missing or stalled file must never hold up navigation.
    const timeout = window.setTimeout(end, 4500);
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", end);
    motion.addEventListener("change", end);
    video.play().catch(end);
    return () => {
      active = false;
      clearTimeout(timeout);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", end);
      motion.removeEventListener("change", end);
      video.pause();
    };
  }, []);
  return (
    <div
      className="barber-cut"
      data-direction={direction}
      data-playing={playing}
    >
      <video
        ref={ref}
        muted
        playsInline
        disablePictureInPicture
        aria-hidden="true"
        onPlaying={() => show(true)}
        onEnded={dismiss}
        onError={dismiss}
      >
        <source src="/barber-cut.mp4" type="video/mp4" />
        <source src="/barber-cut.webm" type="video/webm" />
      </video>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Omitir transición de Barbería"
      >
        Omitir
      </button>
    </div>
  );
}
