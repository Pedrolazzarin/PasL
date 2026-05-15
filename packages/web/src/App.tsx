import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/Login'
import DashboardPage from './pages/Dashboard'
import ProdutosPage from './pages/Produtos'
import EtiquetasPage from './pages/Etiquetas'
import ImportacaoPage from './pages/Importacao'
import HistoricoPage from './pages/Historico'
import SimuladorPage from './pages/Simulador'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { usuario, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center h-screen text-gray-500">Carregando...</div>
  if (!usuario) return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="produtos" element={<ProdutosPage />} />
        <Route path="etiquetas" element={<EtiquetasPage />} />
        <Route path="importacao" element={<ImportacaoPage />} />
        <Route path="historico" element={<HistoricoPage />} />
        <Route path="simulador" element={<SimuladorPage />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
