import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// Cor `paper` do design (docs/design-tokens.md). O manifest não lê variáveis
// CSS: se o token mudar, atualize aqui também.
const COR_PAPER = "#f2f2f0";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [
      react(),
      tailwindcss(),
      // PWA (A6): manifest e service worker gerados no build. Ver seção 9 do CLAUDE.md do frontend.
      VitePWA({
        // Versão nova não entra sozinha: o app mostra um toast com "Atualizar"
        // (components/feedback/aviso-de-atualizacao.tsx), para não recarregar no meio de uma gravação.
        registerType: "prompt",
        // O registro é feito pelo `useRegisterSW` do aviso de atualização.
        injectRegister: false,
        // Os ícones já entram pelo `globPatterns` do workbox; sem isso, iriam duas vezes.
        includeManifestIcons: false,
        manifest: {
          name: "Expensa",
          short_name: "Expensa",
          description: "Registre suas despesas falando.",
          lang: "pt-BR",
          start_url: "/app",
          scope: "/",
          display: "standalone",
          background_color: COR_PAPER,
          theme_color: COR_PAPER,
          // Gerados por `pnpm gerar-icones-pwa` (pwa-assets.config.ts).
          icons: [
            { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
            { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
            { src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          // Só o app: HTML, JS, CSS, ícones e as fontes em alfabeto latino.
          // Nada de `/api/*`: as respostas são da conta logada e não podem
          // ficar no aparelho (por isso não há `runtimeCaching`).
          globPatterns: ["**/*.{js,css,html,svg,png}", "**/*-latin-*.woff2"],
          globIgnores: ["mockServiceWorker.js"],
          navigateFallback: "/index.html",
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    server: {
      // Com o backend rodando (VITE_API_MOCK=false), `/api` vai para ele pela
      // mesma origem do app: assim o cookie de sessão e o XSRF-TOKEN funcionam.
      proxy: {
        "/api": {
          target: env.BACKEND_PROXY_TARGET || "http://localhost:8082",
          changeOrigin: true,
        },
      },
    },
  };
});
