import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { useSocket } from '../hooks/useSocket'
import EtiquetaSimulada from '../components/EtiquetaSimulada'
import { Wifi, WifiOff } from 'lucide-react'

interface Produto {
  nome: string
  preco: number
  codigoBarras: string
  secao: string | null
  unidade: string | null
}

interface Etiqueta {
  id: string
  codigoQr: string
  corredor: string | null
  status: 'online' | 'offline' | 'pendente'
  lojaId: string
  vinculacoes: Array<{ produto: Produto }>
}

interface PriceEvent {
  produtoId: string
  novoPreco: number
  etiquetaIds: string[]
}

export default function SimuladorPage() {
  const [precos, setPrecos] = useState<Record<string, number>>({})
  const [updatedIds, setUpdatedIds] = useState<Set<string>>(new Set())
  const [filtro, setFiltro] = useState('')

  const { data: etiquetas, isLoading } = useQuery<Etiqueta[]>({
    queryKey: ['etiquetas-simulador'],
    queryFn: () => api.get('/etiquetas').then((r) => r.data),
    refetchInterval: 60000,
  })

  const lojaId = etiquetas?.[0]?.lojaId ?? null
  const { socket, connected } = useSocket(lojaId)

  useEffect(() => {
    if (!socket) return

    socket.on('price:updated', (data: PriceEvent) => {
      setPrecos((prev) => {
        const next = { ...prev }
        data.etiquetaIds.forEach((id) => { next[id] = data.novoPreco })
        return next
      })
      setUpdatedIds(new Set(data.etiquetaIds))
      setTimeout(() => setUpdatedIds(new Set()), 1200)
    })

    return () => { socket.off('price:updated') }
  }, [socket])

  const lista = etiquetas?.filter((e) =>
    !filtro || e.corredor?.toLowerCase().includes(filtro.toLowerCase()) ||
    e.codigoQr.toLowerCase().includes(filtro.toLowerCase()) ||
    e.vinculacoes[0]?.produto.nome.toLowerCase().includes(filtro.toLowerCase())
  ) ?? []

  function getProduto(e: Etiqueta): Produto | null {
    const p = e.vinculacoes[0]?.produto
    if (!p) return null
    return {
      ...p,
      preco: precos[e.id] ?? p.preco,
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Simulador de Etiquetas</h2>
          <p className="text-sm text-gray-500 mt-0.5">Visualização em tempo real dos displays e-ink</p>
        </div>
        <div className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-full font-medium ${
          connected ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'
        }`}>
          {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
          {connected ? 'Conectado' : 'Desconectado'}
        </div>
      </div>

      <input
        type="text"
        placeholder="Filtrar por corredor, QR ou produto..."
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        className="w-full max-w-sm border border-gray-300 rounded-lg px-3 py-2 text-sm mb-6 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {isLoading && <p className="text-gray-400 text-sm">Carregando...</p>}

      {!isLoading && lista.length === 0 && (
        <div className="text-center py-16 text-gray-400 text-sm">
          Nenhuma etiqueta encontrada
        </div>
      )}

      <div className="grid gap-6" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}>
        {lista.map((e) => (
          <EtiquetaSimulada
            key={e.id}
            codigoQr={e.codigoQr}
            corredor={e.corredor}
            status={e.status}
            produto={getProduto(e)}
            updated={updatedIds.has(e.id)}
          />
        ))}
      </div>
    </div>
  )
}
