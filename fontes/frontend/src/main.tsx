import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

/**
 * Em desenvolvimento a API é simulada pelo MSW (src/mocks), a não ser que
 * `VITE_API_MOCK=false` esteja no `.env.local`. O import dinâmico dentro do
 * `if` deixa o MSW fora do build de produção.
 */
async function prepararMocks() {
  if (import.meta.env.DEV && import.meta.env.VITE_API_MOCK !== 'false') {
    const { iniciarMocks } = await import('./mocks/browser')
    await iniciarMocks()
  }
}

prepararMocks().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
