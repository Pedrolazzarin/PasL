import { FastifyRequest, FastifyReply } from 'fastify'
import * as produtoService from '../services/produto.service'

export async function listController(req: FastifyRequest, reply: FastifyReply) {
  const query = req.query as any
  const result = await produtoService.listProdutos(req.user.empresaId, {
    page: Number(query.page) || 1,
    limit: Number(query.limit) || 20,
    busca: query.busca,
    secao: query.secao,
  })
  return reply.send(result)
}

export async function getController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  try {
    const produto = await produtoService.getProduto(id, req.user.empresaId)
    return reply.send(produto)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function createController(req: FastifyRequest, reply: FastifyReply) {
  const body = produtoService.createProdutoSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }
  try {
    const produto = await produtoService.createProduto(body.data, req.user.empresaId, req.user.sub)
    return reply.status(201).send(produto)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function updateController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  const body = produtoService.updateProdutoSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }
  try {
    const produto = await produtoService.updateProduto(id, body.data, req.user.empresaId, req.user.sub)
    return reply.send(produto)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function deleteController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  try {
    await produtoService.deleteProduto(id, req.user.empresaId)
    return reply.status(204).send()
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function historicoController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  try {
    const historico = await produtoService.getHistorico(id, req.user.empresaId)
    return reply.send(historico)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}
