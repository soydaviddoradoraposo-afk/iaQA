import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsDateString, IsArray } from 'class-validator';

export class SprintDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  startDate: Date;

  @ApiProperty()
  endDate: Date;

  @ApiProperty()
  goal: string;

  @ApiProperty()
  velocity: number;

  @ApiProperty()
  plannedPoints: number;

  @ApiProperty()
  completedPoints: number;
}

export class VelocityDto {
  @ApiProperty()
  sprint: string;

  @ApiProperty()
  completedPoints: number;

  @ApiProperty()
  plannedPoints: number;

  @ApiProperty()
  date: string;
}

export class BurndownDto {
  @ApiProperty()
  date: string;

  @ApiProperty()
  remainingPoints: number;

  @ApiProperty()
  idealBurndown: number;
}

export class DependencyDto {
  @ApiProperty()
  fromTask: string;

  @ApiProperty()
  toTask: string;

  @ApiProperty()
  type: 'blocks' | 'depends_on' | 'related';
}

export class CreateSprintDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsDateString()
  startDate: string;

  @ApiProperty()
  @IsDateString()
  endDate: string;

  @ApiProperty()
  @IsString()
  goal: string;

  @ApiProperty()
  @IsArray()
  @IsString({ each: true })
  epicKeys: string[];
}

