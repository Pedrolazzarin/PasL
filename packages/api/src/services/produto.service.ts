import { prisma } from '../lib/prisma'
import { z } from 'zod'

export const createProdutoSchema = z.object({
  nome: z.string().min(1).max(255),
  codigoBarras: z.string().min(1).max(64),
  preco: z.number().positive(),
  secao: z.string().max(100).optional(),
  unidade: z.string().max(20).optional(),
  descricao: z.string().optional(),
})

export const updateProdutoSchema = createProdutoSchema.partial()

export async function listProdutos(
  empresaId: string,
  params: { page?: number; limit?: number; busca?: string; secao?: string }
) {
  const page = params.page || 1
  const limit = Math.min(params.limit || 20, 100)
  const skip = (page - 1) * limit

  const where: any = { empresaId, ativo: true }
  if (params.busca) {
    where.OR = [
      { nome: { contains: params.busca, mode: 'insensitive' } },
      { codigoBarras: { contains: params.busca } },
    ]
  }
  if (params.secao) where.secao = params.secao

  const [total, produtos] = await Promise.all([
    prisma.produto.count({ where }),
    prisma.produto.findMany({
      where,
      skip,
      take: limit,
      orderBy: { nome: 'asc' },
      include: {
        vinculacoes: {
          include: { etiqueta: { select: { id: true, codigoQr: true, corredor: true, status: true } } },
        },
      },
    }),
  ])

  return { data: produtos, total, page, limit, pages: Math.ceil(total / limit) }
}

export async function getProduto(id: string, empresaId: string) {
  const produto = await prisma.produto.findFirst({
    where: { id, empresaId, ativo: true },
    include: {
      vinculacoes: {
        include: { etiqueta: true },
      },
      historicos: {
        orderBy: { data: 'desc' },
        take: 10,
        include: { usuario: { select: { nome: true } } },
      },
    },
  })
  if (!produto) throw { statusCode: 404, message: 'Produto não encontrado' }
  return produto
}

export async function createProduto(
  data: z.infer<typeof createProdutoSchema>,
  empresaId: string,
  usuarioId: string
) {
  const existente = await prisma.produto.findFirst({
    where: { codigoBarras: data.codigoBarras, empresaId },
  })
  if (existente) throw { statusCode: 409, message: 'Código de barras já cadastrado' }

  const loja = await prisma.loja.findFirst({ where: { empresaId, ativa: true } })

  const produto = await prisma.produto.create({
    data: { ...data, empresaId },
  })

  if (loja) {
    const codigoQr = `VIRTUAL-${Date.now()}-${produto.id.slice(0, 8).toUpperCase()}`
    const etiqueta = await prisma.etiqueta.create({
      data: { codigoQr, lojaId: loja.id, status: 'online' },
    })
    await prisma.etiquetaProduto.create({
      data: { etiquetaId: etiqueta.id, produtoId: produto.id, vinculadoPor: usuarioId },
    })
  }

  return produto
}

export async function updateProduto(
  id: string,
  data: z.infer<typeof updateProdutoSchema>,
  empresaId: string,
  usuarioId: string
) {
  const produto = await prisma.produto.findFirst({ where: { id, empresaId, ativo: true } })
  if (!produto) throw { statusCode: 404, message: 'Produto não encontrado' }

  if (data.preco !== undefined && Number(data.preco) !== Number(produto.preco)) {
    await prisma.historicoPreco.create({
      data: {
        produtoId: id,
        precoAntigo: produto.preco,
        precoNovo: data.preco,
        alteradoPor: usuarioId,
        origem: 'manual',
      },
    })
  }

  return prisma.produto.update({ where: { id }, data })
}

export async function deleteProduto(id: string, empresaId: string) {
  const produto = await prisma.produto.findFirst({
    where: { id, empresaId, ativo: true },
    include: { vinculacoes: { include: { etiqueta: true } } },
  })
  if (!produto) throw { statusCode: 404, message: 'Produto não encontrado' }

  const fisicas = produto.vinculacoes.filter(
    (v) => !v.etiqueta.codigoQr.startsWith('VIRTUAL-')
  )
  if (fisicas.length > 0) {
    throw { statusCode: 409, message: 'Produto possui etiquetas físicas vinculadas. Desvincule antes de remover.' }
  }

  // remove vínculos e etiquetas virtuais automaticamente
  for (const v of produto.vinculacoes) {
    await prisma.etiquetaProduto.delete({ where: { etiquetaId: v.etiquetaId } })
    await prisma.etiqueta.delete({ where: { id: v.etiquetaId } })
  }

  // apaga histórico de preços e o produto de verdade
  await prisma.historicoPreco.deleteMany({ where: { produtoId: id } })
  await prisma.produto.delete({ where: { id } })
}

export async function getHistorico(produtoId: string, empresaId: string) {
  const produto = await prisma.produto.findFirst({ where: { id: produtoId, empresaId } })
  if (!produto) throw { statusCode: 404, message: 'Produto não encontrado' }

  return prisma.historicoPreco.findMany({
    where: { produtoId },
    orderBy: { data: 'desc' },
    include: {
      usuario: { select: { nome: true } },
      produto: { select: { nome: true, codigoBarras: true } },
    },
  })
}
