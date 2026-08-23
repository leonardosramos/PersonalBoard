import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TransactionsService {
  constructor(private prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.transaction.findMany({
      where: {
        account: {
          userId: userId,
          isActive: true,
        },
      },
      include: {
        account: true,
        category: true,
      },
      orderBy: { date: 'desc' },
    });
  }
}
