import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { TraceabilityService } from './traceability.service';

@ApiTags('traceability')
@Controller('traceability')
export class TraceabilityController {
  constructor(private readonly traceabilityService: TraceabilityService) {}

  @Get('matrix/:epicKey')
  @ApiOperation({ summary: 'Obtener matriz de trazabilidad' })
  @ApiResponse({ status: 200, description: 'Matriz de trazabilidad generada' })
  async getTraceabilityMatrix(@Param('epicKey') epicKey: string) {
    return this.traceabilityService.getTraceabilityMatrix(epicKey);
  }

  @Get('requirements/:epicKey')
  @ApiOperation({ summary: 'Trazabilidad de requisitos' })
  @ApiResponse({ status: 200, description: 'Trazabilidad de requisitos obtenida' })
  async getRequirementsTraceability(@Param('epicKey') epicKey: string) {
    return this.traceabilityService.getRequirementsTraceability(epicKey);
  }
}

