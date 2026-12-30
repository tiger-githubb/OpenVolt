import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// L'API voit l'adresse du site : GitHub y renvoie les mainteneurs.
const API_PROXY = { target: "http://localhost:8788", changeOrigin: false };

export default defineConfig({
  server: {
    port: 8787,
    strictPort: true,
    // En ligne, un seul Worker sert le site et l'API. En local, le site relaie
    // ces adresses vers l'API pour garder la même adresse.
    proxy: { "/health": API_PROXY, "/v1": API_PROXY },
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      router: { generatedRouteTree: "route-tree.gen.ts" },
      // Chaque page devient un fichier HTML, lisible avant le JavaScript.
      // Sans sous-dossier, la page /404 donne le fichier que Cloudflare attend.
      prerender: { enabled: true, autoSubfolderIndex: false },
    }),
    react(),
  ],
});
