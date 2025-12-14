import { Module } from '@nestjs/common';
import { AIModule } from '../ai/ai.module';
import { EmbeddingsService } from './embeddings.service';

@Module({
  imports: [AIModule],
  providers: [EmbeddingsService],
  exports: [EmbeddingsService],
})
export class EmbeddingsModule {}

