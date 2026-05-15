import { FastifyRequest, FastifyReply } from 'fastify'
import { z } from 'zod'
import * as authService from '../services/auth.service'

const loginSchema = z.object({
  email: z.string().email(),
  senha: z.string().min(6),
  empresaSlug: z.string().min(1),
})

const refreshSchema = z.object({
  refreshToken: z.string(),
})

export async function loginController(req: FastifyRequest, reply: FastifyReply) {
  const body = loginSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos', details: body.error.flatten() })
  }

  try {
    const result = await authService.login(body.data.email, body.data.senha, body.data.empresaSlug)
    return reply.status(200).send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function logoutController(req: FastifyRequest, reply: FastifyReply) {
  const body = refreshSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos' })
  }

  await authService.logout(body.data.refreshToken)
  return reply.status(204).send()
}

export async function refreshController(req: FastifyRequest, reply: FastifyReply) {
  const body = refreshSchema.safeParse(req.body)
  if (!body.success) {
    return reply.status(400).send({ error: 'Dados inválidos' })
  }

  try {
    const result = await authService.refreshAccessToken(body.data.refreshToken)
    return reply.status(200).send(result)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}

export async function getMeController(req: FastifyRequest, reply: FastifyReply) {
  try {
    const usuario = await authService.getMe(req.user.sub)
    return reply.status(200).send(usuario)
  } catch (err: any) {
    return reply.status(err.statusCode || 500).send({ error: err.message })
  }
}
