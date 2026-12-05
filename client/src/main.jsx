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
