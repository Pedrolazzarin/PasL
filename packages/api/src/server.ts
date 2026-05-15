import Fastify from 'fastify'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import { Server } from 'socket.io'
import { setupRoutes } from './routes'
import { setupSocket } from './socket'

const fastify = Fastify({ logger: true })

export const io = new Server(fastify.server, {
  cors: { origin: process.env.FRONTEND_URL || '*' },
})

async function start() {
  await fastify.register(cors, {
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  })

  await fastify.register(rateLimit, { global: false })

  await setupRoutes(fastify)
  setupSocket(io)

  const port = Number(process.env.PORT) || 3000
  await fastify.listen({ port, host: '0.0.0.0' })
  console.log(`API rodando em http://localhost:${port}`)
}

start().catch((err) => {
  console.error(err)
  process.exit(1)
})
