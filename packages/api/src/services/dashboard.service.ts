import { prisma } from '../lib/prisma'

export async function getDashboard(empresaId: string) {
  const lojas = await prisma.loja.findMany({ where: { empresaId }, select: { id: true } })
  const lojaIds = lojas.map((l) => l.id)

  const [totalProdutos, totalEtiquetas, vinculadas, offline, ultimasAlteracoes] = await Promise.all([
    prisma.produto.count({ where: { empresaId, ativo: true } }),
    prisma.etiqueta.count({ where: { lojaId: { in: lojaIds } } }),
    prisma.etiquetaProduto.count({ where: { etiqueta: { lojaId: { in: lojaIds } } } }),
    prisma.etiqueta.count({ where: { lojaId: { in: lojaIds }, status: 'offline' } }),
    prisma.historicoPreco.findMany({
      where: { produto: { empresaId } },
      orderBy: { data: 'desc' },
      take: 10,
      include: {
        produto: { select: { nome: true } },
        usuario: { select: { nome: true } },
      },
    }),
  ])

  const pendentes = totalEtiquetas - vinculadas
  const percentualInstalacao = totalEtiquetas > 0
    ? Math.round((vinculadas / totalEtiquetas) * 100)
    : 0

  return {
    totalProdutos,
    totalEtiquetas,
    vinculadas,
    pendentes,
    offline,
    percentualInstalacao,
    ultimasAlteracoes,
  }
}
