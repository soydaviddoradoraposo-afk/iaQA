import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AnalysisService } from './analysis.service';

@ApiTags('analysis')
@Controller('analysis')
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @Get('coverage/:epicKey')
  @ApiOperation({ summary: 'Análisis de cobertura de una épica' })
  @ApiResponse({ status: 200, description: 'Análisis de cobertura obtenido' })
  async getCoverage(@Param('epicKey') epicKey: string) {
    return this.analysisService.analyzeCoverage(epicKey);
  }

  @Get('critical-areas/:projectId')
  @ApiOperation({ summary: 'Áreas críticas sin cubrir' })
  @ApiResponse({ status: 200, description: 'Áreas críticas identificadas' })
  async getCriticalAreas(@Param('projectId') projectId: string) {
    return this.analysisService.getCriticalAreas(projectId);
  }

  @Get('edge-cases/:epicKey')
  @ApiOperation({ summary: 'Detectar edge cases faltantes' })
  @ApiResponse({ status: 200, description: 'Edge cases identificados' })
  async detectEdgeCases(@Param('epicKey') epicKey: string) {
    return this.analysisService.detectEdgeCases(epicKey);
  }
}

