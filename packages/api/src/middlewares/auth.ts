import { FastifyRequest, FastifyReply } from 'fastify'
import jwt from 'jsonwebtoken'

export interface JwtPayload {
  sub: string
  empresaId: string
  perfil: string
}

export async function authMiddleware(req: FastifyRequest, reply: FastifyReply) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return reply.status(401).send({ error: 'Token não fornecido' })
  }

  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload
    req.user = payload
  } catch {
    return reply.status(401).send({ error: 'Token inválido ou expirado' })
  }
}

declare module 'fastify' {
  interface FastifyRequest {
    user: JwtPayload
  }
}
