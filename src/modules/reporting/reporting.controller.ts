import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ReportingService } from './reporting.service';

@ApiTags('reports')
@Controller('reports')
export class ReportingController {
  constructor(private readonly reportingService: ReportingService) {}

  @Get('quality/:epicKey')
  @ApiOperation({ summary: 'Informe de calidad completo de una épica' })
  @ApiResponse({ status: 200, description: 'Informe de calidad generado' })
  async getQualityReport(@Param('epicKey') epicKey: string) {
    return this.reportingService.generateQualityReport(epicKey);
  }

  @Get('coverage/:projectId')
  @ApiOperation({ summary: 'Informe de cobertura general del proyecto' })
  @ApiResponse({ status: 200, description: 'Informe de cobertura generado' })
  async getCoverageReport(@Param('projectId') projectId: string) {
    return this.reportingService.generateCoverageReport(projectId);
  }
}

