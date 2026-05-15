import { FastifyError, FastifyRequest, FastifyReply } from 'fastify'

export function errorHandler(
  error: FastifyError,
  req: FastifyRequest,
  reply: FastifyReply
) {
  if (error.statusCode) {
    return reply.status(error.statusCode).send({ error: error.message })
  }

  req.log.error(error)
  return reply.status(500).send({ error: 'Erro interno do servidor' })
}
