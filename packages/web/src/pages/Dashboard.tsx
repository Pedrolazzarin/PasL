import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { Package, Tag, CheckCircle, WifiOff } from 'lucide-react'

interface DashboardData {
  totalProdutos: number
  totalEtiquetas: number
  vinculadas: number
  pendentes: number
  offline: number
  percentualInstalacao: number
  ultimasAlteracoes: Array<{
    id: string
    precoAntigo: number
    precoNovo: number
    data: string
    produto: { nome: string }
    usuario: { nome: string }
  }>
}

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType
  label: string
  value: number | string
  color: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
        <div>
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard').then((r) => r.data),
    refetchInterval: 30000,
  })

  if (isLoading) return <div className="text-gray-500">Carregando...</div>
  if (!data) return null

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h2>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Package} label="Produtos" value={data.totalProdutos} color="bg-blue-500" />
        <StatCard icon={Tag} label="Etiquetas" value={data.totalEtiquetas} color="bg-purple-500" />
        <StatCard icon={CheckCircle} label="Instaladas" value={`${data.vinculadas} (${data.percentualInstalacao}%)`} color="bg-green-500" />
        <StatCard icon={WifiOff} label="Offline" value={data.offline} color="bg-red-500" />
      </div>

      <div className="mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-gray-700">Progresso de instalação</span>
            <span className="text-sm font-bold text-blue-600">{data.percentualInstalacao}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-500 h-3 rounded-full transition-all"
              style={{ width: `${data.percentualInstalacao}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2">{data.pendentes} etiquetas pendentes</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Últimas alterações de preço</h3>
        {data.ultimasAlteracoes.length === 0 ? (
          <p className="text-sm text-gray-400">Nenhuma alteração registrada</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-2 font-medium">Produto</th>
                <th className="pb-2 font-medium">De</th>
                <th className="pb-2 font-medium">Para</th>
                <th className="pb-2 font-medium">Por</th>
                <th className="pb-2 font-medium">Quando</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {data.ultimasAlteracoes.map((h) => (
                <tr key={h.id} className="py-2">
                  <td className="py-2 font-medium">{h.produto.nome}</td>
                  <td className="py-2 text-gray-500 line-through">R$ {Number(h.precoAntigo).toFixed(2)}</td>
                  <td className="py-2 text-green-600 font-medium">R$ {Number(h.precoNovo).toFixed(2)}</td>
                  <td className="py-2 text-gray-500">{h.usuario.nome}</td>
                  <td className="py-2 text-gray-400">{new Date(h.data).toLocaleDateString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
