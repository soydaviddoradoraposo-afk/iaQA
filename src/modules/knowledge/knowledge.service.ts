import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class KnowledgeService {
  private readonly logger = new Logger(KnowledgeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async getProjectKnowledge(projectId: string) {
    const cacheKey = `knowledge:project:${projectId}`;
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const knowledge = await this.prisma.projectKnowledge.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });

    await this.cache.set(cacheKey, knowledge, this.cache.getTTL('medium'));
    return knowledge;
  }

  async addKnowledge(data: {
    projectId: string;
    knowledgeType: string;
    content: string;
    metadata?: any;
    embedding?: string;
    relevanceScore?: number;
  }) {
    const knowledge = await this.prisma.projectKnowledge.create({
      data: {
        projectId: data.projectId,
        knowledgeType: data.knowledgeType,
        content: data.content,
        metadata: data.metadata || {},
        embedding: data.embedding || null,
        relevanceScore: data.relevanceScore || null,
      },
    });

    // Invalidar caché
    await this.cache.delete(`knowledge:project:${data.projectId}`);

    return knowledge;
  }

  async searchSimilar(embedding: number[], limit: number = 5) {
    // La búsqueda semántica se implementará en el módulo de embeddings
    // Por ahora retornamos búsqueda básica
    this.logger.log(`Searching for similar knowledge with embedding dimension: ${embedding.length}`);
    // TODO: Implementar búsqueda vectorial con pgvector
    return [];
  }

  async findSimilarTestCases(testCaseId: string, limit: number = 5) {
    const testCase = await this.prisma.testCase.findUnique({
      where: { id: testCaseId },
    });

    if (!testCase || !testCase.embedding) {
      return [];
    }

    // TODO: Implementar búsqueda semántica con pgvector
    // Por ahora retornamos casos del mismo tipo
    const similar = await this.prisma.testCase.findMany({
      where: {
        scenarioType: testCase.scenarioType,
        id: { not: testCaseId },
      },
      take: limit,
      orderBy: { confidenceScore: 'desc' },
    });

    return similar;
  }
}

