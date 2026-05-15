import { FastifyInstance } from 'fastify'
import { authMiddleware } from '../middlewares/auth'
import { getDashboard } from '../services/dashboard.service'

export async function dashboardRoutes(fastify: FastifyInstance) {
  fastify.get('/dashboard', { preHandler: authMiddleware }, async (req, reply) => {
    const data = await getDashboard(req.user.empresaId)
    return reply.send(data)
  })
}
