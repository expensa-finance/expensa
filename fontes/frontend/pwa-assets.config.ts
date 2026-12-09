import { defineConfig, type Preset } from "@vite-pwa/assets-generator/config";

/**
 * Ícones do PWA gerados a partir de `public/favicon.svg` (cópia de
 * `src/assets/expensa-icone.svg`). Rode `pnpm gerar-icones-pwa` quando o
 * ícone mudar e versione os PNGs gerados em `public/`.
 *
 * O ícone é um quadrado escuro com cantos arredondados. Na versão maskable
 * (Android) e na do iPhone, o fundo `ink` (#101311) preenche os cantos: o
 * sistema recorta o formato, e as barras ficam dentro da zona segura central.
 */
const preset: Preset = {
  transparent: { sizes: [192, 512], favicons: [] },
  maskable: { sizes: [512], padding: 0, resizeOptions: { background: "#101311" } },
  apple: { sizes: [180], padding: 0, resizeOptions: { background: "#101311" } },
};

export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset,
  images: ["public/favicon.svg"],
});
