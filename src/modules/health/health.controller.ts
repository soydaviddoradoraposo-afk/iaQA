import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { PrismaService } from '../../config/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private health: HealthCheckService,
    private prismaHealth: PrismaHealthIndicator,
    private prisma: PrismaService,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Health check del servicio' })
  check() {
    return this.health.check([
      () => this.prismaHealth.pingCheck('database', this.prisma),
    ]);
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Métricas de rendimiento del servicio' })
  async getMetrics() {
    const [epicsCount, tasksCount, testCasesCount] = await Promise.all([
      this.prisma.epic.count(),
      this.prisma.jiraTask.count(),
      this.prisma.testCase.count(),
    ]);

    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        stats: {
          epics: epicsCount,
          tasks: tasksCount,
          testCases: testCasesCount,
        },
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
    };
  }
}

