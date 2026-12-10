import { defineConfig, devices } from "@playwright/test";

/**
 * E2E contra o app de verdade: Nginx + API Spring + Postgres, do compose da
 * raiz com `--profile completo`. Nada é simulado (sem MSW) e não há `webServer`:
 * a pilha precisa estar de pé antes. Ver `e2e-real/README.md`.
 *
 * Só Chromium: o ganho aqui é a integração front + back, não o layout (o
 * layout dos três formatos já é coberto pelo `playwright.config.ts`).
 */
const URL_BASE = process.env.E2E_BASE_URL ?? "http://localhost:8080";

export default defineConfig({
  testDir: "./e2e-real",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report-real" }]],
  globalSetup: "./e2e-real/global-setup.ts",
  globalTeardown: "./e2e-real/global-teardown.ts",
  use: {
    baseURL: URL_BASE,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "web", use: { ...devices["Desktop Chrome"] } }],
});
