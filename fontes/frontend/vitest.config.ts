import { defineConfig } from "vitest/config";

// Testes unitários das contas e conversões. As telas são testadas pelo Playwright, em `e2e/`.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // As datas são exibidas no fuso do aparelho: fixo, para dar o mesmo resultado no CI.
    env: { TZ: "America/Sao_Paulo" },
  },
});
