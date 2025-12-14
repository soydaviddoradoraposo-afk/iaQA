import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Octokit } from '@octokit/rest';
import { AnalyzeRepoDto, FileAnalysisDto, CoverageAnalysisDto } from './dto/github-analysis.dto';
import { PrismaService } from '../../config/prisma.service';
import * as crypto from 'crypto';

@Injectable()
export class GithubService {
  private readonly logger = new Logger(GithubService.name);
  private readonly octokit: Octokit;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const token = this.configService.get<string>('github.token');
    if (!token) {
      this.logger.warn('GitHub token not configured');
    }
    this.octokit = new Octokit({ auth: token });
  }

  async getRepositoryContent(
    owner: string,
    repo: string,
    path: string = '',
    branch: string = 'main',
  ): Promise<any> {
    try {
      const response = await this.octokit.repos.getContent({
        owner,
        repo,
        path: path || '',
        ref: branch,
      });

      return response.data;
    } catch (error) {
      this.logger.error(`Error fetching repository content:`, error);
      throw new BadRequestException(`Failed to fetch repository content: ${error.message}`);
    }
  }

  async getFileContent(
    owner: string,
    repo: string,
    path: string,
    branch: string = 'main',
  ): Promise<string> {
    try {
      const response = await this.octokit.repos.getContent({
        owner,
        repo,
        path,
        ref: branch,
      });

      if (Array.isArray(response.data)) {
        throw new BadRequestException('Path is a directory, not a file');
      }

      if (response.data.type !== 'file') {
        throw new BadRequestException('Path is not a file');
      }

      // Decodificar contenido base64
      const content = Buffer.from(response.data.content, 'base64').toString('utf-8');
      return content;
    } catch (error) {
      this.logger.error(`Error fetching file content:`, error);
      throw new BadRequestException(`Failed to fetch file content: ${error.message}`);
    }
  }

  async analyzeRepository(dto: AnalyzeRepoDto): Promise<FileAnalysisDto[]> {
    try {
      const { owner, repo, branch = 'main', path = '' } = dto;

      const files: FileAnalysisDto[] = [];
      await this.traverseRepository(owner, repo, path, branch, files);

      this.logger.log(`Analyzed ${files.length} files from ${owner}/${repo}`);
      return files;
    } catch (error) {
      this.logger.error(`Error analyzing repository:`, error);
      throw error;
    }
  }

  private async traverseRepository(
    owner: string,
    repo: string,
    path: string,
    branch: string,
    files: FileAnalysisDto[],
    maxDepth: number = 10,
    currentDepth: number = 0,
  ): Promise<void> {
    if (currentDepth >= maxDepth) {
      return;
    }

    try {
      const content = await this.getRepositoryContent(owner, repo, path, branch);

      if (Array.isArray(content)) {
        // Es un directorio
        for (const item of content) {
          if (item.type === 'file' && this.isCodeFile(item.name)) {
            try {
              const fileContent = await this.getFileContent(owner, repo, item.path, branch);
              const hash = crypto.createHash('sha256').update(fileContent).digest('hex');

              files.push({
                path: item.path,
                content: fileContent,
                sha: item.sha,
                language: this.detectLanguage(item.name),
              });

              // Guardar en base de datos para análisis incremental
              await this.saveCodeAnalysis(owner, repo, item.path, hash, fileContent);
            } catch (error) {
              this.logger.warn(`Error processing file ${item.path}: ${error.message}`);
            }
          } else if (item.type === 'dir') {
            await this.traverseRepository(
              owner,
              repo,
              item.path,
              branch,
              files,
              maxDepth,
              currentDepth + 1,
            );
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Error traversing path ${path}: ${error.message}`);
    }
  }

  private isCodeFile(filename: string): boolean {
    const codeExtensions = [
      '.ts',
      '.tsx',
      '.js',
      '.jsx',
      '.py',
      '.java',
      '.go',
      '.rs',
      '.cpp',
      '.c',
      '.cs',
      '.php',
      '.rb',
      '.swift',
      '.kt',
      '.scala',
    ];
    return codeExtensions.some((ext) => filename.endsWith(ext));
  }

  private detectLanguage(filename: string): string {
    const extensions: { [key: string]: string } = {
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.py': 'python',
      '.java': 'java',
      '.go': 'go',
      '.rs': 'rust',
      '.cpp': 'cpp',
      '.c': 'c',
      '.cs': 'csharp',
      '.php': 'php',
      '.rb': 'ruby',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.scala': 'scala',
    };

    for (const [ext, lang] of Object.entries(extensions)) {
      if (filename.endsWith(ext)) {
        return lang;
      }
    }
    return 'unknown';
  }

  private async saveCodeAnalysis(
    owner: string,
    repo: string,
    filePath: string,
    fileHash: string,
    content: string,
  ): Promise<void> {
    try {
      const repositoryId = `${owner}/${repo}`;
      
      // Verificar si el archivo ha cambiado
      const existing = await this.prisma.codeAnalysis.findUnique({
        where: {
          repositoryId_filePath: {
            repositoryId,
            filePath,
          },
        },
      });

      if (existing && existing.fileHash === fileHash) {
        // El archivo no ha cambiado, no necesitamos actualizar
        return;
      }

      // Analizar el código (análisis básico por ahora)
      const analysis = this.analyzeCodeContent(content);

      await this.prisma.codeAnalysis.upsert({
        where: {
          repositoryId_filePath: {
            repositoryId,
            filePath,
          },
        },
        update: {
          fileHash,
          lastAnalyzedAt: new Date(),
          complexityScore: analysis.complexity,
          riskScore: analysis.risk,
        },
        create: {
          repositoryId,
          filePath,
          fileHash,
          complexityScore: analysis.complexity,
          riskScore: analysis.risk,
        },
      });
    } catch (error) {
      this.logger.error(`Error saving code analysis:`, error);
    }
  }

  private analyzeCodeContent(content: string): { complexity: number; risk: number } {
    // Análisis básico de complejidad y riesgo
    const lines = content.split('\n').length;
    const complexity = Math.min(Math.floor(lines / 50) + 1, 10); // Escala 1-10

    // Detectar patrones de riesgo
    let riskScore = 0.3; // Base
    if (content.includes('TODO') || content.includes('FIXME')) {
      riskScore += 0.2;
    }
    if (content.includes('async') || content.includes('await')) {
      riskScore += 0.1; // Asincronía puede introducir complejidad
    }
    if (content.includes('eval(') || content.includes('dangerouslySetInnerHTML')) {
      riskScore += 0.3; // Código peligroso
    }

    return {
      complexity: Math.min(complexity, 10),
      risk: Math.min(riskScore, 1.0),
    };
  }

  async syncRepository(owner: string, repo: string, branch: string = 'main'): Promise<void> {
    const repositoryId = `${owner}/${repo}`;
    const dto: AnalyzeRepoDto = { owner, repo, branch };
    await this.analyzeRepository(dto);
    this.logger.log(`Repository ${repositoryId} synchronized`);
  }

  async getCoverage(repositoryId: string): Promise<CoverageAnalysisDto[]> {
    const analyses = await this.prisma.codeAnalysis.findMany({
      where: { repositoryId },
      orderBy: { riskScore: 'desc' },
    });

    return analyses.map((analysis) => ({
      repositoryId: analysis.repositoryId,
      filePath: analysis.filePath,
      coverageData: analysis.coverageData as any,
      criticalPoints: analysis.criticalPoints as any,
      complexityScore: analysis.complexityScore || undefined,
      riskScore: analysis.riskScore ? Number(analysis.riskScore) : undefined,
    }));
  }
}

