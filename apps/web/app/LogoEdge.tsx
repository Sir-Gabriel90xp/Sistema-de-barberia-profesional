import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useEffects } from "./useEffects";

const ElectricLogo = dynamic(() => import("./ElectricLogo"), { ssr: false });

// Trace the rendered font, tracking, and icon once per logo size, never per frame.
async function mask(layer: HTMLElement, badge: boolean) {
  await document.fonts.ready;
  const logo = layer.parentElement;
  if (!logo || !layer.offsetWidth) return "";
  const canvas = document.createElement("canvas");
  canvas.width = layer.offsetWidth * 2;
  canvas.height = layer.offsetHeight * 2;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.scale(2, 2);
  ctx.fillStyle = ctx.strokeStyle = "white";
  const box = layer.getBoundingClientRect();
  const { width, height } = box;

  if (badge) {
    const style = getComputedStyle(logo);
    const inset =
      (width - logo.offsetWidth) / 2 + parseFloat(style.borderWidth) / 2;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(
      inset,
      inset,
      width - 2 * inset,
      height - 2 * inset,
      parseFloat(style.borderRadius) - 2,
    );
    ctx.stroke();
  }

  const walker = document.createTreeWalker(logo, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || !node.parentElement) continue;
    const style = getComputedStyle(node.parentElement);
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    ctx.font =
      style.fontStyle +
      " " +
      style.fontWeight +
      " " +
      style.fontSize +
      " " +
      style.fontFamily;
    ctx.letterSpacing = style.letterSpacing;
    const metrics = ctx.measureText(node.textContent);
    const middle =
      (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
    ctx.fillText(
      node.textContent,
      rect.left - box.left,
      rect.top - box.top + rect.height / 2 + middle,
    );
  }
  const svg = logo.querySelector("svg");
  if (svg) {
    const rect = svg.getBoundingClientRect();
    const icon = svg.cloneNode(true) as SVGElement;
    icon.setAttribute("stroke", "white");
    icon.setAttribute(
      "stroke-width",
      getComputedStyle(svg).strokeWidth.replace("px", ""),
    );
    const image = new Image();
    image.src =
      "data:image/svg+xml," +
      encodeURIComponent(new XMLSerializer().serializeToString(icon));
    await image.decode();
    ctx.drawImage(
      image,
      rect.left - box.left,
      rect.top - box.top,
      rect.width,
      rect.height,
    );
  }
  return canvas.toDataURL();
}

export function LogoEdge({
  identity,
  badge = false,
}: {
  identity: string;
  badge?: boolean;
}) {
  const mode = useEffects();
  const layer = useRef<HTMLElement>(null);
  const [source, setSource] = useState("");
  useEffect(() => {
    const el = layer.current;
    if (!el || mode !== "full") return;
    let version = 0;
    const observer = new ResizeObserver(() => {
      const id = ++version;
      mask(el, badge)
        .then((src) => {
          if (id === version) setSource(src);
        })
        .catch(() => {
          if (id === version) setSource("");
        });
    });
    observer.observe(el);
    return () => {
      version++;
      observer.disconnect();
    };
  }, [identity, badge, mode]);
  return (
    <i ref={layer} className="logo-edge" aria-hidden="true">
      {mode === "full" && source && (
        <ElectricLogo
          key={identity}
          src={source}
          color="#ecc7ff"
          glowColor="#ad6dff"
          scale={1}
          strands={4}
          thickness={0.52}
          glow={0.48}
          intensity={0.82}
          bend={0.6}
          crackle={1.5}
          arcs={1}
          speed={2.5}
          cursorRadius={36}
          cursorIntensity={0.48}
          interactive
        />
      )}
    </i>
  );
}
