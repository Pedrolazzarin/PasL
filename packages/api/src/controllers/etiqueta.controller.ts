import { FastifyRequest, FastifyReply } from 'fastify'
import * as etiquetaService from '../services/etiqueta.service'

export async function listController(req: FastifyRequest, reply: FastifyReply) {
  const query = req.query as any
  const result = await etiquetaService.listEtiquetas(req.user.empresaId, {
    lojaId: query.lojaId,
    corredor: query.corredor,
    status: query.status,
  })
  return reply.send(result)
}

export async function getController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  try {
    return reply.send(await etiquetaService.getEtiqueta(id, req.user.empresaId))
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function createController(req: FastifyRequest, reply: FastifyReply) {
  const body = etiquetaService.createEtiquetaSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }
  try {
    return reply.status(201).send(await etiquetaService.createEtiqueta(body.data, req.user.empresaId))
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function updateController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  const body = etiquetaService.updateEtiquetaSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }
  try {
    return reply.send(await etiquetaService.updateEtiqueta(id, body.data, req.user.empresaId))
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function desvincularController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  try {
    await etiquetaService.desvincularEtiqueta(id, req.user.empresaId)
    return reply.status(204).send()
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function vincularController(req: FastifyRequest, reply: FastifyReply) {
  const body = etiquetaService.vincularSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }
  try {
    return reply.status(201).send(
      await etiquetaService.vincular(body.data, req.user.empresaId, req.user.sub)
    )
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function precoController(req: FastifyRequest, reply: FastifyReply) {
  const body = etiquetaService.precoSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }
  try {
    return reply.send(await etiquetaService.atualizarPreco(body.data, req.user.empresaId, req.user.sub))
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}
