import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { InsightsModule } from '../insights/insights.module';

@Module({
  imports: [PrismaModule, InsightsModule],
  controllers: [AccountsController],
  providers: [AccountsService],
})
export class AccountsModule {}
