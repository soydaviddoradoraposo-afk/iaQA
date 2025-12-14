import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../config/prisma.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  async submitFeedback(testCaseId: string, feedback: {
    feedbackType: 'accepted' | 'rejected' | 'improved';
    feedbackText?: string;
    suggestedImprovements?: any;
    rating?: number;
  }) {
    const testCase = await this.prisma.testCase.findUnique({ where: { id: testCaseId } });
    if (!testCase) {
      throw new Error(`Test case ${testCaseId} not found`);
    }

    await this.prisma.testCaseFeedback.create({
      data: {
        testCaseId,
        feedbackType: feedback.feedbackType,
        feedbackText: feedback.feedbackText || null,
        suggestedImprovements: feedback.suggestedImprovements || null,
        rating: feedback.rating || null,
      },
    });

    // Actualizar contadores
    const updateData: any = {};
    if (feedback.feedbackType === 'accepted') {
      updateData.accepted = true;
      updateData.feedbackCount = { increment: 1 };
    } else if (feedback.feedbackType === 'rejected') {
      updateData.accepted = false;
      updateData.feedbackCount = { increment: 1 };
    }

    await this.prisma.testCase.update({
      where: { id: testCaseId },
      data: updateData,
    });

    this.logger.log(`Feedback submitted for test case ${testCaseId}: ${feedback.feedbackType}`);
  }
}

