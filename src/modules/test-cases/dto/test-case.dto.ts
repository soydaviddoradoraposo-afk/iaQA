import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsBoolean, IsArray } from 'class-validator';

export enum ScenarioType {
  HAPPY_PATH = 'happy_path',
  EDGE_CASE = 'edge_case',
  NEGATIVE = 'negative',
}

export class GenerateTestCaseDto {
  @ApiProperty()
  @IsString()
  jiraTaskId: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsArray()
  @IsEnum(ScenarioType, { each: true })
  scenarioTypes?: ScenarioType[];

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  includeSimilarCases?: boolean;
}

export class TestCaseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  jiraTaskId: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  gherkinContent: string;

  @ApiProperty({ enum: ScenarioType })
  scenarioType: ScenarioType;

  @ApiProperty({ required: false })
  confidenceScore?: number;

  @ApiProperty({ required: false })
  priorityScore?: number;
}

export class ValidateGherkinDto {
  @ApiProperty()
  @IsString()
  gherkinContent: string;
}

