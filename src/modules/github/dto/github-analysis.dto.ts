import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject } from 'class-validator';

export class AnalyzeRepoDto {
  @ApiProperty()
  @IsString()
  owner: string;

  @ApiProperty()
  @IsString()
  repo: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  branch?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  path?: string;
}

export class FileAnalysisDto {
  @ApiProperty()
  path: string;

  @ApiProperty()
  content: string;

  @ApiProperty({ required: false })
  sha?: string;

  @ApiProperty({ required: false })
  language?: string;
}

export class CoverageAnalysisDto {
  @ApiProperty()
  repositoryId: string;

  @ApiProperty()
  filePath: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  coverageData?: any;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  criticalPoints?: any;

  @ApiProperty({ required: false })
  complexityScore?: number;

  @ApiProperty({ required: false })
  riskScore?: number;
}

