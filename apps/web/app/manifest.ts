import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CercaGo",
    short_name: "CercaGo",
    description: "Tu ciudad. Tu mundo. Una sola aplicación.",
    start_url: "/",
    display: "standalone",
    background_color: "#101110",
    theme_color: "#101110",
    icons: [192, 512].map((n) => ({
      src: "/pin-" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
    })),
  };
}
