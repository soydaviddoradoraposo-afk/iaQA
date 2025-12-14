import { Controller, Post, Param, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { FeedbackService } from './feedback.service';

@ApiTags('feedback')
@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Post('test-cases/:id')
  @ApiOperation({ summary: 'Enviar feedback sobre un caso de prueba' })
  async submitFeedback(
    @Param('id') testCaseId: string,
    @Body() feedback: {
      feedbackType: 'accepted' | 'rejected' | 'improved';
      feedbackText?: string;
      suggestedImprovements?: any;
      rating?: number;
    },
  ) {
    await this.feedbackService.submitFeedback(testCaseId, feedback);
    return { message: 'Feedback submitted successfully' };
  }
}

