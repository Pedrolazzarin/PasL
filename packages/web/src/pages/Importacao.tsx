import { useState, useRef } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'

interface Importacao {
  id: string
  arquivo: string
  status: 'processando' | 'concluido' | 'com_erros'
  total: number
  importados: number
  erros: number
  logErros: Array<{ linha: number; campo: string; mensagem: string }> | null
  createdAt: string
}

export default function ImportacaoPage() {
  const [importacaoId, setImportacaoId] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const upload = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData()
      fd.append('file', file)
      return api.post('/produtos/importar', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    onSuccess: ({ data }) => setImportacaoId(data.importacaoId),
  })

  const { data: status } = useQuery<Importacao>({
    queryKey: ['importacao', importacaoId],
    queryFn: () => api.get(`/produtos/importar/${importacaoId}`).then((r) => r.data),
    enabled: !!importacaoId,
    refetchInterval: (query) => query.state.data?.status === 'processando' ? 2000 : false,
  })

  function handleFile(file: File) {
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (!['csv', 'xlsx', 'xls'].includes(ext || '')) {
      alert('Use arquivos CSV ou Excel (.xlsx)')
      return
    }
    setImportacaoId(null)
    upload.mutate(file)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Importação de Produtos</h2>

      <div className="max-w-2xl">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
            dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
          }`}
        >
          <Upload size={40} className="mx-auto text-gray-400 mb-3" />
          <p className="font-medium text-gray-700">Arraste um arquivo ou clique para selecionar</p>
          <p className="text-sm text-gray-400 mt-1">CSV ou Excel (.xlsx) · máx. 10.000 linhas</p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => handleFile(e.target.files![0])}
          />
        </div>

        <div className="mt-4 bg-gray-50 rounded-lg p-4 text-sm text-gray-600">
          <p className="font-medium mb-2">Formato esperado do arquivo:</p>
          <code className="block bg-white border border-gray-200 rounded p-3 text-xs font-mono">
            nome;codigo_barras;preco;secao;unidade<br />
            Arroz Tio João 5kg;7891000100103;24.90;Cereais;5kg<br />
            Feijão Carioca 1kg;7891000200104;8.50;Cereais;1kg
          </code>
        </div>

        {upload.isPending && (
          <div className="mt-4 flex items-center gap-2 text-blue-600">
            <Loader2 size={16} className="animate-spin" /> Enviando arquivo...
          </div>
        )}

        {status && (
          <div className="mt-6 bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <FileText size={20} className="text-gray-500" />
              <div>
                <p className="font-medium text-gray-900">{status.arquivo}</p>
                <p className="text-xs text-gray-400">{new Date(status.createdAt).toLocaleString('pt-BR')}</p>
              </div>
            </div>

            {status.status === 'processando' && (
              <div className="flex items-center gap-2 text-blue-600 text-sm">
                <Loader2 size={14} className="animate-spin" /> Processando...
              </div>
            )}

            {status.status !== 'processando' && (
              <>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-900">{status.total}</p>
                    <p className="text-xs text-gray-500">Total</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-600">{status.importados}</p>
                    <p className="text-xs text-gray-500">Importados</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-500">{status.erros}</p>
                    <p className="text-xs text-gray-500">Erros</p>
                  </div>
                </div>

                <div className={`flex items-center gap-2 text-sm rounded-lg px-3 py-2 ${
                  status.status === 'concluido' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                }`}>
                  {status.status === 'concluido'
                    ? <><CheckCircle size={14} /> Importação concluída com sucesso</>
                    : <><AlertCircle size={14} /> Importação com erros</>
                  }
                </div>

                {status.logErros && status.logErros.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium text-gray-700 mb-2">Erros encontrados:</p>
                    <div className="max-h-48 overflow-y-auto space-y-1">
                      {status.logErros.map((err, i) => (
                        <div key={i} className="text-xs bg-red-50 text-red-700 rounded px-3 py-1.5">
                          Linha {err.linha} · <strong>{err.campo}</strong>: {err.mensagem}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
