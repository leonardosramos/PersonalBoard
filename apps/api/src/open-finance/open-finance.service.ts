import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PluggyClient } from 'pluggy-sdk';

@Injectable()
export class OpenFinanceService {
  private pluggyClient: PluggyClient | null = null;

  constructor(private prisma: PrismaService) {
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
        await this.prisma.account.update({ where: { id: existing.id }, data });
      } else {
        await this.prisma.account.create({ data });
      }
    }

    // 2. Sincronizar Transações (Vamos pegar os últimos 30 dias para MVP)
    for (const acc of accounts) {
      const dbAccount = await this.prisma.account.findFirst({ where: { providerId: acc.id } });
      if (!dbAccount) continue;

      const transactions = await client.fetchAllTransactions(acc.id);
      
      for (const trx of transactions) {
        await this.prisma.transaction.upsert({
          where: { providerId: trx.id },
          create: {
            accountId: dbAccount.id,
            // Categoria genérica por enquanto
            categoryId: (await this.getOrCreateGenericCategory(userId)).id,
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

    return { success: true };
  }

  private async getOrCreateGenericCategory(userId: string) {
    let category = await this.prisma.category.findFirst({
      where: { userId, name: 'Outros' }
    });
    if (!category) {
      category = await this.prisma.category.create({
        data: { userId, name: 'Outros', type: 'EXPENSE', color: '#94a3b8' }
      });
    }
    return category;
  }
}
