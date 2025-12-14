import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { AnalysisService } from '../analysis/analysis.service';

@Injectable()
export class ReportingService {
  private readonly logger = new Logger(ReportingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly analysisService: AnalysisService,
  ) {}

  async generateQualityReport(epicKey: string) {
    const coverage = await this.analysisService.analyzeCoverage(epicKey);
    const edgeCases = await this.analysisService.detectEdgeCases(epicKey);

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

    const totalTestCases = epic?.tasks.reduce((sum, task) => sum + task.testCases.length, 0) || 0;
    const highPriorityCases = epic?.tasks.flatMap((task) =>
      task.testCases.filter((tc) => (tc.priorityScore || 0) >= 0.7),
    ).length || 0;

    return {
      epicKey,
      summary: {
        totalTasks: coverage.totalTasks,
        tasksWithTests: coverage.tasksWithTests,
        coveragePercentage: coverage.coveragePercentage,
        totalTestCases,
        highPriorityCases,
        missingEdgeCases: edgeCases.length,
      },
      coverage,
      recommendations: this.generateRecommendations(coverage, edgeCases),
      edgeCases,
    };
  }

  async generateCoverageReport(projectId: string) {
    const criticalAreas = await this.analysisService.getCriticalAreas(projectId);

    return {
      projectId,
      criticalAreas,
      recommendations: this.generateCoverageRecommendations(criticalAreas),
    };
  }

  private generateRecommendations(coverage: any, edgeCases: string[]): string[] {
    const recommendations: string[] = [];

    if (coverage.coveragePercentage < 80) {
      recommendations.push(`Coverage is below 80%. Focus on ${coverage.uncoveredAreas.length} uncovered tasks.`);
    }

    if (edgeCases.length > 0) {
      recommendations.push(`Consider adding edge case tests for ${edgeCases.length} identified scenarios.`);
    }

    if (coverage.coveragePercentage >= 90 && edgeCases.length === 0) {
      recommendations.push('Excellent coverage! Maintain this level of quality.');
    }

    return recommendations;
  }

  private generateCoverageRecommendations(criticalAreas: any[]): string[] {
    const recommendations: string[] = [];

    if (criticalAreas.length > 0) {
      recommendations.push(`${criticalAreas.length} critical areas identified. Prioritize testing these.`);
      recommendations.push('Focus on files with high risk scores first.');
    } else {
      recommendations.push('No critical areas identified. Good code quality!');
    }

    return recommendations;
  }
}

