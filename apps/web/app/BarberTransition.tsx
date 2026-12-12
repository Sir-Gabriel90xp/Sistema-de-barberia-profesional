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
    reduced: boolean;
    press: number;
  }>(null);
  useLayoutEffect(() => {
    if (previous.current.inside === inside && previous.current.press === press)
      return;
    previous.current = { inside, press };
    setCut({
      direction: inside ? "enter" : "exit",
      press,
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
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
  reduced,
  dismiss,
}: {
  direction: string;
  reduced: boolean;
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
    let timeout = window.setTimeout(end, reduced ? 500 : 1800);
    const started = () => {
      if (!active) return;
      clearTimeout(timeout);
      timeout = window.setTimeout(end, 3900);
      show(true);
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", end);
    motion.addEventListener("change", end);
    if (video) {
      video.muted = true;
      video.addEventListener("playing", started, { once: true });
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
      video?.removeEventListener("playing", started);
      video?.pause();
    };
  }, [reduced]);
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
            {["#ff3441", "white"].map((color, i) => (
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
      {!reduced && (
        <>
          <video
            ref={ref}
            muted
            playsInline
            disablePictureInPicture
            aria-hidden="true"
            onEnded={dismiss}
            onError={() => show(false)}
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
        </>
      )}
    </div>
  );
}
