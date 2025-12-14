import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { RegressionsService } from './regressions.service';

@ApiTags('regressions')
@Controller('regressions')
export class RegressionsController {
  constructor(private readonly regressionsService: RegressionsService) {}

  @Get('detect/:epicKey')
  @ApiOperation({ summary: 'Detectar regresiones en una épica' })
  @ApiQuery({ name: 'baselineDate', required: false, description: 'Fecha baseline (ISO string)' })
  @ApiResponse({ status: 200, description: 'Análisis de regresiones completado' })
  async detectRegressions(
    @Param('epicKey') epicKey: string,
    @Query('baselineDate') baselineDate?: string,
  ) {
    return this.regressionsService.detectRegressions(
      epicKey,
      baselineDate ? new Date(baselineDate) : undefined,
    );
  }

  @Get('compare/:epicKey')
  @ApiOperation({ summary: 'Comparar dos versiones de una épica' })
  @ApiQuery({ name: 'version1', required: true, description: 'Fecha de versión 1 (ISO string)' })
  @ApiQuery({ name: 'version2', required: true, description: 'Fecha de versión 2 (ISO string)' })
  @ApiResponse({ status: 200, description: 'Comparación de versiones completada' })
  async compareVersions(
    @Param('epicKey') epicKey: string,
    @Query('version1') version1: string,
    @Query('version2') version2: string,
  ) {
    return this.regressionsService.compareVersions(epicKey, version1, version2);
  }
}

