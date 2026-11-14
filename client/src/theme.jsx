import { createContext, useContext, useEffect, useState } from 'react'

// Modo claro / oscuro, recordado en el navegador
const KEY = 'epets_appearance'
const AppearanceContext = createContext(null)

function initialAppearance() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    /* sin acceso a localStorage */
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function AppearanceProvider({ children }) {
  const [appearance, setAppearance] = useState(initialAppearance)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, appearance)
    } catch {
      /* sin acceso a localStorage */
    }
    document.documentElement.style.colorScheme = appearance
  }, [appearance])

  const toggle = () => setAppearance((a) => (a === 'dark' ? 'light' : 'dark'))
  return <AppearanceContext.Provider value={{ appearance, toggle }}>{children}</AppearanceContext.Provider>
}

export const useAppearance = () => useContext(AppearanceContext)
