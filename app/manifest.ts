import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cliste · Sistema para barbearias",
    short_name: "Cliste",
    description: "Agenda, clientes, barbeiros, comissões e atendimento com IA no WhatsApp para a sua barbearia.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#17120E",
    theme_color: "#17120E",
    lang: "pt-BR",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
