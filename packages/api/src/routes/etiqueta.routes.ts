import { FastifyInstance } from 'fastify'
import { authMiddleware } from '../middlewares/auth'
import * as ctrl from '../controllers/etiqueta.controller'

export async function etiquetaRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authMiddleware)

  fastify.get('/etiquetas', ctrl.listController)
  fastify.post('/etiquetas', ctrl.createController)
  fastify.get('/etiquetas/:id', ctrl.getController)
  fastify.put('/etiquetas/:id', ctrl.updateController)
  fastify.post('/etiquetas/:id/desvincular', ctrl.desvincularController)
  fastify.post('/vincular', ctrl.vincularController)
  fastify.post('/preco', ctrl.precoController)
}
