import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';
import { SprintDto, VelocityDto, BurndownDto, DependencyDto, CreateSprintDto } from './dto/project-management.dto';

@Injectable()
export class ProjectManagementService {
  private readonly logger = new Logger(ProjectManagementService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createSprint(dto: CreateSprintDto): Promise<SprintDto> {
    // Calcular puntos planificados basados en las épicas
    const epics = await this.prisma.epic.findMany({
      where: { jiraKey: { in: dto.epicKeys } },
      include: {
        tasks: true,
      },
    });

    const plannedPoints = epics.reduce((sum, epic) => sum + epic.tasks.length, 0);

    // Crear sprint (simplificado - en producción usarías una tabla Sprint)
    const sprint: SprintDto = {
      id: `sprint-${Date.now()}`,
      name: dto.name,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      goal: dto.goal,
      velocity: 0,
      plannedPoints,
      completedPoints: 0,
    };

    // En producción, guardarías en BD
    this.logger.log(`Sprint created: ${sprint.name}`);

    return sprint;
  }

  async calculateVelocity(sprintId: string): Promise<VelocityDto> {
    // Calcular velocidad basada en tareas completadas
    // Simplificado - en producción obtendrías de BD
    const completedTasks = await this.prisma.jiraTask.count({
      where: {
        status: { in: ['Done', 'Closed', 'Resolved'] },
      },
    });

    return {
      sprint: sprintId,
      completedPoints: completedTasks,
      plannedPoints: 0,
      date: new Date().toISOString(),
    };
  }

  async getBurndown(sprintId: string): Promise<BurndownDto[]> {
    // Generar datos de burndown
    const sprint = { startDate: new Date(), endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) }; // Mock
    const days = Math.ceil((sprint.endDate.getTime() - sprint.startDate.getTime()) / (1000 * 60 * 60 * 24));
    const totalPoints = 100; // Mock
    const pointsPerDay = totalPoints / days;

    const burndown: BurndownDto[] = [];
    for (let i = 0; i <= days; i++) {
      const date = new Date(sprint.startDate);
      date.setDate(date.getDate() + i);
      
      // Calcular puntos restantes (simplificado)
      const completedTasks = await this.prisma.jiraTask.count({
        where: {
          status: { in: ['Done', 'Closed'] },
          createdAt: { lte: date },
        },
      });

      burndown.push({
        date: date.toISOString().split('T')[0],
        remainingPoints: Math.max(0, totalPoints - completedTasks),
        idealBurndown: totalPoints - (pointsPerDay * i),
      });
    }

    return burndown;
  }

  async identifyDependencies(epicKey: string): Promise<DependencyDto[]> {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: { tasks: true },
    });

    if (!epic) {
      throw new NotFoundException('Epic', epicKey);
    }

    // Analizar dependencias basándose en descripciones (simplificado)
    const dependencies: DependencyDto[] = [];

    for (const task of epic.tasks) {
      const description = task.description?.toLowerCase() || '';
      
      // Buscar referencias a otras tareas
      for (const otherTask of epic.tasks) {
        if (task.id === otherTask.id) continue;

        if (description.includes(otherTask.jiraKey.toLowerCase()) || 
            description.includes(`depends on ${otherTask.title.toLowerCase()}`)) {
          dependencies.push({
            fromTask: task.jiraKey,
            toTask: otherTask.jiraKey,
            type: 'depends_on',
          });
        }
      }
    }

    return dependencies;
  }

  async estimateTestingTime(epicKey: string): Promise<{
    epicKey: string;
    estimatedHours: number;
    breakdown: Array<{ taskKey: string; estimatedHours: number }>;
  }> {
    const epic = await this.prisma.epic.findUnique({
      where: { jiraKey: epicKey },
      include: {
        tasks: {
          include: {
            testCases: true,
          },
        },
      },
    });

    if (!epic) {
      throw new NotFoundException('Epic', epicKey);
    }

    const breakdown = epic.tasks.map((task) => {
      // Estimación: 2 horas por caso de prueba + 1 hora base por tarea
      const testCasesCount = task.testCases.length;
      const estimatedHours = testCasesCount > 0 ? testCasesCount * 2 + 1 : 3; // 3 horas si no hay casos aún
      
      return {
        taskKey: task.jiraKey,
        estimatedHours,
      };
    });

    const totalEstimatedHours = breakdown.reduce((sum, item) => sum + item.estimatedHours, 0);

    return {
      epicKey,
      estimatedHours: Math.round(totalEstimatedHours * 10) / 10,
      breakdown,
    };
  }
}

