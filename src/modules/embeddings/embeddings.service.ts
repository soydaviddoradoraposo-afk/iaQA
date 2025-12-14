import { Injectable, Logger } from '@nestjs/common';
import { AIService } from '../ai/ai.service';
import { PrismaService } from '../../config/prisma.service';
import { CacheService } from '../cache/cache.service';

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);

  constructor(
    private readonly aiService: AIService,
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async generateEmbedding(text: string): Promise<number[]> {
    const cacheKey = `embedding:${this.hashText(text)}`;
    const cached = await this.cache.get<number[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await this.aiService.generateEmbedding(text);
    await this.cache.set(cacheKey, result.embedding, this.cache.getTTL('long'));
    return result.embedding;
  }

  async storeEmbedding(entityType: string, entityId: string, embedding: number[]): Promise<void> {
    const embeddingString = this.embeddingToString(embedding);

    switch (entityType) {
      case 'testCase':
        await this.prisma.testCase.update({
          where: { id: entityId },
          data: { embedding: embeddingString },
        });
        break;
      case 'epic':
        await this.prisma.epic.update({
          where: { jiraKey: entityId },
          data: { embedding: embeddingString },
        });
        break;
      case 'knowledge':
        await this.prisma.projectKnowledge.update({
          where: { id: entityId },
          data: { embedding: embeddingString },
        });
        break;
    }
  }

  async searchSimilar(
    embedding: number[],
    entityType: string,
    limit: number = 5,
    threshold: number = 0.7,
  ): Promise<any[]> {
    // TODO: Implementar búsqueda vectorial real con pgvector
    // Por ahora retornamos resultados vacíos
    this.logger.log(`Semantic search for ${entityType} with threshold ${threshold}`);
    
    // Placeholder para búsqueda semántica real
    const embeddingString = this.embeddingToString(embedding);
    
    // La búsqueda real con pgvector se haría así:
    // SELECT *, embedding <=> $1::vector AS distance
    // FROM table
    // WHERE embedding <=> $1::vector < 1 - $2
    // ORDER BY distance
    // LIMIT $3
    
    return [];
  }

  private embeddingToString(embedding: number[]): string {
    return JSON.stringify(embedding);
  }

  private stringToEmbedding(embeddingString: string): number[] {
    return JSON.parse(embeddingString);
  }

  private hashText(text: string): string {
    // Simple hash para caché
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36);
  }
}

