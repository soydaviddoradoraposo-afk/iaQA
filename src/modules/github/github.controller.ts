import { Controller, Get, Post, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { GithubService } from './github.service';
import { AnalyzeRepoDto, FileAnalysisDto, CoverageAnalysisDto } from './dto/github-analysis.dto';

@ApiTags('github')
@Controller('github')
export class GithubController {
  constructor(private readonly githubService: GithubService) {}

  @Post('analyze-repo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analizar repositorio completo' })
  @ApiResponse({ status: 200, description: 'Repositorio analizado exitosamente', type: [FileAnalysisDto] })
  async analyzeRepo(@Body() dto: AnalyzeRepoDto): Promise<FileAnalysisDto[]> {
    return this.githubService.analyzeRepository(dto);
  }

  @Get('coverage/:repositoryId')
  @ApiOperation({ summary: 'Obtener análisis de cobertura' })
  @ApiResponse({ status: 200, description: 'Análisis de cobertura obtenido', type: [CoverageAnalysisDto] })
  async getCoverage(@Param('repositoryId') repositoryId: string): Promise<CoverageAnalysisDto[]> {
    return this.githubService.getCoverage(repositoryId);
  }

  @Post('sync/:owner/:repo')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sincronizar código con base de datos' })
  @ApiResponse({ status: 200, description: 'Repositorio sincronizado exitosamente' })
  async syncRepo(
    @Param('owner') owner: string,
    @Param('repo') repo: string,
  ): Promise<{ message: string }> {
    await this.githubService.syncRepository(owner, repo);
    return { message: `Repository ${owner}/${repo} synchronized successfully` };
  }
}

