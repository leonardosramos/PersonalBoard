import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InsightsService } from '../insights/insights.service';

@Injectable()
export class AccountsService {
  constructor(
    private prisma: PrismaService,
    private insightsService: InsightsService
  ) {}

  findAll(userId: string) {
    return this.prisma.account.findMany({
      where: { userId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async remove(id: string, userId: string) {
    // Apenas marca como inativa para não apagar histórico (soft delete)
    const result = await this.prisma.account.update({
      where: { id, userId },
      data: { isActive: false },
    });
    
    // Atualiza os insights automaticamente, pois a conta saiu da base ativa
    await this.insightsService.generateInsightsForUser(userId);
    
    return result;
  }
}
