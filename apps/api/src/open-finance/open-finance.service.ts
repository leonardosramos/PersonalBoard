import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PluggyClient } from 'pluggy-sdk';
import { InsightsService } from '../insights/insights.service';

@Injectable()
export class OpenFinanceService {
  private pluggyClient: PluggyClient | null = null;

  constructor(
    private prisma: PrismaService,
    private insightsService: InsightsService
  ) {
    if (process.env.PLUGGY_CLIENT_ID && process.env.PLUGGY_CLIENT_SECRET) {
      this.pluggyClient = new PluggyClient({
        clientId: process.env.PLUGGY_CLIENT_ID,
        clientSecret: process.env.PLUGGY_CLIENT_SECRET,
      });
    }
  }

  private getClient(): PluggyClient {
    if (!this.pluggyClient) {
      throw new InternalServerErrorException('Pluggy credentials are not configured.');
    }
    return this.pluggyClient;
  }

  async getConnectToken(userId: string) {
    const client = this.getClient();
    // Passar o userId dentro das opções, o primeiro argumento (itemId) é apenas para atualização de itens existentes
    const data = await client.createConnectToken(undefined, { clientUserId: userId });
    return { accessToken: data.accessToken };
  }

  async createConnection(userId: string, itemId: string) {
    const client = this.getClient();
    const item = await client.fetchItem(itemId);
    
    // O item.connector normalmente contém os detalhes, se não, buscar via client.fetchConnector(item.connector.id)
    const connector = item.connector?.id 
      ? await client.fetchConnector(item.connector.id)
      : item.connector;

    return this.prisma.openFinanceConnection.create({
      data: {
        userId,
        providerItemId: item.id,
        institutionName: connector?.name || 'Banco Desconhecido',
        institutionLogo: connector?.imageUrl || null,
        status: item.status,
      },
    });
  }

  async syncConnection(userId: string, connectionId: string) {
    const connection = await this.prisma.openFinanceConnection.findFirst({
      where: { id: connectionId, userId },
    });

    if (!connection) throw new Error("Connection not found");

    const client = this.getClient();
    
    // 1. Sincronizar Contas
    const accountsData = await client.fetchAccounts(connection.providerItemId);
    const accounts = accountsData.results;
    
    // --- LIMPEZA DE CONTAS ÓRFÃS ---
    // Se o usuário removeu uma conta na Pluggy, nós removemos do banco (deleção em cascata apaga transações)
    const pluggyAccountIds = accounts.map(a => a.id);
    if (pluggyAccountIds.length > 0) {
      await this.prisma.account.deleteMany({
        where: {
          connectionId: connection.id,
          providerId: { notIn: pluggyAccountIds }
        }
      });
    } else {
      await this.prisma.account.deleteMany({
        where: { connectionId: connection.id }
      });
    }
    
    // Vamos implementar um upsert manual
    for (const acc of accounts) {
      const existing = await this.prisma.account.findFirst({
        where: { providerId: acc.id }
      });
      
      const data = {
        userId,
        connectionId: connection.id,
        providerId: acc.id,
        name: acc.name,
        type: acc.type === 'CREDIT' ? 'CREDIT_CARD' : 'CHECKING',
        balance: acc.balance,
        currency: acc.currencyCode,
      };

      if (existing) {
        // Se o usuário excluiu (desativou) a conta, ignoramos a atualização
        if (!existing.isActive) continue;
        await this.prisma.account.update({ where: { id: existing.id }, data });
      } else {
        await this.prisma.account.create({ data });
      }
    }

    // 2. Sincronizar Transações (Vamos pegar os últimos 30 dias para MVP)
    for (const acc of accounts) {
      const dbAccount = await this.prisma.account.findFirst({ where: { providerId: acc.id } });
      if (!dbAccount || !dbAccount.isActive) continue;

      // Definir data limite de 60 dias atrás para o MVP não estourar timeout na primeira sync
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - 60);
      const from = fromDate.toISOString().split('T')[0]; // Formato YYYY-MM-DD

      const transactions = await client.fetchAllTransactions(acc.id, { dateFrom: from });
      
      for (const trx of transactions) {
        await this.prisma.transaction.upsert({
          where: { providerId: trx.id },
          create: {
            accountId: dbAccount.id,
            // Usando a categoria retornada pela Pluggy
            categoryId: (await this.getOrCreateCategory(userId, trx.category)).id,
            providerId: trx.id,
            amount: trx.amount,
            type: trx.amount > 0 ? 'INCOME' : 'EXPENSE',
            description: trx.description,
            date: new Date(trx.date),
            status: trx.status,
          },
          update: {
            amount: trx.amount,
            status: trx.status,
          }
        });
      }
    }

    await this.prisma.openFinanceConnection.update({
      where: { id: connection.id },
      data: { lastSyncedAt: new Date() }
    });

    await this.insightsService.generateInsightsForUser(userId);

    return { success: true };
  }

  async syncAllConnections(userId: string) {
    const connections = await this.prisma.openFinanceConnection.findMany({
      where: { userId }
    });
    
    // Roda a sincronização para cada conexão. Poderíamos usar Promise.all,
    // mas sequencial é mais seguro para não estourar rate limit da Pluggy no MVP.
    for (const conn of connections) {
      try {
        await this.syncConnection(userId, conn.id);
      } catch (err) {
        console.error(`Falha ao sincronizar conexão ${conn.id}:`, err);
      }
    }
    
    return { success: true, count: connections.length };
  }

  private async getOrCreateCategory(userId: string, categoryName: string | null) {
    const name = categoryName || 'Outros';
    let category = await this.prisma.category.findFirst({
      where: { userId, name }
    });
    if (!category) {
      const colors = ['#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#8b5cf6', '#6366f1', '#3b82f6', '#0ea5e9', '#06b6d4', '#14b8a6', '#10b981', '#22c55e', '#84cc16', '#eab308', '#f59e0b', '#f97316', '#ef4444'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      
      category = await this.prisma.category.create({
        data: { userId, name, type: 'EXPENSE', color }
      });
    }
    return category;
  }
}
