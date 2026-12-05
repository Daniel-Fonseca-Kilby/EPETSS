import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Flex, Spinner } from '@radix-ui/themes'
import { api, tokenStore } from './api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Si hay un token guardado, hay que confirmar con el servidor que sigue siendo válido
  const [checking, setChecking] = useState(() => Boolean(tokenStore.get()))

  useEffect(() => {
    if (tokenStore.get()) {
      api.me().then(setUser).catch(() => tokenStore.clear()).finally(() => setChecking(false))
    }
    const onLogout = () => setUser(null)
    window.addEventListener('epets:logout', onLogout)
    return () => window.removeEventListener('epets:logout', onLogout)
  }, [])

  async function startSession(promise) {
    const { token, user } = await promise
    tokenStore.set(token)
    setUser(user)
  }

  const value = {
    user,
    checking,
    login: (email, password) => startSession(api.login({ email, password })),
    register: (data) => startSession(api.register(data)),
    setUser,
    logout: () => {
      tokenStore.clear()
      setUser(null)
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

// Envuelve las páginas que necesitan sesión
export function RequireAuth({ children }) {
  const { user, checking } = useAuth()
  const location = useLocation()
  if (checking) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: '100vh' }}>
        <Spinner size="3" />
      </Flex>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
