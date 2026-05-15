import React, { createContext, useContext, useState, useEffect } from 'react'
import { api } from '../services/api'

interface Usuario {
  id: string
  nome: string
  email: string
  perfil: 'admin' | 'operador' | 'visualizador'
  empresa: { id: string; nome: string; slug: string }
}

interface AuthContextData {
  usuario: Usuario | null
  loading: boolean
  login: (email: string, senha: string, empresaSlug: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      api.get('/auth/me')
        .then(({ data }) => setUsuario(data))
        .catch(() => localStorage.clear())
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  async function login(email: string, senha: string, empresaSlug: string) {
    const { data } = await api.post('/auth/login', { email, senha, empresaSlug })
    localStorage.setItem('accessToken', data.accessToken)
    localStorage.setItem('refreshToken', data.refreshToken)
    setUsuario(data.usuario)
  }

  function logout() {
    const refreshToken = localStorage.getItem('refreshToken')
    if (refreshToken) api.post('/auth/logout', { refreshToken }).catch(() => {})
    localStorage.clear()
    setUsuario(null)
  }

  return (
    <AuthContext.Provider value={{ usuario, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
