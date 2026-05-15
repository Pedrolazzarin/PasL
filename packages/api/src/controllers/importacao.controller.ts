import { FastifyRequest, FastifyReply } from 'fastify'
import { prisma } from '../lib/prisma'
import { processarImportacao } from '../services/importacao.service'
import path from 'path'
import fs from 'fs'

const UPLOADS_DIR = path.join(__dirname, '../../uploads')

export async function uploadController(req: FastifyRequest, reply: FastifyReply) {
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })

  const data = await req.file()
  if (!data) return reply.status(400).send({ error: 'Arquivo não enviado' })

  const ext = path.extname(data.filename).toLowerCase()
  if (!['.csv', '.xlsx', '.xls'].includes(ext)) {
    return reply.status(400).send({ error: 'Formato não suportado. Use CSV ou Excel.' })
  }

  const filename = `${Date.now()}-${data.filename}`
  const filePath = path.join(UPLOADS_DIR, filename)
  await fs.promises.writeFile(filePath, await data.toBuffer())

  const importacao = await prisma.importacao.create({
    data: {
      empresaId: req.user.empresaId,
      usuarioId: req.user.sub,
      arquivo: data.filename,
      status: 'processando',
    },
  })

  // processa em background sem bloquear a resposta
  setImmediate(() => processarImportacao(importacao.id, filePath, req.user.empresaId, req.user.sub))

  return reply.status(202).send({ importacaoId: importacao.id, status: 'processando' })
}

export async function statusController(req: FastifyRequest, reply: FastifyReply) {
  const { id } = req.params as { id: string }
  const importacao = await prisma.importacao.findFirst({
    where: { id, empresaId: req.user.empresaId },
  })
  if (!importacao) return reply.status(404).send({ error: 'Importação não encontrada' })
  return reply.send(importacao)
}
