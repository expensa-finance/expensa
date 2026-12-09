/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  /** Base da API. Vazio = `/api` (mesma origem; recomendado por causa do CSRF). */
  readonly VITE_BACKEND_BASE_URL?: string;
  /** `false` desliga os mocks do MSW em desenvolvimento. */
  readonly VITE_API_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
