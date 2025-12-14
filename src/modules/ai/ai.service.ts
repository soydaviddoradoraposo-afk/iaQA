import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  IAIService,
  GenerateTestCaseOptions,
  GenerateTestCaseResult,
  GenerateEmbeddingResult,
} from './interfaces/ai-service.interface';
import { OllamaService } from './providers/ollama.service';
import { OpenAIService } from './providers/openai.service';
import { ClaudeService } from './providers/claude.service';

@Injectable()
export class AIService implements IAIService {
  private readonly logger = new Logger(AIService.name);
  private readonly provider: IAIService;

  constructor(
    private readonly configService: ConfigService,
    private readonly ollamaService: OllamaService,
    private readonly openaiService: OpenAIService,
    private readonly claudeService: ClaudeService,
  ) {
    const providerName = this.configService.get<string>('ai.provider') || 'ollama';
    
    switch (providerName.toLowerCase()) {
      case 'openai':
        this.provider = this.openaiService;
        break;
      case 'claude':
      case 'anthropic':
        this.provider = this.claudeService;
        break;
      case 'ollama':
      default:
        this.provider = this.ollamaService;
        break;
    }

    this.logger.log(`AI Service initialized with provider: ${providerName}`);
  }

  async generateTestCase(options: GenerateTestCaseOptions): Promise<GenerateTestCaseResult> {
    return this.provider.generateTestCase(options);
  }

  async generateEmbedding(text: string): Promise<GenerateEmbeddingResult> {
    return this.provider.generateEmbedding(text);
  }

  async analyzeCode(code: string, language: string): Promise<string> {
    return this.provider.analyzeCode(code, language);
  }

  async identifyEdgeCases(description: string, codeContext?: string): Promise<string[]> {
    return this.provider.identifyEdgeCases(description, codeContext);
  }
}

