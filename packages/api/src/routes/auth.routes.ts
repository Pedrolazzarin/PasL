import { FastifyInstance } from 'fastify'
import { authMiddleware } from '../middlewares/auth'
import {
  loginController,
  logoutController,
  refreshController,
  getMeController,
} from '../controllers/auth.controller'

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/auth/login', {
    config: {
      rateLimit: {
        max: 10,
        timeWindow: '1 minute',
      },
    },
  }, loginController)

  fastify.post('/auth/logout', logoutController)
  fastify.post('/auth/refresh', refreshController)

  fastify.get('/auth/me', {
    preHandler: authMiddleware,
  }, getMeController)
}
