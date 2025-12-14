import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class JiraTaskDto {
  @ApiProperty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsString()
  summary: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty()
  @IsString()
  status: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  acceptanceCriteria?: string;
}

export class JiraEpicDto {
  @ApiProperty()
  @IsString()
  key: string;

  @ApiProperty()
  @IsString()
  summary: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: [JiraTaskDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => JiraTaskDto)
  tasks: JiraTaskDto[];
}

export class AnalyzeEpicDto {
  @ApiProperty()
  @IsString()
  epicKey: string;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  generateTestCases?: boolean;
}

