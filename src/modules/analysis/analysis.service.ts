import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { GithubService } from '../github/github.service';
import { AIService } from '../ai/ai.service';

@Injectable()
export class AnalysisService {
  private readonly logger = new Logger(AnalysisService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly githubService: GithubService,
    private readonly aiService: AIService,
  ) {}

  async analyzeCoverage(epicKey: string) {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: {
        tasks: {
          include: { testCases: true },
        },
      },
    });

    if (!epic) {
      throw new NotFoundException(`Epic with key ${epicKey} not found`);
    }

    const totalTasks = epic.tasks.length;
    const tasksWithTests = epic.tasks.filter((task) => task.testCases.length > 0).length;
    const coveragePercentage = totalTasks > 0 ? (tasksWithTests / totalTasks) * 100 : 0;

    const uncoveredAreas = epic.tasks
      .filter((task) => task.testCases.length === 0)
      .map((task) => ({
        taskKey: task.jiraKey,
        title: task.title,
        status: task.status,
      }));

    return {
      epicKey,
      coveragePercentage: Math.round(coveragePercentage * 100) / 100,
      totalTasks,
      tasksWithTests,
      uncoveredAreas,
    };
  }

  async getCriticalAreas(projectId: string) {
    const analyses = await this.prisma.codeAnalysis.findMany({
      where: {
        repositoryId: projectId,
        riskScore: { gte: 0.7 },
      },
      orderBy: { riskScore: 'desc' },
      take: 20,
    });

    return analyses.map((analysis) => ({
      filePath: analysis.filePath,
      riskScore: analysis.riskScore ? Number(analysis.riskScore) : 0,
      complexityScore: analysis.complexityScore || 0,
      criticalPoints: analysis.criticalPoints,
    }));
  }

  async detectEdgeCases(epicKey: string) {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: {
        tasks: {
          include: { testCases: true },
        },
      },
    });

    if (!epic) {
      throw new NotFoundException(`Epic with key ${epicKey} not found`);
    }

    const edgeCases: string[] = [];

    for (const task of epic.tasks) {
      const hasEdgeCaseTests = task.testCases.some((tc) => tc.scenarioType === 'edge_case');
      
      if (!hasEdgeCaseTests && task.description) {
        try {
          const identified = await this.aiService.identifyEdgeCases(task.description);
          edgeCases.push(...identified.map((ec) => `${task.jiraKey}: ${ec}`));
        } catch (error) {
          this.logger.warn(`Failed to identify edge cases for task ${task.jiraKey}:`, error);
        }
      }
    }

    return edgeCases;
  }
}

