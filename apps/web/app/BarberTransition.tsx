import { useLayoutEffect, useRef, useState } from "react";

export function BarberTransition({
  inside,
  press,
}: {
  inside: boolean;
  press: number;
}) {
  // A deliberate tap on the active tile replays the cut. Opening a shop
  // inside the section leaves both values unchanged.
  const previous = useRef({ inside: false, press: 0 });
  const [cut, setCut] = useState<null | {
    direction: string;
    layout: string;
    press: number;
  }>(null);
  useLayoutEffect(() => {
    if (previous.current.inside === inside && previous.current.press === press)
      return;
    const tapped = previous.current.press !== press;
    previous.current = { inside, press };
    // Keep automatic navigation quiet, but honor an explicit tap on the tile.
    if (!tapped && matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCut(null);
      return;
    }
    setCut({
      direction: inside ? "enter" : "exit",
      press,
      layout: matchMedia("(orientation: portrait)").matches
        ? "mobile"
        : "desktop",
    });
  }, [inside, press]);
  return (
    cut && (
      <Clip
        key={cut.direction + cut.press}
        {...cut}
        dismiss={() => setCut(null)}
      />
    )
  );
}

function Clip({
  direction,
  layout,
  dismiss,
}: {
  direction: string;
  layout: string;
  dismiss: () => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, show] = useState(false);
  const close = useRef(dismiss);
  useLayoutEffect(() => {
    const video = ref.current;
    let active = true;
    const end = () => {
      if (active) close.current();
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") end();
    };
    // The inline scissors start immediately and finish on their own if
    // playback is blocked or both sources are slow.
    let timeout = window.setTimeout(end, 2800);
    // Some browsers fire "playing" before decoding any moving frames.
    // Keep the scissors visible until the clock advances, and recover on stalls.
    let last = 0;
    let stall: number;
    const progress = () => {
      if (!active || !video || video.currentTime <= last) return;
      if (!last) {
        clearTimeout(timeout);
        timeout = window.setTimeout(end, 4800);
      }
      last = video.currentTime;
      show(true);
      clearTimeout(stall);
      stall = window.setTimeout(() => show(false), 850);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", end);
    motion.addEventListener("change", end);
    if (video) {
      video.muted = true;
      video.addEventListener("timeupdate", progress);
      video.play().catch(() => {
        if (active) show(false);
      });
    }
    return () => {
      active = false;
      clearTimeout(timeout);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", end);
      motion.removeEventListener("change", end);
      clearTimeout(stall);
      video?.removeEventListener("timeupdate", progress);
      video?.pause();
    };
  }, []);
  return (
    <div
      className="barber-cut"
      data-direction={direction}
      data-playing={playing}
    >
      {!playing && (
        <div className="cut-mark" aria-hidden="true">
          <strong>
            CercaGo<span>Barber</span>
          </strong>
          <svg
            viewBox="0 0 240 112"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
          >
            <path d="M140 2 Q128 50 140 110" stroke="white" strokeWidth="2" />
            {["#aaa", "white"].map((color) => (
              <g key={color} stroke={color}>
                <circle cx="48" cy="56" r="17" />
                <path d="M65 56 H108 L211 56 Q159 65 108 59Z" fill={color} />
              </g>
            ))}
            <circle
              cx="108"
              cy="56"
              r="4"
              fill="black"
              stroke="white"
              strokeWidth="2"
            />
          </svg>
        </div>
      )}

      <video
        ref={ref}
        autoPlay
        muted
        playsInline
        disablePictureInPicture
        aria-hidden="true"
        onEnded={dismiss}
        onError={() => show(false)}
      >
        <source src={`/barber-cut.${layout}.mp4`} type="video/mp4" />
        <source src={`/barber-cut.${layout}.webm`} type="video/webm" />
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
