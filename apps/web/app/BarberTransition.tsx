import { useLayoutEffect, useRef, useState } from "react";

const cooldownMs = 10_000;

export function BarberTransition({
  inside,
  press,
}: {
  inside: boolean;
  press: number;
}) {
  const previous = useRef({ inside: false, press: 0 });
  const nextEntry = useRef(0);
  const [layout, setLayout] = useState<"mobile" | "desktop" | null>(null);

  useLayoutEffect(() => {
    const entered = inside && !previous.current.inside;
    const tapped = previous.current.press !== press;
    previous.current = { inside, press };
    if (!inside) setLayout(null);
    if (!entered || performance.now() < nextEntry.current) return;
    if (!tapped && matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    setLayout(
      matchMedia("(orientation: portrait)").matches ? "mobile" : "desktop",
    );
  }, [inside, press]);

  return inside && layout ? (
    <Clip
      layout={layout}
      dismiss={() => setLayout(null)}
      onFinish={() => {
        nextEntry.current = performance.now() + cooldownMs;
      }}
    />
  ) : null;
}

function Clip({
  layout,
  dismiss,
  onFinish,
}: {
  layout: string;
  dismiss: () => void;
  onFinish: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, show] = useState(false);
  useLayoutEffect(() => {
    const video = ref.current!;
    let active = true;
    let started = false;
    const end = () => {
      if (active) dismiss();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    // Leave the directory usable while loading. Never show a second intro.
    let timeout = window.setTimeout(end, 2800);
    const start = () => {
      started = true;
      show(true);
      clearTimeout(timeout);
      timeout = window.setTimeout(end, 4500);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", end);
    video.addEventListener("playing", start, { once: true });
    video.muted = true;
    video.play().catch(end);
    return () => {
      active = false;
      clearTimeout(timeout);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", end);
      video.removeEventListener("playing", start);
      video.pause();
      // Includes skip, natural completion and leaving via browser history.
      if (started) onFinish();
    };
  }, []);
  return (
    <div className="barber-cut" data-playing={playing}>
      <video
        ref={ref}
        muted
        playsInline
        disablePictureInPicture
        aria-hidden="true"
        onEnded={dismiss}
        onError={dismiss}
      >
        <source src={`/barber-cut.${layout}.mp4`} type="video/mp4" />
        <source src={`/barber-cut.${layout}.webm`} type="video/webm" />
      </video>
      {playing && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Omitir transición de Barbería"
        >
          Omitir
        </button>
      )}
    </div>
  );
}
