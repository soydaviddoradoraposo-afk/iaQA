import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { JiraEpicDto, JiraTaskDto } from './dto/jira-epic.dto';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class JiraService {
  private readonly logger = new Logger(JiraService.name);
  private readonly axiosInstance: AxiosInstance;
  private readonly jiraUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.jiraUrl = this.configService.get<string>('jira.url');
    const email = this.configService.get<string>('jira.email');
    const apiToken = this.configService.get<string>('jira.apiToken');

    if (!this.jiraUrl || !email || !apiToken) {
      this.logger.warn('Jira credentials not fully configured');
    }

    const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');

    this.axiosInstance = axios.create({
      baseURL: `${this.jiraUrl}/rest/api/3`,
      headers: {
        Authorization: `Basic ${auth}`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  async getEpic(epicKey: string): Promise<JiraEpicDto> {
    try {
      // Obtener la épica
      const epicResponse = await this.axiosInstance.get(`/issue/${epicKey}`);
      const epicData = epicResponse.data;

      // Obtener las tareas de la épica usando JQL
      const jql = `"Epic Link" = ${epicKey} OR parent = ${epicKey}`;
      const tasksResponse = await this.axiosInstance.get('/search', {
        params: {
          jql,
          fields: 'summary,description,status,issuetype,customfield_10014', // customfield_10014 es acceptance criteria en muchos casos
          maxResults: 100,
        },
      });

      const tasks: JiraTaskDto[] = tasksResponse.data.issues.map((issue: any) => {
        const acceptanceCriteria = issue.fields.customfield_10014 || 
          issue.fields.description?.split('Acceptance Criteria:')[1]?.trim() ||
          '';

        return {
          key: issue.key,
          summary: issue.fields.summary,
          description: issue.fields.description || '',
          status: issue.fields.status.name,
          acceptanceCriteria,
        };
      });

      return {
        key: epicData.key,
        summary: epicData.fields.summary,
        description: epicData.fields.description || '',
        tasks,
      };
    } catch (error) {
      this.logger.error(`Error fetching epic ${epicKey}:`, error);
      if (axios.isAxiosError(error)) {
        throw new BadRequestException(
          `Failed to fetch epic from Jira: ${error.response?.data?.errorMessages?.join(', ') || error.message}`,
        );
      }
      throw error;
    }
  }

  async saveEpicToDatabase(epicDto: JiraEpicDto): Promise<void> {
    try {
      // Crear o actualizar la épica
      const epic = await this.prisma.epic.upsert({
        where: { jiraKey: epicDto.key },
        update: {
          title: epicDto.summary,
          description: epicDto.description || null,
          updatedAt: new Date(),
        },
        create: {
          jiraKey: epicDto.key,
          title: epicDto.summary,
          description: epicDto.description || null,
        },
      });

      // Crear o actualizar las tareas
      for (const taskDto of epicDto.tasks) {
        await this.prisma.jiraTask.upsert({
          where: { jiraKey: taskDto.key },
          update: {
            title: taskDto.summary,
            description: taskDto.description || null,
            status: taskDto.status,
            updatedAt: new Date(),
          },
          create: {
            epicId: epic.id,
            jiraKey: taskDto.key,
            title: taskDto.summary,
            description: taskDto.description || null,
            status: taskDto.status,
          },
        });
      }

      this.logger.log(`Epic ${epicDto.key} saved to database with ${epicDto.tasks.length} tasks`);
    } catch (error) {
      this.logger.error(`Error saving epic to database:`, error);
      throw error;
    }
  }

  async analyzeEpic(epicKey: string): Promise<JiraEpicDto> {
    const epic = await this.getEpic(epicKey);
    await this.saveEpicToDatabase(epic);
    return epic;
  }
}

