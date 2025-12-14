import { Controller, Post, Get, Delete, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { WebhooksService } from './webhooks.service';

@ApiTags('webhooks')
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('register')
  @ApiOperation({ summary: 'Registrar un webhook para un evento' })
  @ApiResponse({ status: 201, description: 'Webhook registrado exitosamente' })
  async registerWebhook(
    @Body() body: { event: string; url: string },
  ): Promise<{ message: string }> {
    await this.webhooksService.registerWebhook(body.event, body.url);
    return { message: `Webhook registered for event ${body.event}` };
  }

  @Delete('unregister')
  @ApiOperation({ summary: 'Eliminar un webhook' })
  @ApiResponse({ status: 200, description: 'Webhook eliminado exitosamente' })
  async unregisterWebhook(
    @Body() body: { event: string; url: string },
  ): Promise<{ message: string }> {
    await this.webhooksService.unregisterWebhook(body.event, body.url);
    return { message: `Webhook unregistered for event ${body.event}` };
  }

  @Get('list')
  @ApiOperation({ summary: 'Listar webhooks registrados' })
  @ApiResponse({ status: 200, description: 'Lista de webhooks' })
  async listWebhooks(): Promise<Record<string, string[]>> {
    return this.webhooksService.getRegisteredWebhooks();
  }

  @Post('trigger/:event')
  @ApiOperation({ summary: 'Disparar manualmente un webhook (testing)' })
  @ApiResponse({ status: 200, description: 'Webhook disparado' })
  async triggerWebhook(
    @Param('event') event: string,
    @Body() data: any,
  ): Promise<{ message: string }> {
    await this.webhooksService.triggerWebhook(event, data);
    return { message: `Webhook triggered for event ${event}` };
  }
}

