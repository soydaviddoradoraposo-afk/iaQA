import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JiraController } from './jira.controller';
import { JiraService } from './jira.service';
import jiraConfig from '../../config/jira.config';

@Module({
  imports: [ConfigModule.forFeature(jiraConfig)],
  controllers: [JiraController],
  providers: [JiraService],
  exports: [JiraService],
})
export class JiraModule {}

