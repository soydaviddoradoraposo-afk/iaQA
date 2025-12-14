import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { QAMetricsDto, EpicMetricsDto } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  private readonly logger = new Logger(DashboardService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getQAMetrics(projectId?: string): Promise<QAMetricsDto> {
    const where = projectId ? { tasks: { epic: { jiraKey: { contains: projectId } } } } : {};

    const [epics, tasks, testCases] = await Promise.all([
      this.prisma.epic.count(),
      this.prisma.jiraTask.count(),
      this.prisma.testCase.findMany({ where }),
    ]);

    const totalEpics = epics;
    const totalTasks = tasks;
    const totalTestCases = testCases.length;

    // Calcular cobertura general
    const tasksWithTests = await this.prisma.jiraTask.count({
      where: {
        testCases: { some: {} },
        ...(projectId && { epic: { jiraKey: { contains: projectId } } }),
      },
    });
    const overallCoverage = totalTasks > 0 ? (tasksWithTests / totalTasks) * 100 : 0;

    // Áreas de alto riesgo
    const highRiskAreas = await this.prisma.codeAnalysis.count({
      where: {
        riskScore: { gte: 0.7 },
        ...(projectId && { repositoryId: { contains: projectId } }),
      },
    });

    // Feedback pendiente (casos sin feedback)
    const pendingFeedback = await this.prisma.testCase.count({
      where: {
        feedback: { none: {} },
        ...where,
      },
    });

    // Score promedio de confianza
    const avgConfidence = await this.prisma.testCase.aggregate({
      where,
      _avg: { confidenceScore: true },
    });

    // Casos por tipo
    const testCasesByType = {
      happy_path: testCases.filter((tc) => tc.scenarioType === 'happy_path').length,
      edge_case: testCases.filter((tc) => tc.scenarioType === 'edge_case').length,
      negative: testCases.filter((tc) => tc.scenarioType === 'negative').length,
    };

    // Tendencias de cobertura (últimos 30 días)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const coverageReports = await this.prisma.coverageReport.findMany({
      where: {
        createdAt: { gte: thirtyDaysAgo },
        ...(projectId && { projectId }),
      },
      orderBy: { createdAt: 'asc' },
    });

    const coverageTrend = coverageReports.map((report) => ({
      date: report.createdAt.toISOString().split('T')[0],
      coverage: report.coveragePercentage ? Number(report.coveragePercentage) : 0,
    }));

    return {
      totalEpics,
      totalTasks,
      totalTestCases,
      overallCoverage: Math.round(overallCoverage * 100) / 100,
      highRiskAreas,
      pendingFeedback,
      averageConfidenceScore: avgConfidence._avg.confidenceScore
        ? Number(avgConfidence._avg.confidenceScore)
        : 0,
      testCasesByType,
      coverageTrend,
    };
  }

  async getEpicMetrics(epicKey: string): Promise<EpicMetricsDto> {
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

    const totalTasks = epic.tasks.length;
    const tasksWithTests = epic.tasks.filter((task) => task.testCases.length > 0).length;
    const coveragePercentage = totalTasks > 0 ? (tasksWithTests / totalTasks) * 100 : 0;
    const testCasesCount = epic.tasks.reduce((sum, task) => sum + task.testCases.length, 0);

    const avgConfidence =
      testCasesCount > 0
        ? epic.tasks
            .flatMap((task) => task.testCases)
            .reduce((sum, tc) => sum + (tc.confidenceScore ? Number(tc.confidenceScore) : 0), 0) /
          testCasesCount
        : 0;

    // Calcular nivel de riesgo basado en cobertura y complejidad
    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    if (coveragePercentage < 50) {
      riskLevel = 'high';
    } else if (coveragePercentage < 80) {
      riskLevel = 'medium';
    }

    return {
      epicKey: epic.jiraKey,
      title: epic.title,
      totalTasks,
      tasksWithTests,
      coveragePercentage: Math.round(coveragePercentage * 100) / 100,
      testCasesCount,
      avgConfidenceScore: Math.round(avgConfidence * 100) / 100,
      riskLevel,
      status: 'active', // Se puede obtener de Jira si es necesario
    };
  }

  async getEpicsMetrics(): Promise<EpicMetricsDto[]> {
    const epics = await this.prisma.epic.findMany({
      include: {
        tasks: {
          include: {
            testCases: true,
          },
        },
      },
    });

    return Promise.all(epics.map((epic) => this.getEpicMetrics(epic.jiraKey)));
  }
}

