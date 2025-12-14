import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
    // Asegurar que la extensión pgvector esté instalada
    await this.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector;');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

