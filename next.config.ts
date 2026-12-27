import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  // Fixe : Next l'écrit dans un script en ligne. Aléatoire (défaut), il change l'empreinte CSP toutes les
  // 15 minutes, et le script est bloqué entre la bascule du site et le rechargement de nginx.
  generateBuildId: () => "vitrine",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  experimental: {
    agentFeedback: true,
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
