import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class RegressionsService {
  private readonly logger = new Logger(RegressionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async detectRegressions(epicKey: string, baselineDate?: Date) {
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
      throw new Error(`Epic ${epicKey} not found`);
    }

    const baseline = baselineDate || new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 días atrás por defecto

    // Comparar cobertura actual vs baseline
    const currentCoverage = await this.calculateCoverage(epic.tasks);
    
    // Obtener reporte histórico más cercano al baseline
    const historicalReport = await this.prisma.coverageReport.findFirst({
      where: {
        epicId: epic.id,
        createdAt: { lte: baseline },
      },
      orderBy: { createdAt: 'desc' },
    });

    const baselineCoverage = historicalReport?.coveragePercentage 
      ? Number(historicalReport.coveragePercentage) 
      : 0;

    const regression = baselineCoverage - currentCoverage;
    const hasRegression = regression > 5; // 5% de caída se considera regresión

    // Identificar áreas específicas afectadas
    const affectedAreas = await this.identifyAffectedAreas(epic.id, baseline);

    return {
      epicKey,
      currentCoverage,
      baselineCoverage,
      regression: Math.round(regression * 100) / 100,
      hasRegression,
      severity: this.calculateSeverity(regression),
      affectedAreas,
      recommendations: this.generateRegressionRecommendations(regression, affectedAreas),
    };
  }

  private async calculateCoverage(tasks: any[]): Promise<number> {
    const totalTasks = tasks.length;
    if (totalTasks === 0) return 0;
    
    const tasksWithTests = tasks.filter((task) => task.testCases.length > 0).length;
    return (tasksWithTests / totalTasks) * 100;
  }

  private async identifyAffectedAreas(epicId: string, baselineDate: Date) {
    // Buscar tareas que tenían tests antes pero ahora no, o viceversa
    const tasks = await this.prisma.jiraTask.findMany({
      where: { epicId },
      include: { testCases: true },
    });

    const affected = tasks.filter((task) => {
      // Si tiene tests creados después del baseline, podría indicar que se añadieron porque había problemas
      const recentTests = task.testCases.filter(
        (tc) => new Date(tc.createdAt) > baselineDate,
      );
      return recentTests.length > 0 && task.testCases.length === recentTests.length;
    });

    return affected.map((task) => ({
      taskKey: task.jiraKey,
      title: task.title,
      status: task.status,
      newlyAddedTests: task.testCases.filter(
        (tc) => new Date(tc.createdAt) > baselineDate,
      ).length,
    }));
  }

  private calculateSeverity(regression: number): 'low' | 'medium' | 'high' {
    if (regression > 20) return 'high';
    if (regression > 10) return 'medium';
    return 'low';
  }

  private generateRegressionRecommendations(regression: number, affectedAreas: any[]): string[] {
    const recommendations: string[] = [];

    if (regression > 0) {
      recommendations.push(`Coverage decreased by ${regression}%. Review affected areas.`);
      
      if (affectedAreas.length > 0) {
        recommendations.push(`${affectedAreas.length} areas were affected. Prioritize review.`);
      }

      recommendations.push('Consider adding regression tests for affected functionality.');
    } else {
      recommendations.push('No significant regression detected. Maintain current coverage level.');
    }

    return recommendations;
  }

  async compareVersions(epicKey: string, version1: string, version2: string) {
    // Comparar dos versiones de la épica
    // Esto requeriría un sistema de versionado más sofisticado
    // Por ahora, comparamos por fecha
    
    const date1 = new Date(version1);
    const date2 = new Date(version2);

    const [report1, report2] = await Promise.all([
      this.prisma.coverageReport.findFirst({
        where: {
          epic: { jiraKey: epicKey },
          createdAt: { lte: date1 },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.coverageReport.findFirst({
        where: {
          epic: { jiraKey: epicKey },
          createdAt: { lte: date2 },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const coverage1 = report1?.coveragePercentage ? Number(report1.coveragePercentage) : 0;
    const coverage2 = report2?.coveragePercentage ? Number(report2.coveragePercentage) : 0;

    return {
      epicKey,
      version1: {
        date: date1.toISOString(),
        coverage: coverage1,
      },
      version2: {
        date: date2.toISOString(),
        coverage: coverage2,
      },
      difference: coverage2 - coverage1,
      improved: coverage2 > coverage1,
    };
  }
}

