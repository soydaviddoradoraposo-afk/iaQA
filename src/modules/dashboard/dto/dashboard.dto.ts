import { ApiProperty } from '@nestjs/swagger';

export class QAMetricsDto {
  @ApiProperty()
  totalEpics: number;

  @ApiProperty()
  totalTasks: number;

  @ApiProperty()
  totalTestCases: number;

  @ApiProperty()
  overallCoverage: number;

  @ApiProperty()
  highRiskAreas: number;

  @ApiProperty()
  pendingFeedback: number;

  @ApiProperty()
  averageConfidenceScore: number;

  @ApiProperty()
  testCasesByType: {
    happy_path: number;
    edge_case: number;
    negative: number;
  };

  @ApiProperty()
  coverageTrend: Array<{
    date: string;
    coverage: number;
  }>;
}

export class EpicMetricsDto {
  @ApiProperty()
  epicKey: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  totalTasks: number;

  @ApiProperty()
  tasksWithTests: number;

  @ApiProperty()
  coveragePercentage: number;

  @ApiProperty()
  testCasesCount: number;

  @ApiProperty()
  avgConfidenceScore: number;

  @ApiProperty()
  riskLevel: 'low' | 'medium' | 'high';

  @ApiProperty()
  status: string;
}

