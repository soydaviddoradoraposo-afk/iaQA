import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { QAMetricsDto, EpicMetricsDto } from './dto/dashboard.dto';

@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('metrics')
  @ApiOperation({ summary: 'Obtener métricas generales de QA' })
  @ApiQuery({ name: 'projectId', required: false, description: 'Filtrar por proyecto' })
  @ApiResponse({ status: 200, description: 'Métricas obtenidas exitosamente', type: QAMetricsDto })
  async getQAMetrics(@Query('projectId') projectId?: string): Promise<QAMetricsDto> {
    return this.dashboardService.getQAMetrics(projectId);
  }

  @Get('epics')
  @ApiOperation({ summary: 'Obtener métricas de todas las épicas' })
  @ApiResponse({ status: 200, description: 'Métricas de épicas obtenidas', type: [EpicMetricsDto] })
  async getEpicsMetrics(): Promise<EpicMetricsDto[]> {
    return this.dashboardService.getEpicsMetrics();
  }

  @Get('epics/:epicKey')
  @ApiOperation({ summary: 'Obtener métricas detalladas de una épica' })
  @ApiResponse({ status: 200, description: 'Métricas de épica obtenidas', type: EpicMetricsDto })
  async getEpicMetrics(@Param('epicKey') epicKey: string): Promise<EpicMetricsDto> {
    return this.dashboardService.getEpicMetrics(epicKey);
  }
}

