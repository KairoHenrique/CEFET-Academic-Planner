import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ACME HUB",
    short_name: "ACME HUB",
    description:
      "Planejador acadêmico com sincronização automática para UFCIMG e UEMG.",
    start_url: "/",
    display: "standalone",
    background_color: "#000814",
    theme_color: "#001020",
    lang: "pt-BR",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logo_v2.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
