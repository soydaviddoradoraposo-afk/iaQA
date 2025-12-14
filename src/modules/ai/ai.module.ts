import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AIService } from './ai.service';
import { OllamaService } from './providers/ollama.service';
import { OpenAIService } from './providers/openai.service';
import { ClaudeService } from './providers/claude.service';
import aiConfig from '../../config/ai.config';

@Module({
  imports: [ConfigModule.forFeature(aiConfig)],
  providers: [AIService, OllamaService, OpenAIService, ClaudeService],
  exports: [AIService],
})
export class AIModule {}

