import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class RankingService {
  constructor(private readonly prisma: PrismaService) {}

  async prioritizeTestCases(epicKey: string) {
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
      return [];
    }

    const allCases = epic.tasks.flatMap((task) => task.testCases);

    // Priorizar por: priorityScore, confidenceScore, y tipo de escenario
    return allCases
      .map((tc) => ({
        ...tc,
        finalScore:
          (tc.priorityScore || 0) * 0.5 +
          (tc.confidenceScore || 0) * 0.3 +
          (tc.scenarioType === 'happy_path' ? 0.2 : tc.scenarioType === 'edge_case' ? 0.15 : 0.1),
      }))
      .sort((a, b) => b.finalScore - a.finalScore);
  }

  async prioritizeCriticalAreas(projectId: string) {
    const areas = await this.prisma.codeAnalysis.findMany({
      where: { repositoryId: projectId },
      orderBy: [
        { riskScore: 'desc' },
        { complexityScore: 'desc' },
      ],
      take: 20,
    });

    return areas.map((area) => ({
      filePath: area.filePath,
      riskScore: area.riskScore ? Number(area.riskScore) : 0,
      complexityScore: area.complexityScore || 0,
      priority: this.calculateAreaPriority(area),
    }));
  }

  private calculateAreaPriority(area: any): number {
    const risk = area.riskScore ? Number(area.riskScore) : 0;
    const complexity = area.complexityScore || 0;
    return risk * 0.7 + (complexity / 10) * 0.3;
  }
}

