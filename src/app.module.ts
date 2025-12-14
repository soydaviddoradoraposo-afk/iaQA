import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import { DatabaseModule } from './config/database.module';
import { CacheModule } from './modules/cache/cache.module';
import { JiraModule } from './modules/jira/jira.module';
import { GithubModule } from './modules/github/github.module';
import { AIModule } from './modules/ai/ai.module';
import { KnowledgeModule } from './modules/knowledge/knowledge.module';
import { EmbeddingsModule } from './modules/embeddings/embeddings.module';
import { TestCasesModule } from './modules/test-cases/test-cases.module';
import { AnalysisModule } from './modules/analysis/analysis.module';
import { ReportingModule } from './modules/reporting/reporting.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { RankingModule } from './modules/ranking/ranking.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ProjectManagementModule } from './modules/project-management/project-management.module';
import { TraceabilityModule } from './modules/traceability/traceability.module';
import { RegressionsModule } from './modules/regressions/regressions.module';
import { HealthModule } from './modules/health/health.module';
import { WebhooksModule } from './modules/webhooks/webhooks.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule,
    CacheModule,
    ScheduleModule.forRoot(),
    WinstonModule.forRoot({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        process.env.LOG_FORMAT === 'json'
          ? winston.format.json()
          : winston.format.simple(),
      ),
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
          ),
        }),
        new winston.transports.File({
          filename: 'logs/error.log',
          level: 'error',
        }),
        new winston.transports.File({ filename: 'logs/combined.log' }),
      ],
    }),
    JiraModule,
    GithubModule,
    AIModule,
    KnowledgeModule,
    EmbeddingsModule,
    TestCasesModule,
    AnalysisModule,
    ReportingModule,
    FeedbackModule,
    RankingModule,
    SchedulerModule,
    DashboardModule,
    ProjectManagementModule,
    TraceabilityModule,
    RegressionsModule,
    HealthModule,
    WebhooksModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}

