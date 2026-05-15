import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { Search } from 'lucide-react'

interface HistoricoItem {
  id: string
  precoAntigo: number
  precoNovo: number
  data: string
  origem: string
  produto: { nome: string; codigoBarras: string }
  usuario: { nome: string }
}

export default function HistoricoPage() {
  const [busca, setBusca] = useState('')

  const { data: produtos } = useQuery<{ data: Array<{ id: string; nome: string }> }>({
    queryKey: ['produtos-lista'],
    queryFn: () => api.get('/produtos', { params: { limit: 100 } }).then((r) => r.data),
  })

  const [produtoId, setProdutoId] = useState('')

  const { data: historico, isLoading } = useQuery<HistoricoItem[]>({
    queryKey: ['historico', produtoId],
    queryFn: () => api.get(`/produtos/${produtoId}/historico`).then((r) => r.data),
    enabled: !!produtoId,
  })

  const filtrado = historico?.filter((h) =>
    !busca || h.produto.nome.toLowerCase().includes(busca.toLowerCase())
  )

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Histórico de Preços</h2>

      <div className="flex gap-3 mb-6">
        <select
          value={produtoId}
          onChange={(e) => setProdutoId(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1 max-w-xs"
        >
          <option value="">Selecione um produto</option>
          {produtos?.data.map((p) => (
            <option key={p.id} value={p.id}>{p.nome}</option>
          ))}
        </select>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Filtrar..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {!produtoId && (
        <div className="text-center py-16 text-gray-400 text-sm">Selecione um produto para ver o histórico</div>
      )}

      {isLoading && <div className="text-gray-400 text-sm">Carregando...</div>}

      {filtrado && filtrado.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Produto</th>
                <th className="px-4 py-3 font-medium">Preço anterior</th>
                <th className="px-4 py-3 font-medium">Novo preço</th>
                <th className="px-4 py-3 font-medium">Alterado por</th>
                <th className="px-4 py-3 font-medium">Origem</th>
                <th className="px-4 py-3 font-medium">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtrado.map((h) => (
                <tr key={h.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{h.produto.nome}</td>
                  <td className="px-4 py-3 text-gray-400 line-through">R$ {Number(h.precoAntigo).toFixed(2)}</td>
                  <td className="px-4 py-3 font-medium text-green-700">R$ {Number(h.precoNovo).toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-500">{h.usuario.nome}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full capitalize">{h.origem}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-400">{new Date(h.data).toLocaleString('pt-BR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtrado?.length === 0 && produtoId && (
        <div className="text-center py-16 text-gray-400 text-sm">Nenhum histórico para este produto</div>
      )}
    </div>
  )
}
