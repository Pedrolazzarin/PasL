import { FastifyInstance } from 'fastify'
import multipart from '@fastify/multipart'
import { authMiddleware } from '../middlewares/auth'
import { uploadController, statusController } from '../controllers/importacao.controller'

export async function importacaoRoutes(fastify: FastifyInstance) {
  await fastify.register(multipart, { limits: { fileSize: 50 * 1024 * 1024 } })
  fastify.addHook('preHandler', authMiddleware)

  fastify.post('/produtos/importar', uploadController)
  fastify.get('/produtos/importar/:id', statusController)
}
