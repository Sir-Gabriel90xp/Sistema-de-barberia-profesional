import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CercaGo",
    short_name: "CercaGo",
    description: "Negocios y servicios cerca de ti",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#dc0045",
    icons: [192, 512].map((n) => ({
      src: "/pin-" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
    })),
  };
}
