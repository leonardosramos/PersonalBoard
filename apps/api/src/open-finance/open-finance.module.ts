import { Module } from '@nestjs/common';
import { OpenFinanceService } from './open-finance.service';
import { OpenFinanceController } from './open-finance.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { InsightsModule } from '../insights/insights.module';

@Module({
  imports: [PrismaModule, InsightsModule],
  controllers: [OpenFinanceController],
  providers: [OpenFinanceService],
})
export class OpenFinanceModule {}
