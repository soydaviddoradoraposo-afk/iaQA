export interface GenerateTestCaseOptions {
  taskDescription: string;
  acceptanceCriteria?: string;
  codeContext?: string;
  similarCases?: string[];
  scenarioTypes?: ('happy_path' | 'edge_case' | 'negative')[];
}

export interface GenerateTestCaseResult {
  gherkinContent: string;
  title: string;
  scenarioType: 'happy_path' | 'edge_case' | 'negative';
  confidenceScore?: number;
}

export interface GenerateEmbeddingResult {
  embedding: number[];
  dimension: number;
}

export interface IAIService {
  generateTestCase(options: GenerateTestCaseOptions): Promise<GenerateTestCaseResult>;
  generateEmbedding(text: string): Promise<GenerateEmbeddingResult>;
  analyzeCode(code: string, language: string): Promise<string>;
  identifyEdgeCases(description: string, codeContext?: string): Promise<string[]>;
}

