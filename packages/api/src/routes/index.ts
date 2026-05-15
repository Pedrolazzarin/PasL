import { FastifyInstance } from 'fastify'
import { authRoutes } from './auth.routes'
import { produtoRoutes } from './produto.routes'
import { etiquetaRoutes } from './etiqueta.routes'
import { importacaoRoutes } from './importacao.routes'
import { dashboardRoutes } from './dashboard.routes'
import { errorHandler } from '../middlewares/errorHandler'

export async function setupRoutes(fastify: FastifyInstance) {
  fastify.setErrorHandler(errorHandler)

  await fastify.register(authRoutes)
  await fastify.register(produtoRoutes)
  await fastify.register(etiquetaRoutes)
  await fastify.register(importacaoRoutes)
  await fastify.register(dashboardRoutes)
}
