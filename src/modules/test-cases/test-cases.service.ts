import { Injectable, Logger, NotFoundException, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { AIService } from '../ai/ai.service';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { JiraService } from '../jira/jira.service';
import { WebhooksService } from '../webhooks/webhooks.service';
import { GenerateTestCaseDto, TestCaseDto, ScenarioType, ValidateGherkinDto } from './dto/test-case.dto';
import { GherkinValidator } from './gherkin.validator';

@Injectable()
export class TestCasesService {
  private readonly logger = new Logger(TestCasesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AIService,
    private readonly knowledgeService: KnowledgeService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly jiraService: JiraService,
    @Inject(forwardRef(() => WebhooksService))
    private readonly webhooksService?: WebhooksService,
  ) {}

  async generateTestCase(dto: GenerateTestCaseDto): Promise<TestCaseDto[]> {
    // Obtener tarea de Jira
    const task = await this.prisma.jiraTask.findUnique({
      where: { id: dto.jiraTaskId },
      include: { epic: true },
    });

    if (!task) {
      throw new NotFoundException(`Jira task with id ${dto.jiraTaskId} not found`);
    }

    const scenarioTypes = dto.scenarioTypes || [ScenarioType.HAPPY_PATH];

    // Buscar casos similares si se solicita (RAG)
    let similarCases: string[] = [];
    if (dto.includeSimilarCases) {
      const similar = await this.knowledgeService.findSimilarTestCases('', 3);
      similarCases = similar.map((tc) => tc.gherkinContent);
    }

    const generatedCases: TestCaseDto[] = [];

    for (const scenarioType of scenarioTypes) {
      try {
        // Generar caso de prueba con IA
        const result = await this.aiService.generateTestCase({
          taskDescription: task.description || task.title,
          acceptanceCriteria: '', // Se puede extraer de metadata de Jira
          scenarioTypes: [scenarioType],
          similarCases,
        });

        // Validar sintaxis Gherkin
        const validation = GherkinValidator.validate(result.gherkinContent);
        if (!validation.valid) {
          this.logger.warn(`Generated test case has validation errors: ${validation.errors.join(', ')}`);
          // Continuar de todas formas, pero con menor confidence
          result.confidenceScore = (result.confidenceScore || 0.7) * 0.8;
        }

        // Calcular priority score (simple por ahora)
        const priorityScore = this.calculatePriorityScore(task, scenarioType);

        // Guardar en base de datos
        const testCase = await this.prisma.testCase.create({
          data: {
            jiraTaskId: task.id,
            title: result.title,
            gherkinContent: result.gherkinContent,
            scenarioType: scenarioType,
            confidenceScore: result.confidenceScore || 0.7,
            priorityScore,
          },
        });

        // Generar y guardar embedding
        try {
          const embeddingText = `${result.title} ${result.gherkinContent}`;
          const embedding = await this.embeddingsService.generateEmbedding(embeddingText);
          await this.embeddingsService.storeEmbedding('testCase', testCase.id, embedding);
        } catch (error) {
          this.logger.warn(`Failed to generate embedding for test case ${testCase.id}:`, error);
        }

        const testCaseDto = {
          id: testCase.id,
          jiraTaskId: testCase.jiraTaskId,
          title: testCase.title,
          gherkinContent: testCase.gherkinContent,
          scenarioType: testCase.scenarioType as ScenarioType,
          confidenceScore: testCase.confidenceScore ? Number(testCase.confidenceScore) : undefined,
          priorityScore: testCase.priorityScore ? Number(testCase.priorityScore) : undefined,
        };

        generatedCases.push(testCaseDto);

        // Disparar webhook
        if (this.webhooksService) {
          await this.webhooksService.triggerWebhook('test_case.created', testCaseDto).catch(
            (err) => this.logger.warn('Failed to trigger webhook:', err),
          );
        }
      } catch (error) {
        this.logger.error(`Error generating test case for scenario type ${scenarioType}:`, error);
        // Continuar con otros tipos de escenario
      }
    }

    return generatedCases;
  }

  async getTestCasesByEpic(epicKey: string): Promise<TestCaseDto[]> {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: {
        tasks: {
          include: {
            testCases: {
              orderBy: { priorityScore: 'desc' },
            },
          },
        },
      },
    });

    if (!epic) {
      throw new NotFoundException(`Epic with key ${epicKey} not found`);
    }

    const testCases: TestCaseDto[] = [];
    for (const task of epic.tasks) {
      for (const testCase of task.testCases) {
        testCases.push({
          id: testCase.id,
          jiraTaskId: testCase.jiraTaskId,
          title: testCase.title,
          gherkinContent: testCase.gherkinContent,
          scenarioType: testCase.scenarioType as ScenarioType,
          confidenceScore: testCase.confidenceScore ? Number(testCase.confidenceScore) : undefined,
          priorityScore: testCase.priorityScore ? Number(testCase.priorityScore) : undefined,
        });
      }
    }

    return testCases.sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0));
  }

  async updateTestCase(id: string, updates: Partial<TestCaseDto>): Promise<TestCaseDto> {
    const testCase = await this.prisma.testCase.findUnique({ where: { id } });
    if (!testCase) {
      throw new NotFoundException(`Test case with id ${id} not found`);
    }

    const updated = await this.prisma.testCase.update({
      where: { id },
      data: {
        title: updates.title,
        gherkinContent: updates.gherkinContent,
        scenarioType: updates.scenarioType,
        confidenceScore: updates.confidenceScore,
        priorityScore: updates.priorityScore,
      },
    });

    return {
      id: updated.id,
      jiraTaskId: updated.jiraTaskId,
      title: updated.title,
      gherkinContent: updated.gherkinContent,
      scenarioType: updated.scenarioType as ScenarioType,
      confidenceScore: updated.confidenceScore ? Number(updated.confidenceScore) : undefined,
      priorityScore: updated.priorityScore ? Number(updated.priorityScore) : undefined,
    };
  }

  async validateGherkin(dto: ValidateGherkinDto): Promise<{ valid: boolean; errors: string[] }> {
    return GherkinValidator.validate(dto.gherkinContent);
  }

  private calculatePriorityScore(task: any, scenarioType: ScenarioType): number {
    let score = 0.5; // Base

    // Aumentar prioridad según tipo de escenario
    if (scenarioType === ScenarioType.HAPPY_PATH) {
      score += 0.3;
    } else if (scenarioType === ScenarioType.EDGE_CASE) {
      score += 0.2;
    }

    // Aumentar prioridad si la tarea está en desarrollo o testing
    if (task.status.toLowerCase().includes('dev') || task.status.toLowerCase().includes('test')) {
      score += 0.2;
    }

    return Math.min(score, 1.0);
  }
}

