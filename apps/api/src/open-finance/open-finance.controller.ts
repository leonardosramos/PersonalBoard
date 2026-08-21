import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { OpenFinanceService } from './open-finance.service';
import { AuthGuard } from '@nestjs/passport';

@UseGuards(AuthGuard('jwt'))
@Controller('open-finance')
export class OpenFinanceController {
  constructor(private readonly openFinanceService: OpenFinanceService) {}

  @Get('token')
  async getConnectToken(@Request() req) {
    return this.openFinanceService.getConnectToken(req.user.id);
  }

  @Post('item')
  async createItem(@Request() req, @Body('itemId') itemId: string) {
    const connection = await this.openFinanceService.createConnection(req.user.id, itemId);
    
    // Iniciar sync assíncrono em background (não bloqueia a resposta)
    this.openFinanceService.syncConnection(req.user.id, connection.id).catch(err => {
      console.error('Background sync failed:', err);
    });

    return connection;
  }

  @Post('sync/:id')
  async syncConnection(@Request() req, @Param('id') id: string) {
    return this.openFinanceService.syncConnection(req.user.id, id);
  }
}
