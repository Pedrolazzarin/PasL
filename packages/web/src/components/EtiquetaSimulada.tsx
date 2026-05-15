import { useEffect, useState } from 'react'
import { BatteryLow, BatteryMedium, BatteryFull } from 'lucide-react'

interface Props {
  codigoQr: string
  corredor: string | null
  status: 'online' | 'offline' | 'pendente'
  produto: {
    nome: string
    preco: number
    codigoBarras: string
    secao: string | null
    unidade: string | null
  } | null
  updated?: boolean
}

function BatteryIcon({ level }: { level: number }) {
  if (level > 60) return <BatteryFull size={14} />
  if (level > 30) return <BatteryMedium size={14} />
  return <BatteryLow size={14} className="text-red-500" />
}

function Barcode({ value }: { value: string }) {
  const bars = value.split('').map((c) => parseInt(c) || 1)
  return (
    <div className="flex items-end gap-px h-6 mt-1">
      {bars.map((w, i) => (
        <div
          key={i}
          className="bg-gray-900"
          style={{ width: w % 2 === 0 ? 2 : 1, height: i % 3 === 0 ? '100%' : '75%' }}
        />
      ))}
    </div>
  )
}

export default function EtiquetaSimulada({ codigoQr, corredor, status, produto, updated }: Props) {
  const [flash, setFlash] = useState(false)

  useEffect(() => {
    if (updated) {
      setFlash(true)
      const t = setTimeout(() => setFlash(false), 1000)
      return () => clearTimeout(t)
    }
  }, [updated, produto?.preco])

  const battery = 78

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-mono text-gray-400">{codigoQr}</span>
        <div className="flex items-center gap-1">
          {corredor && <span className="text-xs text-gray-400">{corredor}</span>}
          <span className={`w-2 h-2 rounded-full ${
            status === 'online' ? 'bg-green-400' :
            status === 'offline' ? 'bg-red-400' : 'bg-yellow-400'
          }`} />
        </div>
      </div>

      {/* display e-ink 296x128px — proporção 2.3:1 */}
      <div
        className={`
          relative w-full bg-white border-2 rounded-sm overflow-hidden
          transition-all duration-300
          ${flash ? 'border-blue-400 shadow-lg shadow-blue-100' : 'border-gray-800'}
          ${status === 'offline' ? 'opacity-50' : ''}
        `}
        style={{ aspectRatio: '296/128', fontFamily: 'monospace' }}
      >
        {produto ? (
          <div className="absolute inset-0 p-2 flex flex-col justify-between">
            {/* linha 1: nome */}
            <p className="text-gray-900 font-bold leading-tight line-clamp-2 text-[clamp(8px,1.8vw,13px)]">
              {produto.nome}
            </p>

            {/* linha 2: preço */}
            <p className={`
              font-black text-center text-gray-900 leading-none
              text-[clamp(14px,3.5vw,28px)]
              transition-all duration-500
              ${flash ? 'scale-110' : 'scale-100'}
            `}>
              R$ {Number(produto.preco).toFixed(2).replace('.', ',')}
            </p>

            {/* linha 3: seção, unidade, bateria */}
            <div className="flex items-center justify-between text-gray-500 text-[clamp(6px,1.2vw,9px)]">
              <span>{produto.secao || '—'}</span>
              <span>{produto.unidade || ''}</span>
              <span className="flex items-center gap-0.5">
                <BatteryIcon level={battery} />
                {battery}%
              </span>
            </div>

            {/* linha 4: código de barras */}
            <Barcode value={produto.codigoBarras} />
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <p className="text-gray-300 text-[clamp(8px,1.5vw,11px)] font-mono">SEM PRODUTO</p>
            <p className="text-gray-200 text-[clamp(6px,1vw,9px)] font-mono">{codigoQr}</p>
          </div>
        )}

        {flash && (
          <div className="absolute inset-0 bg-blue-50 opacity-30 pointer-events-none animate-pulse" />
        )}
      </div>
    </div>
  )
}
