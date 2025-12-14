import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class TraceabilityService {
  private readonly logger = new Logger(TraceabilityService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getTraceabilityMatrix(epicKey: string) {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: {
        tasks: {
          include: {
            testCases: {
              include: {
                scenarios: true,
              },
            },
          },
        },
      },
    });

    if (!epic) {
      throw new NotFoundException('Epic', epicKey);
    }

    const matrix = epic.tasks.map((task) => {
      const testCases = task.testCases.map((tc) => ({
        id: tc.id,
        title: tc.title,
        scenarioType: tc.scenarioType,
        scenariosCount: tc.scenarios.length,
        confidenceScore: tc.confidenceScore ? Number(tc.confidenceScore) : null,
        priorityScore: tc.priorityScore ? Number(tc.priorityScore) : null,
        hasFeedback: tc.feedbackCount > 0,
        accepted: tc.accepted,
      }));

      return {
        task: {
          key: task.jiraKey,
          title: task.title,
          status: task.status,
        },
        testCases,
        coverage: {
          hasTests: testCases.length > 0,
          testCasesCount: testCases.length,
          scenariosCount: testCases.reduce((sum, tc) => sum + tc.scenariosCount, 0),
        },
      };
    });

    // Calcular resumen
    const totalTasks = matrix.length;
    const tasksWithTests = matrix.filter((m) => m.coverage.hasTests).length;
    const totalTestCases = matrix.reduce((sum, m) => sum + m.coverage.testCasesCount, 0);
    const totalScenarios = matrix.reduce((sum, m) => sum + m.coverage.scenariosCount, 0);

    return {
      epic: {
        key: epic.jiraKey,
        title: epic.title,
      },
      summary: {
        totalTasks,
        tasksWithTests,
        coveragePercentage: totalTasks > 0 ? (tasksWithTests / totalTasks) * 100 : 0,
        totalTestCases,
        totalScenarios,
      },
      matrix,
    };
  }

  async getRequirementsTraceability(epicKey: string) {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: {
        tasks: {
          include: {
            testCases: true,
          },
        },
      },
    });

    if (!epic) {
      throw new NotFoundException('Epic', epicKey);
    }

    return epic.tasks.map((task) => {
      const requirements = this.extractRequirements(task.description || '');
      const testCases = task.testCases.map((tc) => ({
        id: tc.id,
        title: tc.title,
        gherkinContent: tc.gherkinContent.substring(0, 200) + '...', // Preview
      }));

      return {
        requirement: task.jiraKey,
        title: task.title,
        description: task.description,
        extractedRequirements: requirements,
        testCases,
        traceability: {
          covered: testCases.length > 0,
          testCasesCount: testCases.length,
        },
      };
    });
  }

  private extractRequirements(description: string): string[] {
    // Extraer requisitos de la descripción (simplificado)
    const requirements: string[] = [];
    
    // Buscar listas numeradas o con viñetas
    const lines = description.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.match(/^[-*•]\s+/) || trimmed.match(/^\d+\.\s+/)) {
        requirements.push(trimmed.replace(/^[-*•]\s+/, '').replace(/^\d+\.\s+/, ''));
      } else if (trimmed.toLowerCase().includes('requirement') || trimmed.toLowerCase().includes('requisito')) {
        requirements.push(trimmed);
      }
    }

    return requirements;
  }
}

