import { Server } from 'socket.io'

export function setupSocket(io: Server) {
  io.on('connection', (socket) => {
    const { lojaId } = socket.handshake.query

    if (lojaId) {
      socket.join(`loja:${lojaId}`)
    }

    socket.on('hub:connected', (data) => {
      io.to(`loja:${data.lojaId}`).emit('hub:connected', {
        lojaId: data.lojaId,
        timestamp: new Date(),
      })
    })

    socket.on('label:status', (data) => {
      io.to(`loja:${data.lojaId}`).emit('label:status', data)
    })

    socket.on('disconnect', () => {})
  })
}
