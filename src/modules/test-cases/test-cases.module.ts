import { Module, forwardRef } from '@nestjs/common';
import { TestCasesController } from './test-cases.controller';
import { TestCasesService } from './test-cases.service';
import { AIModule } from '../ai/ai.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { EmbeddingsModule } from '../embeddings/embeddings.module';
import { JiraModule } from '../jira/jira.module';
import { WebhooksModule } from '../webhooks/webhooks.module';

@Module({
  imports: [
    AIModule,
    KnowledgeModule,
    EmbeddingsModule,
    JiraModule,
    forwardRef(() => WebhooksModule),
  ],
  controllers: [TestCasesController],
  providers: [TestCasesService],
  exports: [TestCasesService],
})
export class TestCasesModule {}

