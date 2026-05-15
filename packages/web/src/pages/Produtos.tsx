import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../services/api'
import { Search, Plus, Pencil, Trash2, X, Check } from 'lucide-react'

interface Produto {
  id: string
  nome: string
  codigoBarras: string
  preco: number
  secao: string | null
  unidade: string | null
  vinculacoes: Array<{ etiqueta: { corredor: string | null } }>
}

interface ProdutosResponse {
  data: Produto[]
  total: number
  page: number
  pages: number
}

const emptyForm = { nome: '', codigoBarras: '', preco: '', secao: '', unidade: '' }

export default function ProdutosPage() {
  const qc = useQueryClient()
  const [busca, setBusca] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editando, setEditando] = useState<Produto | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [erro, setErro] = useState('')

  const { data, isLoading } = useQuery<ProdutosResponse>({
    queryKey: ['produtos', busca, page],
    queryFn: () => api.get('/produtos', { params: { busca, page, limit: 20 } }).then((r) => r.data),
  })

  const criar = useMutation({
    mutationFn: (d: typeof emptyForm) => api.post('/produtos', { ...d, preco: Number(d.preco) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['produtos'] }); fecharModal() },
    onError: (err: any) => setErro(err.response?.data?.error || 'Erro ao criar produto'),
  })

  const editar = useMutation({
    mutationFn: (d: typeof emptyForm) =>
      api.put(`/produtos/${editando!.id}`, { ...d, preco: Number(d.preco) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['produtos'] }); fecharModal() },
    onError: (err: any) => setErro(err.response?.data?.error || 'Erro ao editar produto'),
  })

  const deletar = useMutation({
    mutationFn: (id: string) => api.delete(`/produtos/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['produtos'] }),
    onError: (err: any) => alert(err.response?.data?.error || 'Erro ao remover produto'),
  })

  function abrirCriar() {
    setForm(emptyForm)
    setErro('')
    setModal('create')
  }

  function abrirEditar(p: Produto) {
    setEditando(p)
    setErro('')
    setForm({ nome: p.nome, codigoBarras: p.codigoBarras, preco: String(p.preco), secao: p.secao || '', unidade: p.unidade || '' })
    setModal('edit')
  }

  function fecharModal() {
    setModal(null)
    setEditando(null)
    setForm(emptyForm)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (modal === 'create') criar.mutate(form)
    else editar.mutate(form)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Produtos</h2>
        <button onClick={abrirCriar} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Novo produto
        </button>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por nome ou código de barras..."
          value={busca}
          onChange={(e) => { setBusca(e.target.value); setPage(1) }}
          className="w-full border border-gray-300 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-400">Carregando...</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">Código</th>
                <th className="px-4 py-3 font-medium">Preço</th>
                <th className="px-4 py-3 font-medium">Seção</th>
                <th className="px-4 py-3 font-medium">Etiqueta</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data?.data.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{p.nome}</td>
                  <td className="px-4 py-3 text-gray-500 font-mono text-xs">{p.codigoBarras}</td>
                  <td className="px-4 py-3 font-medium text-green-700">R$ {Number(p.preco).toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-500">{p.secao || '—'}</td>
                  <td className="px-4 py-3">
                    {p.vinculacoes.length > 0 ? (
                      <span className="flex items-center gap-1 text-green-600 text-xs">
                        <Check size={12} /> {p.vinculacoes[0].etiqueta.corredor || 'Vinculada'}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">Sem etiqueta</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 justify-end">
                      <button onClick={() => abrirEditar(p)} className="p-1 text-gray-400 hover:text-blue-600">
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => { if (confirm(`Remover "${p.nome}"?\nEsta ação não pode ser desfeita.`)) deletar.mutate(p.id) }}
                        className="p-1 text-gray-400 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && data.pages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
          <span>{data.total} produtos</span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border rounded disabled:opacity-40">
              Anterior
            </button>
            <span className="px-3 py-1">{page} / {data.pages}</span>
            <button onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={page === data.pages} className="px-3 py-1 border rounded disabled:opacity-40">
              Próximo
            </button>
          </div>
        </div>
      )}

      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-semibold text-gray-900">
                {modal === 'create' ? 'Novo produto' : 'Editar produto'}
              </h3>
              <button onClick={fecharModal}><X size={18} className="text-gray-400" /></button>
            </div>

            {erro && (
              <div className="mb-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
                {erro}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {[
                { key: 'nome', label: 'Nome', required: true },
                { key: 'codigoBarras', label: 'Código de barras', required: true },
                { key: 'preco', label: 'Preço', required: true, type: 'number' },
                { key: 'secao', label: 'Seção' },
                { key: 'unidade', label: 'Unidade (ex: kg, un)' },
              ].map(({ key, label, required, type }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    type={type || 'text'}
                    step={type === 'number' ? '0.01' : undefined}
                    value={form[key as keyof typeof form]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    required={required}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={fecharModal} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
                  {modal === 'create' ? 'Criar' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
