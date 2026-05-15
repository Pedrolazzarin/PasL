import bcrypt from 'bcryptjs'
import jwt, { SignOptions } from 'jsonwebtoken'
import { prisma } from '../lib/prisma'
import { JwtPayload } from '../middlewares/auth'

export async function login(email: string, senha: string, empresaSlug: string) {
  const empresa = await prisma.empresa.findUnique({
    where: { slug: empresaSlug, ativo: true },
  })
  if (!empresa) throw { statusCode: 401, message: 'Credenciais inválidas' }

  const usuario = await prisma.usuario.findFirst({
    where: { email, empresaId: empresa.id, ativo: true },
  })
  if (!usuario) throw { statusCode: 401, message: 'Credenciais inválidas' }

  const senhaValida = await bcrypt.compare(senha, usuario.senhaHash)
  if (!senhaValida) throw { statusCode: 401, message: 'Credenciais inválidas' }

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { ultimoLogin: new Date() },
  })

  const payload: JwtPayload = {
    sub: usuario.id,
    empresaId: empresa.id,
    perfil: usuario.perfil,
  }

  const accessTokenOptions: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN || '8h') as SignOptions['expiresIn'],
  }
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET!, accessTokenOptions)

  const refreshTokenOptions: SignOptions = {
    expiresIn: (process.env.REFRESH_TOKEN_EXPIRES_IN || '30d') as SignOptions['expiresIn'],
  }
  const refreshToken = jwt.sign({ sub: usuario.id }, process.env.JWT_SECRET!, refreshTokenOptions)

  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 30)

  await prisma.refreshToken.create({
    data: { usuarioId: usuario.id, token: refreshToken, expiresAt },
  })

  return {
    accessToken,
    refreshToken,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      empresa: { id: empresa.id, nome: empresa.nome, slug: empresa.slug },
    },
  }
}

export async function logout(refreshToken: string) {
  await prisma.refreshToken.deleteMany({ where: { token: refreshToken } })
}

export async function refreshAccessToken(refreshToken: string) {
  const stored = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
    include: { usuario: { include: { empresa: true } } },
  })

  if (!stored || stored.expiresAt < new Date()) {
    throw { statusCode: 401, message: 'Refresh token inválido ou expirado' }
  }

  try {
    jwt.verify(refreshToken, process.env.JWT_SECRET!)
  } catch {
    throw { statusCode: 401, message: 'Refresh token inválido' }
  }

  const payload: JwtPayload = {
    sub: stored.usuario.id,
    empresaId: stored.usuario.empresaId,
    perfil: stored.usuario.perfil,
  }

  const opts: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN || '8h') as SignOptions['expiresIn'],
  }
  const accessToken = jwt.sign(payload, process.env.JWT_SECRET!, opts)

  return { accessToken }
}

export async function getMe(usuarioId: string) {
  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: {
      id: true,
      nome: true,
      email: true,
      perfil: true,
      ultimoLogin: true,
      empresa: { select: { id: true, nome: true, slug: true } },
    },
  })
  if (!usuario) throw { statusCode: 404, message: 'Usuário não encontrado' }
  return usuario
}
