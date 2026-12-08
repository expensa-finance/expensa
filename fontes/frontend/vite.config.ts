import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss()],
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
