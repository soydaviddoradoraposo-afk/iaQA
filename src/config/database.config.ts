import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  pgvectorExtension: true, // Indica que usamos pgvector
}));

