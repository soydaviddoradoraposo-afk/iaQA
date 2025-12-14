import { registerAs } from '@nestjs/config';

export default registerAs('ai', () => ({
  provider: process.env.AI_PROVIDER || 'ollama',
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL || 'llama3',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.ANTHROPIC_MODEL || 'claude-3-opus-20240229',
  },
  embeddings: {
    provider: process.env.EMBEDDINGS_PROVIDER || 'ollama',
    model: process.env.EMBEDDINGS_MODEL || 'nomic-embed-text',
    dimension: parseInt(process.env.EMBEDDINGS_DIMENSION || '768', 10),
  },
}));

