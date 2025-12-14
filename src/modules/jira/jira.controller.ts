import { Controller, Get, Post, Param, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { JiraService } from './jira.service';
import { JiraEpicDto, AnalyzeEpicDto } from './dto/jira-epic.dto';

@ApiTags('jira')
@Controller('jira')
export class JiraController {
  constructor(private readonly jiraService: JiraService) {}

  @Get('epics/:epicKey')
  @ApiOperation({ summary: 'Obtener épica y sus tareas desde Jira' })
  @ApiParam({ name: 'epicKey', description: 'Clave de la épica en Jira (ej: PROJ-123)' })
  @ApiResponse({ status: 200, description: 'Épica obtenida exitosamente', type: JiraEpicDto })
  @ApiResponse({ status: 400, description: 'Error al obtener la épica' })
  async getEpic(@Param('epicKey') epicKey: string): Promise<JiraEpicDto> {
    return this.jiraService.getEpic(epicKey);
  }

  @Post('analyze-epic/:epicKey')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analizar épica y preparar tareas QA' })
  @ApiParam({ name: 'epicKey', description: 'Clave de la épica en Jira' })
  @ApiResponse({ status: 200, description: 'Épica analizada y guardada exitosamente', type: JiraEpicDto })
  @ApiResponse({ status: 400, description: 'Error al analizar la épica' })
  async analyzeEpic(@Param('epicKey') epicKey: string): Promise<JiraEpicDto> {
    return this.jiraService.analyzeEpic(epicKey);
  }
}

