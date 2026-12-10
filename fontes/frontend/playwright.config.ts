import { defineConfig, devices } from "@playwright/test";

// Porta própria, para não testar por engano um `pnpm dev` aberto em outra pasta.
const PORTA = 5174;
const URL_BASE = `http://localhost:${PORTA}`;

// Microfone falso do Chromium: grava um som de teste, sem pedir permissão.
const MICROFONE_FALSO = { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // 1 retry no CI: dois escondiam teste instável e alongavam a execução quando algo falha de verdade.
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: URL_BASE,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // Abaixo de 1024 px o app usa o layout de celular (`useEhWeb`).
  projects: [
    { name: "web", use: { ...devices["Desktop Chrome"], launchOptions: MICROFONE_FALSO } },
    { name: "android", use: { ...devices["Pixel 7"], launchOptions: MICROFONE_FALSO } },
    { name: "iphone", use: { ...devices["iPhone 15"] } },
  ],
  webServer: {
    command: `pnpm dev --port ${PORTA} --strictPort`,
    url: URL_BASE,
    reuseExistingServer: false,
    // Os testes sempre usam a API simulada, mesmo com `.env.local` apontando para o backend.
    env: { VITE_API_MOCK: "true" },
  },
});
