import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Theme } from '@radix-ui/themes'
import { Toaster } from 'sonner'
import '@radix-ui/themes/styles.css'
import './index.css'
import { AuthProvider } from './AuthContext.jsx'
import { AppearanceProvider, useAppearance } from './theme.jsx'
import App from './App.jsx'

// Si se publicó una versión nueva mientras la página estaba abierta, puede faltar
// un archivo que se carga bajo demanda (PDF, QR). En ese caso se recarga la página
// una sola vez para traer la versión nueva.
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'epets_reloaded_for_update'
  try {
    if (sessionStorage.getItem(KEY)) return
    sessionStorage.setItem(KEY, '1')
  } catch {
    /* sin sessionStorage: recargar igual */
  }
  event.preventDefault()
  window.location.reload()
})
window.addEventListener('load', () => {
  setTimeout(() => {
    try {
      sessionStorage.removeItem('epets_reloaded_for_update')
    } catch {
      /* nada */
    }
  }, 10000)
})

function ThemedApp() {
  const { appearance } = useAppearance()
  return (
    <Theme accentColor="grass" grayColor="olive" radius="large" panelBackground="solid" appearance={appearance}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
      <Toaster richColors position="top-center" theme={appearance} />
    </Theme>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AppearanceProvider>
      <ThemedApp />
    </AppearanceProvider>
  </StrictMode>,
)
