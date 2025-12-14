import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import {
  IAIService,
  GenerateTestCaseOptions,
  GenerateTestCaseResult,
  GenerateEmbeddingResult,
} from '../interfaces/ai-service.interface';

@Injectable()
export class OllamaService implements IAIService {
  private readonly logger = new Logger(OllamaService.name);
  private readonly axiosInstance: AxiosInstance;
  private readonly model: string;
  private readonly embeddingsModel: string;
  private readonly embeddingsDimension: number;

  constructor(private readonly configService: ConfigService) {
    const baseUrl = this.configService.get<string>('ai.ollama.baseUrl');
    this.model = this.configService.get<string>('ai.ollama.model');
    this.embeddingsModel = this.configService.get<string>('ai.embeddings.model');
    this.embeddingsDimension = this.configService.get<number>('ai.embeddings.dimension');

    this.axiosInstance = axios.create({
      baseURL: baseUrl,
      timeout: 120000, // 2 minutos para modelos grandes
    });

    this.logger.log(`Ollama service initialized with model: ${this.model}`);
  }

  async generateTestCase(options: GenerateTestCaseOptions): Promise<GenerateTestCaseResult> {
    const prompt = this.buildTestCasePrompt(options);

    try {
      const response = await this.axiosInstance.post('/api/generate', {
        model: this.model,
        prompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
        },
      });

      const generatedText = response.data.response;
      const parsed = this.parseGherkinResponse(generatedText, options.scenarioTypes?.[0] || 'happy_path');

      return parsed;
    } catch (error) {
      this.logger.error('Error generating test case with Ollama:', error);
      throw new Error(`Failed to generate test case: ${error.message}`);
    }
  }

  async generateEmbedding(text: string): Promise<GenerateEmbeddingResult> {
    try {
      const response = await this.axiosInstance.post('/api/embeddings', {
        model: this.embeddingsModel,
        prompt: text,
      });

      const embedding = response.data.embedding || [];
      
      return {
        embedding,
        dimension: embedding.length || this.embeddingsDimension,
      };
    } catch (error) {
      this.logger.error('Error generating embedding with Ollama:', error);
      // Fallback: retornar embedding vacío
      return {
        embedding: new Array(this.embeddingsDimension).fill(0),
        dimension: this.embeddingsDimension,
      };
    }
  }

  async analyzeCode(code: string, language: string): Promise<string> {
    const prompt = `Analyze the following ${language} code and provide suggestions for test coverage, edge cases, and potential bugs:\n\n\`\`\`${language}\n${code}\n\`\`\``;

    try {
      const response = await this.axiosInstance.post('/api/generate', {
        model: this.model,
        prompt,
        stream: false,
        options: {
          temperature: 0.5,
        },
      });

      return response.data.response;
    } catch (error) {
      this.logger.error('Error analyzing code with Ollama:', error);
      throw new Error(`Failed to analyze code: ${error.message}`);
    }
  }

  async identifyEdgeCases(description: string, codeContext?: string): Promise<string[]> {
    const prompt = `Given the following requirement: "${description}"${codeContext ? `\n\nAnd this code context:\n\`\`\`\n${codeContext}\n\`\`\`` : ''}\n\nIdentify 5-10 edge cases that should be tested. List them one per line.`;

    try {
      const response = await this.axiosInstance.post('/api/generate', {
        model: this.model,
        prompt,
        stream: false,
        options: {
          temperature: 0.8,
        },
      });

      const text = response.data.response;
      return text
        .split('\n')
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0 && !line.match(/^\d+\.$/))
        .slice(0, 10);
    } catch (error) {
      this.logger.error('Error identifying edge cases with Ollama:', error);
      return [];
    }
  }

  private buildTestCasePrompt(options: GenerateTestCaseOptions): string {
    const { taskDescription, acceptanceCriteria, codeContext, similarCases } = options;
    const scenarioType = options.scenarioTypes?.[0] || 'happy_path';

    let prompt = `You are an expert QA engineer. Generate a test case in Gherkin/BDD format for the following requirement:\n\n`;
    prompt += `**Task Description:**\n${taskDescription}\n\n`;

    if (acceptanceCriteria) {
      prompt += `**Acceptance Criteria:**\n${acceptanceCriteria}\n\n`;
    }

    if (codeContext) {
      prompt += `**Code Context:**\n\`\`\`\n${codeContext}\n\`\`\`\n\n`;
    }

    if (similarCases && similarCases.length > 0) {
      prompt += `**Similar successful test cases (for reference):**\n`;
      similarCases.forEach((testCase, index) => {
        prompt += `${index + 1}.\n${testCase}\n\n`;
      });
    }

    prompt += `Generate a ${scenarioType} test case in Gherkin format. Include:\n`;
    prompt += `- Feature: [Feature name]\n`;
    prompt += `- Scenario: [Scenario name]\n`;
    prompt += `- Given [precondition]\n`;
    prompt += `- When [action]\n`;
    prompt += `- Then [expected result]\n\n`;
    prompt += `Make it specific, testable, and follow BDD best practices.`;

    return prompt;
  }

  private parseGherkinResponse(response: string, scenarioType: string): GenerateTestCaseResult {
    // Extraer el contenido Gherkin
    const lines = response.split('\n');
    let gherkinContent = '';
    let title = 'Test Case';
    let inGherkinBlock = false;

    for (const line of lines) {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('Feature:') || trimmed.startsWith('Scenario:')) {
        inGherkinBlock = true;
      }

      if (inGherkinBlock) {
        gherkinContent += line + '\n';
        
        if (trimmed.startsWith('Scenario:') && title === 'Test Case') {
          title = trimmed.replace('Scenario:', '').trim();
        }
      }

      // Si encontramos una línea vacía después de Gherkin, podríamos terminar
      if (inGherkinBlock && trimmed === '' && gherkinContent.includes('Then')) {
        break;
      }
    }

    // Si no encontramos formato Gherkin, intentar generar uno básico
    if (!gherkinContent || !gherkinContent.includes('Given')) {
      gherkinContent = `Feature: ${title}\nScenario: ${scenarioType}\nGiven a system state\nWhen an action is performed\nThen an expected result occurs`;
    }

    return {
      gherkinContent: gherkinContent.trim(),
      title,
      scenarioType: scenarioType as 'happy_path' | 'edge_case' | 'negative',
      confidenceScore: 0.7, // Por defecto, se puede mejorar con validación
    };
  }
}

