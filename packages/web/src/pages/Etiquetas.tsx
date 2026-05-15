import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import { Wifi, WifiOff, Clock, Unlink } from 'lucide-react'

interface Etiqueta {
  id: string
  codigoQr: string
  corredor: string | null
  status: 'online' | 'offline' | 'pendente'
  bleAddress: string | null
  loja: { nome: string }
  vinculacoes: Array<{
    produto: { nome: string; preco: number; codigoBarras: string }
  }>
}

const statusConfig = {
  online: { label: 'Online', icon: Wifi, cls: 'text-green-600 bg-green-50' },
  offline: { label: 'Offline', icon: WifiOff, cls: 'text-red-600 bg-red-50' },
  pendente: { label: 'Pendente', icon: Clock, cls: 'text-yellow-600 bg-yellow-50' },
}

export default function EtiquetasPage() {
  const qc = useQueryClient()

  const { data: etiquetas, isLoading } = useQuery<Etiqueta[]>({
    queryKey: ['etiquetas'],
    queryFn: () => api.get('/etiquetas').then((r) => r.data),
    refetchInterval: 15000,
  })

  const desvincular = useMutation({
    mutationFn: (id: string) => api.post(`/etiquetas/${id}/desvincular`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['etiquetas'] }),
  })

  if (isLoading) return <div className="text-gray-400">Carregando...</div>

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Etiquetas</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {etiquetas?.map((e) => {
          const st = statusConfig[e.status]
          const StatusIcon = st.icon
          const produto = e.vinculacoes[0]?.produto

          return (
            <div key={e.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-mono text-xs text-gray-500">{e.codigoQr}</p>
                  <p className="text-sm text-gray-600 mt-0.5">{e.loja.nome} {e.corredor ? `· ${e.corredor}` : ''}</p>
                </div>
                <span className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium ${st.cls}`}>
                  <StatusIcon size={12} /> {st.label}
                </span>
              </div>

              {produto ? (
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                  <p className="text-sm font-medium text-gray-900 truncate">{produto.nome}</p>
                  <p className="text-lg font-bold text-green-700 mt-1">R$ {Number(produto.preco).toFixed(2)}</p>
                  <p className="text-xs text-gray-400 font-mono mt-1">{produto.codigoBarras}</p>
                </div>
              ) : (
                <div className="bg-gray-50 rounded-lg p-3 border border-dashed border-gray-200 text-center">
                  <p className="text-sm text-gray-400">Sem produto vinculado</p>
                </div>
              )}

              {produto && (
                <button
                  onClick={() => { if (confirm('Desvincular etiqueta?')) desvincular.mutate(e.id) }}
                  className="mt-3 flex items-center gap-1 text-xs text-red-500 hover:text-red-700"
                >
                  <Unlink size={12} /> Desvincular
                </button>
              )}

              {e.bleAddress && (
                <p className="text-xs text-gray-300 mt-2 font-mono">{e.bleAddress}</p>
              )}
            </div>
          )
        })}
      </div>

      {etiquetas?.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p>Nenhuma etiqueta cadastrada</p>
        </div>
      )}
    </div>
  )
}
