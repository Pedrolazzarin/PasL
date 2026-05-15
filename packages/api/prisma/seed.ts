import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const senhaHash = await bcrypt.hash('admin123', 12)

  const empresa = await prisma.empresa.upsert({
    where: { slug: 'mercado-demo' },
    update: {},
    create: {
      nome: 'Mercado Demo',
      slug: 'mercado-demo',
      ativo: true,
    },
  })

  const loja = await prisma.loja.upsert({
    where: { id: 'loja-demo-001' },
    update: {},
    create: {
      id: 'loja-demo-001',
      empresaId: empresa.id,
      nome: 'Loja Centro',
      endereco: 'Rua das Flores, 123',
      ativa: true,
    },
  })

  await prisma.usuario.upsert({
    where: { email_empresaId: { email: 'admin@demo.com', empresaId: empresa.id } },
    update: {},
    create: {
      empresaId: empresa.id,
      nome: 'Administrador',
      email: 'admin@demo.com',
      senhaHash,
      perfil: 'admin',
      ativo: true,
    },
  })

  await prisma.usuario.upsert({
    where: { email_empresaId: { email: 'operador@demo.com', empresaId: empresa.id } },
    update: {},
    create: {
      empresaId: empresa.id,
      nome: 'Operador Demo',
      email: 'operador@demo.com',
      senhaHash: await bcrypt.hash('op123', 12),
      perfil: 'operador',
      ativo: true,
    },
  })

  console.log('✓ Seed concluído')
  console.log(`  Empresa: ${empresa.nome} (slug: ${empresa.slug})`)
  console.log(`  Loja: ${loja.nome}`)
  console.log('  Usuários:')
  console.log('    admin@demo.com / admin123 (admin)')
  console.log('    operador@demo.com / op123 (operador)')
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
