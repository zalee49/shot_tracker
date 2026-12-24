import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Zach’s Espresso Tracker",
    short_name: "Espresso",
    start_url: "/",
    display: "standalone",
    background_color: "#eef0ef",
    theme_color: "#f2a65a",
    icons: [192, 512].map((size) => ({
      src: `/bean-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
    })),
  };
}
