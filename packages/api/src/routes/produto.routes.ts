import { FastifyInstance } from 'fastify'
import { authMiddleware } from '../middlewares/auth'
import * as ctrl from '../controllers/produto.controller'

export async function produtoRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authMiddleware)

  fastify.get('/produtos', ctrl.listController)
  fastify.post('/produtos', ctrl.createController)
  fastify.get('/produtos/:id', ctrl.getController)
  fastify.put('/produtos/:id', ctrl.updateController)
  fastify.delete('/produtos/:id', ctrl.deleteController)
  fastify.get('/produtos/:id/historico', ctrl.historicoController)
}
