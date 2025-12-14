import { Controller, Get, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProjectManagementService } from './project-management.service';
import { SprintDto, VelocityDto, BurndownDto, DependencyDto, CreateSprintDto } from './dto/project-management.dto';

@ApiTags('project-management')
@Controller('project-management')
export class ProjectManagementController {
  constructor(private readonly projectManagementService: ProjectManagementService) {}

  @Post('sprints')
  @ApiOperation({ summary: 'Crear nuevo sprint' })
  @ApiResponse({ status: 201, description: 'Sprint creado exitosamente', type: SprintDto })
  async createSprint(@Body() dto: CreateSprintDto): Promise<SprintDto> {
    return this.projectManagementService.createSprint(dto);
  }

  @Get('velocity/:sprintId')
  @ApiOperation({ summary: 'Calcular velocidad del sprint' })
  @ApiResponse({ status: 200, description: 'Velocidad calculada', type: VelocityDto })
  async getVelocity(@Param('sprintId') sprintId: string): Promise<VelocityDto> {
    return this.projectManagementService.calculateVelocity(sprintId);
  }

  @Get('burndown/:sprintId')
  @ApiOperation({ summary: 'Obtener datos de burndown chart' })
  @ApiResponse({ status: 200, description: 'Datos de burndown', type: [BurndownDto] })
  async getBurndown(@Param('sprintId') sprintId: string): Promise<BurndownDto[]> {
    return this.projectManagementService.getBurndown(sprintId);
  }

  @Get('dependencies/:epicKey')
  @ApiOperation({ summary: 'Identificar dependencias entre tareas' })
  @ApiResponse({ status: 200, description: 'Dependencias identificadas', type: [DependencyDto] })
  async getDependencies(@Param('epicKey') epicKey: string): Promise<DependencyDto[]> {
    return this.projectManagementService.identifyDependencies(epicKey);
  }

  @Get('estimate/:epicKey')
  @ApiOperation({ summary: 'Estimar tiempo de testing para una épica' })
  @ApiResponse({ status: 200, description: 'Estimación de tiempo calculada' })
  async estimateTestingTime(@Param('epicKey') epicKey: string) {
    return this.projectManagementService.estimateTestingTime(epicKey);
  }
}

