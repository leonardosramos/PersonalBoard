import { Controller, Get, Post, Body, Param, UseGuards, Request, HttpException, HttpStatus } from '@nestjs/common';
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
    try {
      const connection = await this.openFinanceService.createConnection(req.user.id, itemId);
      await this.openFinanceService.syncConnection(req.user.id, connection.id);
      return connection;
    } catch (error: any) {
      throw new HttpException({
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        error: error.message || 'Erro desconhecido',
        stack: error.stack
      }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('sync/:id')
  async syncConnection(@Request() req, @Param('id') id: string) {
    return this.openFinanceService.syncConnection(req.user.id, id);
  }

  @Post('sync-all')
  async syncAllConnections(@Request() req) {
    return this.openFinanceService.syncAllConnections(req.user.id);
  }
}
