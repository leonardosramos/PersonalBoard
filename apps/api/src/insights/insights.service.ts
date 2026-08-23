import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InsightsService {
  constructor(private prisma: PrismaService) {}

  async generateInsightsForUser(userId: string) {
    // 1. Limpar insights anteriores
    await this.prisma.financialInsight.deleteMany({
      where: { userId }
    });

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // 2. Buscar transações do mês
    const transactions = await this.prisma.transaction.findMany({
      where: {
        account: { userId, isActive: true },
        date: { gte: startOfMonth },
      },
      include: { category: true }
    });

    if (transactions.length === 0) {
      return; // Sem dados para gerar insights
    }

    const insights: any[] = [];
    let totalIncome = 0;
    let totalExpense = 0;
    let biggestExpense: any = null;
    const categoryTotals: Record<string, number> = {};

    for (const trx of transactions) {
      if (trx.type === 'INCOME') {
        totalIncome += trx.amount;
      } else {
        const amount = Math.abs(trx.amount);
        totalExpense += amount;
        
        if (!biggestExpense || amount > Math.abs(biggestExpense.amount)) {
          biggestExpense = trx;
        }

        const catName = trx.category.name;
        categoryTotals[catName] = (categoryTotals[catName] || 0) + amount;
      }
    }

    const formatCurrency = (val: number) => 
      new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);

    // Insight 1: Balanço Mensal
    if (totalExpense > totalIncome && totalIncome > 0) {
      insights.push({
        userId,
        type: 'WARNING',
        content: `Atenção: Suas despesas (${formatCurrency(totalExpense)}) já superam suas receitas (${formatCurrency(totalIncome)}) neste mês.`
      });
    } else if (totalIncome > totalExpense) {
      insights.push({
        userId,
        type: 'SUCCESS',
        content: `Ótimo trabalho! Você tem um saldo positivo de ${formatCurrency(totalIncome - totalExpense)} neste mês.`
      });
    }

    // Insight 2: Maior Categoria
    if (totalExpense > 0) {
      let topCategory = '';
      let topAmount = 0;
      for (const [cat, amt] of Object.entries(categoryTotals)) {
        if (amt > topAmount) {
          topAmount = amt;
          topCategory = cat;
        }
      }
      
      const percentage = Math.round((topAmount / totalExpense) * 100);
      insights.push({
        userId,
        type: 'INFO',
        content: `A categoria "${topCategory}" representa ${percentage}% dos seus gastos deste mês (${formatCurrency(topAmount)}).`
      });
    }

    // Insight 3: Maior Gasto Avulso
    if (biggestExpense) {
      insights.push({
        userId,
        type: 'INFO',
        content: `Seu maior gasto individual foi "${biggestExpense.description}" no valor de ${formatCurrency(Math.abs(biggestExpense.amount))}.`
      });
    }

    // 3. Salvar no banco
    if (insights.length > 0) {
      await this.prisma.financialInsight.createMany({
        data: insights
      });
    }
  }

  async getInsights(userId: string) {
    return this.prisma.financialInsight.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 3
    });
  }
}
