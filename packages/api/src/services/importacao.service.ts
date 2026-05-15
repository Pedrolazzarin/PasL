import { prisma } from '../lib/prisma'
import fs from 'fs'
import path from 'path'
import csv from 'csv-parser'
import * as XLSX from 'xlsx'

interface ProdutoLinha {
  nome: string
  codigo_barras: string
  preco: string
  secao?: string
  unidade?: string
  descricao?: string
}

interface ErroLinha {
  linha: number
  campo: string
  mensagem: string
}

export async function processarImportacao(importacaoId: string, filePath: string, empresaId: string, usuarioId: string) {
  const ext = path.extname(filePath).toLowerCase()

  let linhas: ProdutoLinha[] = []

  try {
    if (ext === '.csv') {
      linhas = await lerCSV(filePath)
    } else if (ext === '.xlsx' || ext === '.xls') {
      linhas = lerExcel(filePath)
    } else {
      throw new Error('Formato não suportado')
    }
  } catch (err: any) {
    await prisma.importacao.update({
      where: { id: importacaoId },
      data: { status: 'com_erros', logErros: [{ linha: 0, campo: 'arquivo', mensagem: err.message }] },
    })
    return
  }

  const maxLinhas = Number(process.env.MAX_IMPORT_ROWS) || 10000
  if (linhas.length > maxLinhas) {
    await prisma.importacao.update({
      where: { id: importacaoId },
      data: {
        status: 'com_erros',
        total: linhas.length,
        logErros: [{ linha: 0, campo: 'arquivo', mensagem: `Limite de ${maxLinhas} linhas excedido` }],
      },
    })
    return
  }

  await prisma.importacao.update({
    where: { id: importacaoId },
    data: { total: linhas.length },
  })

  const erros: ErroLinha[] = []
  let importados = 0
  const codigosNoArquivo = new Set<string>()

  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]
    const numLinha = i + 2

    if (!linha.nome?.trim()) {
      erros.push({ linha: numLinha, campo: 'nome', mensagem: 'Campo obrigatório' })
      continue
    }
    if (!linha.codigo_barras?.trim()) {
      erros.push({ linha: numLinha, campo: 'codigo_barras', mensagem: 'Campo obrigatório' })
      continue
    }
    if (!linha.preco) {
      erros.push({ linha: numLinha, campo: 'preco', mensagem: 'Campo obrigatório' })
      continue
    }

    const preco = Number(String(linha.preco).replace(',', '.'))
    if (isNaN(preco) || preco <= 0) {
      erros.push({ linha: numLinha, campo: 'preco', mensagem: 'Preço inválido ou negativo' })
      continue
    }

    const codigo = linha.codigo_barras.trim()
    if (codigosNoArquivo.has(codigo)) {
      erros.push({ linha: numLinha, campo: 'codigo_barras', mensagem: 'Código duplicado no arquivo' })
      continue
    }
    codigosNoArquivo.add(codigo)

    try {
      await prisma.$transaction(async (tx) => {
        const existente = await tx.produto.findUnique({
          where: { codigoBarras_empresaId: { codigoBarras: codigo, empresaId } },
          select: { id: true, preco: true },
        })

        const produto = await tx.produto.upsert({
          where: { codigoBarras_empresaId: { codigoBarras: codigo, empresaId } },
          update: {
            nome: linha.nome.trim(),
            preco,
            secao: linha.secao?.trim() || null,
            unidade: linha.unidade?.trim() || null,
            descricao: linha.descricao?.trim() || null,
            ativo: true,
          },
          create: {
            empresaId,
            nome: linha.nome.trim(),
            codigoBarras: codigo,
            preco,
            secao: linha.secao?.trim() || null,
            unidade: linha.unidade?.trim() || null,
            descricao: linha.descricao?.trim() || null,
          },
        })

        if (existente && Number(existente.preco) !== preco) {
          await tx.historicoPreco.create({
            data: {
              produtoId: produto.id,
              precoAntigo: existente.preco,
              precoNovo: preco,
              alteradoPor: usuarioId,
              origem: 'importacao',
            },
          })
        }
      })
      importados++
    } catch {
      erros.push({ linha: numLinha, campo: 'geral', mensagem: 'Erro ao salvar no banco' })
    }
  }

  try { fs.unlinkSync(filePath) } catch {}

  await prisma.importacao.update({
    where: { id: importacaoId },
    data: {
      status: erros.length > 0 && importados === 0 ? 'com_erros' : 'concluido',
      importados,
      erros: erros.length,
      logErros: erros.length > 0 ? (erros as any) : undefined,
    },
  })
}

function lerCSV(filePath: string): Promise<ProdutoLinha[]> {
  return new Promise((resolve, reject) => {
    const linhas: ProdutoLinha[] = []
    fs.createReadStream(filePath)
      .pipe(csv({ separator: ';' }))
      .on('data', (data) => linhas.push(data))
      .on('end', () => resolve(linhas))
      .on('error', reject)
  })
}

function lerExcel(filePath: string): ProdutoLinha[] {
  const workbook = XLSX.readFile(filePath)
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  return XLSX.utils.sheet_to_json<ProdutoLinha>(sheet, { defval: '' })
}
