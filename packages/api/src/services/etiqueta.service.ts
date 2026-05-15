import { prisma } from '../lib/prisma'
import { z } from 'zod'
import { io } from '../server'

export const createEtiquetaSchema = z.object({
  codigoQr: z.string().min(1).max(128),
  lojaId: z.string().uuid(),
  bleAddress: z.string().regex(/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/).optional(),
  corredor: z.string().max(50).optional(),
  tamanho: z.enum(['pequeno', 'medio', 'grande']).optional(),
})

export const updateEtiquetaSchema = createEtiquetaSchema.omit({ codigoQr: true }).partial().extend({
  status: z.enum(['online', 'offline', 'pendente']).optional(),
  firmware: z.string().max(20).optional(),
})

export const vincularSchema = z.object({
  codigoQr: z.string(),
  codigoBarras: z.string(),
  precoConfirmado: z.number().positive().optional(),
})

export const precoSchema = z.object({
  produtoId: z.string().uuid(),
  novoPreco: z.number().positive(),
})

export async function listEtiquetas(
  empresaId: string,
  params: { lojaId?: string; corredor?: string; status?: string }
) {
  const lojas = await prisma.loja.findMany({ where: { empresaId }, select: { id: true } })
  const lojaIds = lojas.map((l) => l.id)

  const where: any = { lojaId: { in: lojaIds } }
  if (params.lojaId) where.lojaId = params.lojaId
  if (params.corredor) where.corredor = { contains: params.corredor, mode: 'insensitive' }
  if (params.status) where.status = params.status

  return prisma.etiqueta.findMany({
    where,
    include: {
      loja: { select: { nome: true } },
      vinculacoes: {
        include: { produto: { select: { id: true, nome: true, preco: true, codigoBarras: true } } },
      },
    },
    orderBy: { createdAt: 'desc' },
  })
}

export async function getEtiqueta(id: string, empresaId: string) {
  const etiqueta = await prisma.etiqueta.findFirst({
    where: {
      id,
      loja: { empresaId },
    },
    include: {
      loja: true,
      vinculacoes: {
        include: { produto: true, usuario: { select: { nome: true } } },
      },
    },
  })
  if (!etiqueta) throw { statusCode: 404, message: 'Etiqueta não encontrada' }
  return etiqueta
}

export async function createEtiqueta(data: z.infer<typeof createEtiquetaSchema>, empresaId: string) {
  const loja = await prisma.loja.findFirst({ where: { id: data.lojaId, empresaId } })
  if (!loja) throw { statusCode: 404, message: 'Loja não encontrada' }

  const existente = await prisma.etiqueta.findUnique({ where: { codigoQr: data.codigoQr } })
  if (existente) throw { statusCode: 409, message: 'QR Code já cadastrado' }

  return prisma.etiqueta.create({ data })
}

export async function updateEtiqueta(
  id: string,
  data: z.infer<typeof updateEtiquetaSchema>,
  empresaId: string
) {
  const etiqueta = await prisma.etiqueta.findFirst({ where: { id, loja: { empresaId } } })
  if (!etiqueta) throw { statusCode: 404, message: 'Etiqueta não encontrada' }
  return prisma.etiqueta.update({ where: { id }, data })
}

export async function desvincularEtiqueta(id: string, empresaId: string) {
  const etiqueta = await prisma.etiqueta.findFirst({
    where: { id, loja: { empresaId } },
    include: { vinculacoes: true },
  })
  if (!etiqueta) throw { statusCode: 404, message: 'Etiqueta não encontrada' }
  if (etiqueta.vinculacoes.length === 0) throw { statusCode: 409, message: 'Etiqueta sem vínculo' }

  await prisma.etiquetaProduto.delete({ where: { etiquetaId: id } })

  io.to(`loja:${etiqueta.lojaId}`).emit('label:unlinked', { etiquetaId: id })
}

export async function vincular(data: z.infer<typeof vincularSchema>, empresaId: string, usuarioId: string) {
  const etiqueta = await prisma.etiqueta.findFirst({
    where: { codigoQr: data.codigoQr, loja: { empresaId } },
    include: { vinculacoes: true },
  })
  if (!etiqueta) throw { statusCode: 404, message: 'Etiqueta não encontrada' }

  const produto = await prisma.produto.findFirst({
    where: { codigoBarras: data.codigoBarras, empresaId, ativo: true },
  })
  if (!produto) throw { statusCode: 404, message: 'Produto não encontrado' }

  if (etiqueta.vinculacoes.length > 0) {
    await prisma.etiquetaProduto.delete({ where: { etiquetaId: etiqueta.id } })
  }

  if (data.precoConfirmado && Number(data.precoConfirmado) !== Number(produto.preco)) {
    await prisma.historicoPreco.create({
      data: {
        produtoId: produto.id,
        precoAntigo: produto.preco,
        precoNovo: data.precoConfirmado,
        alteradoPor: usuarioId,
        origem: 'manual',
      },
    })
    await prisma.produto.update({
      where: { id: produto.id },
      data: { preco: data.precoConfirmado },
    })
  }

  const vinculacao = await prisma.etiquetaProduto.create({
    data: { etiquetaId: etiqueta.id, produtoId: produto.id, vinculadoPor: usuarioId },
    include: { etiqueta: true, produto: true },
  })

  io.to(`loja:${etiqueta.lojaId}`).emit('label:linked', {
    etiquetaId: etiqueta.id,
    produtoId: produto.id,
  })

  return vinculacao
}

export async function atualizarPreco(data: z.infer<typeof precoSchema>, empresaId: string, usuarioId: string) {
  const produto = await prisma.produto.findFirst({
    where: { id: data.produtoId, empresaId, ativo: true },
    include: { vinculacoes: { include: { etiqueta: true } } },
  })
  if (!produto) throw { statusCode: 404, message: 'Produto não encontrado' }

  await prisma.historicoPreco.create({
    data: {
      produtoId: produto.id,
      precoAntigo: produto.preco,
      precoNovo: data.novoPreco,
      alteradoPor: usuarioId,
      origem: 'manual',
    },
  })

  await prisma.produto.update({ where: { id: produto.id }, data: { preco: data.novoPreco } })

  const etiquetaIds = produto.vinculacoes.map((v) => v.etiquetaId)

  const lojaIds = [...new Set(produto.vinculacoes.map((v) => v.etiqueta.lojaId))]
  for (const lojaId of lojaIds) {
    io.to(`loja:${lojaId}`).emit('price:updated', {
      produtoId: produto.id,
      novoPreco: data.novoPreco,
      etiquetaIds,
    })
  }

  return {
    produtoId: produto.id,
    precoAntigo: produto.preco,
    precoNovo: data.novoPreco,
    etiquetasAtualizadas: etiquetaIds.length,
  }
}
